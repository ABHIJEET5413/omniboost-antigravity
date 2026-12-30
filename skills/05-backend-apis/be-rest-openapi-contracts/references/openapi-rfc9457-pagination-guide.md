# OpenAPI 3.1, RFC 9457 & Cursor Pagination Reference

## 1. OpenAPI 3.1 vs 3.0 Schema Syntax Delta

| Feature | OpenAPI 3.0 (Legacy) | OpenAPI 3.1 (Draft 2020-12 Required) |
| --- | --- | --- |
| Nullable field | `type: string` + `nullable: true` | `type: ["string", "null"]` |
| Constant discriminator | `enum: ["card"]` | `const: "card"` |
| Exclusive bounds | `minimum: 0`, `exclusiveMinimum: true` | `exclusiveMinimum: 0` |
| Binary payloads | `type: string`, `format: binary` | `contentMediaType: application/pdf` or `contentEncoding: base64` |
| Example values | `example: "usd"` (single) | `examples: ["usd", "eur"]` (array) |
| Webhook declarations | Unsupported natively | Top-level `webhooks:` map |

## 2. Canonical HTTP Status Code Decision Matrix

| Scenario | Exact Status | Required Headers / Body Semantics |
| --- | --- | --- |
| Resource created synchronously | `201 Created` | `Location: /v1/orders/{id}`, full created representation |
| Long-running mutation accepted | `202 Accepted` | `Location: /v1/operations/{opId}`, `Retry-After` hint |
| Successful delete / empty ack | `204 No Content` | Strictly zero response bytes; omit `Content-Type` |
| Conditional `GET` unchanged | `304 Not Modified` | Matching `ETag`, `Cache-Control`, empty body |
| Malformed JSON / bad cursor / unknown field | `400 Bad Request` | `application/problem+json`, `errors[]` JSON Pointers |
| Missing or invalid credentials | `401 Unauthorized` | `WWW-Authenticate: Bearer realm="api"` |
| Authenticated but forbidden | `403 Forbidden` | Generic `detail` preventing object-existence oracle leaks |
| Unknown resource or hidden tenant object | `404 Not Found` | `application/problem+json` |
| Duplicate unique key / state transition conflict | `409 Conflict` | `type: .../problems/state-conflict` |
| Optimistic lock `If-Match` mismatch | `412 Precondition Failed` | Include current `ETag` if authorized |
| Unsupported request `Content-Type` | `415 Unsupported Media Type` | List accepted media types in `detail` |
| Semantically invalid domain payload | `422 Unprocessable Content` | `errors[]` with RFC 6901 `pointer` (e.g., `/items/0/qty`) |
| Request exceeds rate/concurrency quota | `429 Too Many Requests` | `Retry-After` and `RateLimit` headers |
| Upstream timeout / transient outage | `503 Service Unavailable` | `Retry-After` (delta seconds), zero stack trace |

## 3. RFC 9457 Problem Details Canonical Schema

Every non-2xx JSON response MUST conform to `application/problem+json`:

- `type` (`uri`): Stable machine-readable URI identifying the error class (e.g., `https://api.example.com/problems/validation-failed`). Never use `about:blank` when custom extension fields like `errors` are attached.
- `title` (`string`): Short human-readable summary invariant across occurrences of the same `type`.
- `status` (`integer`): Exact HTTP status code (`400`–`599`), mirroring the transport status line.
- `detail` (`string`): Occurrence-specific explanation safe for end-user or developer logs (never SQL text or internal hostnames).
- `instance` (`uri-reference`): Request trace or occurrence URI (e.g., `/requests/req_01J9Z4K7V0X8B`).
- `errors` (`array`, extension): Optional list of `{ "pointer": "/shipping/postalCode", "code": "pattern_mismatch", "message": "Must match 5-digit ZIP." }`.

## 4. Opaque Keyset Cursor Wire Contract

Avoid leaking raw SQL column names or letting callers forge arbitrary `WHERE` clauses:

1. **Payload**: `{ "v": 1, "k": "2026-04-12T18:22:09.120Z", "id": "01962b4a-8d7c-7f10-8a11-4f0b7c2d9e10", "d": "next" }`
2. **Integrity**: Compute `sig = HMAC-SHA256(cursorSecret, canonicalJson).subarray(0, 16)` (128-bit truncated MAC) or verify strictly against typed schema + allowlisted sort order.
3. **Encoding**: `base64url(canonicalJson + "." + sig)` — opaque to clients; documented as `maxLength: 256`.
4. **Query Execution**:
   - Forward (`d: "next"`): `WHERE (created_at, id) < ($1, $2) ORDER BY created_at DESC, id DESC LIMIT $limit_plus_1`
   - Set `hasMore = rows.length > limit`, slice to `rows.slice(0, limit)`, and generate `nextCursor` from the last returned item only when `hasMore === true`.
   - Never execute `COUNT(*)` on large tables by default; if an approximate count is explicitly needed, make it opt-in behind a separate stats endpoint.

## 5. Breaking vs. Non-Breaking Evolution Matrix (`oasdiff`)

| Change Type | Classification | CI Policy |
| --- | --- | --- |
| Add optional query param or optional request body property | Additive (Safe) | PASS |
| Add new property to response object | Additive (Safe) | PASS |
| Add new HTTP status code or new endpoint path | Additive (Safe) | PASS |
| Add `required` request property without default | **Breaking** | FAIL (`oasdiff ERR`) |
| Remove response property or tighten `maxLength` on request | **Breaking** | FAIL (`oasdiff ERR`) |
| Change integer to string or rename path parameter | **Breaking** | FAIL (`oasdiff ERR`) |
| Remove value from request enum or add value to closed response enum | **Breaking** | FAIL (`oasdiff ERR`) |
| Mark operation `deprecated: true` + emit `Sunset` header | Deprecation | WARN (90-day clock) |

## 6. Mandatory CI Verification Commands

```bash
redocly lint api/openapi.yaml --extends=recommended
oasdiff breaking origin/main:api/openapi.yaml api/openapi.yaml --fail-on ERR --severity-levels-file .oasdiff-severity.yaml
npx openapi-typescript api/openapi.yaml -o src/generated/api-types.ts
git diff --exit-code src/generated/api-types.ts
```
