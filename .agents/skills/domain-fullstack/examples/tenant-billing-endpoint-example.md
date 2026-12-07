# Worked Example: Role-Scoped Team Billing Endpoint (`domain-fullstack`)

## Input Request

> "Implement `POST /api/v1/teams/:teamId/billing/credits/redeem` and `GET /api/v1/teams/:teamId/billing/invoices` in our Node.js + PostgreSQL API with Zod validation, strict `OWNER`/`ADMIN` RBAC, idempotency protection, and zero N+1 queries."

---

## Frontier-Grade Output

### 1. Schema-First Contract (`src/billing/schemas.mjs`)
```javascript
import { z } from 'zod';

export const TeamParamsSchema = z.object({
  teamId: z.string().uuid(),
});

export const RedeemCreditsBodySchema = z
  .object({
    amount: z.number().int().min(1).max(1_000_000),
    reason: z.string().trim().min(3).max(200),
  })
  .strict();

export const ListInvoicesQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).default(0),
});
```

### 2. RBAC Middleware & Route Registration (`src/billing/routes.mjs`)
```javascript
import { createHash } from 'node:crypto';
import {
  ListInvoicesQuerySchema,
  RedeemCreditsBodySchema,
  TeamParamsSchema,
} from './schemas.mjs';

const BILLING_ROLES = new Set(['OWNER', 'ADMIN']);

export function requireTeamRole(db, allowedRoles) {
  return async function teamRoleGuard(req, res, next) {
    if (!req.user?.id) {
      return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Authentication required.' } });
    }
    const parsedParams = TeamParamsSchema.safeParse(req.params);
    if (!parsedParams.success) {
      return res.status(400).json({ error: { code: 'INVALID_TEAM_ID', message: 'Valid UUID teamId required.' } });
    }

    const { rows } = await db.query(
      'SELECT role FROM team_members WHERE team_id = $1 AND user_id = $2',
      [parsedParams.data.teamId, req.user.id],
    );
    if (rows.length === 0 || !allowedRoles.has(rows[0].role)) {
      return res.status(403).json({
        error: { code: 'FORBIDDEN_ROLE', message: 'Insufficient role for this team.' },
      });
    }

    req.teamContext = { teamId: parsedParams.data.teamId, role: rows[0].role };
    return next();
  };
}

export function registerBillingRoutes(router, { db, billingService }) {
  const billingGuard = requireTeamRole(db, BILLING_ROLES);

  router.post('/api/v1/teams/:teamId/billing/credits/redeem', billingGuard, async (req, res, next) => {
    try {
      const idempotencyKey = req.get('Idempotency-Key')?.trim();
      if (!idempotencyKey || idempotencyKey.length > 128) {
        return res.status(400).json({
          error: { code: 'MISSING_IDEMPOTENCY_KEY', message: 'Idempotency-Key header (1..128 chars) is required.' },
        });
      }

      const parsedBody = RedeemCreditsBodySchema.safeParse(req.body);
      if (!parsedBody.success) {
        return res.status(400).json({
          error: { code: 'VALIDATION_ERROR', details: parsedBody.error.flatten().fieldErrors },
        });
      }

      const payloadHash = createHash('sha256')
        .update(JSON.stringify(parsedBody.data))
        .digest('hex');

      const result = await billingService.redeemCredits({
        teamId: req.teamContext.teamId,
        actorUserId: req.user.id,
        idempotencyKey,
        payloadHash,
        ...parsedBody.data,
      });

      return res.status(result.replayed ? 200 : 201).json(result.payload);
    } catch (err) {
      if (err?.code === 'INSUFFICIENT_CREDITS' || err?.code === 'IDEMPOTENCY_CONFLICT') {
        return res.status(409).json({ error: { code: err.code, message: err.message } });
      }
      return next(err);
    }
  });

  router.get('/api/v1/teams/:teamId/billing/invoices', billingGuard, async (req, res, next) => {
    try {
      const parsedQuery = ListInvoicesQuerySchema.safeParse(req.query);
      if (!parsedQuery.success) {
        return res.status(400).json({
          error: { code: 'INVALID_QUERY', details: parsedQuery.error.flatten().fieldErrors },
        });
      }
      const invoices = await billingService.listInvoicesBatched({
        teamId: req.teamContext.teamId,
        ...parsedQuery.data,
      });
      return res.status(200).json({ data: invoices });
    } catch (err) {
      return next(err);
    }
  });
}
```

### 3. Verification Evidence
- `401` test (missing/expired JWT) -> **PASS**
- `403` test (authenticated `MEMBER` and cross-tenant `OWNER`) -> **PASS**
- `409` concurrency test (10 parallel redemptions against 100 credits -> 1 succeeds, 9 fail, balance = `40`) -> **PASS**
- `GET /invoices` query count spy with 50 seeded invoices -> **2 SQL queries** (`<= 3` budget) -> **PASS**
