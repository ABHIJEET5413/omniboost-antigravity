---
name: be-rate-limiting-abuse
category: 05-backend-apis
tags: [rate-limiting, redis-lua, token-bucket, sliding-window, abuse-mitigation]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Implements atomic distributed API rate limiting and abuse throttling with Redis Lua token-bucket
  and sliding-window scripts, per-tenant and per-IP tiered quotas, IETF RateLimit and Retry-After
  headers, explicit fail-open vs fail-closed resilience, and credential-stuffing defenses. Use when
  writing Redis Lua rate-limiters, configuring per-tenant or per-IP quota tiers, emitting RFC
  RateLimit-* and Retry-After headers on 429 responses, defining limiter outage policies, or
  mitigating login brute-force and bot abuse. Do not use when designing general Redis data caching
  or cache invalidation (use be-caching-redis-patterns), enforcing RBAC/ABAC route ownership
  (use be-auth-rbac-abac), tuning async worker queue concurrency (use be-background-jobs-queues),
  isolating multi-tenant database rows (use be-multi-tenancy-isolation), or designing OpenAPI 3.1
  REST schemas (use be-rest-openapi-contracts).
---

# API Rate Limiting & Abuse Mitigation Engineering

Protect backend compute, database pools, and authentication endpoints from noisy neighbors, burst storms, and credential-stuffing bots with atomic distributed quota accounting.

## Pre-Flight Inspection Gate

Audit proxy topology and Redis behavior before writing throttling middleware:

1. **Verify Trusted Proxy Chain**: Inspect ALB/Cloudflare/NGINX hop count (`trust proxy` depth) so client IP extraction reads the exact right-most untrusted `X-Forwarded-For` entry—never trusting spoofable `X-Forwarded-For[0]` or `X-Real-IP` headers directly.
2. **Confirm Redis Latency & Cluster Topology**: Check whether Redis is standalone, Sentinel, or Cluster (requiring hash-tag keys `rl:{tenantId}:route` for multi-key Lua scripts) and verify `commandTimeout <= 50ms`.
3. **Classify Endpoint Sensitivity**: Separate **fail-open** public read/business routes from **fail-closed** high-risk routes (`/auth/login`, `/auth/otp`, `/password-reset`, `/billing/checkout`) before choosing Redis outage behavior.
4. **Inventory Subscription Tiers & Cost Weights**: Document quota tiers (e.g., Free `60 rpm`, Pro `600 rpm`, Enterprise `6,000 rpm`) and expensive endpoint weights (e.g., export/search = `10` tokens vs standard read = `1` token).

## Deterministic Execution Protocol

Follow this exact enforcement architecture (algorithm tradeoffs, Lua script specs, and header grammars are in [references/redis-lua-ratelimit-headers-guide.md](references/redis-lua-ratelimit-headers-guide.md)):

1. **Execute Atomic State Transitions in Redis Lua (`EVALSHA`)**:
   - Perform read-refill-decrement-TTL in **one single Redis Lua script** using server time (`redis.call('TIME')`) so multi-pod concurrency never suffers check-then-act race conditions or host clock skew.
   - Always set a bounded `PEXPIRE` on every rate-limit key so idle tenant buckets auto-reclaim memory cleanly.
2. **Select Algorithm by Traffic Shape**:
   - Use **Token Bucket** for standard API tiers allowing controlled short bursts (`capacity = burst`, `refillRate = sustained/sec`) with `O(1)` memory per identity (2 fields in one Redis Hash).
   - Use **Sliding Window Counter** (weighted previous + current window buckets) for strict billing/minute quotas without the boundary-burst double-dip of fixed windows and with `O(1)` memory (avoiding `ZSET` per-request logs at > 1,000 RPS per key).
3. **Layer Multi-Dimensional Quotas**:
   - Compose independent limiters in order: (a) edge/IP coarse shield (`100 req / 10s` per `/24` or `/64` IPv6 prefix to protect NAT offices while stopping single-host floods), (b) per-tenant API-key tier quota, and (c) expensive-route weighted cost quota.
   - On auth endpoints, rate-limit **both** by `(ip_prefix)` AND by `(normalized_email_hash)` with progressive cooldowns, returning identical timing and status codes (`429`) to prevent account enumeration.
4. **Emit Standards-Compliant Quota Headers**:
   - Attach IETF structured headers on every evaluated response: `RateLimit-Policy: "<policy>";q=<limit>;w=<windowSec>` and `RateLimit: "<policy>";r=<remaining>;t=<resetSec>`.
   - On rejection, respond with HTTP `429 Too Many Requests`, `Content-Type: application/problem+json`, and exact `Retry-After: <ceil_seconds>` (`>= 1`).
5. **Enforce Explicit Outage Modes (Fail-Open vs Fail-Closed)**:
   - Wrap Redis calls in a strict `50ms` timeout + circuit breaker: public/standard API routes **fail-open** with an in-memory per-pod emergency token bucket (e.g., `2x` normal ceiling) and structured warning metric; authentication, OTP, and password-reset endpoints **fail-closed** (`503` or tight local IP cap `5 req/min`) so Redis outages never unlock unlimited brute-force attacks.
6. **Defend Against Distributed Credential Stuffing**:
   - Combine IP-subnet rate caps, per-account failed-attempt lockouts with exponential delay (never permanent hard lockouts that enable DoS against victim accounts), and challenge escalation (Turnstile/PoW token verification) when failure ratio spikes.

## Quantitative & Structural Guardrails

- **Limiter Overhead Budget**: Redis Lua evaluation adds `p99 <= 4ms` latency and trips the Redis circuit breaker if command latency exceeds `50ms` for `5` consecutive calls.
- **Zero Race Conditions**: 100% of distributed rate-limit counters mutate atomically via `EVALSHA` Lua scripts—zero separate `GET` + `INCR` round-trips from application code.
- **O(1) Memory Per Identity**: Production API limiters store `<= 256 bytes` per active identity key with mandatory `PEXPIRE <= 2 * windowMs`.
- **Mandatory `429` Headers**: 100% of throttled responses emit `Retry-After` (positive integer seconds), `RateLimit`, and `RateLimit-Policy`.
- **IPv6 Prefix Normalization**: IPv6 client addresses are always masked to `/64` (never `/128`) before hashing into IP rate-limit keys so attackers rotating IIDs inside a single residential `/64` block cannot bypass limits.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Trusting the first entry of `X-Forwarded-For` without stripping untrusted client-supplied headers (lets any caller bypass IP rate limits by randomizing `X-Forwarded-For` every request).
- **Strictly Forbidden**: Using non-atomic `GET key` -> `if count < limit` -> `INCR key` across app servers (permits `N` concurrent pods to blow past quotas during bursts).
- **Strictly Forbidden**: Storing raw unbounded per-request timestamps in Redis `ZSET`s for high-traffic tenants (`10,000 req/min` = massive RAM and `O(log N)` GC pressure).
- **Strictly Forbidden**: Failing open silently on `/auth/login` or `/auth/verify-otp` without a local fallback cap when Redis is unreachable.
- **Strictly Forbidden**: Permanently locking a user's account after 5 failed passwords without time-decaying backoff (hands attackers a trivial denial-of-service weapon against any known email).

## Progressive References & Worked Example

- Algorithm tradeoffs, Redis Lua script invariants, IETF `RateLimit` headers & anti-stuffing tiers: [references/redis-lua-ratelimit-headers-guide.md](references/redis-lua-ratelimit-headers-guide.md)
- Complete atomic Redis Lua Token Bucket + IPv6 `/64` normalization + fail-open/closed middleware: [examples/tiered-sliding-window-walkthrough.md](examples/tiered-sliding-window-walkthrough.md)
