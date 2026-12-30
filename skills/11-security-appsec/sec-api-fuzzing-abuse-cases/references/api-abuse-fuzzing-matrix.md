# Adversarial API Fuzzing & Business-Logic Abuse Matrix

Use this reference playbook to design deterministic, falsifiable attack probes across OWASP API Security Top 10:2023 categories, configure Schemathesis OpenAPI fuzzers, and enforce concrete parser and concurrency bounds.

## 1. OWASP API Top 10:2023 Probe & Assertion Matrix

| OWASP API ID | Vulnerability Class | Adversarial Probe Vector | Required Pass Assertion |
| --- | --- | --- | --- |
| **API1:2023** | Broken Object Level Authorization (BOLA) | Replay `tenant_a` resource UUIDs/IDs in path, query, JSON body, and nested sub-paths using `tenant_b` token | HTTP `403` or `404`; identical error body shape for non-existent vs foreign IDs |
| **API2:2023** | Broken Authentication | Strip `Authorization` header, supply empty/malformed bearer, replay expired token on refresh/mutating endpoints | HTTP `401` with `WWW-Authenticate` header; `0` state changes |
| **API3:2023** | Broken Object Property Level Auth (BOPLA) | Inject `role`, `isAdmin`, `tenantId`, `verified`, `balance`, `discountPct` into `POST`/`PATCH`; inspect `GET` responses for hidden fields | Unknown fields rejected (`422`) or stripped; DB state unchanged; no internal fields leaked |
| **API4:2023** | Unrestricted Resource Consumption | Send 64-level nested JSON, `> 1 MiB` payload, `?limit=1000000`, 500-item batch array, or 50 GraphQL aliases | Early HTTP `400`/`413`/`422`/`429` in `< 100ms`; RSS memory delta `< 20 MiB` |
| **API5:2023** | Broken Function Level Authorization (BFLA) | Call `/admin/*`, `/internal/*`, `DELETE /users/:id`, or swap HTTP verbs (`GET` -> `POST`/`PATCH`/`DELETE`) with standard user token | HTTP `403` across all HTTP methods; method-override headers (`X-HTTP-Method-Override`) ignored |
| **API6:2023** | Unrestricted Access to Sensitive Business Flows | Fire `N = 25` synchronized concurrent requests against single-use coupon, wallet debit, referral bonus, or seat reservation | `<= 1` `200`/`201` response; `N - 1` `409`/`422`; invariant (`balance >= 0`, `redemptions <= max`) holds |
| **API7:2023** | Server Side Request Forgery (SSRF) | Supply internal RFC1918/link-local URLs in webhook, avatar import, or PDF render API fields | HTTP `400`/`422` pre-connect rejection (coordinate deep egress fixes with `sec-injection-xss-ssrf-defense`) |
| **API8:2023** | Security Misconfiguration | Probe `OPTIONS` CORS preflight with arbitrary `Origin`, `TRACE` method, missing `Content-Type`, and verbose stack traces | Strict allowlisted CORS, `405` on `TRACE`, `415` on unsupported media types, zero stack traces |
| **API9:2023** | Improper Inventory Management | Probe deprecated versions (`/v1/`, `/beta/`, `/internal/`, `/swagger.json`) using current credentials | Deprecated routes return `404`/`410`; OpenAPI docs disabled or auth-gated in production |
| **API10:2023** | Unsafe Consumption of APIs | Inject oversized, malformed, or slow downstream webhook/callback payloads into ingestion endpoints | Strict schema validation, `<= 5s` upstream timeout, bounded response size `<= 512 KiB` |

## 2. Schemathesis CLI & Hook Configuration

Run Schemathesis against local/staging OpenAPI specs with deterministic seed reproduction:

```bash
# Full contract + negative schema + stateful link fuzzing
schemathesis run http://127.0.0.1:8000/openapi.json \
  --checks all \
  --stateful=links \
  --data-generation-method=all \
  --hypothesis-max-examples=200 \
  --hypothesis-seed=20250101 \
  --request-timeout=5000 \
  --header="Authorization: Bearer ${TEST_TENANT_A_TOKEN}" \
  --report-junit-path=artifacts/schemathesis-junit.xml
```

### Essential Schemathesis Checks

| Check Flag | Failure Condition Caught |
| --- | --- |
| `not_a_server_error` | Any HTTP `5xx` unhandled exception, DB constraint crash, or panic |
| `status_code_conformance` | Undocumented status code returned outside OpenAPI `responses` |
| `content_type_conformance` | Response `Content-Type` header mismatches OpenAPI schema |
| `response_schema_conformance` | Extra leaked properties (BOPLA response over-exposure) or wrong field types |
| `negative_data_rejection` | Server accepts invalid types, out-of-range integers, or extra fields (`2xx` on negative cases) |
| `ignored_auth` | Protected endpoint returns `2xx` when `Authorization` header is omitted or malformed |

## 3. Race-Condition & Double-Spend Methodology

### Synchronization Techniques
1. **In-Process Async Barrier (`asyncio.Barrier` / `Promise.all` with pre-warmed connections)**: Pre-open HTTP/1.1 keep-alive connections or an HTTP/2 multiplexed client, block all `N = 25` coroutines at a barrier, and release simultaneously to collapse client-side jitter below `2ms`.
2. **HTTP/2 Single-Packet Attack**: For TCP/TLS network hops, queue `N` HTTP/2 `HEADERS` frames without the `END_STREAM` flag, then flush all final `DATA`/`END_STREAM` frames inside a single TCP segment so the server processes every request within `< 1ms`.

### Database-Level Atomic Defenses (Zero-Race Patterns)

| Business Flow | Vulnerable Pattern | Race-Safe Atomic Pattern |
| --- | --- | --- |
| Single-use coupon redemption | `SELECT used` -> app `if not used` -> `UPDATE used = true` | `UPDATE coupons SET used_count = used_count + 1 WHERE code = $1 AND used_count < max_uses RETURNING id` + `UNIQUE(coupon_id, user_id)` |
| Wallet / credit debit | `SELECT balance` -> app `if balance >= amt` -> `UPDATE balance` | `UPDATE wallets SET balance_cents = balance_cents - $1 WHERE user_id = $2 AND balance_cents >= $1 RETURNING balance_cents` + `CHECK (balance_cents >= 0)` |
| Idempotent checkout / transfer | Check cache key -> process -> write cache | `INSERT INTO idempotency_keys (key, owner_id) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING key` inside the same DB transaction |

## 4. Parser & Resource-Consumption Ceilings

Enforce these numeric limits at the edge proxy and application middleware layers before deserializing into domain models:

| Attack Surface | Hard Ceiling | Rejection Status |
| --- | --- | --- |
| HTTP JSON / form body size | `<= 1 MiB` (`1,048,576` bytes) | `413 Payload Too Large` |
| JSON object/array nesting depth | `<= 32` levels | `400 Bad Request` |
| JSON keys per object / array batch length | `<= 100` keys / `<= 50` items | `422 Unprocessable Entity` |
| Pagination `limit` parameter | `1 <= limit <= 100` (reject negative offsets) | `422 Unprocessable Entity` |
| GraphQL query AST depth / alias count / batch size | Depth `<= 8`, aliases `<= 15`, batch `<= 5` | `400 Bad Request` |
| Regex input string length (anti-ReDoS) | `<= 256` chars for email/slug/tag fields | `422 Unprocessable Entity` |
| Multipart upload file count / header count | `<= 10` files, `<= 100` HTTP headers (`<= 16 KiB`) | `413` / `431 Request Header Fields Too Large` |
