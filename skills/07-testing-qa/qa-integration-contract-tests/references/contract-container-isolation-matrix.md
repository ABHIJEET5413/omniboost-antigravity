# Container Parity, Isolation & Contract Verification Matrix

## 1. Why SQLite / In-Memory Fakes Break Integration Parity

| Production Feature | Real PostgreSQL 16 / Redis 7 Behavior | SQLite / Fake Divergence (False Green Trap) |
| --- | --- | --- |
| `SELECT ... FOR UPDATE SKIP LOCKED` | Row-level lock skipping for concurrent job queues | Syntax error or full-file write lock hiding race bugs |
| `JSONB` `@>` containment & GIN index | Typed binary JSON comparison and operator semantics | Stored as plain TEXT; missing coercion & index bugs |
| Partial `UNIQUE INDEX ... WHERE deleted_at IS NULL` | Enforces active-record uniqueness while allowing soft-deleted rows | Missing dialect support or ignored `NULL` distinct rules |
| `TIMESTAMPTZ` + `INTERVAL` arithmetic | Timezone-aware UTC normalization and calendar intervals | Stored as raw strings; lexical sorting breaks across offsets |
| `SERIALIZABLE` / `READ COMMITTED` anomaly handling | Raises SQLSTATE `40001` serialization failure requiring retry | Single-writer lock prevents testing retryable conflict paths |
| Redis Lua `EVALSHA` & `SET NX PX` | Atomic server-side lock acquisition + millisecond TTL expiry | JS `Map` fakes miss race windows and TTL drift on multi-key ops |

## 2. Per-Test Database Isolation Strategies

Select based on whether the System Under Test opens independent connection-pool transactions:

| Isolation Strategy | Mechanics | Parallel-Safe? | Best Fit | Overhead/Test |
| --- | --- | --- | --- | --- |
| **Outer Transaction + Savepoint Rollback** | Share one DB connection; wrap test in `BEGIN` / `SAVEPOINT` -> `ROLLBACK` | Yes (1 connection/worker) | Repository/DAO & ORM layer tests without pooled HTTP threads | `2–8 ms` |
| **Schema-Per-Worker + Truncate** | Each worker uses `SET search_path TO worker_N`; `TRUNCATE ... RESTART IDENTITY CASCADE` in `beforeEach` | Yes (multi-worker safe) | Full HTTP/gRPC server suites using connection pools | `15–40 ms` |
| **Template DB Clone (`CREATE DATABASE ... TEMPLATE`)** | Run migrations once on `app_template`; clone fresh DB per test suite file | Yes | DDL migration & multi-schema multi-tenant suites | `60–150 ms` |
| **Fresh Container Per Test** | Boot new container per test case | Yes | **Avoid** except cluster failover tests (`> 3 s` overhead/test) | `3,000+ ms` |

## 3. Mandatory HTTP Auth & Multi-Tenant RBAC Matrix

For every protected endpoint (`GET /orgs/:orgId/invoices`, `POST /orgs/:orgId/refunds`, etc.), parameterize and execute this 5-row security matrix:

| Test Identity | Expected HTTP Status | Required Side-Effect Assertion |
| --- | --- | --- |
| No `Authorization` header / expired JWT | `401 Unauthorized` | `WWW-Authenticate` present; zero DB writes |
| Valid JWT, insufficient scope (`role=viewer` on mutation) | `403 Forbidden` | RFC 9457 error code `FORBIDDEN`; target row unchanged |
| Valid JWT, `role=admin` in **Org B** accessing **Org A** resource | `404 Not Found` (anti-IDOR) or `403` | Zero Org A field leakage in response body or headers |
| Valid JWT, authorized `role=admin` in **Org A**, invalid payload | `422 Unprocessable Entity` / `400` | Structured field-level validation array; transaction rolled back |
| Valid JWT, authorized `role=admin` in **Org A**, valid payload | `200 OK` / `201 Created` | Matches OpenAPI 3.1 schema; DB row & idempotency key persisted |

## 4. Consumer-Driven Contract Testing (Pact V4) Lifecycle

1. **Consumer Test (`pact-js` / `pact-python`)**:
   - Define interaction with `.given('invoice inv_901 exists in org_alpha')`, `.uponReceiving(...)`, and `.willRespondWith(...)`.
   - Use structural matchers (`like`, `uuid`, `iso8601DateTimeWithMillis`, `eachLike`) so provider data values can evolve freely while structural invariants stay locked.
   - Verify consumer HTTP client parses response and handles `404`/`422`/`503` gracefully.
2. **Broker Publication**:
   - Publish pact JSON with `--consumer-app-version $GIT_SHA --branch $GIT_BRANCH`.
3. **Provider Verification**:
   - Configure `consumerVersionSelectors: [{ mainBranch: true }, { deployedOrReleased: true }]` and `enablePending: true` so brand-new consumer pacts do not block unrelated provider PRs.
   - Implement deterministic `stateHandlers` that seed real PostgreSQL rows inside the provider's ephemeral Testcontainer.
4. **Deployment Gate**:
   - Run `pact-broker can-i-deploy --pacticipant billing-api --version $GIT_SHA --to-environment production` before releasing.

## 5. OpenAPI 3.1 Wire-Validation Checklist

- Compile OpenAPI schema once at suite startup (`openapi-response-validator` / `schemathesis` / `kin-openapi`).
- Enforce `additionalProperties: false` on response DTOs during test validation to catch accidental secret/PII field leaks (e.g., `passwordHash`, `stripeSecret`).
- Assert `Content-Type: application/json` (or `application/problem+json`) and exact `Cache-Control` / `Idempotency-Key` response headers where specified by contract.
