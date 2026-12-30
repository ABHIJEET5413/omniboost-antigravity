# Worked Example: Core 01 — Deep Architect

## Input Request

> "Add outbound webhook delivery to our Node.js + PostgreSQL multi-tenant SaaS API so workspace admins can subscribe to `invoice.paid` and `member.removed` events. Deliveries must be signed, retried on failure, and never block our main HTTP request path."

---

## Frontier-Grade Output (`docs/SPEC.md`)

### 1. Executive Summary & Scope

- **Problem Statement**: Deliver tenant-scoped outbound webhooks (`invoice.paid`, `member.removed`) asynchronously with HMAC-SHA256 payload signatures, bounded exponential retries, and full delivery audit visibility without increasing latency on core API mutations.
- **Verified Manifests (Pre-Flight)**:
  - `package.json`: Node.js `22.x`, Express `4.21`, `pg` `8.13`, `zod` `3.23`, Vitest `2.1`.
  - No Redis or RabbitMQ service exists in `docker-compose.yml`.
- **Active Domain Packs**: `domain-fullstack` (API/RBAC/migrations), `domain-systems-devops` (backoff/circuit-breaker/worker shutdown), `domain-data-security` (SSRF defense & HMAC signing).

#### In-Scope Deliverables
1. Workspace-admin API endpoints to register, rotate secrets, list, and disable webhook endpoints (`POST/GET/PATCH/DELETE /api/v1/workspaces/:workspaceId/webhooks`).
2. Transactional outbox insertion when `invoice.paid` or `member.removed` commits.
3. Standalone polling worker delivering signed JSON payloads with exponential backoff + jitter (max 6 attempts) and dead-letter status.

#### Explicit Non-Goals
- Custom user-defined payload transformations (GraphQL/Jinja templates).
- Sub-second streaming guarantees (SLA is p95 delivery initiation <= 5 seconds).
- Adding a separate RabbitMQ/Kafka cluster in this phase.

#### Explicit Assumptions
| ID | Assumption | Impact if False | Verification Method |
| --- | --- | --- | --- |
| A-01 | Peak event rate is <= 200 events/minute across all tenants | Outbox polling may need partitioned queues | Check current `audit_logs` write rate in PostgreSQL |
| A-02 | Receiver endpoints respond within 5 seconds | Worker concurrency pool saturates | Enforce strict 5,000 ms `AbortSignal.timeout` per attempt |

### 2. Requirements & Quantitative Constraints

| ID | Type | Specification | Acceptance Verification |
| --- | --- | --- | --- |
| FR-01 | Functional | Only workspace `OWNER` or `ADMIN` can manage webhook endpoints | Integration test returns `403` for `MEMBER` and cross-tenant tokens |
| FR-02 | Functional | Every delivery sends `X-Webhook-Id`, `X-Webhook-Timestamp`, and `X-Webhook-Signature` (`sha256=<hmac>`) | Unit test verifies receiver signature check passes and tampered payload fails |
| FR-03 | Functional | Outgoing webhook URLs reject private/loopback IP ranges (`127.0.0.0/8`, `10.0.0.0/8`, `169.254.169.254`, `::1`) after DNS resolution | Unit + SSRF integration test rejects metadata & localhost targets |
| NFR-01 | Latency | Core API mutation p95 overhead <= 10 ms (single in-transaction `INSERT`) | Benchmark before/after outbox write |
| NFR-02 | Reliability | Zero lost events on process crash; duplicate-safe delivery via `event_id` | Kill worker mid-batch; verify `SKIP LOCKED` reclaims lease cleanly |
| NFR-03 | Security | Webhook signing secrets stored encrypted at rest; never logged in plaintext | `check-stubs.mjs` + log assertion test |

### 3. Architectural Alternatives & Tradeoff Matrix

#### Option A: PostgreSQL Transactional Outbox + `FOR UPDATE SKIP LOCKED` Worker
- **Mechanism**: Core domain mutations insert an event row into `webhook_deliveries` inside the same SQL transaction as the business change. A stateless worker polls due rows with `FOR UPDATE SKIP LOCKED`, signs and posts over HTTPS, and updates attempt status/next retry timestamp.
- **Strengths**: Atomic consistency between business write and event creation (zero dual-write race); zero new infrastructure to deploy; trivial SQL inspection for failed deliveries.
- **Weaknesses**: Polling adds minor DB load (mitigated via partial index on `status = 'pending'`); throughput ceilings around ~500 deliveries/sec per Postgres node.

#### Option B: Direct Redis/BullMQ Enqueue After DB Commit
- **Mechanism**: After PostgreSQL commits, application enqueues a job into Redis/BullMQ.
- **Strengths**: Lower delivery dispatch latency (~50 ms); rich built-in job UI.
- **Weaknesses**: Introduces dual-write failure window (DB commits, process crashes before Redis enqueue -> silently lost event); requires provisioning, securing, and monitoring Redis in `docker-compose.yml` and production.

| Criterion (Weight) | Option A (PG Outbox) | Option B (Redis Queue) | Rationale |
| --- | --- | --- | --- |
| Data Integrity (35%) | 5 | 2 | Single ACID transaction guarantees no orphaned or lost events |
| Operational Simplicity (25%) | 5 | 2 | Reuses existing PostgreSQL; zero new broker ops |
| Performance Fit (20%) | 4 | 5 | 200 events/min is < 1% of PG `SKIP LOCKED` capacity |
| Security & Auditability (20%) | 5 | 3 | Delivery history and retries queryable via tenant-scoped SQL |

- **Selected Design**: **Option A (PostgreSQL Transactional Outbox)**. Reversal trigger: migrate dispatch transport to a dedicated queue only if sustained volume exceeds 300 deliveries/sec.

### 4. Failure Modes & Rollback Plan

| Failure Mode | Detection Signal | Mitigation / Fallback | Rollback Path |
| --- | --- | --- | --- |
| Receiver returns 5xx or times out | Non-2xx status or `TimeoutError` | Exponential backoff (`30s * 2^attempt` + 0–20% jitter), mark `dead_letter` after 6 attempts | Admin clicks manual replay after fixing receiver |
| SSRF attempt via DNS rebinding | Resolved IP hits RFC1918 / link-local blocklist | Resolve DNS before connect and validate socket remote IP; disable HTTP redirects | Auto-disable endpoint and record security audit event |
| Worker crash holding row lease | `locked_until < NOW()` while `status = 'in_flight'` | Lease expiry (60 s) allows healthy worker to reclaim row | Restart worker container; zero manual intervention |
| Bad schema migration | Migration command exits non-zero | Additive tables only (`webhook_endpoints`, `webhook_deliveries`) | Drop new tables via down-migration; zero impact on existing tables |

### 5. Phased Atomic Execution Plan

| Milestone | Scope | Target Files (<= 3 per cycle) | Verification Command | Exit Criteria |
| --- | --- | --- | --- | --- |
| M1 | Schematics & Logical ERD | `docs/SCHEMATICS.md` | `node scripts/validate-diagrams.mjs` | SRH, HLD, ERD, happy+retry sequence pass |
| M2 | Reversible SQL Migration | `db/migrations/014_webhooks.up.sql`, `db/migrations/014_webhooks.down.sql` | `npm run db:migrate && npm run db:rollback && npm run db:migrate` | Clean up/down/up cycle |
| M3 | Signing & SSRF Guard | `src/webhooks/signer.ts`, `src/webhooks/ssrfGuard.ts`, `tests/webhooks/security.test.ts` | `npm run typecheck && npx vitest run tests/webhooks/security.test.ts` | HMAC + RFC1918/metadata blocks verified |
| M4 | Admin CRUD + RBAC | `src/webhooks/routes.ts`, `src/webhooks/schemas.ts`, `tests/webhooks/routes.test.ts` | `npm run typecheck && npx vitest run tests/webhooks/routes.test.ts` | Zod validation & 403 RBAC checks pass |
| M5 | Outbox Worker & Shutdown | `src/webhooks/worker.ts`, `tests/webhooks/worker.test.ts` | `npm run lint && npm test` | Retry/backoff, lease reclaim, SIGTERM drain pass |
| M6 | Adversarial QA & State | `docs/AUDIT_REPORT.md`, `PROJECT_STATE.md` | `node scripts/check-stubs.mjs && npm test` | Zero stubs, zero P0/P1 defects |
