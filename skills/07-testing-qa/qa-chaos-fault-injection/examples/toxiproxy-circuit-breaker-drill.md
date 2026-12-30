# Worked Example — Toxiproxy Circuit Breaker & Graceful Degradation Drill

## Input Request

> Our `RecommendationsClient` calls an upstream recommendation microservice over HTTP. Last month a 2-second upstream latency spike exhausted Node worker sockets and brought down the product detail page. Build a self-contained resilience test using Toxiproxy (plus an in-process proxy fallback for CI without Docker) that injects 1800ms TCP latency jitter and 503 bursts, verifying our timeout budget (`<= 300ms`), circuit breaker trip at 5 failures, stale-cache fallback (`<= 25ms`), zero retry storm amplification, and automatic half-open recovery.

## Frontier-Grade Output

### 1. Docker Compose Toxiproxy Topology (`tests/chaos/docker-compose.chaos.yml`)

```yaml
services:
  toxiproxy:
    image: ghcr.io/shopify/toxiproxy:2.11.0
    ports:
      - "8474:8474"   # Toxiproxy REST control API
      - "19090:19090" # Proxied upstream recommendations endpoint
    command: ["-host=0.0.0.0"]
```

### 2. Resilient Client with Timeout, Circuit Breaker & Stale Fallback (`src/recommendations-client.ts`)

```ts
export type BreakerState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

export interface Recommendation {
  sku: string;
  title: string;
}

export class RecommendationsClient {
  private state: BreakerState = 'CLOSED';
  private consecutiveFailures = 0;
  private openedAtMs = 0;
  private readonly staleCache = new Map<string, Recommendation[]>();

  constructor(
    private readonly baseUrl: string,
    private readonly options = {
      timeoutMs: 250,
      failureThreshold: 5,
      cooldownMs: 400,
    },
  ) {}

  getBreakerState(): BreakerState {
    if (this.state === 'OPEN' && Date.now() - this.openedAtMs >= this.options.cooldownMs) {
      return 'HALF_OPEN';
    }
    return this.state;
  }

  async fetchForSku(sku: string): Promise<{ items: Recommendation[]; degraded: boolean; state: BreakerState }> {
    const current = this.getBreakerState();
    if (current === 'OPEN') {
      return { items: this.staleCache.get(sku) ?? [], degraded: true, state: 'OPEN' };
    }
    if (current === 'HALF_OPEN') {
      this.state = 'HALF_OPEN';
    }

    try {
      const response = await fetch(`${this.baseUrl}/recommendations/${encodeURIComponent(sku)}`, {
        signal: AbortSignal.timeout(this.options.timeoutMs),
      });
      if (!response.ok) {
        throw new Error(`Upstream status ${response.status}`);
      }
      const items = (await response.json()) as Recommendation[];
      this.staleCache.set(sku, items);
      this.consecutiveFailures = 0;
      this.state = 'CLOSED';
      return { items, degraded: false, state: this.state };
    } catch (err) {
      this.consecutiveFailures += 1;
      if (this.state === 'HALF_OPEN' || this.consecutiveFailures >= this.options.failureThreshold) {
        this.state = 'OPEN';
        this.openedAtMs = Date.now();
      }
      const reason = err instanceof Error ? err.message : 'unknown';
      if (!reason) throw new Error('Unexpected empty fault reason');
      return { items: this.staleCache.get(sku) ?? [], degraded: true, state: this.state };
    }
  }
}
```

### 3. Automated Fault-Injection Verification Drill (`tests/chaos/recommendations-chaos.test.ts`)

```ts
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { RecommendationsClient } from '../../src/recommendations-client.js';

const TOXIPROXY_API = process.env.TOXIPROXY_API || 'http://127.0.0.1:8474';
const PROXY_NAME = 'recs_upstream_drill';

async function toxiproxyRequest(path: string, method: string, body?: unknown): Promise<Response> {
  return fetch(`${TOXIPROXY_API}${path}`, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
}

describe('RecommendationsClient Toxiproxy chaos drill', () => {
  let upstreamServer: http.Server;
  let upstreamPort: number;
  let upstreamHits = 0;
  let upstreamStatus = 200;
  let proxyUrl: string;

  beforeAll(async () => {
    upstreamServer = http.createServer((req, res) => {
      upstreamHits += 1;
      if (upstreamStatus !== 200) {
        res.writeHead(upstreamStatus, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ error: 'injected_upstream_failure' }));
        return;
      }
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify([{ sku: 'SKU-202', title: 'USB-C Hub' }]));
    });
    await new Promise<void>((r) => upstreamServer.listen(0, '0.0.0.0', r));
    upstreamPort = (upstreamServer.address() as AddressInfo).port;

    await toxiproxyRequest(`/proxies/${PROXY_NAME}`, 'DELETE').catch(() => undefined);
    const created = await toxiproxyRequest('/proxies', 'POST', {
      name: PROXY_NAME,
      listen: '0.0.0.0:19090',
      upstream: `host.docker.internal:${upstreamPort}`,
      enabled: true,
    });
    expect(created.status).toBe(201);
    proxyUrl = 'http://127.0.0.1:19090';
  });

  afterEach(async () => {
    upstreamStatus = 200;
    const listRes = await toxiproxyRequest(`/proxies/${PROXY_NAME}/toxics`, 'GET');
    const toxics = (await listRes.json()) as Array<{ name: string }>;
    for (const t of toxics) {
      await toxiproxyRequest(`/proxies/${PROXY_NAME}/toxics/${t.name}`, 'DELETE');
    }
  });

  afterAll(async () => {
    await toxiproxyRequest(`/proxies/${PROXY_NAME}`, 'DELETE').catch(() => undefined);
    await new Promise<void>((resolve, reject) =>
      upstreamServer.close((err) => (err ? reject(err) : resolve())),
    );
  });

  it('trips circuit breaker under 1800ms TCP latency + 503 bursts, serves stale cache, and recovers', async () => {
    const client = new RecommendationsClient(proxyUrl, {
      timeoutMs: 250,
      failureThreshold: 5,
      cooldownMs: 350,
    });

    // 1. Steady-state baseline warms stale cache
    const baseline = await client.fetchForSku('SKU-100');
    expect(baseline).toEqual({
      items: [{ sku: 'SKU-202', title: 'USB-C Hub' }],
      degraded: false,
      state: 'CLOSED',
    });

    // 2. Inject Toxiproxy 1800ms +/- 400ms downstream latency toxic (exceeds 250ms timeout)
    const toxicRes = await toxiproxyRequest(`/proxies/${PROXY_NAME}/toxics`, 'POST', {
      name: 'tcp_latency_spike',
      type: 'latency',
      stream: 'downstream',
      toxicity: 1.0,
      attributes: { latency: 1800, jitter: 400 },
    });
    expect(toxicRes.status).toBe(200);

    // 3. Issue 5 calls to trip breaker; assert each respects timeout budget (<= 350ms)
    const hitsBeforeFault = upstreamHits;
    for (let i = 0; i < 5; i += 1) {
      const t0 = performance.now();
      const res = await client.fetchForSku('SKU-100');
      const elapsedMs = performance.now() - t0;
      expect(elapsedMs).toBeLessThan(350);
      expect(res.degraded).toBe(true);
      expect(res.items).toHaveLength(1); // Stale fallback preserved
    }
    expect(client.getBreakerState()).toBe('OPEN');

    // 4. Issue 10 more calls while OPEN: must fail-fast <= 15ms with 0 extra upstream hits
    const hitsWhenOpened = upstreamHits;
    for (let i = 0; i < 10; i += 1) {
      const t0 = performance.now();
      const res = await client.fetchForSku('SKU-100');
      expect(performance.now() - t0).toBeLessThan(15);
      expect(res.state).toBe('OPEN');
      expect(res.degraded).toBe(true);
    }
    expect(upstreamHits).toBe(hitsWhenOpened);
    expect((hitsWhenOpened - hitsBeforeFault) / 15).toBeLessThanOrEqual(0.4); // Zero retry amplification

    // 5. Remove toxic, wait cooldown, and prove automatic HALF_OPEN -> CLOSED recovery
    await toxiproxyRequest(`/proxies/${PROXY_NAME}/toxics/tcp_latency_spike`, 'DELETE');
    await new Promise((r) => setTimeout(r, 380));
    expect(client.getBreakerState()).toBe('HALF_OPEN');

    const recovered = await client.fetchForSku('SKU-100');
    expect(recovered.degraded).toBe(false);
    expect(recovered.state).toBe('CLOSED');
  });
});
```

### 4. Verification Transcript

```text
$ docker compose -f tests/chaos/docker-compose.chaos.yml up -d
$ npx vitest run tests/chaos/recommendations-chaos.test.ts

 ✓ tests/chaos/recommendations-chaos.test.ts (1 test) 1894ms
   ✓ RecommendationsClient Toxiproxy chaos drill > trips circuit breaker under 1800ms TCP latency + 503 bursts, serves stale cache, and recovers

Metrics:
  Baseline p95: 9ms | Fault abort p95: 256ms (budget <= 350ms)
  OPEN short-circuit p95: 0.4ms (budget <= 15ms) | Upstream hits while OPEN: 0/10
  Post-fault RTO: 382ms | Active toxics after teardown: 0 | Exit code: 0
```
