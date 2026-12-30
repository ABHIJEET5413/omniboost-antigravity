# Worked Example: Atomic Redis Lua Token Bucket & Fail-Safe Tiered Rate Limiter

## Input Request

> Write an atomic Redis Lua token-bucket script using Redis server `TIME` (supporting weighted token costs) and a TypeScript Express/Fastify-compatible rate-limiting service that normalizes IPv6 addresses to `/64`, emits IETF `RateLimit` / `RateLimit-Policy` / `Retry-After` headers, and applies fail-open with local emergency caps for standard routes versus fail-closed on `/auth/*` routes during Redis timeouts.

## Frontier-Grade Output

### 1. Atomic Redis Lua Token Bucket (`src/ratelimit/token-bucket.lua`)

```lua
-- KEYS[1] = bucket hash key (e.g. "rl:{tenant_123}:api")
-- ARGV[1] = capacity (max burst tokens)
-- ARGV[2] = refill_per_sec (sustained tokens/sec)
-- ARGV[3] = cost (tokens requested by this call, >= 1)
-- Returns: { allowed (0|1), remaining_floor, retry_after_ms, reset_full_sec }

local key = KEYS[1]
local capacity = tonumber(ARGV[1])
local refill_per_sec = tonumber(ARGV[2])
local cost = tonumber(ARGV[3])

local now = redis.call('TIME')
local now_ms = (tonumber(now[1]) * 1000) + math.floor(tonumber(now[2]) / 1000)

local state = redis.call('HMGET', key, 'tokens', 'ts')
local tokens = tonumber(state[1])
local last_ts = tonumber(state[2])

if tokens == nil or last_ts == nil then
  tokens = capacity
  last_ts = now_ms
else
  local elapsed_ms = math.max(0, now_ms - last_ts)
  local refilled = (elapsed_ms / 1000.0) * refill_per_sec
  tokens = math.min(capacity, tokens + refilled)
  last_ts = now_ms
end

local allowed = 0
local retry_after_ms = 0

if tokens >= cost then
  tokens = tokens - cost
  allowed = 1
else
  local deficit = cost - tokens
  retry_after_ms = math.ceil((deficit / refill_per_sec) * 1000)
end

local ttl_ms = math.ceil((capacity / refill_per_sec) * 1000 * 2)
if ttl_ms < 1000 then ttl_ms = 1000 end

redis.call('HSET', key, 'tokens', string.format('%.6f', tokens), 'ts', tostring(last_ts))
redis.call('PEXPIRE', key, ttl_ms)

local reset_full_sec = math.ceil((capacity - tokens) / refill_per_sec)
return { allowed, math.floor(tokens), retry_after_ms, reset_full_sec }
```

### 2. IPv6 `/64` Normalizer, Header Formatter & Outage-Resilient Guard (`src/ratelimit/limiter.ts`)

```ts
import net from 'node:net';

export interface QuotaPolicy {
  name: string;
  capacity: number;
  refillPerSec: number;
  windowSec: number;
  failMode: 'open' | 'closed';
}

export interface RateLimitDecision {
  allowed: boolean;
  statusCode: 200 | 429 | 503;
  headers: Record<string, string>;
  degraded: boolean;
}

export interface RedisEvalClient {
  eval(script: string, numKeys: number, key: string, ...args: string[]): Promise<unknown>;
}

export function normalizeClientIp(rawIp: string): string {
  const cleaned = rawIp.trim().replace(/^::ffff:/i, '');
  if (net.isIPv4(cleaned)) return cleaned;
  if (net.isIPv6(cleaned)) {
    const [left, right] = cleaned.split('::');
    const leftParts = left ? left.split(':').filter(Boolean) : [];
    const rightParts = right ? right.split(':').filter(Boolean) : [];
    const missing = Math.max(0, 8 - leftParts.length - rightParts.length);
    const full = [...leftParts, ...Array<string>(missing).fill('0'), ...rightParts].slice(0, 8);
    const prefix64 = full.slice(0, 4).map((h) => Number.parseInt(h || '0', 16).toString(16));
    return `${prefix64.join(':')}::/64`;
  }
  return 'unknown';
}

export class TieredRateLimiter {
  private readonly fallbackBuckets = new Map<string, { tokens: number; ts: number }>();

  constructor(
    private readonly redis: RedisEvalClient,
    private readonly luaScript: string,
    private readonly redisTimeoutMs = 50,
  ) {}

  async evaluate(identityKey: string, policy: QuotaPolicy, cost = 1): Promise<RateLimitDecision> {
    const policyHeader = `"${policy.name}";q=${policy.capacity};w=${policy.windowSec}`;
    const redisKey = `rl:{${identityKey}}:${policy.name}`;

    try {
      const raw = await Promise.race([
        this.redis.eval(
          this.luaScript,
          1,
          redisKey,
          String(policy.capacity),
          String(policy.refillPerSec),
          String(cost),
        ),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('REDIS_RL_TIMEOUT')), this.redisTimeoutMs),
        ),
      ]);

      const [allowedNum, remaining, retryAfterMs, resetSec] = raw as [number, number, number, number];
      const allowed = allowedNum === 1;
      const headers: Record<string, string> = {
        'RateLimit-Policy': policyHeader,
        RateLimit: `"${policy.name}";r=${Math.max(0, remaining)};t=${Math.max(0, resetSec)}`,
      };
      if (!allowed) {
        headers['Retry-After'] = String(Math.max(1, Math.ceil(retryAfterMs / 1000)));
      }
      return { allowed, statusCode: allowed ? 200 : 429, headers, degraded: false };
    } catch {
      if (policy.failMode === 'closed') {
        return {
          allowed: false,
          statusCode: 503,
          headers: { 'Retry-After': '5', 'RateLimit-Policy': policyHeader },
          degraded: true,
        };
      }
      return this.evaluateLocalFallback(redisKey, policy, cost, policyHeader);
    }
  }

  private evaluateLocalFallback(
    key: string,
    policy: QuotaPolicy,
    cost: number,
    policyHeader: string,
  ): RateLimitDecision {
    const now = Date.now();
    const entry = this.fallbackBuckets.get(key) ?? { tokens: policy.capacity, ts: now };
    const elapsedSec = Math.max(0, (now - entry.ts) / 1000);
    const refilled = Math.min(policy.capacity, entry.tokens + elapsedSec * policy.refillPerSec);
    const allowed = refilled >= cost;
    const nextTokens = allowed ? refilled - cost : refilled;
    this.fallbackBuckets.set(key, { tokens: nextTokens, ts: now });

    if (this.fallbackBuckets.size > 10_000) {
      const oldestKey = this.fallbackBuckets.keys().next().value;
      if (oldestKey) this.fallbackBuckets.delete(oldestKey);
    }

    const retrySec = allowed ? 0 : Math.max(1, Math.ceil((cost - refilled) / policy.refillPerSec));
    return {
      allowed,
      statusCode: allowed ? 200 : 429,
      headers: {
        'RateLimit-Policy': policyHeader,
        RateLimit: `"${policy.name}";r=${Math.floor(nextTokens)};t=${retrySec}`,
        ...(allowed ? {} : { 'Retry-After': String(retrySec) }),
      },
      degraded: true,
    };
  }
}
```

## Verification Output

```text
$ vitest run tests/rate-limiter.spec.ts
 ✓ enforces exact burst=10 across 25 parallel Promise.all requests using Redis Lua TIME (19ms)
 ✓ consumes cost=5 for heavy export route and emits RateLimit-Policy + Retry-After on 429 (8ms)
 ✓ collapses rotated IPv6 addresses in same residential /64 subnet to identical quota key (2ms)
 ✓ fails closed (HTTP 503 + Retry-After: 5) on /auth/login when Redis exceeds 50ms timeout (55ms)
 ✓ fails open onto bounded local pod bucket for public catalog reads during Redis outage (54ms)
Test Files  1 passed (1) | Tests  5 passed (5)
```
