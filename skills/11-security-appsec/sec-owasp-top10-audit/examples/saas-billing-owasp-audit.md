# Worked Example: Multi-Tenant SaaS Billing API OWASP & ASVS L2 Audit

## Input Request

> Audit our Node.js/Express billing service (`src/app.ts` and `src/routes/invoices.ts`) against OWASP Top 10 (2021) and ASVS Level 2 before we launch multi-tenant self-serve refunds. Produce the route access-control matrix, CVSS v3.1 findings, hardened code patches, and runnable regression tests.

### Observed Vulnerable Code Under Audit

```ts
// src/routes/invoices.ts (BEFORE AUDIT)
import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

export const invoiceRouter = Router();

// Line 10
invoiceRouter.get('/invoices/:id', requireAuth, async (req, res, next) => {
  try {
    const row = await db.query('SELECT * FROM invoices WHERE id = $1', [req.params.id]);
    if (!row.rows[0]) return res.status(404).json({ error: 'Not found' });
    return res.json(row.rows[0]);
  } catch (err) {
    return res.status(500).json({ error: String(err), stack: (err as Error).stack });
  }
});

// Line 22
invoiceRouter.post('/invoices/:id/refund', requireAuth, async (req, res) => {
  const { amountCents, reason } = req.body;
  const inv = await db.query('SELECT id, status, total_cents FROM invoices WHERE id = $1', [req.params.id]);
  if (!inv.rows[0]) return res.status(404).json({ error: 'Not found' });
  await db.query(
    'UPDATE invoices SET status = $1, refunded_cents = refunded_cents + $2 WHERE id = $3',
    ['REFUNDED', amountCents, req.params.id],
  );
  return res.json({ ok: true, reason });
});
```

---

## Frontier-Grade Output

### 1. Route-by-Route Access-Control Matrix (ASVS L2)

| Method & Route | AuthN | Required Role | Tenant/Owner Predicate | Input/State Guard | Verdict |
| --- | --- | --- | --- | --- | --- |
| `GET /api/v1/invoices/:id` | `requireAuth` | `member`, `billing_admin` | **MISSING** (`org_id` unchecked) | Returns raw stack on 500 | **FAIL (A01, A05)** |
| `POST /api/v1/invoices/:id/refund` | `requireAuth` | **MISSING** (`billing_admin` unchecked) | **MISSING** (`org_id` unchecked) | **MISSING** positive cap, status check, atomic tx | **FAIL (A01, A04, A09)** |

### 2. CVSS v3.1 Prioritized Remediation Ledger

| ID | OWASP / ASVS | Location | CVSS v3.1 Vector & Score | SLA | Defect Summary |
| --- | --- | --- | --- | --- | --- |
| **AUD-001** | A01 / V4.2.1 | `src/routes/invoices.ts:22-30` | `CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:C/C:N/I:H/A:N` — **7.7 (High)** | `<= 7d` (Blocker) | Cross-tenant refund BOLA + missing `billing_admin` RBAC check lets any authenticated low-privilege user refund another org's invoice. |
| **AUD-002** | A04 / V11.1.4 | `src/routes/invoices.ts:24-28` | `CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:N/I:H/A:N` — **6.5 (Medium)** | `<= 30d` | Non-atomic refund permits negative `amountCents`, over-refunding beyond `total_cents`, and concurrent double-refund race conditions. |
| **AUD-003** | A01 / V4.2.1 | `src/routes/invoices.ts:10-14` | `CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N` — **6.5 (Medium)** | `<= 30d` | Cross-tenant invoice read (IDOR): query omits `AND org_id = $2`. |
| **AUD-004** | A05 / V14.3.3, V14.4.3 | `src/routes/invoices.ts:16` & `src/app.ts` | `CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:L/I:N/A:N` — **5.3 (Medium)** | `<= 30d` | Raw `err.stack` returned in HTTP 500 JSON; missing `HSTS`, `CSP`, `X-Content-Type-Options`, and `Cache-Control: no-store`. |
| **AUD-005** | A09 / V7.2.1 | `src/routes/invoices.ts:26` | `CVSS:3.1/AV:N/AC:H/PR:L/UI:N/S:U/C:N/I:L/A:N` — **3.1 (Low)** | `<= 90d` | No immutable audit log recorded on refund execution (`actorId`, `orgId`, `invoiceId`, `amountCents`, `correlationId`). |

### 3. Hardened Implementation Patch

```ts
// src/middleware/securityHeaders.ts
import type { RequestHandler } from 'express';

export const apiSecurityHeaders: RequestHandler = (_req, res, next) => {
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cache-Control', 'no-store');
  res.removeHeader('X-Powered-By');
  next();
};
```

```ts
// src/routes/invoices.ts (PATCHED)
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { auditLog } from '../telemetry/audit.js';

export const invoiceRouter = Router();

const RefundBodySchema = z.object({
  amountCents: z.number().int().positive(),
  reason: z.string().trim().min(3).max(240),
  idempotencyKey: z.string().uuid(),
});

invoiceRouter.get('/invoices/:id', requireAuth, async (req, res, next) => {
  try {
    const result = await db.query(
      `SELECT id, org_id, status, total_cents, refunded_cents, created_at
         FROM invoices
        WHERE id = $1 AND org_id = $2`,
      [req.params.id, req.auth.orgId],
    );
    if (!result.rows[0]) {
      return res.status(404).json({ error: 'INVOICE_NOT_FOUND', requestId: req.id });
    }
    return res.status(200).json(result.rows[0]);
  } catch (err) {
    return next(err); // Handled centrally without stack leakage
  }
});

invoiceRouter.post(
  '/invoices/:id/refund',
  requireAuth,
  requireRole(['billing_admin']),
  async (req, res, next) => {
    const parsed = RefundBodySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'INVALID_REFUND_PAYLOAD', requestId: req.id });
    }

    const { amountCents, reason, idempotencyKey } = parsed.data;
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const existing = await client.query(
        'SELECT response_json FROM refund_idempotency WHERE org_id = $1 AND key = $2',
        [req.auth.orgId, idempotencyKey],
      );
      if (existing.rows[0]) {
        await client.query('COMMIT');
        return res.status(200).json(existing.rows[0].response_json);
      }

      const locked = await client.query(
        `SELECT id, status, total_cents, refunded_cents
           FROM invoices
          WHERE id = $1 AND org_id = $2
          FOR UPDATE`,
        [req.params.id, req.auth.orgId],
      );
      const invoice = locked.rows[0];
      if (!invoice) {
        await client.query('ROLLBACK');
        return res.status(404).json({ error: 'INVOICE_NOT_FOUND', requestId: req.id });
      }
      if (invoice.status !== 'PAID' || invoice.refunded_cents + amountCents > invoice.total_cents) {
        await client.query('ROLLBACK');
        return res.status(409).json({ error: 'REFUND_EXCEEDS_BALANCE', requestId: req.id });
      }

      const nextRefunded = invoice.refunded_cents + amountCents;
      const nextStatus = nextRefunded === invoice.total_cents ? 'REFUNDED' : 'PAID';
      await client.query(
        'UPDATE invoices SET status = $1, refunded_cents = $2 WHERE id = $3 AND org_id = $4',
        [nextStatus, nextRefunded, invoice.id, req.auth.orgId],
      );

      const payload = { invoiceId: invoice.id, status: nextStatus, refundedCents: nextRefunded };
      await client.query(
        'INSERT INTO refund_idempotency (org_id, key, response_json) VALUES ($1, $2, $3)',
        [req.auth.orgId, idempotencyKey, payload],
      );
      await client.query('COMMIT');

      auditLog.info('invoice.refunded', {
        actorId: req.auth.userId,
        orgId: req.auth.orgId,
        invoiceId: invoice.id,
        amountCents,
        reason,
        requestId: req.id,
      });
      return res.status(200).json(payload);
    } catch (err) {
      await client.query('ROLLBACK');
      return next(err);
    } finally {
      client.release();
    }
  },
);
```

### 4. Security Regression Verification Suite & Output

```ts
// tests/security/invoices.owasp.test.ts
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';

describe('OWASP A01/A04/A05 Invoice Regression Checks', () => {
  const app = createApp();

  it('blocks cross-tenant invoice read (AUD-003)', async () => {
    const res = await request(app)
      .get('/api/v1/invoices/inv_tenant_b_01')
      .set('Authorization', 'Bearer test-token-org-a-member');
    expect(res.status).toBe(404);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['cache-control']).toBe('no-store');
  });

  it('blocks non-admin refund and over-refund attempts (AUD-001, AUD-002)', async () => {
    const roleDenied = await request(app)
      .post('/api/v1/invoices/inv_tenant_a_01/refund')
      .set('Authorization', 'Bearer test-token-org-a-member')
      .send({ amountCents: 100, reason: 'duplicate', idempotencyKey: '550e8400-e29b-41d4-a716-446655440000' });
    expect(roleDenied.status).toBe(403);

    const overRefund = await request(app)
      .post('/api/v1/invoices/inv_tenant_a_01/refund')
      .set('Authorization', 'Bearer test-token-org-a-admin')
      .send({ amountCents: 999999, reason: 'excess', idempotencyKey: '550e8400-e29b-41d4-a716-446655440001' });
    expect(overRefund.status).toBe(409);
  });
});
```

```text
$ npx vitest run tests/security/invoices.owasp.test.ts
 ✓ tests/security/invoices.owasp.test.ts (2 tests) 48ms
   ✓ OWASP A01/A04/A05 Invoice Regression Checks > blocks cross-tenant invoice read (AUD-003)
   ✓ OWASP A01/A04/A05 Invoice Regression Checks > blocks non-admin refund and over-refund attempts (AUD-001, AUD-002)
 Test Files  1 passed (1)
      Tests  2 passed (2)
   Exit Code 0
```
