# Progressive Delivery Strategy, Compatibility & Connection-Drain Matrix

## 1. Deployment Strategy Decision Matrix

| Strategy | Traffic Control Granularity | Peak Extra Compute Cost | Rollback Speed | Best Operational Fit |
| --- | --- | --- | --- | --- |
| **Bounded Rolling** (`maxUnavailable: 0`, `maxSurge: 25%`) | Coarse (replica ratio only) | `+25%` during rollout | `30–90s` (re-roll ReplicaSet) | Low-risk stateless internal services with strong contract tests |
| **Weighted Canary** (Argo Rollouts / Flagger + Envoy/ALB/NGINX) | Exact L7 percentage (`5% -> 20% -> 50% -> 100%`) | `+1` to `+2` canary pods initially | `< 5s` (set canary weight `0%`) | High-traffic APIs, checkout/auth flows, risky algorithm/dependency upgrades |
| **Blue-Green** (Atomic Service Selector / Target Group Switch) | `0%` preview -> `100%` cutover | `+100%` during soak (`scaleDownDelaySeconds: 300`) | `< 5s` (flip active selector back to blue) | Protocol cutovers, major runtime upgrades, services requiring full-fleet smoke verification |
| **Shadow / Traffic Mirroring** | `100%` live + async mirrored copy (responses discarded) | `+100%` mirror fleet | Zero customer impact | Rewriting critical read/scoring engines before serving live responses |

## 2. Expand-Migrate-Contract Timeline (Zero-Downtime N-1 Compatibility)

```mermaid
flowchart LR
    R1["Release 1: Expand<br/>(Add nullable col / v2 key / dual-write)"] --> BF["Online Backfill<br/>(Throttled batched copy + parity check)"]
    BF --> R2["Release 2: Switch Reads<br/>(Canary 5% -> 100% reading v2, N-1 still valid)"]
    R2 --> SOAK["24h-72h Rollback Soak<br/>(Confirm 0 rollback need)"]
    SOAK --> R3["Release 3: Contract<br/>(Stop legacy writes, then drop legacy schema)"]
```

### Dual-Version Overlap Checklist (Mandatory Before Canary Starts)
- **Database**: Zero `ALTER TABLE ... RENAME/DROP COLUMN`, zero `NOT NULL` added without `NOT VALID` check constraint + online validation, zero destructive type narrowing.
- **HTTP / gRPC APIs**: New fields optional; removed/renamed fields deprecated with dual-serialization until all clients and `N-1` pods drain.
- **Redis / Memcached**: Version every key prefix (`v2:cart:{id}`) whenever serialized payload structure changes so `N-1` and `N` never deserialize each other's corrupted blobs.
- **Async Queues**: Consumers deployed **first** with tolerant parsers handling both `v1` and `v2` event envelopes before producers emit `v2`.

## 3. Load Balancer & App Connection-Drain Timing Rules

| Layer | Parameter | Recommended Production Value | Why Misalignment Causes `502`/`504` |
| --- | --- | --- | --- |
| AWS ALB / NLB | Idle Timeout | `60s` | Baseline reference for upstream keep-alive |
| AWS Target Group | Deregistration Delay | `45s` (`>= max_inflight + 10s`) | Keeps existing connections open while rejecting new requests |
| NGINX Ingress | `upstream-keepalive-timeout` | `60s` | Must stay strictly below app keep-alive timeout |
| Node.js / Go / Envoy App | `server.keepAliveTimeout` | `65s` (`lb_idle + 5s`) | Prevents app closing idle socket mid-flight as LB sends a request |
| Node.js App | `server.headersTimeout` | `66s` (`keepAliveTimeout + 1s`) | Avoids Node `headersTimeout <= keepAliveTimeout` race bug |
| Kubernetes Deployment | `minReadySeconds` | `15s`–`30s` | Forces controller to verify pod stability under traffic before continuing |

## 4. Automated Canary Analysis Gate Thresholds

| Metric Gate | PromQL Comparison Strategy | Failure Threshold | Consecutive Failures to Abort |
| --- | --- | --- | --- |
| **HTTP 5xx Error Ratio** | `canary_5xx_ratio` vs `stable_5xx_ratio` | `> 0.01` absolute OR `> stable + 0.005` | `2` intervals (`2m`) |
| **P99 Latency Regression** | `histogram_quantile(0.99, canary)` vs `stable` | `> 1.5 * stable_p99` AND `> 250ms` | `3` intervals (`3m`) |
| **Pod Restart / OOM Burst** | `increase(kube_pod_container_status_restarts_total{role="canary"}[5m])` | `> 0` restarts | `1` interval (`immediate`) |
| **Minimum Traffic Guard** | `sum(rate(http_requests_total{role="canary"}[2m]))` | `< 1 RPS` -> emit `Inconclusive` (do not auto-promote blind) | Pause for synthetic check / operator |

## 5. Failure-Mode Triage Table During Progressive Rollouts

| Observed Symptom During Rollout | Root Cause | Concrete Fix |
| --- | --- | --- |
| Intermittent `502 Bad Gateway` during traffic shift | App `keepAliveTimeout <= LB idle timeout` closing pooled sockets mid-request | Set `app.keepAliveTimeout = lb_idle + 5s`, `headersTimeout = keepAlive + 1s` |
| `503 Service Unavailable` spikes on pod termination | EndpointSlice / ALB target deregistration lags behind `SIGTERM` | Add `preStop: sleep 10`, set ALB `deregistration_delay >= 45s`, stop accepting only after preStop |
| Canary passes on 5% then fails catastrophically at 50% | Connection pool saturation or shared cache stampede not triggered at low RPS | Add saturation USE metric (`db_pool_wait_ms`, `redis_latency_p99`) to `AnalysisTemplate` |
| Instant rollback causes schema deserialization crashes | Release N mutated column/JSON/Redis format destructively without N-1 support | Enforce 3-step Expand-Migrate-Contract with versioned Redis keys (`v2:`) |

## 6. Pre-Cutover CLI Verification Sequence

```bash
# Validate Argo Rollouts & AnalysisTemplate CRDs before applying
kubectl apply --dry-run=server -f deploy/rollouts/

# Verify dry-run promotion behavior and rollback command readiness
kubectl argo rollouts lint -f deploy/rollouts/checkout-rollout.yaml
kubectl argo rollouts status checkout-api -n payments-prod --timeout 300s
```
