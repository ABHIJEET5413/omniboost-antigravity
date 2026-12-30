# Kubernetes Workload Hardening & Probe Engineering Guide

## 1. Probe Lifecycle Matrix & Sizing Formulas

| Probe | Purpose | Allowed Checks | Recommended Starting Formula | Failure Action |
| --- | --- | --- | --- | --- |
| `startupProbe` | Protects slow initialization from premature liveness kills | Local listener bound, config parsed, warm cache ready | `periodSeconds: 5`, `timeoutSeconds: 2`, `failureThreshold: ceil((2 * P99_boot_s) / 5)` | Kubelet restarts container |
| `livenessProbe` | Detects wedged event loops, deadlocked thread pools, corrupted heap | Local `/healthz` returning `200` within `< 100 ms`; **zero** DB/RPC calls | `periodSeconds: 10`, `timeoutSeconds: 2`, `failureThreshold: 3` (30 s failure budget) | Kubelet kills & restarts container |
| `readinessProbe` | Controls EndpointSlice membership for Service/Ingress traffic | Local `/readyz`: pool healthy, warm-up done, `isDraining == false` | `periodSeconds: 5`, `timeoutSeconds: 2`, `failureThreshold: 2`, `successThreshold: 1` | Pod IP removed from Endpoints (no restart) |

### Graceful Termination Timing Equation

Because kubelet sends `SIGTERM` concurrently with the control plane removing the Pod IP from `EndpointSlice` objects and kube-proxy/Cilium/ALB updating iptables/eBPF/target groups, a race condition of 2–8 seconds exists where live traffic still arrives at a terminating pod.

```text
terminationGracePeriodSeconds >= preStopSleepSeconds + inFlightDrainSeconds + safetyMarginSeconds
Example: 60s >= 10s (EndpointSlice propagation) + 35s (HTTP/gRPC drain + pool close) + 15s buffer
```

During `preStopSleepSeconds`:
1. App keeps serving existing connections and any stray packets still routed by stale load balancers.
2. App switches `/readyz` to `503` (or kubelet already marked pod NotReady on deletion timestamp).
3. After `preStop` exits, kubelet delivers `SIGTERM`; app stops accepting new sockets, finishes in-flight requests, closes DB/queue clients, and exits with code `0`.

## 2. Pod Security Standards (`restricted` Profile Checklist)

| Control Field | Scope | Required `restricted` Value | Threat Mitigated |
| --- | --- | --- | --- |
| `runAsNonRoot` | Pod / Container | `true` | Blocks UID 0 container breakout |
| `runAsUser` / `runAsGroup` | Pod / Container | Non-zero explicit ID (e.g., `10001`) | Deterministic non-root file ownership |
| `seccompProfile.type` | Pod / Container | `RuntimeDefault` (or `Localhost`) | Cuts ~40+ risky Linux syscalls |
| `allowPrivilegeEscalation` | Container | `false` | Sets `no_new_privs` bit (blocks setuid binaries) |
| `readOnlyRootFilesystem` | Container | `true` | Stops runtime binary tampering & dropper writes |
| `capabilities.drop` | Container | `["ALL"]` | Strips `NET_RAW`, `CHOWN`, `SETUID`, etc. |
| `automountServiceAccountToken` | Pod | `false` (unless K8s API access required) | Eliminates stolen JWT token abuse on RCE |
| `hostNetwork` / `hostPID` / `hostIPC` | Pod | `false` (omitted) | Isolates host namespaces & node metadata |

## 3. QoS Classes, CFS Throttling & Resource Sizing

| QoS Class | Specification Rule | OOM Eviction Priority | Recommended Workload Fit |
| --- | --- | --- | --- |
| `Guaranteed` | `requests.cpu == limits.cpu` AND `requests.memory == limits.memory` on every container | Lowest eviction risk | Stateful databases, payment ledgers, latency-critical APIs |
| `Burstable` (Memory-Pinned) | `requests.memory == limits.memory`, `requests.cpu` set, `limits.cpu` unset or `>= 2x–4x` request | Medium (safe from memory overcommit) | Burst-heavy HTTP services avoiding Linux CFS 100ms quota throttling |
| `BestEffort` | No requests or limits set | First evicted under node pressure | **Banned in production namespaces** |

### Memory Limit Rule of Thumb
- Measure P99 working set (`container_memory_working_set_bytes`) under peak load test, add 25–35% headroom for GC spikes, and set `requests.memory == limits.memory`.
- For JVM/Go/Node.js runtimes, pass explicit runtime memory caps (`-XX:MaxRAMPercentage=75.0`, `GOMEMLIMIT`, `--max-old-space-size`) set to 75–80% of `limits.memory` so runtime GC triggers before the kernel OOM-killer (`Exit Code 137`).

## 4. HPA v2 & PDB Production Parameters

- **HPA `behavior` Guardrails**:
  - `scaleUp.stabilizationWindowSeconds: 0` to `30`, `policies` capping sudden spikes (e.g., `100%` or `+4 Pods` per `60s`) so traffic surges scale promptly without starving cluster autoscaler.
  - `scaleDown.stabilizationWindowSeconds: 300`, `policies` capped at `10%` or `1 Pod` per `60s` to prevent oscillation when burst traffic ebbs.
  - Set `averageUtilization: 65`–`70` on CPU (or custom RPS/queue-depth metrics) so headroom exists while new pods pull images and pass `startupProbe`.
- **PDB Safety Formula**:
  - When `replicas == 2`, set `minAvailable: 1` (or `maxUnavailable: 1`).
  - When `replicas >= 4`, set `maxUnavailable: 25%` (or `minAvailable: 75%`).
  - Never create a PDB for `replicas: 1` unless `maxUnavailable: 1`, otherwise cluster upgrades stall indefinitely.

## 5. Static & Server-Side Verification Toolchain

```bash
# 1. Strict OpenAPI schema validation against target Kubernetes version
kubeconform -strict -kubernetes-version 1.30.0 -summary deploy/k8s/

# 2. Pod Security & securityContext policy audit
trivy config --severity HIGH,CRITICAL --exit-code 1 deploy/k8s/

# 3. Server-side admission & Pod Security Admission dry-run
kubectl apply --dry-run=server -f deploy/k8s/
```
