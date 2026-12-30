---
name: be-multi-tenancy-isolation
category: 05-backend-apis
tags: [multi-tenancy, postgres-rls, async-local-storage, noisy-neighbor]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces hard multi-tenant SaaS data and compute isolation using PostgreSQL Row-Level Security
  (RLS), request-scoped AsyncLocalStorage or contextvars propagation, pooled-vs-silo topology
  selection, tenant fairness quotas, and cross-tenant leak suites.
  Use when designing PostgreSQL RLS policies, binding `SET LOCAL` tenant session variables per
  transaction, propagating tenant context via `AsyncLocalStorage` or `contextvars`, isolating
  shared connection pools from tenant leakage, enforcing noisy-neighbor compute fairness, or
  writing automated cross-tenant data-leak integration probes.
  Do not use when building per-endpoint RBAC/ABAC role matrices (use be-auth-rbac-abac),
  tuning general PostgreSQL B-tree indexes unrelated to tenancy (use db-postgres-schema-indexing),
  building global IP/API rate limiters (use be-rate-limiting-abuse), designing Redis cache
  eviction policies (use be-caching-redis-patterns), or authoring double-entry billing ledgers
  (use be-payments-billing-ledger).
---

# Backend Multi-Tenancy & Data/Compute Isolation

A single forgotten `WHERE tenant_id = $1` clause or a pooled database connection carrying a stale session variable turns a minor bug into a cross-customer breach. Isolation must be enforced at the database engine boundary, bound strictly to transaction scope, and verified continuously by adversarial cross-tenant test harnesses.

## Pre-Flight Inspection Gate

Inspect tenancy boundaries before creating tables, repositories, or background consumers:

1. **Database Role Privileges**: Connect with the application database user and verify `rolsuper = false` AND `rolbypassrls = false` in `pg_roles`. An app connecting as a table owner without `FORCE ROW LEVEL SECURITY` silently bypasses every policy.
2. **Connection Pooler Mode**: Check whether PgBouncer / RDS Proxy runs in `transaction` or `session` pooling mode—`SET app.tenant_id` (session-scoped) leaks across tenants in transaction pools; only `SET LOCAL` inside an explicit transaction is safe.
3. **Context Propagation Audit**: Locate every async boundary (HTTP entry, message queue consumer, cron job, `EventEmitter`, worker threads) and verify how `tenantId` is injected and cleared via `AsyncLocalStorage` (Node.js) or `contextvars.ContextVar` (Python).
4. **Shared Resource Blast Radius**: Inventory shared Redis instances, S3 buckets, search indexes, and background queues to confirm mandatory tenant key prefixes and per-tenant concurrency ceilings.

## Deterministic Execution Protocol

Follow these isolation layers in order (consult [references/rls-tenant-context-playbook.md](references/rls-tenant-context-playbook.md)):

1. **Select Isolation Topology by Regulatory & Scale Tier**:
   - Default to **Pooled Tables + PostgreSQL RLS** for high-density B2B SaaS (`100` to `100,000+` tenants); adopt **Database-per-Tenant (Silo)** only for contractual data-residency or dedicated-encryption-key enterprise tiers. Avoid Schema-per-Tenant above `500` tenants due to catalog bloat and migration fan-out time.
2. **Mandate Composite Tenant Keys & Forced RLS**:
   - Include `tenant_id UUID NOT NULL` on every tenant-owned table, index `(tenant_id, id)` and `(tenant_id, <lookup_col>)` with `tenant_id` as the leading column, and declare composite foreign keys `FOREIGN KEY (tenant_id, parent_id) REFERENCES parents(tenant_id, id)`.
   - Enable **both** `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` and `ALTER TABLE ... FORCE ROW LEVEL SECURITY`, with fail-closed policies comparing `tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid`.
3. **Bind Tenant Context Atomically to Each Transaction**:
   - Populate `AsyncLocalStorage` / `contextvars` once from the server-verified principal (never from an unverified header unless validated against the caller's membership).
   - Wrap every database access in a `withTenantTx(tenantId, fn)` helper that begins a transaction, executes `SELECT set_config('app.current_tenant_id', $1, true)` (`is_local = true`), runs queries, and commits/rolls back so pooled connections return completely clean.
4. **Isolate Background Jobs, Caches & Compute Fairness**:
   - Require `tenantId` in every queue payload schema; re-enter `AsyncLocalStorage` / `withTenantTx` inside workers before touching storage.
   - Enforce per-tenant in-flight job concurrency caps (e.g., max `20%` of worker slots per tenant) and fair-queuing/weighted round-robin scheduling so one tenant's bulk import cannot starve peers.
5. **Prove Isolation with Adversarial Leak Tests**:
   - Run automated tests asserting: (a) missing `app.current_tenant_id` returns `0` rows on `SELECT` and raises RLS violation (`42501`) on `INSERT`, (b) Tenant A cannot read, update, or delete Tenant B's UUID even when executing a raw query lacking a `WHERE tenant_id` predicate, and (c) consecutive pooled queries for Tenant A then Tenant B carry zero residual state.

## Quantitative & Structural Guardrails

- **100% RLS Coverage on Tenant Tables**: Every table containing `tenant_id` has `relrowsecurity = true` AND `relforcerowsecurity = true` verified by a CI schema introspection query.
- **Zero Bypass Roles in Runtime**: Runtime DB connection role has `rolsuper = false` and `rolbypassrls = false`; migrations run under a separate privileged CI role.
- **Fail-Closed Empty Context**: Querying any tenant table without calling `set_config('app.current_tenant_id', ..., true)` returns exactly `0` rows (`SELECT`) and rejects writes with PostgreSQL `SQLSTATE 42501`.
- **Noisy-Neighbor Concurrency Cap**: No single tenant may occupy `> 25%` of shared worker concurrency or `> 20%` of DB pool active connections during burst load; excess work queues or receives HTTP `429` with `Retry-After`.
- **Zero Cross-Tenant Spill in Leak Suite**: `100%` of tenant tables pass automated dual-tenant read/write/update/delete isolation assertions on every PR.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Issuing session-level `SET app.current_tenant_id = ...` without `LOCAL` on a pooled database connection (leaks Tenant A's identity to Tenant B's next request).
- **Strictly Forbidden**: Running application queries as PostgreSQL superuser, `rds_superuser`, or table owner without `FORCE ROW LEVEL SECURITY`.
- **Strictly Forbidden**: Relying solely on ORM middleware or developer memory to append `WHERE tenant_id = ?` while omitting database-enforced RLS and composite FKs.
- **Strictly Forbidden**: Reading `X-Tenant-Id` from an HTTP header or request body without verifying that the authenticated principal belongs to that tenant.
- **Strictly Forbidden**: Sharing unscoped cache keys (`user:123` instead of `t:{tenantId}:user:123`) or unbounded global FIFO queues where one tenant can starve all other tenants.

## Progressive References & Worked Example

- Isolation topologies, PostgreSQL RLS internals, PgBouncer safety & fair queuing playbook: [references/rls-tenant-context-playbook.md](references/rls-tenant-context-playbook.md)
- Complete worked implementation (PostgreSQL forced RLS + Node.js `AsyncLocalStorage` transaction wrapper + leak test suite): [examples/postgres-rls-als-isolation-walkthrough.md](examples/postgres-rls-als-isolation-walkthrough.md)
