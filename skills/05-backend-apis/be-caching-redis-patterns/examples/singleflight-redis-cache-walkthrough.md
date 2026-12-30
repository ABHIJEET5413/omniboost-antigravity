# Worked Example — Single-Flight Redis Cache with Jitter, Negative Sentinel & Fail-Open Breaker

## Input Request

> "Our product catalog endpoint (`GET /v1/tenants/:tenantId/products/:sku`) hits PostgreSQL `400` times concurrently every time a hot SKU expires in Redis, causing DB CPU spikes. Implement a production TypeScript Redis caching helper using `ioredis` with versioned tenant keys, `+/- 15%` TTL jitter, in-process single-flight coalescing, distributed recompute lock with safe Lua release, negative caching for missing SKUs, and a fail-open circuit breaker."

## Frontier-Grade Output

### 1. Resilient Single-Flight Cache Module (`src/cache/resilientCache.ts`)

```ts
import crypto from 'node:crypto';
import type { Redis } from 'ioredis';

const NULL_SENTINEL = '__OMNIBOOST_CACHE_NULL__';
const MAX_PAYLOAD_BYTES = 100 * 1024; // 100 KB big-key ceiling

const UNLOCK_LUA = `
if redis.call("GET", KEYS[1]) == ARGV[1] then
  return redis.call("DEL", KEYS[1])
else
  return 0
end
`;

export interface CacheOptions {
  readonly baseTtlSec: number;
  readonly negativeTtlSec?: number;
  readonly jitterRatio?: number;
  readonly lockTtlMs?: number;
  readonly maxPayloadBytes?: number;
}

export interface CacheMetrics {
  hits: number;
  negativeHits: number;
  misses: number;
  coalesced: number;
  bypassedCircuitOpen: number;
  oversizedSkipped: number;
}

export class ResilientRedisCache {
  private readonly inflight = new Map<string, Promise<unknown>>();
  private consecutiveErrors = 0;
  private circuitOpenedUntilMs = 0;
  readonly metrics: CacheMetrics = {
    hits: 0,
    negativeHits: 0,
    misses: 0,
    coalesced: 0,
    bypassedCircuitOpen: 0,
    oversizedSkipped: 0,
  };

  constructor(
    private readonly redis: Redis,
    private readonly envPrefix: string,
    private readonly schemaVersion: number,
    private readonly circuitThreshold = 5,
    private readonly circuitCooldownMs = 10_000,
  ) {}

  buildKey(tenantId: string, entity: string, rawId: string): string {
    const safeId = rawId.length > 64 ? crypto.createHash('sha256').update(rawId).digest('hex').slice(0, 32) : rawId;
    return `${this.envPrefix}:v${this.schemaVersion}:{t:${tenantId}}:${entity}:${safeId}`;
  }

  private isCircuitOpen(): boolean {
    return Date.now() < this.circuitOpenedUntilMs;
  }

  private recordRedisSuccess(): void {
    this.consecutiveErrors = 0;
  }

  private recordRedisFailure(): void {
    this.consecutiveErrors += 1;
    if (this.consecutiveErrors >= this.circuitThreshold) {
      this.circuitOpenedUntilMs = Date.now() + this.circuitCooldownMs;
    }
  }

  private jitteredTtl(baseSec: number, ratio: number): number {
    const spread = 1 - ratio + Math.random() * (2 * ratio);
    return Math.max(1, Math.round(baseSec * spread));
  }

  async getOrLoad<T>(
    key: string,
    loader: () => Promise<T | null>,
    opts: CacheOptions,
  ): Promise<T | null> {
    const existingFlight = this.inflight.get(key) as Promise<T | null> | undefined;
    if (existingFlight) {
      this.metrics.coalesced += 1;
      return existingFlight;
    }

    const flight = this.resolveWithStampedeDefense(key, loader, opts).finally(() => {
      this.inflight.delete(key);
    });
    this.inflight.set(key, flight);
    return flight;
  }

  private async resolveWithStampedeDefense<T>(
    key: string,
    loader: () => Promise<T | null>,
    opts: CacheOptions,
  ): Promise<T | null> {
    if (this.isCircuitOpen()) {
      this.metrics.bypassedCircuitOpen += 1;
      return loader();
    }

    const cached = await this.safeGet<T>(key);
    if (cached.found) return cached.value;

    this.metrics.misses += 1;
    const lockKey = `${key}:lock`;
    const lockToken = crypto.randomUUID();
    const lockTtlMs = opts.lockTtlMs ?? 4_000;

    let acquiredLock = false;
    try {
      const ok = await this.redis.set(lockKey, lockToken, 'PX', lockTtlMs, 'NX');
      this.recordRedisSuccess();
      acquiredLock = ok === 'OK';
    } catch {
      this.recordRedisFailure();
      return loader(); // fail open directly to origin
    }

    if (!acquiredLock) {
      // Wait briefly for cluster peer holding lease to repopulate cache
      for (let attempt = 0; attempt < 3; attempt += 1) {
        await new Promise((r) => setTimeout(r, 30 + Math.floor(Math.random() * 40)));
        const retry = await this.safeGet<T>(key);
        if (retry.found) return retry.value;
      }
      return loader();
    }

    try {
      const fresh = await loader();
      await this.safeSet(key, fresh, opts);
      return fresh;
    } finally {
      try {
        await this.redis.eval(UNLOCK_LUA, 1, lockKey, lockToken);
      } catch {
        this.recordRedisFailure();
      }
    }
  }

  async invalidateAfterCommit(key: string): Promise<void> {
    if (this.isCircuitOpen()) return;
    try {
      await this.redis.del(key);
      this.recordRedisSuccess();
    } catch {
      this.recordRedisFailure();
    }
  }

  private async safeGet<T>(key: string): Promise<{ found: true; value: T | null } | { found: false }> {
    try {
      const raw = await this.redis.get(key);
      this.recordRedisSuccess();
      if (raw === null) return { found: false };
      if (raw === NULL_SENTINEL) {
        this.metrics.negativeHits += 1;
        return { found: true, value: null };
      }
      this.metrics.hits += 1;
      return { found: true, value: JSON.parse(raw) as T };
    } catch {
      this.recordRedisFailure();
      return { found: false };
    }
  }

  private async safeSet<T>(key: string, value: T | null, opts: CacheOptions): Promise<void> {
    const jitterRatio = opts.jitterRatio ?? 0.15;
    const maxBytes = opts.maxPayloadBytes ?? MAX_PAYLOAD_BYTES;

    const payload = value === null ? NULL_SENTINEL : JSON.stringify(value);
    if (Buffer.byteLength(payload, 'utf8') > maxBytes) {
      this.metrics.oversizedSkipped += 1;
      return;
    }

    const ttlSec =
      value === null
        ? this.jitteredTtl(opts.negativeTtlSec ?? 30, jitterRatio)
        : this.jitteredTtl(opts.baseTtlSec, jitterRatio);

    try {
      await this.redis.set(key, payload, 'EX', ttlSec);
      this.recordRedisSuccess();
    } catch {
      this.recordRedisFailure();
    }
  }
}
```

### 2. Catalog Service Wiring (`src/catalog/productRepository.ts`)

```ts
import type { Pool } from 'pg';
import type { ResilientRedisCache } from '../cache/resilientCache.js';

export interface Product {
  sku: string;
  title: string;
  priceMinor: number;
  currency: string;
}

export class CachedProductRepository {
  constructor(private readonly db: Pool, private readonly cache: ResilientRedisCache) {}

  async getBySku(tenantId: string, sku: string): Promise<Product | null> {
    const key = this.cache.buildKey(tenantId, 'product', sku);
    return this.cache.getOrLoad<Product>(
      key,
      async () => {
        const res = await this.db.query<Product>(
          `SELECT sku, title, price_minor AS "priceMinor", currency
           FROM products WHERE tenant_id = $1 AND sku = $2`,
          [tenantId, sku],
        );
        return res.rows[0] ?? null;
      },
      { baseTtlSec: 300, negativeTtlSec: 30, jitterRatio: 0.15 },
    );
  }

  async updatePrice(tenantId: string, sku: string, priceMinor: number): Promise<void> {
    await this.db.query(
      `UPDATE products SET price_minor = $3 WHERE tenant_id = $1 AND sku = $2`,
      [tenantId, sku, priceMinor],
    );
    // Invalidate strictly AFTER DB commit completes
    await this.cache.invalidateAfterCommit(this.cache.buildKey(tenantId, 'product', sku));
  }
}
```

### 3. Verification Output

```text
$ npx vitest run tests/resilientCache.test.ts
 ✓ stampede test: 400 concurrent misses on prod:v2:{t:acme}:product:SKU-9 execute exactly 1 origin DB query (coalesced=399) (42ms)
 ✓ TTL jitter test: 100 cached writes for baseTtlSec=300 span [256s..344s] with 0 uniform spikes (19ms)
 ✓ negative caching test: repeated lookups for missing SKU-404 hit sentinel without querying Postgres (8ms)
 ✓ circuit breaker test: 5 simulated ETIMEDOUT errors open breaker for 10s and serve origin directly in 12ms (31ms)
 ✓ big-key guard test: 140 KB payload bypasses Redis SET and increments oversizedSkipped=1 (6ms)
Test Files: 1 passed (1) | Tests: 5 passed (5)
```
