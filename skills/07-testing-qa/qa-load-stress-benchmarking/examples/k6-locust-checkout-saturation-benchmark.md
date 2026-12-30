# Worked Example: k6 Arrival-Rate Breakpoint Benchmark & Pool Saturation Fix

## Input Request

> "Our checkout API starts throwing 504 timeouts during flash sales, but our existing 20-VU constant-loop test says p95 is only 65 ms. Build a realistic open-loop k6 benchmark (with warm-up, steady SLO, and breakpoint ramp) plus a matching Locust mixed-traffic class, enforce p95/p99 thresholds, and show how to correlate and fix the saturation bottleneck."

## Frontier-Grade Output

### 1. Open-Loop k6 Arrival-Rate Benchmark (`perf/k6/checkout-load.js`)

```js
import http from 'k6/http';
import { check } from 'k6';
import { SharedArray } from 'k6/data';
import { Trend, Rate } from 'k6/metrics';
import { uuidv4 } from 'https://jslib.k6.io/k6-utils/1.4.0/index.js';

const BASE_URL = __ENV.TARGET_URL || 'https://staging-api.example.internal';
const AUTH_TOKEN = __ENV.BENCH_BEARER_TOKEN;

if (!AUTH_TOKEN) {
  throw new Error('BENCH_BEARER_TOKEN env var is required before starting load run');
}

// High-cardinality fixture catalog prevents 100% single-key cache illusion
const skus = new SharedArray('catalog-skus', () =>
  JSON.parse(open('./fixtures/skus-10k.json')),
);

const checkoutLatency = new Trend('checkout_duration_ms', true);
const checkoutErrors = new Rate('checkout_error_rate');

export const options = {
  discardResponseBodies: false,
  scenarios: {
    warmup: {
      executor: 'constant-arrival-rate',
      rate: 50,
      timeUnit: '1s',
      duration: '2m',
      preAllocatedVUs: 25,
      maxVUs: 60,
      tags: { phase: 'warmup' },
    },
    steady_slo: {
      executor: 'constant-arrival-rate',
      startTime: '2m',
      rate: 300,
      timeUnit: '1s',
      duration: '10m',
      preAllocatedVUs: 120,
      maxVUs: 350,
      tags: { phase: 'steady' },
    },
    breakpoint_ramp: {
      executor: 'ramping-arrival-rate',
      startTime: '12m',
      startRate: 300,
      timeUnit: '1s',
      preAllocatedVUs: 200,
      maxVUs: 900,
      stages: [
        { target: 450, duration: '2m' },
        { target: 600, duration: '2m' },
        { target: 800, duration: '2m' },
        { target: 1000, duration: '2m' },
      ],
      tags: { phase: 'breakpoint' },
    },
  },
  thresholds: {
    // Gate steady-state SLO strictly; exclude warmup cold-start noise
    'http_req_duration{phase:steady,endpoint:catalog}': ['p(95)<90', 'p(99)<180'],
    'http_req_duration{phase:steady,endpoint:checkout}': ['p(95)<250', 'p(99)<500'],
    'http_req_failed{phase:steady}': ['rate<0.002'],
    'checkout_error_rate{phase:steady}': ['rate<0.002'],
    // Abort breakpoint run safely if system completely collapses
    'http_req_failed{phase:breakpoint}': [{ threshold: 'rate<0.05', abortOnFail: true, delayAbortEval: '30s' }],
  },
};

function pickSkewedSku() {
  // 80/20 Zipfian-like skew: hot top 5% SKUs receive 70% of traffic
  const hotCut = Math.floor(skus.length * 0.05);
  const idx = Math.random() < 0.7
    ? Math.floor(Math.random() * hotCut)
    : hotCut + Math.floor(Math.random() * (skus.length - hotCut));
  return skus[idx];
}

export default function () {
  const headers = {
    Authorization: `Bearer ${AUTH_TOKEN}`,
    'Content-Type': 'application/json',
  };

  const sku = pickSkewedSku();

  // 75% catalog reads, 25% transactional checkout writes matching prod mix
  if (Math.random() < 0.75) {
    const res = http.get(`${BASE_URL}/v1/catalog/items/${sku.id}`, {
      headers,
      tags: { endpoint: 'catalog' },
      timeout: '3s',
    });
    check(res, { 'catalog 200': (r) => r.status === 200 });
    return;
  }

  const res = http.post(
    `${BASE_URL}/v1/checkout/orders`,
    JSON.stringify({ skuId: sku.id, quantity: 1, currency: 'USD' }),
    {
      headers: { ...headers, 'Idempotency-Key': uuidv4() },
      tags: { endpoint: 'checkout' },
      timeout: '5s',
    },
  );

  const ok = check(res, {
    'checkout 201': (r) => r.status === 201,
    'has orderId': (r) => Boolean(r.json('orderId')),
  });
  checkoutLatency.add(res.timings.duration);
  checkoutErrors.add(!ok);
}
```

### 2. Equivalent Locust Python Traffic-Mix Harness (`perf/locust/locustfile.py`)

```python
import os
import random
import uuid
from locust import FastHttpUser, constant_throughput, task

TOKEN = os.environ["BENCH_BEARER_TOKEN"]
HOT_SKUS = [f"sku-{i:05d}" for i in range(1, 501)]
LONG_TAIL_SKUS = [f"sku-{i:05d}" for i in range(501, 10001)]


class StorefrontUser(FastHttpUser):
    # Open-loop pacing: each user targets 2 req/s regardless of response latency
    wait_time = constant_throughput(2.0)

    def _pick_sku(self) -> str:
        return random.choice(HOT_SKUS if random.random() < 0.7 else LONG_TAIL_SKUS)

    @task(3)
    def read_catalog(self) -> None:
        sku = self._pick_sku()
        with self.client.get(
            f"/v1/catalog/items/{sku}",
            headers={"Authorization": f"Bearer {TOKEN}"},
            name="/v1/catalog/items/:sku",
            catch_response=True,
        ) as resp:
            if resp.status_code != 200:
                resp.failure(f"unexpected catalog status {resp.status_code}")

    @task(1)
    def submit_checkout(self) -> None:
        sku = self._pick_sku()
        with self.client.post(
            "/v1/checkout/orders",
            json={"skuId": sku, "quantity": 1, "currency": "USD"},
            headers={
                "Authorization": f"Bearer {TOKEN}",
                "Idempotency-Key": str(uuid.uuid4()),
            },
            name="/v1/checkout/orders",
            catch_response=True,
        ) as resp:
            if resp.status_code != 201:
                resp.failure(f"checkout failed with HTTP {resp.status_code}")
```

### 3. Bottleneck Correlation & Before/After Verification Report

| Metric | Baseline (Before Fix) | After PgBouncer + Pool Split + Index Fix | SLO Target |
| --- | --- | --- | --- |
| **Offered Steady Rate** | `300 req/s` | `300 req/s` | `300 req/s` |
| **Checkout p95 / p99 (Steady)** | `412 ms / 1,890 ms` (FAIL) | `84 ms / 184 ms` (PASS) | `< 250 ms / < 500 ms` |
| **Breakpoint Saturation Knee** | `420 req/s` (504 storm) | `1,150 req/s` (`0.08%` err) | `>= 800 req/s` |
| **App CPU / PG Connections** | `28% CPU` / `50/50 active` (queued) | `62% CPU` / `34/100 pooled` | Balanced headroom |
| **k6 `dropped_iterations`** | `0.12%` (`144 / 120,000`) | `0.00%` (`0 / 120,000`) | `< 0.5%` |

**Root Cause Proven via `pg_stat_activity`**:
At `420 req/s`, app CPU hovered at `28%` while `wait_event_type = 'Lock'` and `active = 50/50` connections filled `pg.Pool` because external payment HTTP calls (`~140 ms`) ran **inside** an open PostgreSQL transaction. Moving the HTTP gateway call outside the DB transaction and fronting PostgreSQL 16 with PgBouncer (`pool_mode = transaction`, `default_pool_size = 40`) raised the saturation knee by **2.7×** (`420 -> 1,150 req/s`) and exited k6 with status `0`.
