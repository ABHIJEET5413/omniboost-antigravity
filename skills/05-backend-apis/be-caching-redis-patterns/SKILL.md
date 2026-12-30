---
name: be-caching-redis-patterns
category: 05-backend-apis
tags: [redis, caching, thundering-herd, single-flight]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Designs resilient Redis caching layers using cache-aside and write-through topologies, TTL jitter,
  single-flight request coalescing, versioned key namespaces, negative caching, and deliberate
  memory eviction policies.
  Use when designing Redis cache-aside or write-through layers, applying TTL jitter against
  thundering herds, adding single-flight request coalescing or probabilistic early recomputation,
  structuring versioned cache key namespaces, or tuning `maxmemory-policy` eviction (`allkeys-lru`,
  `allkeys-lfu`) and negative-result caching.
  Do not use when scaling live WebSocket or SSE room fan-out via Redis Pub/Sub (use
  be-realtime-websockets), building API rate-limiting counters or abuse defenses (use
  be-rate-limiting-abuse), running durable background job queues like BullMQ (use
  be-background-jobs-queues), caching API responses inside React Query or SWR on the browser
  (use fe-server-state-caching), or isolating tenant databases with PostgreSQL RLS
  (use be-multi-tenancy-isolation).
---

# Production Redis Caching & Stampede Defense

An unmanaged cache turns a routine key expiry or Redis failover into a cascading database outage. Production Redis layers must treat Redis as an expendable acceleration tier with bounded latency, versioned immutable key schemas, coalesced miss recovery, and explicit memory eviction policies separated from durable workloads.

## Pre-Flight Inspection Gate

Inspect the Redis topology and access patterns before adding cache wrappers:

1. **Instance Workload Separation**: Verify whether the target Redis instance also stores sessions, rate-limit counters, or BullMQ queues. Ephemeral cache (`allkeys-lru` / `allkeys-lfu`) MUST NEVER share an instance configured for `noeviction` durable queues.
2. **Memory Ceiling & Eviction Policy**: Inspect `CONFIG GET maxmemory` and `CONFIG GET maxmemory-policy`; confirm `maxmemory` is explicitly bounded (`<= 75%` of host RAM to reserve fork copy-on-write headroom) rather than `0` (unbounded OOM risk).
3. **Keyspace & Payload Profile**: Measure average serialized payload size (`MEMORY USAGE <key>`), read-to-write ratio, staleness tolerance (seconds), and whether keys contain tenant-private data requiring `t:{tenantId}` scoping.
4. **Client Timeout & Fail-Open Budget**: Inspect `ioredis` / `redis-py` `connectTimeout`, `commandTimeout`, and `maxRetriesPerRequest` settings to guarantee cache hiccups degrade to the origin database instead of hanging HTTP handlers.

## Deterministic Execution Protocol

Apply these caching mechanics systematically (consult [references/redis-caching-stampede-playbook.md](references/redis-caching-stampede-playbook.md)):

1. **Select Cache Topology by Consistency Requirement**:
   - Use **Cache-Aside (Lazy Loading)** with explicit invalidation (`DEL` after DB commit, never before) for read-heavy entities tolerating brief staleness.
   - Use **Write-Through** only when near-zero read-after-write staleness is required and writes stay bounded; never use Write-Behind without a durable WAL/queue backing store.
2. **Enforce Structured, Versioned, Bounded Key Namespacing**:
   - Format every key deterministically as `<env>:<service>:v<schemaVer>:t:<tenantId>:<entity>:<idHash>` (omit `t:<tenantId>` only for global public catalog keys).
   - Bump `v<schemaVer>` on incompatible payload struct changes instead of scanning and mass-deleting live keys during zero-downtime rollouts.
   - Set a mandatory TTL on `100%` of cache keys—never insert immortal cache entries without expiry.
3. **Eliminate Thundering Herds & Cache Penetration**:
   - Add `+/- 10%` to `20%` randomized **TTL jitter** (`ttl * (0.85 + rng() * 0.30)`) so batch-warmed keys never expire simultaneously.
   - Wrap origin loads in **in-process single-flight coalescing** (sharing one in-flight Promise/Future per key per worker) paired with a short **Redis distributed recompute lease** (`SET lock:<key> <token> NX PX 5000`) or **probabilistic early expiration (XFetch)** for hot keys (`> 100 RPS`).
   - Cache missing-entity lookups (`404`/null) using a typed sentinel value (`"__NULL__"`) with a short TTL (`15s–60s`) to stop cache-penetration floods from hammering PostgreSQL.
4. **Protect Redis Single-Threaded Event Loop**:
   - Batch multi-item reads via `MGET` / `pipeline()` (bounded to `<= 200` keys per batch); never run `KEYS *` or unbounded `SMEMBERS`/`HGETALL` on large collections in production—use cursor-based `SCAN`/`HSCAN` with `COUNT`.
   - Cap single-value payloads at `<= 100 KB` (compress with zstd/gzip only if `> 16 KB` and CPU budget permits); split hot megabyte blobs into normalized hash fields or paged keys.
5. **Fail Open with Circuit Protection**:
   - Bound every Redis read/write command to `commandTimeout <= 50ms` and trip a brief circuit breaker (`5s–15s`) after consecutive Redis errors so degraded Redis never adds `500ms+` tail latency to requests.

## Quantitative & Structural Guardrails

- **Command Latency Cap**: Redis client `commandTimeout` set to `25ms–50ms` and `connectTimeout <= 1000ms`; p99 cache round-trip `< 5ms` within the same AZ.
- **100% Key TTL Coverage**: `0` cache keys written without an explicit `EX`/`PX` TTL; base TTL jitter spread between `10%` and `20%`.
- **Single-Flight Amplification Limit**: Under `500` concurrent cache misses for one expired hot key, at most `1` origin DB query executes per application instance (or `1` cluster-wide with lease lock).
- **Big-Key Ceiling**: Maximum serialized cache entry size `<= 100 KB`; maximum `MGET`/pipeline batch size `<= 200` commands.
- **Eviction & Memory Headroom**: Ephemeral cache clusters set `maxmemory-policy allkeys-lru` (or `allkeys-lfu` for skewed Zipf hotsets) with `maxmemory <= 75%` of container RAM.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Executing `KEYS *`, `FLUSHALL`, or unbatched `HGETALL` on `> 10,000`-field hashes in production (blocks Redis's single thread for all callers).
- **Strictly Forbidden**: Sharing a single Redis instance between `allkeys-lru` caches and durable BullMQ/Celery job queues or locks (silent job eviction and split-brain locks).
- **Strictly Forbidden**: Calling `DEL key` *before* committing the database transaction (concurrent reader immediately repopulates stale pre-commit data into Redis).
- **Strictly Forbidden**: Setting uniform fixed TTLs (e.g., `EX 3600` on `10,000` warmed catalog keys) without randomized jitter.
- **Strictly Forbidden**: Allowing Redis connection errors to crash HTTP handlers instead of failing open cleanly with bounded timeout and structured warning metrics.

## Progressive References & Worked Example

- Cache topologies, eviction matrix, XFetch math & Redis Cluster slot-hash playbook: [references/redis-caching-stampede-playbook.md](references/redis-caching-stampede-playbook.md)
- Complete worked implementation (TypeScript single-flight + TTL jitter + negative caching + fail-open circuit breaker): [examples/singleflight-redis-cache-walkthrough.md](examples/singleflight-redis-cache-walkthrough.md)
