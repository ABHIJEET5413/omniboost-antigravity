---
name: ops-kubernetes-probes-manifests
category: 10-devops-cloud
tags: [kubernetes, k8s-probes, pod-security, hpa, pdb]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Hardens production Kubernetes workload manifests with distinct startup, liveness,
  and readiness probes, explicit compute sizing, PodDisruptionBudgets, autoscaling
  stabilization, non-root Pod Security Standards, and preStop drain hooks.
  Use when authoring Kubernetes Deployment, StatefulSet, or DaemonSet YAML,
  tuning startupProbe/livenessProbe/readinessProbe budgets, configuring HPA/PDB,
  enforcing readOnlyRootFilesystem and drop ALL securityContext rules, or wiring
  preStop termination hooks. Do not use when building container Dockerfiles (use
  ops-docker-multistage-hardening), designing canary or blue-green rollout traffic
  gates (use ops-zero-downtime-deployments), provisioning cloud infrastructure
  in HCL (use ops-terraform-opentofu-iac), writing AWS/GCP/Azure IAM policies (use
  ops-cloud-iam-least-privilege), configuring OpenTelemetry pipelines (use
  ops-observability-otel-logs), or drafting on-call runbooks (use
  ops-incident-response-runbooks).
---

# Kubernetes Workload Manifests & Pod Hardening

Engineer Kubernetes Deployments, StatefulSets, and scheduling guardrails so pods survive node drains, cold starts, traffic bursts, and container breakout attempts without cascading restarts or silent evictions.

## Pre-Flight Inspection Gate

Inspect the cluster and workload profile before writing or modifying YAML:

1. **Cluster Version & Admission Policy**: Confirm target Kubernetes minor version (`kubectl version`), Pod Security Admission namespace labels (`restricted` vs `baseline`), and installed CRDs (`autoscaling/v2`, `policy/v1`, Gateway/Ingress controller).
2. **Workload Boot & Drain Profile**: Measure cold-start P99 duration, in-flight request drain duration, temporary scratch paths required under a read-only root filesystem, and whether the service is CPU-bound, memory-bound, or I/O-bound.
3. **Topology & Failure Domains**: Verify node pool zones (`topology.kubernetes.io/zone`), available allocatable CPU/RAM per node, and minimum replica count required to tolerate voluntary evictions (cluster upgrades, spot preemptions).

## Deterministic Execution Protocol

Follow this sequence and consult [references/kubernetes-workload-hardening-guide.md](references/kubernetes-workload-hardening-guide.md) for exact probe timing formulas and PSS matrices:

1. **Split Probe Semantics Across Three Lifecycles**:
   - Configure `startupProbe` for slow-booting workloads (JVM, ML model warm-up, migration check) with `failureThreshold * periodSeconds >= 2 * P99_cold_start` so `livenessProbe` never kills initializing pods.
   - Bind `livenessProbe` strictly to an in-process deadlock check (`/healthz`) that never queries databases, caches, or upstream HTTP services.
   - Bind `readinessProbe` to `/readyz` so traffic routes only when connection pools are warm and the pod has not entered drain mode.
2. **Lock Down Pod & Container `securityContext`**:
   - Set pod-level `runAsNonRoot: true`, `runAsUser` (`>= 10000`), `runAsGroup`, `fsGroup`, and `seccompProfile.type: RuntimeDefault`.
   - Set container-level `allowPrivilegeEscalation: false`, `readOnlyRootFilesystem: true`, and `capabilities.drop: ["ALL"]`; mount bounded `emptyDir` (`sizeLimit`) volumes for `/tmp` or cache paths.
   - Set `automountServiceAccountToken: false` unless the workload explicitly calls the Kubernetes API with a dedicated least-privilege `ServiceAccount`.
3. **Size Compute Budgets & Scheduling Resilience**:
   - Define `resources.requests` (CPU + memory) for deterministic scheduling and `resources.limits.memory` equal to `requests.memory` (`Guaranteed` memory class) to avoid OOM-killer surprises during node contention; omit or generously size CPU limits on latency-sensitive services only after profiling CFS throttling.
   - Pair every multi-replica workload (`replicas >= 2`) with a `PodDisruptionBudget` (`minAvailable` or `maxUnavailable: 1`, never blocking drains on `replicas: 1`) and `topologySpreadConstraints` across `topology.kubernetes.io/zone` and `kubernetes.io/hostname`.
4. **Configure Bounded Autoscaling & Clean Pod Termination**:
   - Use `autoscaling/v2` `HorizontalPodAutoscaler` with explicit `minReplicas >= 2`, `maxReplicas`, and `behavior.scaleDown.stabilizationWindowSeconds >= 300` to prevent replica thrashing.
   - Attach a `lifecycle.preStop` delay (`sleep 5` to `10` seconds) before `SIGTERM` reaches the process so kube-proxy/EndpointSlice propagation finishes removing the pod IP from load balancers; size `terminationGracePeriodSeconds` to `preStop_delay + max_inflight_drain + 10s`.
5. **Validate Manifests Mechanically Before Merge**:
   - Pin container images by immutable SHA-256 digest (`image@sha256:...`), validate schema with `kubeconform -strict`, and run dry-run admission checks (`kubectl apply --dry-run=server`).

## Quantitative & Structural Guardrails

- **Immutable Image Digests**: 100% of pod templates pin explicit version tags plus `@sha256:` digests and set `imagePullPolicy: IfNotPresent` (never `:latest`).
- **Probe Separation Budget**: `livenessProbe.timeoutSeconds <= 3`, `failureThreshold >= 3`, and zero external network calls inside the liveness handler.
- **Drain Timing Invariant**: `terminationGracePeriodSeconds >= preStopSeconds + appDrainTimeoutSeconds + 10` (minimum `45s` for standard HTTP APIs).
- **Restricted PSS Compliance**: Zero privileged containers, zero `hostNetwork`/`hostPID`/`hostIPC`, zero writable root filesystems, and `capabilities.drop: ["ALL"]` on every container including `initContainers`.
- **Resilience Floor**: Production stateless services run `replicas >= 2`, `PodDisruptionBudget` allowing `>= 1` voluntary disruption, and `topologySpreadConstraints` with `maxSkew: 1`.
- **Ephemeral Storage Cap**: Every `emptyDir` volume specifies `sizeLimit` (e.g., `64Mi`) and containers declare `ephemeral-storage` requests/limits to prevent node disk pressure evictions.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Pointing `livenessProbe` at `/readyz` or checking PostgreSQL/Redis connectivity inside `livenessProbe` (turns transient DB hiccups into cluster-wide `CrashLoopBackOff` storms).
- **Strictly Forbidden**: Setting `PodDisruptionBudget` with `minAvailable: 100%` or `maxUnavailable: 0` (permanently deadlocks node drains and cluster autoscaler upgrades).
- **Strictly Forbidden**: Deploying pods without `resources.requests` and `resources.limits.memory` (places pods in `BestEffort` QoS class, first evicted under node pressure).
- **Strictly Forbidden**: Leaving `automountServiceAccountToken` enabled with the `default` ServiceAccount or omitting `readOnlyRootFilesystem: true` and `capabilities.drop: ["ALL"]`.
- **Strictly Forbidden**: Omitting `lifecycle.preStop` while terminating immediately on `SIGTERM` (causes HTTP `502`/`503` spikes during kube-proxy/IPVS endpoint removal race windows).

## Progressive References & Worked Example

- Probe timing math, Pod Security Standards matrix, QoS tiers & HPA stabilization reference: [references/kubernetes-workload-hardening-guide.md](references/kubernetes-workload-hardening-guide.md)
- Complete hardened Deployment, Service, HPA, PDB & verification walkthrough: [examples/hardened-checkout-api-manifests.md](examples/hardened-checkout-api-manifests.md)
