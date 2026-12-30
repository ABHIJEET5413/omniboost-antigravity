# Serverless & Edge Runtime Budgets Reference

## 1. Platform Runtime Ceilings & Execution Model Comparison

| Constraint | Cloudflare Workers (Paid) | AWS Lambda (Node.js 22 / ARM64) | Vercel Edge Runtime |
| --- | --- | --- | --- |
| **Execution Unit** | V8 Isolate (shared process, 0–5 ms cold start) | Firecracker MicroVM (100–600 ms cold start) | V8 Isolate (WinterCG subset) |
| **CPU vs. Wall Ceiling** | Up to `30 s` CPU (`10 ms` Free), wall time bounded by client/subrequest | `1 s` – `900 s` wall-clock timeout (API GW max `29 s`) | `25 s` initial byte stream (`300 s` total stream) |
| **Memory Allocation** | Fixed `128 MB` per isolate | `128 MB` – `10,240 MB` (`1,769 MB` = 1 full vCPU) | `128 MB` per isolate |
| **Outbound Connections** | Max `6` simultaneous open TCP/HTTP subrequests per invocation | Bound by ENI / NAT ports; reuse HTTP keep-alive | Standard `fetch`, bounded by subrequest limits |
| **Global State Safety** | Read-only constants only; never share I/O handles across requests | Safe to hoist stateless SDK clients & connection pools across warm invocations | Read-only constants only; zero disk `/tmp` |
| **Background Post-Response** | `ctx.waitUntil(promise)` | Freeze occurs immediately on return; use SQS or Lambda Extensions | `waitUntil(promise)` (`@vercel/functions`) |
| **Bundle Limit** | `10 MB` compressed (`3 MB` Free); target `< 1 MB` | `50 MB` zip (`250 MB` unzipped) or `10 GB` container | `1 MB` – `4 MB` depending on plan |

## 2. Database Connection Pooling Strategy Matrix

| Database Backend | Cloudflare Workers | AWS Lambda | Critical Pitfall to Avoid |
| --- | --- | --- | --- |
| **PostgreSQL (RDS / Self-hosted)** | **Cloudflare Hyperdrive** (edge TLS termination + regional connection pool + query caching) | **AWS RDS Proxy** or **PgBouncer (transaction mode)** | Session-level `PREPARE` statements or `SET search_path` leak across transaction-pooled clients (`prepare: false`) |
| **Serverless Postgres (Neon / Supabase)** | `@neondatabase/serverless` over HTTP/WS or Hyperdrive | `@neondatabase/serverless` or Supavisor transaction pooler (`:6543`) | Opening WebSocket pool globally in Workers breaks across isolated requests |
| **MySQL / PlanetScale** | Hyperdrive or `@planetscale/database` (HTTP fetch) | RDS Proxy + `mysql2` pool (`connectionLimit: 1–2` per Lambda) | Setting `connectionLimit: 20` inside Lambda multiplies to `20,000` connections at 1,000 concurrency |
| **DynamoDB / Upstash Redis / D1** | Native HTTP/binding (`env.DB`, Upstash REST) | `@aws-sdk/client-dynamodb` with HTTP keep-alive enabled | Missing explicit `AbortSignal.timeout()` causes hung invocations |

## 3. Cold-Start Minimization Checklist

1. **AWS Lambda Architecture**: Default to `arm64` (Graviton2/3) — 20% lower per-GB-second cost and faster Node.js/Python/Rust execution than `x86_64`.
2. **Modular Tree-Shaking**: Bundle with `esbuild --bundle --minify --platform=node --target=node22 --format=esm` (`index.mjs`), excluding unused AWS SDK services and heavy dev-only type/validation suites.
3. **Provisioned Concurrency vs. Lazy Init**: Only enable Provisioned Concurrency for user-facing sync endpoints with strict P99 `< 150 ms` SLAs; fix bundle bloat first so cold starts stay `< 300 ms` natively.
4. **TCP/TLS Reuse in Lambda**: Set `AWS_NODEJS_CONNECTION_REUSE_ENABLED=1` (or AWS SDK v3 default keep-alive `NodeHttpHandler`) so warm invocations skip repeated TLS handshakes.

## 4. Idempotent Event Consumer Rules (At-Least-Once Delivery)

| Queue / Bus | Partial Batch Pattern | Deduplication Guard | DLQ Configuration |
| --- | --- | --- | --- |
| **AWS SQS -> Lambda** | Enable `FunctionResponseTypes: ["ReportBatchItemFailures"]`; return `{ batchItemFailures: [{ itemIdentifier }] }` | Conditional DynamoDB `PutItem` (`attribute_not_exists(eventId)`) with TTL `7 days` | `maxReceiveCount: 4`, `VisibilityTimeout >= 6 * LambdaTimeout` |
| **Cloudflare Queues** | Call `msg.ack()` per succeeded message and `msg.retry({ delaySeconds })` per transient failure | Postgres `INSERT INTO processed_events ... ON CONFLICT (event_id) DO NOTHING RETURNING event_id` | Configure `dead_letter_queue` + `max_retries = 4` in `wrangler.toml` |
| **EventBridge / Webhooks** | Acknowledge HTTP `200` only after durable enqueue or transactional dedupe insert | Store provider `event_id` unique constraint inside same DB transaction as state mutation | Replay archive enabled; alert when DLQ depth `> 0` |

## 5. Edge Cache Key Normalization Rules

1. **Allowlist Query Parameters**: Never hash arbitrary query strings (`?utm_source=...&fbclid=...` destroys hit ratio). Reconstruct canonical URL using only explicit allowlisted parameters sorted alphabetically.
2. **Mandatory Bypass Conditions**: Skip `caches.default.match()` and `caches.default.put()` whenever:
   - `request.method !== 'GET'` (and `'HEAD'`)
   - `request.headers.has('authorization')` or session `cookie` is present
   - Origin response contains `Set-Cookie`, `Cache-Control: no-store`, or `Cache-Control: private`
3. **Stale-While-Revalidate Pattern**: Emit `Cache-Control: public, max-age=30, s-maxage=120, stale-while-revalidate=600` alongside explicit `ETag` and `Vary: Accept-Encoding` so edge nodes serve stale hits in `< 5 ms` while refreshing asynchronously via `ctx.waitUntil()`.

## 6. Lambda Concurrency, Throttling & Memory Tuning Matrix

| Workload Profile | Memory Target | Concurrency Setting | Why |
| --- | --- | --- | --- |
| I/O-bound REST API proxy | `512 MB` – `1024 MB` | Reserved cap protecting downstream RDS (`<= 80%` pool capacity) | Prevents traffic burst from exhausting DB or NAT Gateway ports |
| CPU-bound JSON/crypto/image transform | `1769 MB` (`1 vCPU`) or `3538 MB` (`2 vCPU`) | Unreserved or burst-capped | Higher memory halves wall duration, often **lowering** total GB-second cost |
| Latency-critical synchronous checkout (`P99 < 150 ms`) | `1769 MB` (`arm64`) | Provisioned Concurrency sized to P90 baseline + Application Auto Scaling | Eliminates cold-start tail latency during flash-sale ramps |
| SQS batch worker (`batchSize=10`) | `512 MB` – `1024 MB` | `MaximumConcurrency` on Event Source Mapping (`2` – `1000`) | Caps downstream concurrency without wasting account-wide reserved pool |

## 7. Pre-Deploy Verification Command Sequence

```bash
# Cloudflare Workers: verify compressed upload stays < 1 MB and dry-run bindings
npx wrangler deploy --dry-run --outdir dist

# AWS Lambda: inspect zipped artifact size (< 10 MB) and ESM bundle integrity
npx esbuild src/handler.ts --bundle --minify --platform=node --target=node22 --format=esm --outfile=dist/index.mjs
ls -lh dist/index.mjs

# Verify AWS SQS partial-batch response mode & DLQ redrive policy
aws lambda list-event-source-mappings --function-name catalog-consumer \
  --query 'EventSourceMappings[].{UUID:UUID,RespTypes:FunctionResponseTypes,MaxConc:ScalingConfig.MaximumConcurrency}'
```
