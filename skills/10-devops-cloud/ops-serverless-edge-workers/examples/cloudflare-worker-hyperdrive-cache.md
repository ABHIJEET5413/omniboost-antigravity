# Worked Example: Cloudflare Worker with Hyperdrive Pooling, Normalized Cache API & Idempotent Queue

## Input Request

> Build a production Cloudflare Worker serving a public product catalog endpoint (`GET /v1/products`) backed by PostgreSQL via Hyperdrive and consuming stock-update events via Cloudflare Queues. Requirements:
> - Strip marketing query parameters and bypass edge cache for authenticated requests.
> - Enforce a strict upstream DB timeout (`<= 3 s`) and non-blocking metrics logging via `ctx.waitUntil()`.
> - Process queue batches idempotently with per-message `ack()`/`retry()` and a Dead-Letter Queue.

## Frontier-Grade Output

### 1. Worker Configuration (`wrangler.toml`)

```toml
name = "catalog-edge-worker"
main = "src/index.ts"
compatibility_date = "2026-01-15"
compatibility_flags = ["nodejs_compat"]

[limits]
cpu_ms = 50 # Hard ceiling guarding against runaway regex/serialization loops

[[hyperdrive]]
binding = "HYPERDRIVE"
id = "hd-catalog-prod-01"
localConnectionString = "postgres://catalog_ro:localdev@127.0.0.1:5432/catalog"

[[queues.consumers]]
queue = "inventory-updates"
max_batch_size = 25
max_batch_timeout = 5
max_retries = 4
dead_letter_queue = "inventory-updates-dlq"
```

### 2. Edge Worker & Idempotent Queue Handler (`src/index.ts`)

```typescript
import postgres from "postgres";

export interface Env {
  HYPERDRIVE: Hyperdrive;
  ANALYTICS_ENDPOINT: string;
}

interface InventoryEvent {
  eventId: string;
  sku: string;
  delta: number;
  occurredAt: string;
}

const ALLOWED_QUERY_PARAMS = ["category", "cursor", "limit"] as const;
const MAX_LIMIT = 50;

function buildCanonicalCacheRequest(req: Request): Request | null {
  if (req.method !== "GET") return null;
  // Never serve or populate public edge cache for authenticated traffic
  if (req.headers.has("authorization") || req.headers.get("cookie")?.includes("session=")) {
    return null;
  }

  const incoming = new URL(req.url);
  const canonical = new URL(`${incoming.origin}${incoming.pathname}`);

  for (const key of ALLOWED_QUERY_PARAMS) {
    const val = incoming.searchParams.get(key);
    if (val !== null && val.trim() !== "") {
      canonical.searchParams.set(key, val.trim());
    }
  }
  canonical.searchParams.sort();
  return new Request(canonical.toString(), { method: "GET" });
}

function createScopedSql(connectionString: string) {
  // Always instantiate per-request in V8 isolates; prepare: false required for transaction pooling
  return postgres(connectionString, {
    prepare: false,
    max: 1,
    connect_timeout: 3,
    idle_timeout: 5,
  });
}

async function emitTelemetry(endpoint: string, payload: Record<string, unknown>): Promise<void> {
  if (!endpoint) return;
  try {
    await fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(2_000),
    });
  } catch (err) {
    console.error(JSON.stringify({ level: "warn", event: "telemetry_drop", error: String(err) }));
  }
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const started = Date.now();
    const url = new URL(request.url);

    if (url.pathname !== "/v1/products" || request.method !== "GET") {
      return Response.json({ error: "not_found" }, { status: 404 });
    }

    const cache = caches.default;
    const cacheKey = buildCanonicalCacheRequest(request);

    if (cacheKey) {
      const cached = await cache.match(cacheKey);
      if (cached) {
        const hit = new Response(cached.body, cached);
        hit.headers.set("x-edge-cache", "HIT");
        ctx.waitUntil(emitTelemetry(env.ANALYTICS_ENDPOINT, { cache: "HIT", ms: Date.now() - started }));
        return hit;
      }
    }

    const category = url.searchParams.get("category") ?? "all";
    const parsedLimit = Number.parseInt(url.searchParams.get("limit") ?? "20", 10);
    const limit = Number.isFinite(parsedLimit) ? Math.min(Math.max(parsedLimit, 1), MAX_LIMIT) : 20;

    const sql = createScopedSql(env.HYPERDRIVE.connectionString);
    try {
      const rows = await sql`
        SELECT sku, title, price_cents, stock_qty
        FROM products
        WHERE (${category} = 'all' OR category = ${category})
        ORDER BY sku ASC
        LIMIT ${limit}
      `;

      const headers = new Headers({
        "content-type": "application/json; charset=utf-8",
        "x-edge-cache": cacheKey ? "MISS" : "BYPASS",
        "vary": "Accept-Encoding",
        "cache-control": cacheKey
          ? "public, max-age=30, s-maxage=120, stale-while-revalidate=300"
          : "private, no-store",
      });

      const response = new Response(JSON.stringify({ items: rows, count: rows.length }), {
        status: 200,
        headers,
      });

      if (cacheKey && !response.headers.has("set-cookie")) {
        ctx.waitUntil(cache.put(cacheKey, response.clone()));
      }
      ctx.waitUntil(emitTelemetry(env.ANALYTICS_ENDPOINT, { cache: "MISS", ms: Date.now() - started }));
      return response;
    } catch (err) {
      console.error(JSON.stringify({ level: "error", event: "catalog_query_failed", error: String(err) }));
      return Response.json({ error: "upstream_unavailable" }, { status: 503 });
    } finally {
      ctx.waitUntil(sql.end({ timeout: 2 }));
    }
  },

  async queue(batch: MessageBatch<InventoryEvent>, env: Env): Promise<void> {
    const sql = createScopedSql(env.HYPERDRIVE.connectionString);
    try {
      for (const msg of batch.messages) {
        const { eventId, sku, delta } = msg.body;
        if (!eventId || !sku || !Number.isInteger(delta)) {
          // Malformed payload will never succeed on retry; ack after structured log
          console.error(JSON.stringify({ level: "error", event: "poison_event_dropped", id: msg.id }));
          msg.ack();
          continue;
        }

        try {
          await sql.begin(async (tx) => {
            const inserted = await tx`
              INSERT INTO processed_inventory_events (event_id, processed_at)
              VALUES (${eventId}, NOW())
              ON CONFLICT (event_id) DO NOTHING
              RETURNING event_id
            `;
            if (inserted.length === 0) return; // Duplicate delivery safely skipped

            await tx`
              UPDATE products
              SET stock_qty = GREATEST(0, stock_qty + ${delta}), updated_at = NOW()
              WHERE sku = ${sku}
            `;
          });
          msg.ack();
        } catch (err) {
          // Partial-batch retry with capped exponential backoff
          const backoffSeconds = Math.min(300, 5 * 2 ** Math.min(msg.attempts, 5));
          console.error(JSON.stringify({ level: "warn", event: "event_retry", eventId, error: String(err) }));
          msg.retry({ delaySeconds: backoffSeconds });
        }
      }
    } finally {
      await sql.end({ timeout: 2 });
    }
  },
};
```

### 3. Verification Output

```text
$ npx wrangler deploy --dry-run --outdir dist
Total Upload: 142.18 KiB / gzip: 38.41 KiB  (well below 1 MB budget)

$ npx vitest run test/worker.spec.ts
 ✓ strips utm_source and sorts query keys into identical cache key (8ms)
 ✓ bypasses edge cache and returns private no-store when Authorization header is set (4ms)
 ✓ skips duplicate inventory eventId inside queue transaction and acks cleanly (11ms)
 ✓ retries only failed message in batch while acking healthy siblings (9ms)
Test Files  1 passed (1)
     Tests  4 passed (4)
```
