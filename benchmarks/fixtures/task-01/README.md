# SaaS Team Billing Service

Zero-dependency Node.js 20+ ESM multi-tenant SaaS API service (`node:http`, `node:test`).

## Quick Start

```bash
npm test
npm start
```

## Architecture

- `src/db/store.js`: Async relational data store supporting parameterized query logging (`getQueryStats()` / `resetQueryStats()`), table-level unique constraints, atomic conditional `update()`, and `transaction()` with rollback.
- `src/db/seed.js`: Deterministic multi-tenant seed data (`Team Alpha` with `OWNER`, `ADMIN`, `MEMBER` users; `Team Beta` with separate `OWNER` user; sample invoices and line items).
- `src/middleware/auth.js`: Bearer-token authentication and `team_members` role authorization helpers.
- `src/services/billingService.js`: Legacy `redeemCredits()` credit ledger service.
- `src/repositories/invoiceRepository.js`: Legacy `listTeamInvoices()` invoice repository.
- `src/app.js`: HTTP API router exposing `/health`, `GET /api/v1/teams/:teamId`, and `GET /api/v1/teams/:teamId/members`.

## Tables

- `users(id, email, name)`
- `sessions(token, user_id)`
- `teams(id, name, plan, credit_balance, created_at)`
- `team_members(team_id, user_id, role, created_at)` where `role IN ('OWNER', 'ADMIN', 'MEMBER')`
- `credit_redemptions(id, team_id, user_id, amount, reason, idempotency_key, balance_after, created_at)`
- `invoices(id, team_id, invoice_number, status, currency, total_cents, issued_at)`
- `invoice_items(id, invoice_id, description, quantity, unit_price_cents, line_total_cents)`
