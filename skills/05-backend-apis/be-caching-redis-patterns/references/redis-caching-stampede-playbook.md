# Redis Caching Topologies, Eviction & Stampede Defense Playbook

## 1. Cache Strategy Selection Matrix

| Pattern | Read Flow | Write Flow | Staleness Window | Best Fit | Avoid When |
| --- | --- | --- | --- | --- | --- |
| **Cache-Aside (Lazy)** | Read Redis -> miss -> load DB -> `SET EX` | Commit DB -> `DEL` key (or bump version) | Milliseconds (race window) up to TTL | General SaaS entities, profiles, feature flags | Hot keys with expensive `> 200ms` queries lacking single-flight |
| **Write-Through** | Read Redis -> miss -> load DB -> `SET EX` | Commit DB -> `SET EX` updated value | Near-zero for single-writer keys | Config registries, pricing catalogs, session docs | High write-to-read ratio (`> 1:2`) wasting Redis RAM |
| **Stale-While-Revalidate (SWR)** | Serve stale payload if `now < hardTTL`, trigger async refresh when `now > softTTL` | Same as Cache-Aside | Bounded by `hardTTL - softTTL` | Dashboards, leaderboards, external API proxies | Strict financial/inventory balances |
| **Negative Caching** | Return typed `null` on sentinel hit | `DEL` sentinel immediately on entity creation | Short (`15s–60s`) | Public lookup slugs, user-supplied IDs prone to 404 probes | Missing keys that become valid immediately without invalidation hook |

## 2. Redis `maxmemory-policy` Selection Guide

| Policy | Behavior at `maxmemory` | Safe For | Unsafe For |
| --- | --- | --- | --- |
| `allkeys-lru` | Evicts least recently used keys across entire keyspace | General-purpose read caches | Queues, distributed locks, authoritative sessions |
| `allkeys-lfu` | Evicts least frequently used keys (Morris counter + decay) | Highly skewed Zipf traffic (1% of keys = 80% reads) | Short bursty workflows where brand-new keys must survive |
| `volatile-lru` | Evicts LRU only among keys with an explicit TTL | Mixed cache + pinned non-expiring config keys | Pure caches where forgotten TTL causes OOM errors |
| `noeviction` | Returns `OOM command not allowed` on writes | BullMQ/Sidekiq queues, rate-limit leases, locks | Ephemeral read caches (causes cascading 500s when full) |

Verify cluster configuration with `redis-cli`:
```bash
redis-cli CONFIG GET maxmemory maxmemory-policy lfu-log-factor lfu-decay-time
redis-cli --bigkeys --i 0.05   # throttled scan safe for staging/low-traffic windows
redis-cli INFO stats | grep -E 'keyspace_hits|keyspace_misses|evicted_keys'
```
Target hit ratio `keyspace_hits / (keyspace_hits + keyspace_misses) >= 0.85` for read-heavy caches; sustained `evicted_keys/sec > 0` paired with rising origin DB CPU indicates under-provisioned RAM or oversized payloads.

## 3. Stampede Mitigation Algorithms

### A. TTL Jitter Formula
Prevent synchronized expiry waves by randomizing TTLs within `+/- jitterRatio` (default `0.15`):
```text
effectiveTtlSec = max(1, round(baseTtlSec * (1 - jitterRatio + 2 * jitterRatio * rand())))
```

### B. Single-Flight Coalescing (In-Process + Distributed Lease)
1. **Tier 1 (In-Process)**: Maintain `Map<string, Promise<T>>` keyed by cache key. Concurrent misses on the same Node/Go/Python process attach to the same Promise and pay `1` DB round-trip.
2. **Tier 2 (Cross-Pod Lease)**: Before querying an expensive origin (`> 50ms`), attempt `SET lock:<key> <uuid> NX PX 5000`.
   - Winner computes value, writes `SET <key> <payload> EX <jitteredTtl>`, and releases lock atomically via Lua compare-and-delete:
     ```lua
     if redis.call("GET", KEYS[1]) == ARGV[1] then
       return redis.call("DEL", KEYS[1])
     else
       return 0
     end
     ```
   - Losers sleep `25ms–75ms` with jitter and retry `GET <key>` (up to `3` attempts) before falling back to origin.

### C. Probabilistic Early Recomputation (XFetch — Vattani et al.)
Store `{ value, deltaMs, expiryMs }` and recompute proactively before expiry when:
```text
nowMs - deltaMs * beta * ln(rand()) >= expiryMs
```
Where `deltaMs` is the last origin compute latency, `beta = 1.0` (tune `> 1.0` for earlier refresh), and `rand() in (0, 1)`. High-traffic keys refresh smoothly before TTL hits zero with zero lock contention.

## 4. Key Naming, Cluster Hash Tags & Safe Invalidation

- **Canonical Key Format**: `<env>:<svc>:v<schema>:t:<tenant_id>:<entity>:<key_id>`
- **Redis Cluster Multi-Key Safety**: `MGET`, `MSET`, and Lua scripts require all keys to hash to the same slot (`CRC16(key) mod 16384`). Wrap the partition unit in curly braces (e.g., `prod:catalog:v2:{t:42}:product:99`) so tenant-scoped pipelines stay single-slot without creating a single global hot shard.
- **Invalidation Race Ordering**:
  1. Execute DB `UPDATE` and `COMMIT`.
  2. Delete Redis key (`DEL <key>`).
  3. For critical read-after-write views under heavy read concurrency, schedule a delayed double-delete (`DEL` again after `200ms`) or switch to a monotonic entity version token (`entity_version` stored in a compact hash).

## 5. Production Observability & Fail-Open Thresholds

| Metric | Healthy Target | Alert Threshold | Automated Action |
| --- | --- | --- | --- |
| Cache Hit Ratio | `>= 85%` | `< 65%` for `10m` | Audit key cardinality & TTL churn |
| Redis Command p99 | `< 5ms` | `> 25ms` for `2m` | Inspect slowlog (`SLOWLOG GET 25`) for big keys |
| Evicted Keys / sec | `0` (steady) | `> 100/s` sustained | Trim payload bloat or scale shard memory |
| Circuit Breaker Open Rate | `0%` | `> 1%` of requests | Fail open to origin + enable origin concurrency shedder |
