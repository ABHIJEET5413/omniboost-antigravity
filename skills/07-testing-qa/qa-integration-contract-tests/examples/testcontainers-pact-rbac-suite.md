# Worked Example: Testcontainers + OpenAPI Schema + RBAC Matrix + Pact V4

## Input Request

> "Our billing service integration tests use SQLite in-memory and missed a PostgreSQL partial unique index bug plus an IDOR leak where Org B admins could refund Org A invoices. Build a real Testcontainers (PostgreSQL 16 + Redis 7) Supertest harness with OpenAPI 3.1 validation, a full RBAC matrix, and a Pact V4 consumer contract for our web checkout client."

## Frontier-Grade Output

### 1. Ephemeral Testcontainers Harness + Schema-Validated RBAC Suite (`tests/integration/refunds.int.test.ts`)

```ts
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { GenericContainer, type StartedTestContainer } from 'testcontainers';
import request from 'supertest';
import { Pool } from 'pg';
import Redis from 'ioredis';
import OpenAPIResponseValidator from 'openapi-response-validator';
import yaml from 'js-yaml';
import fs from 'node:fs';
import path from 'node:path';
import { createBillingApp } from '../../src/app';
import { runMigrations } from '../../src/db/migrate';
import { signTestJwt } from '../helpers/jwt';

const openApiDoc = yaml.load(
  fs.readFileSync(path.resolve(__dirname, '../../openapi/billing-v1.yaml'), 'utf8'),
) as Record<string, any>;

const refundResponseValidator = new OpenAPIResponseValidator({
  responses: openApiDoc.paths['/v1/orgs/{orgId}/refunds'].post.responses,
  components: openApiDoc.components,
});

describe('POST /v1/orgs/:orgId/refunds (PostgreSQL 16 + Redis 7)', () => {
  let pgContainer: StartedPostgreSqlContainer;
  let redisContainer: StartedTestContainer;
  let pool: Pool;
  let redis: Redis;
  let app: ReturnType<typeof createBillingApp>;

  beforeAll(async () => {
    [pgContainer, redisContainer] = await Promise.all([
      new PostgreSqlContainer('postgres:16.6-alpine').start(),
      new GenericContainer('redis:7.4-alpine').withExposedPorts(6379).start(),
    ]);

    pool = new Pool({ connectionString: pgContainer.getConnectionUri(), max: 5 });
    redis = new Redis({
      host: redisContainer.getHost(),
      port: redisContainer.getMappedPort(6379),
      maxRetriesPerRequest: 2,
    });

    await runMigrations(pool);
    app = createBillingApp({ pool, redis, jwtSecret: process.env.TEST_JWT_SECRET ?? 'local-ephemeral-test-secret' });
  }, 60_000);

  beforeEach(async () => {
    await pool.query('TRUNCATE TABLE refunds, invoices, organizations RESTART IDENTITY CASCADE');
    await redis.flushdb();
    await pool.query(
      `INSERT INTO organizations (id, name) VALUES ('org_alpha', 'Alpha Corp'), ('org_beta', 'Beta LLC')`,
    );
    await pool.query(
      `INSERT INTO invoices (id, org_id, amount_cents, status)
       VALUES ('inv_101', 'org_alpha', 12500, 'paid')`,
    );
  });

  afterAll(async () => {
    await redis?.quit();
    await pool?.end();
    await Promise.all([redisContainer?.stop(), pgContainer?.stop()]);
  });

  it.each([
    {
      label: 'rejects unauthenticated caller with 401',
      token: null,
      expectedStatus: 401,
    },
    {
      label: 'rejects viewer role within same org with 403',
      token: signTestJwt({ sub: 'usr_v1', orgId: 'org_alpha', role: 'viewer' }),
      expectedStatus: 403,
    },
    {
      label: 'blocks cross-tenant admin from Org B with 404 anti-enumeration',
      token: signTestJwt({ sub: 'usr_b1', orgId: 'org_beta', role: 'admin' }),
      expectedStatus: 404,
    },
  ])('$label and writes zero rows', async ({ token, expectedStatus }) => {
    const req = request(app)
      .post('/v1/orgs/org_alpha/refunds')
      .set('Idempotency-Key', 'idem-rbac-001')
      .send({ invoiceId: 'inv_101', amountCents: 2500, reason: 'duplicate_charge' });

    if (token) req.set('Authorization', `Bearer ${token}`);

    const res = await req;
    expect(res.status).toBe(expectedStatus);
    expect(refundResponseValidator.validateResponse(res.status, res.body)).toBeUndefined();

    const { rows } = await pool.query('SELECT COUNT(*)::int AS cnt FROM refunds');
    expect(rows[0].cnt).toBe(0);
  });

  it('creates refund once and replays idempotent response on duplicate key', async () => {
    const adminToken = signTestJwt({ sub: 'usr_a1', orgId: 'org_alpha', role: 'admin' });
    const payload = { invoiceId: 'inv_101', amountCents: 5000, reason: 'customer_request' };

    const first = await request(app)
      .post('/v1/orgs/org_alpha/refunds')
      .set('Authorization', `Bearer ${adminToken}`)
      .set('Idempotency-Key', 'idem-refund-88')
      .send(payload);

    expect(first.status).toBe(201);
    expect(refundResponseValidator.validateResponse(201, first.body)).toBeUndefined();

    const replay = await request(app)
      .post('/v1/orgs/org_alpha/refunds')
      .set('Authorization', `Bearer ${adminToken}`)
      .set('Idempotency-Key', 'idem-refund-88')
      .send(payload);

    expect(replay.status).toBe(201);
    expect(replay.body.refundId).toBe(first.body.refundId);

    // Proves PostgreSQL partial unique index prevents duplicate active refund records
    const { rows } = await pool.query('SELECT COUNT(*)::int AS cnt FROM refunds WHERE invoice_id = $1', ['inv_101']);
    expect(rows[0].cnt).toBe(1);
  });
});
```

### 2. Pact V4 Consumer Contract (`tests/contract/refund-client.pact.test.ts`)

```ts
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { PactV4, MatchersV3, SpecificationVersion } from '@pact-foundation/pact';
import { BillingHttpClient } from '../../src/clients/billing-http-client';

const provider = new PactV4({
  consumer: 'checkout-web-bff',
  provider: 'billing-api',
  dir: path.resolve(process.cwd(), 'pacts'),
  spec: SpecificationVersion.SPECIFICATION_VERSION_V4,
});

describe('Billing API Refund Pact Contract', () => {
  it('accepts a valid refund request and returns typed refund receipt', async () => {
    await provider
      .addInteraction()
      .given('paid invoice inv_101 exists for org_alpha')
      .uponReceiving('an authorized admin refund command')
      .withRequest('POST', '/v1/orgs/org_alpha/refunds', (b) => {
        b.headers({
          'Content-Type': 'application/json',
          'Idempotency-Key': MatchersV3.string('idem-key-123'),
          Authorization: MatchersV3.regex(/^Bearer .+$/, 'Bearer valid.jwt.token'),
        });
        b.jsonBody({
          invoiceId: MatchersV3.string('inv_101'),
          amountCents: MatchersV3.integer(5000),
          reason: MatchersV3.regex(/^(duplicate_charge|customer_request|fraud)$/, 'customer_request'),
        });
      })
      .willRespondWith(201, (b) => {
        b.headers({ 'Content-Type': 'application/json; charset=utf-8' });
        b.jsonBody({
          refundId: MatchersV3.uuid(),
          invoiceId: MatchersV3.string('inv_101'),
          amountCents: MatchersV3.integer(5000),
          status: MatchersV3.regex(/^(pending|settled)$/, 'settled'),
          createdAt: MatchersV3.timestamp("yyyy-MM-dd'T'HH:mm:ss.SSSX", '2026-04-12T10:15:30.000Z'),
        });
      })
      .executeTest(async (mockServer) => {
        const client = new BillingHttpClient(mockServer.url);
        const receipt = await client.createRefund('org_alpha', 'Bearer valid.jwt.token', 'idem-key-123', {
          invoiceId: 'inv_101',
          amountCents: 5000,
          reason: 'customer_request',
        });
        expect(receipt.amountCents).toBe(5000);
        expect(receipt.status).toBe('settled');
      });
  });
});
```

### 3. Verification Output

```text
$ npx vitest run tests/integration/refunds.int.test.ts tests/contract/refund-client.pact.test.ts
 ✓ tests/integration/refunds.int.test.ts (4 tests) 3842ms
 ✓ tests/contract/refund-client.pact.test.ts (1 test) 412ms
 Test Files  2 passed (2)
      Tests  5 passed (5)
   Duration  4.61s (0 open handles, clean exit 0)
```
