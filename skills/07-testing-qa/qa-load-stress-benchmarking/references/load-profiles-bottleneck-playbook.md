# Load Profiles, Arrival-Rate Math & Bottleneck Triage Playbook

## 1. Five Canonical Performance Test Profiles

| Profile | Primary Question Answered | Executor Shape | Recommended Duration | Mandatory Exit Metric |
| --- | --- | --- | --- | --- |
| **Smoke** | Do scripts, auth tokens, and endpoints work under minimal load? | `1–5 VUs` constant | `1–2 min` | `0%` unexpected errors, valid JSON checks |
| **Average / Peak Load** | Does the system meet SLOs at projected daily & peak RPS? | `ramping-arrival-rate` -> steady plateau | `2m` warmup + `15m` steady + `1m` cool | `p95`, `p99`, error rate within SLO |
| **Stress / Breakpoint** | At what exact RPS does latency hit the nonlinear knee or fail? | Staircase (+20% RPS every `2 min`) | `15–25 min` until `abortOnFail` | Exact sustainable RPS knee & first failing resource |
| **Spike** | Can autoscaling, queues, and rate limiters survive sudden 5–10× bursts? | Instant step `1x -> 6x` for `3 min -> 1x` | `10 min` total | Recovery time to baseline p95 `<= 60 s`; zero OOM kills |
| **Soak / Endurance** | Do memory leaks, FD leaks, connection leaks, or WAL bloat appear over hours? | Steady arrival rate at `70%` peak RPS | `4–12 hours` | Flat RSS slope (`<= 1%/hr`), stable GC pause & disk free % |

## 2. Open-Loop vs Closed-Loop Models & Coordinated Omission

- **Closed-Loop Trap (`constant-vus`)**: Each VU waits for response `N` before issuing request `N+1`. If the server stalls for `2,000 ms`, the VU stops sending requests during that stall—silently reducing offered RPS right when the server struggles, hiding queue buildup and under-reporting p99 by 5×–20× (**Coordinated Omission**).
- **Open-Loop Fix (`ramping-arrival-rate` / `constant-arrival-rate`)**: Iterations start on a strict Poisson/fixed schedule (`rate: 500, timeUnit: '1s'`) regardless of server response time, pulling extra VUs up to `maxVUs` when latency rises.
- **Sizing `preAllocatedVUs` and `maxVUs` via Little's Law**:
  - `L = lambda * W`
  - Example: Target `lambda = 500 req/s`, expected steady latency `W = 0.08 s` -> `L = 40` active VUs. Set `preAllocatedVUs = 80` (2× steady headroom) and `maxVUs = 400` (survives `W = 0.8 s` saturation spikes without client-side `dropped_iterations`).

## 3. Infrastructure Bottleneck Diagnostic Signatures

Correlate latency cliff behavior against four telemetry planes to isolate root causes rapidly:

| Observed Load Signature | App / Runtime Telemetry | Database / Cache Telemetry | Host / Container Telemetry | Root Cause & Remediation |
| --- | --- | --- | --- | --- |
| Flat low CPU (`< 35%`), sudden p99 spike to exact timeout (`5,000 ms`) | High async pool wait time; goroutines/promises blocked | `pg_stat_activity` shows `active == max_connections`, high `ClientRead` / pool queue | Low CPU, low disk I/O | **DB Connection Pool Exhaustion** -> Deploy PgBouncer transaction pooling, tune pool size (`2 * vCPU + spindles`), eliminate slow idle-in-transaction queries |
| Smooth rise in p95 then hard RPS ceiling; `4xx/5xx` minimal until queue overflows | Event-loop lag `> 100 ms` (Node) or thread-pool saturation (JVM/Go) | Fast DB queries (`< 5 ms`) | Container CPU pinned at `100%` of K8s `limits.cpu`; high `nr_throttled` | **CPU Saturation / CFS Throttling** -> Profile flamegraph (JSON serialization, bcrypt, regex), remove tight CPU limits or scale replicas horizontally |
| Sawtooth p99 spikes every `15–30 s` even at steady RPS | Periodic `300–900 ms` stop-the-world GC pauses; high alloc rate | Normal DB query time | Heap oscillates near `-Xmx` / `--max-old-space-size` | **Allocation Churn & GC Pressure** -> Pool buffers, reduce per-request object cloning, right-size heap headroom |
| Latency degrades linearly over `2–6 h` soak; ends in `OOMKilled` (exit 137) | Unbounded in-memory map/cache growth or unclosed listeners | Stable | Monotonically rising RSS memory never reclaimed after GC | **Memory Leak** -> Capture heap snapshots at `T+30m` and `T+90m` and diff retained object trees |
| High variance on single write endpoint while reads remain fast | Requests pile up on `POST /orders` | `pg_locks` shows `granted = false` on row/advisory locks; deadlocks (`40P01`) | Moderate CPU, elevated WAL fsync latency | **Row Lock Contention / Hot Key** -> Shorten transaction scope, acquire locks in canonical ID order, shard hot counters |

## 4. Essential CLI Flags & Telemetry Export

- **k6 with Prometheus Remote Write & JSON Summary**:
  `K6_PROMETHEUS_RW_SERVER_URL=http://prom:9090/api/v1/write k6 run --out experimental-prometheus-rw --summary-export=results/summary.json scripts/checkout-load.js`
- **Locust Headless Distributed Run**:
  `locust -f locustfile.py --headless --master --expect-workers=4 --run-time=15m --csv=results/run`
- **Artillery Arrival-Rate Phase Config**:
  Declare `phases: [{ duration: 120, arrivalRate: 50, name: warmup }, { duration: 600, arrivalRate: 300, name: steady }]` alongside `ensure: { p95: 250, p99: 500, maxErrorRate: 0.2 }` so Artillery exits non-zero on SLO breaches.
- **Percentile Aggregation Rule**: Never compute `avg(p99_worker_1, p99_worker_2)`. Merge raw HdrHistogram / Prometheus native histogram buckets (`histogram_quantile(0.99, sum by (le) (rate(http_request_duration_seconds_bucket[1m])))`).

## 5. Load-Generator Host & Kernel Pre-Flight Checklist

Verify the load generator itself never throttles outbound traffic above `500 req/s`:

| Subsystem | Verification Command | Required Floor | Symptom When Undersized |
| --- | --- | --- | --- |
| **File Descriptors** | `ulimit -n` | `>= 65535` | `dial tcp: socket: too many open files` |
| **Ephemeral TCP Ports** | `sysctl net.ipv4.ip_local_port_range` | `10240 65535` | `EADDRNOTAVAIL` on short-lived connections |
| **TIME_WAIT Reuse** | `sysctl net.ipv4.tcp_tw_reuse` | `1` (client host only) | Outbound socket exhaustion after `2–3 min` |
| **Generator CPU / Mem** | `mpstat 1` / `k6` `vus_max` | `<= 70%` CPU, `0%` swap | Rising `dropped_iterations` and fake client latency |
| **HTTP Keep-Alive Pool** | k6 default `noConnectionReuse: false` | Enabled unless testing TLS handshake floods | Artificial `15–40 ms` TLS/TCP overhead per request |

## 6. SLO Gate & Post-Run Sign-Off Template

Record these six mandatory facts in every performance report:
1. **Build & Topology Fingerprint**: Git SHA, container image digest, replica count, CPU/RAM requests & limits, DB instance class, and PgBouncer pool settings.
2. **Dataset Cardinality**: Exact row counts in primary tables (`orders`, `catalog_items`, `users`) and skew distribution used by feeders.
3. **Offered vs Achieved Throughput**: Target `req/s`, achieved `req/s`, and `dropped_iterations` percentage.
4. **Per-Endpoint Latency Matrix**: Steady-state `p50`, `p95`, `p99`, `max`, and non-2xx breakdown per route.
5. **Saturation Knee**: Exact RPS where `p99` exceeds `2x` steady baseline or error rate crosses `0.5%`, plus the first saturated subsystem.
6. **Verified Follow-Up Ticket**: Link to concrete SQL index, pool config, cache key, or code diff required before production launch.
