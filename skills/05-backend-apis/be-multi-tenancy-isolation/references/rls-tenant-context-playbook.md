# Multi-Tenancy Isolation, PostgreSQL RLS & Fairness Playbook

## 1. Tenancy Topology Decision Matrix

| Criterion | Pooled Tables + Forced RLS | Schema-per-Tenant | Database-per-Tenant (Silo) |
| --- | --- | --- | --- |
| Sweet-spot tenant count | `10` to `500,000+` | `< 500` | `1` to `200` enterprise silos |
| Migration complexity | Single migration (`O(1)`) | Loops over `N` schemas (`O(N)` lock risk) | Orchestrated fleet rollout (`O(N)`) |
| Connection pool efficiency | Maximal (single shared pool) | High (`search_path` switching peril) | Low (pool fragmentation per DB) |
| Blast radius of missing filter | Blocked at DB engine (RLS) | Blocked if `search_path` never leaks | Physical DB separation |
| Per-tenant KMS key / region | Application-level envelope encryption | Application-level envelope encryption | Native per-DB region & KMS key |
| Backup & single-tenant restore | Logical export (`COPY WHERE tenant_id`) | `pg_dump -n schema_x` | Native PITR snapshot restore |

## 2. Fail-Closed PostgreSQL RLS Policy Pattern

Always separate the **migration owner role** (`app_migrator`) from the **runtime role** (`app_runtime`), and make policies fail closed when the GUC is unset or empty.

```sql
-- Role separation
CREATE ROLE app_runtime NOINHERIT LOGIN PASSWORD '<REDACTED>'; -- inject via secret manager
ALTER ROLE app_runtime NOBYPASSRLS NOSUPERUSER;

-- Helper function (STABLE so planner evaluates once per statement, enabling index scans!)
CREATE OR REPLACE FUNCTION current_tenant_uuid() RETURNS UUID
LANGUAGE sql STABLE AS $$
  SELECT NULLIF(current_setting('app.current_tenant_id', true), '')::uuid;
$$;

-- Apply to every tenant table
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects FORCE ROW LEVEL SECURITY;

CREATE POLICY projects_tenant_isolation ON projects
  AS RESTRICTIVE
  FOR ALL
  TO app_runtime
  USING (tenant_id = current_tenant_uuid())
  WITH CHECK (tenant_id = current_tenant_uuid());
```

### Critical Performance & Planner Rules for RLS
- Mark `current_tenant_uuid()` as `STABLE` (never `VOLATILE`), otherwise PostgreSQL re-evaluates it per row and falls back to sequential scans.
- Lead every secondary B-tree index with `tenant_id` (e.g., `CREATE INDEX idx_projects_tenant_status ON projects (tenant_id, status, created_at DESC)`) so the RLS predicate turns into an Index Cond instead of a post-scan Filter.
- Declare composite foreign keys `(tenant_id, parent_id)` so a buggy join or crafted payload can never link a row in Tenant A to a parent row in Tenant B.

## 3. CI Schema Introspection Gate

Run this SQL check in CI after migrations; exit non-zero if any row returns:

```sql
SELECT c.relname AS unprotected_table
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
JOIN pg_attribute a ON a.attrelid = c.oid
WHERE n.nspname = 'public'
  AND c.relkind = 'r'
  AND a.attname = 'tenant_id'
  AND NOT a.attisdropped
  AND (NOT c.relrowsecurity OR NOT c.relforcerowsecurity);
```

## 4. Context Propagation Across Runtimes

| Runtime | Propagation Primitive | Entry Point | Pitfall to Eliminate |
| --- | --- | --- | --- |
| Node.js 20+ | `node:async_hooks` `AsyncLocalStorage` | HTTP auth hook / queue worker wrapper | Callback-based legacy drivers (`pg` callbacks without `AsyncResource`) dropping async context |
| Python 3.11+ | `contextvars.ContextVar` | ASGI middleware / Celery task signal | Spawning `ThreadPoolExecutor` tasks without `copy_context().run(...)` |
| Go 1.22+ | `context.Context` with unexported typed key | Middleware / gRPC interceptor | Storing `tenantID` in package globals or long-lived struct fields |

### PgBouncer & Transaction Pooling Safety
- `SET LOCAL` (or `SELECT set_config('app.current_tenant_id', $1, true)`) is scoped strictly to the active SQL transaction and automatically discarded at `COMMIT` or `ROLLBACK`.
- Never execute tenant queries outside an explicit `BEGIN ... COMMIT` block when using transaction pooling (`pool_mode = transaction`); autocommit resets `SET LOCAL` immediately after the `set_config` statement finishes.

## 5. Noisy-Neighbor Fairness Controls

```mermaid
flowchart LR
    Req["Incoming Tenant Request"] --> Auth["Verify Principal & Tenant Membership"]
    Auth --> Quota["Per-Tenant Concurrency & Rate Gate"]
    Quota -->|"Exceeds 20% Pool / Burst Cap"| Reject["HTTP 429 + Retry-After"]
    Quota -->|"Admitted"| ALS["Enter AsyncLocalStorage Tenant Context"]
    ALS --> Tx["BEGIN + set_config LOCAL tenant_id"]
    Tx --> RLS["PostgreSQL Forced RLS Enforcement"]
```

- **Database Connection Partitioning**: Guard per-tenant active DB transactions using an in-memory or Redis semaphore capped at `floor(POOL_MAX * 0.20)` (minimum `2`) so one tenant running slow analytical exports cannot exhaust `pg.Pool`.
- **Weighted Fair Queuing for Workers**: Partition background jobs by `tenant_id` (e.g., Redis Stream consumer groups or BullMQ Pro / weighted round-robin dispatcher) so a tenant enqueueing `50,000` emails does not delay another tenant's `1` password reset.
- **Storage & Cache Namespacing**: Enforce `t:<tenant_uuid>:<namespace>:<key>` for Redis keys and `s3://bucket/tenants/<tenant_uuid>/<object_key>` with IAM session policy prefix checks for object storage.
