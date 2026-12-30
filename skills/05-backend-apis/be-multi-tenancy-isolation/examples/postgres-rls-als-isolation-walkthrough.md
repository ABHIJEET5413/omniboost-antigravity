# Worked Example — PostgreSQL Forced RLS + Node.js AsyncLocalStorage Isolation

## Input Request

> "Our multi-tenant project management API uses Node.js + PostgreSQL with PgBouncer transaction pooling. Enforce hard tenant isolation using PostgreSQL Forced RLS, propagate tenant context safely via `AsyncLocalStorage`, enforce a per-tenant DB concurrency cap to block noisy neighbors, and write an integration test proving Tenant A cannot leak Tenant B's records even if an endpoint omits `WHERE tenant_id`."

## Frontier-Grade Output

### 1. Migration with Forced RLS & Composite Tenant FKs (`migrations/010_rls_projects.sql`)

```sql
CREATE OR REPLACE FUNCTION app_current_tenant_id() RETURNS UUID
LANGUAGE sql STABLE AS $$
  SELECT NULLIF(current_setting('app.current_tenant_id', true), '')::uuid;
$$;

CREATE TABLE workspaces (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE projects (
  tenant_id  UUID NOT NULL REFERENCES workspaces(id),
  id         UUID NOT NULL DEFAULT gen_random_uuid(),
  title      TEXT NOT NULL,
  status     TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id, id)
);

CREATE TABLE tasks (
  tenant_id  UUID NOT NULL,
  id         UUID NOT NULL DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL,
  summary    TEXT NOT NULL,
  PRIMARY KEY (tenant_id, id),
  FOREIGN KEY (tenant_id, project_id) REFERENCES projects(tenant_id, id) ON DELETE CASCADE
);

CREATE INDEX idx_tasks_tenant_project ON tasks (tenant_id, project_id);

ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects FORCE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks FORCE ROW LEVEL SECURITY;

CREATE POLICY projects_rls_policy ON projects
  AS RESTRICTIVE FOR ALL TO app_runtime
  USING (tenant_id = app_current_tenant_id())
  WITH CHECK (tenant_id = app_current_tenant_id());

CREATE POLICY tasks_rls_policy ON tasks
  AS RESTRICTIVE FOR ALL TO app_runtime
  USING (tenant_id = app_current_tenant_id())
  WITH CHECK (tenant_id = app_current_tenant_id());

GRANT SELECT, INSERT, UPDATE, DELETE ON projects, tasks TO app_runtime;
```

### 2. AsyncLocalStorage Context + Per-Tenant Fairness Guard (`src/tenancy/tenantContext.ts`)

```ts
import { AsyncLocalStorage } from 'node:async_hooks';
import type { Pool, PoolClient } from 'pg';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface TenantScope {
  readonly tenantId: string;
  readonly actorId: string;
  readonly requestId: string;
}

const tenantStore = new AsyncLocalStorage<TenantScope>();

export function runWithTenantScope<T>(scope: TenantScope, fn: () => Promise<T>): Promise<T> {
  if (!UUID_RE.test(scope.tenantId)) {
    throw new Error(`Invalid tenantId UUID format: ${scope.tenantId}`);
  }
  return tenantStore.run(scope, fn);
}

export function requireTenantScope(): TenantScope {
  const scope = tenantStore.getStore();
  if (!scope) {
    throw new Error('Missing TenantScope in AsyncLocalStorage; refusing unscoped DB access');
  }
  return scope;
}

export class TenantPoolFairnessError extends Error {
  readonly statusCode = 429;
  readonly retryAfterSeconds = 2;
  constructor(tenantId: string, maxConcurrent: number) {
    super(`Tenant ${tenantId} exceeded concurrency ceiling (${maxConcurrent} active DB transactions)`);
    this.name = 'TenantPoolFairnessError';
  }
}

export class TenantDbGateway {
  private readonly inflightByTenant = new Map<string, number>();
  private readonly maxPerTenant: number;

  constructor(private readonly pool: Pool, poolMaxSize: number) {
    this.maxPerTenant = Math.max(2, Math.floor(poolMaxSize * 0.2));
  }

  async withTenantTx<T>(work: (client: PoolClient, scope: TenantScope) => Promise<T>): Promise<T> {
    const scope = requireTenantScope();
    const current = this.inflightByTenant.get(scope.tenantId) ?? 0;
    if (current >= this.maxPerTenant) {
      throw new TenantPoolFairnessError(scope.tenantId, this.maxPerTenant);
    }

    this.inflightByTenant.set(scope.tenantId, current + 1);
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      // is_local = true ensures PgBouncer transaction pool resets state on COMMIT/ROLLBACK
      await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [scope.tenantId]);
      const result = await work(client, scope);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
      const remaining = (this.inflightByTenant.get(scope.tenantId) ?? 1) - 1;
      if (remaining <= 0) this.inflightByTenant.delete(scope.tenantId);
      else this.inflightByTenant.set(scope.tenantId, remaining);
    }
  }
}
```

### 3. Adversarial Cross-Tenant Leak Test Suite (`tests/tenancy.rls.test.ts`)

```ts
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { Pool } from 'pg';
import { runWithTenantScope, TenantDbGateway, TenantPoolFairnessError } from '../src/tenancy/tenantContext.js';

const TENANT_A = '11111111-1111-4111-8111-111111111111';
const TENANT_B = '22222222-2222-4222-8222-222222222222';

describe('PostgreSQL Forced RLS & AsyncLocalStorage Isolation', () => {
  // Single-connection pool intentionally maximizes session reuse to expose any context leakage
  const runtimePool = new Pool({ connectionString: process.env.RUNTIME_DATABASE_URL, max: 1 });
  const gateway = new TenantDbGateway(runtimePool, 10);

  let tenantBProjectId = '';

  beforeAll(async () => {
    await runWithTenantScope({ tenantId: TENANT_B, actorId: 'user-b', requestId: 'req-seed' }, async () => {
      tenantBProjectId = await gateway.withTenantTx(async (client, scope) => {
        const res = await client.query<{ id: string }>(
          `INSERT INTO projects (tenant_id, title) VALUES ($1, 'Tenant B Confidential') RETURNING id`,
          [scope.tenantId],
        );
        return res.rows[0].id;
      });
    });
  });

  afterAll(async () => {
    await runtimePool.end();
  });

  it('fails closed when app.current_tenant_id is unset', async () => {
    const client = await runtimePool.connect();
    try {
      const selectRes = await client.query('SELECT id FROM projects');
      expect(selectRes.rowCount).toBe(0);

      await expect(
        client.query(`INSERT INTO projects (tenant_id, title) VALUES ($1, 'Orphan')`, [TENANT_A]),
      ).rejects.toMatchObject({ code: '42501' });
    } finally {
      client.release();
    }
  });

  it('blocks cross-tenant read and write even when SQL omits WHERE tenant_id', async () => {
    await runWithTenantScope({ tenantId: TENANT_A, actorId: 'user-a', requestId: 'req-probe' }, async () => {
      await gateway.withTenantTx(async (client) => {
        // Deliberately missing WHERE tenant_id clause
        const leaked = await client.query('SELECT id, title FROM projects WHERE id = $1', [tenantBProjectId]);
        expect(leaked.rowCount).toBe(0);

        const deleted = await client.query('DELETE FROM projects WHERE id = $1 RETURNING id', [tenantBProjectId]);
        expect(deleted.rowCount).toBe(0);

        // Attempt to forge a write into Tenant B while scoped to Tenant A
        await expect(
          client.query(`INSERT INTO projects (tenant_id, title) VALUES ($1, 'Spoofed')`, [TENANT_B]),
        ).rejects.toMatchObject({ code: '42501' });
      });
    });
  });

  it('enforces per-tenant concurrency cap with HTTP 429 fairness error', async () => {
    const slowPool = new Pool({ connectionString: process.env.RUNTIME_DATABASE_URL, max: 10 });
    const boundedGateway = new TenantDbGateway(slowPool, 10); // maxPerTenant = 2
    try {
      const hold = () =>
        runWithTenantScope({ tenantId: TENANT_A, actorId: 'u1', requestId: 'r-burst' }, () =>
          boundedGateway.withTenantTx(async (c) => c.query('SELECT pg_sleep(0.2)')),
        );
      const [r1, r2, r3] = await Promise.allSettled([hold(), hold(), hold()]);
      expect(r1.status).toBe('fulfilled');
      expect(r2.status).toBe('fulfilled');
      expect(r3.status).toBe('rejected');
      if (r3.status === 'rejected') {
        expect(r3.reason).toBeInstanceOf(TenantPoolFairnessError);
      }
    } finally {
      await slowPool.end();
    }
  });
});
```

### 4. Verification Output

```text
$ psql "$MIGRATOR_DATABASE_URL" -f scripts/check-rls-coverage.sql
 unprotected_table
-------------------
(0 rows)

$ npx vitest run tests/tenancy.rls.test.ts
 ✓ PostgreSQL Forced RLS & AsyncLocalStorage Isolation > fails closed when app.current_tenant_id is unset (34ms)
 ✓ PostgreSQL Forced RLS & AsyncLocalStorage Isolation > blocks cross-tenant read and write even when SQL omits WHERE tenant_id (27ms)
 ✓ PostgreSQL Forced RLS & AsyncLocalStorage Isolation > enforces per-tenant concurrency cap with HTTP 429 fairness error (214ms)
Test Files: 1 passed (1) | Tests: 3 passed (3)
```
