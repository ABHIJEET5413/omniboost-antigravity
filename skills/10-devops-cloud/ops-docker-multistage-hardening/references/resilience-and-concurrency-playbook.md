# Resilience, Backoff/Jitter, Circuit Breakers & Concurrency Playbook

## 1. Exponential Backoff With Full Jitter

Fixed-interval retries synchronize failed clients into synchronized traffic spikes that keep recovering services down. Always apply **Full Jitter**:

```text
capMs   = 15_000
baseMs  = 250
expMs   = min(capMs, baseMs * (2 ** attempt))
sleepMs = randomUniform(0, expMs)
```

### Retry Eligibility Matrix
| Status / Error | Retry? | Notes |
| --- | --- | --- |
| `400`, `401`, `403`, `404`, `422` | **NO** | Client/contract defect; retrying wastes quota |
| `408`, `429`, `502`, `503`, `504` | **YES** (if idempotent) | Honor `Retry-After` header when present and bounded |
| `ECONNRESET`, `ETIMEDOUT`, DNS transient | **YES** (if idempotent) | Require `Idempotency-Key` for mutating POST calls |
| Non-idempotent POST without key | **NO** | Risk of duplicate payments/records; add idempotency key first |

## 2. Circuit Breaker State Machine

Wrap flaky external APIs so failing fast protects local connection pools and worker threads:
- **CLOSED (Normal)**: Track rolling window failure rate or consecutive failures (e.g., `>= 5` consecutive timeouts/5xx).
- **OPEN (Fail Fast)**: Immediately reject calls with `CircuitOpenError` for `cooldownMs` (e.g., `30 s`) without hitting the network.
- **HALF-OPEN (Probe)**: Allow 1–2 probe calls after cooldown. If probes succeed, reset to **CLOSED**; if a probe fails, return to **OPEN** immediately.

## 3. Caching & Stampede Prevention

- **Cache-Aside Safety**: Always set an explicit TTL (`EX` in Redis) plus ±10% TTL jitter so thousands of keys never expire simultaneously (thundering herd).
- **Single-Flight Coalescing**: Deduplicate concurrent cache misses for the same hot key in-flight so 500 simultaneous requests trigger 1 DB query instead of 500.
- **Fail-Open vs. Fail-Closed**: Decide explicitly whether a Redis outage degrades gracefully to DB (bounded by rate limits) or fails closed (e.g., auth token revocation list).

## 4. Concurrency, Deadlock Prevention & Graceful Shutdown

- **Consistent Lock Ordering**: Whenever a transaction or worker must lock multiple entities (e.g., transferring funds between `accountA` and `accountB`), always sort lock IDs lexicographically (`[id1, id2].sort()`) before calling `SELECT ... FOR UPDATE`. Circular wait becomes mathematically impossible.
- **Bounded Worker Pool**: Cap in-flight async tasks (`concurrency = 8..32`) and bound in-memory queues so slow consumers apply backpressure rather than triggering OOM kills.
- **4-Phase Graceful Shutdown Sequence**:
  1. On `SIGTERM` / `SIGINT`, set `isDraining = true` immediately so `/readyz` returns `503` (load balancer stops sending new traffic).
  2. Stop polling new queue jobs and call `server.close()`.
  3. Await all active in-flight handlers/jobs up to a hard drain timeout (e.g., `20 s`).
  4. Close DB pools, Redis clients, and flush OTel spans/logs before exiting `0`.
