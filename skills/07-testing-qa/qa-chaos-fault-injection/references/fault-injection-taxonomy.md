# Chaos & Fault Injection Taxonomy and Resilience Assertions

## 1. Injection Layer Selection Matrix

| Layer | Primary Tooling | Fault Modes Supported | CI Speed | Target Verification |
| --- | --- | --- | --- | --- |
| **HTTP / Browser & Node** | MSW (`msw/node`), WireMock, Nock | `500`/`502`/`503`/`504` bursts, `429` + `Retry-After`, truncated JSON, slow headers | `< 2s` | Client retry backoff, UI degraded banners, error boundaries, idempotency headers |
| **TCP / L4 Network Proxy** | Shopify Toxiproxy (`toxiproxy-server` + REST API :8474) | `latency` + `jitter`, `bandwidth`, `slow_close`, `timeout` (blackhole), `reset_peer`, `limit_data` | `2s–15s` | Socket timeouts, connection pool exhaustion, circuit breakers, DB/Redis reconnects |
| **Kubernetes / Infra** | Chaos Mesh, LitmusChaos, `kubectl delete pod --grace-period=0` | Pod kill, container OOM, DNS `NXDOMAIN`, `tc netem` packet loss, ephemeral disk fill (`fallocate`) | `30s–180s` | `PodDisruptionBudget`, readiness probes, graceful SIGTERM drain, primary DB failover |

## 2. Toxiproxy Toxic Reference (`POST /proxies/{name}/toxics`)

| Toxic Type | Direction | Key Attributes | Resilience Mechanism Verified |
| --- | --- | --- | --- |
| `latency` | `downstream` / `upstream` | `latency: 1500, jitter: 400` | Per-request timeout ceiling (`<= 1000ms`), thread/worker pool bulkhead isolation |
| `reset_peer` | `downstream` | `timeout: 50` (ms before TCP RST) | Safe connection pool eviction, non-idempotent write guard, half-open TCP recovery |
| `timeout` | `downstream` | `timeout: 0` (silent drop/blackhole) | Absence of infinite socket hang (`keepalive` / `AbortSignal.timeout`) |
| `limit_data` | `downstream` | `bytes: 64` (closes mid-body) | Stream/JSON truncation handling without crashing worker process |
| `bandwidth` | `downstream` | `rate: 8` (KB/s) | Streaming backpressure, payload timeout vs. header-only timeout bugs |
| `slicer` | `downstream` | `average_size: 32, delay: 10000` (us) | Chunked HTTP/gRPC frame reassembly under severe packet fragmentation |

## 3. Resilience Assertion Matrix (Mandatory Checks per Drill)

| Control Under Test | Fault Trigger | Pass Criterion | Failure Anti-Pattern Caught |
| --- | --- | --- | --- |
| **Timeout Budget** | `timeout` blackhole (`0ms` drop) | Caller aborts within `configured_timeout + 150ms` | Unbounded HTTP/DB clients pinning all worker threads |
| **Retry + Jitter** | 2 transient `503`s then `200` | Succeeds on attempt 3; inter-attempt delays non-identical & bounded | Synchronized retry thundering herd or infinite retry loop |
| **Circuit Breaker** | 5+ consecutive `503` / TCP resets | Breaker opens on failure #5; calls #6..#20 fail-fast in `<= 20ms` with `0` upstream hits | Cascading latency collapse across upstream callers |
| **Half-Open Recovery** | Clear toxic + wait cooldown | First probe succeeds (`200`), breaker closes, subsequent traffic `100%` healthy | Sticky open circuit requiring manual pod restart |
| **Graceful Degradation** | Pricing/recommendation service dead | Checkout falls back to cached catalog or disabled widget (`200` degraded flag) | Non-critical dependency taking down primary revenue path |
| **Idempotency Under Reset** | TCP `reset_peer` after upstream commit | Retry carries identical `Idempotency-Key`; ledger contains exactly `1` charge | Double-billing customer on ambiguous network timeout |

## 4. Safe Kubernetes Pod-Kill & Network-Partition Manifest Pattern

Every Kubernetes Chaos Mesh experiment MUST enforce namespace isolation, narrow label selectors, and a hard `duration`:

```yaml
apiVersion: chaos-mesh.org/v1alpha1
kind: PodChaos
metadata:
  name: payments-worker-single-kill
  namespace: staging-payments
spec:
  action: pod-kill
  mode: one
  selector:
    namespaces: ["staging-payments"]
    labelSelectors:
      app: payments-worker
      chaos-eligible: "true"
  gracePeriod: 0
  duration: "45s"
```

## 5. Blast-Radius Safety Checklist

1. **Pre-Flight Health Check**: Confirm `100%` of target replicas are `Ready` and baseline error rate is `< 0.1%` before starting.
2. **Scoped Selector**: Restrict targets to `mode: one` or `fixed-percent: "25"`—never `all` on stateful databases without an active failover replica.
3. **Automated Abort Condition**: Halt immediately if error rate on an *untargeted* neighbor service exceeds `1%` for `15s` or if synthetic probe cannot complete rollback.
4. **Post-Drill Cleanliness**: Verify `GET /proxies/{name}/toxics` returns `[]`, chaos CRDs are deleted, and disk/memory metrics return to pre-drill baseline.
