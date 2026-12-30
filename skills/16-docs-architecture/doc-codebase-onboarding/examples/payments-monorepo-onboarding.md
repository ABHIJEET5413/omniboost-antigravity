# Worked Example: Local Onboarding Guide for a TypeScript + Postgres Monorepo

## Input Request
> "Write a concise `docs/ONBOARDING.md` for our `ledger-platform` monorepo (`apps/api`, `apps/web`, `packages/domain`, Postgres + Redis via Docker Compose) that gets a new engineer to passing tests in under 15 minutes."

## Frontier-Grade Output (`docs/ONBOARDING.md`)

```markdown
# Engineering Onboarding — `ledger-platform`

**Last Verified**: 2026-06-14 (Node `22.17.x`, pnpm `9.15.x`, Docker Compose `v2.29+`)

`ledger-platform` powers multi-tenant invoice creation, double-entry ledger postings, and customer billing portals.

## 1. Prerequisites
- **Node.js `22.x`** (`fnm use` reads `.nvmrc`)
- **pnpm `9.x`** (`corepack enable && corepack prepare pnpm@9.15.0 --activate`)
- **Docker Compose v2** (runs local PostgreSQL 16 on `:5432` and Redis 7 on `:6379`)

## 2. 15-Minute Bootstrap
```bash
git clone git@github.com:acme/ledger-platform.git && cd ledger-platform
cp .env.example .env                     # Synthetic local defaults; zero prod secrets needed
docker compose up -d postgres redis      # Starts DB + cache with healthchecks
pnpm install --frozen-lockfile
pnpm db:migrate && pnpm db:seed          # Creates schema + 2 synthetic demo tenants
pnpm test                                # Expected: 148 passed (0 failed) in ~12s
```

Start the API (`:4000`) and Web UI (`:3000`):
```bash
pnpm dev
# Verify health: curl http://localhost:4000/healthz -> {"status":"ok","db":"up"}
```

## 3. Repository Architecture Map
| Directory | Responsibility | Primary Entry Point | Owner |
| --- | --- | --- | --- |
| `apps/api/` | Fastify REST API, RBAC auth, webhooks | `apps/api/src/server.ts` | `@team-backend` |
| `apps/web/` | Next.js App Router billing dashboard | `apps/web/src/app/layout.tsx` | `@team-frontend` |
| `packages/domain/` | Pure double-entry math & Zod schemas | `packages/domain/src/index.ts` | `@team-core` |
| `packages/db/` | Drizzle schema, SQL migrations, seeds | `packages/db/migrations/` | `@team-backend` |

## 4. Follow One Request: `POST /v1/invoices`
1. **Route & Schema Validation**: `apps/api/src/routes/invoices.ts` parses payload with `CreateInvoiceSchema` from `packages/domain`.
2. **Auth & Tenant Context**: `apps/api/src/middleware/auth.ts` extracts `tenantId` from the verified JWT (never from request body).
3. **Domain Calculation**: `packages/domain/src/ledger/postInvoice.ts` validates balanced debit/credit entries.
4. **Atomic Persistence**: `apps/api/src/services/invoiceService.ts` commits invoice + outbox row in one Postgres transaction.
5. **Test Reference**: See `apps/api/tests/invoices.integration.test.ts` for factory helpers and clean DB rollback hooks.

## 5. Common Local Troubleshooting
| Symptom | Cause | Fix |
| --- | --- | --- |
| `ECONNREFUSED 127.0.0.1:5432` | Postgres container stopped or port clash | `docker compose ps`; stop local Homebrew Postgres |
| `ERR_PNPM_OUTDATED_LOCKFILE` | Wrong pnpm major version | Run `corepack enable` and re-check `pnpm -v` |
| `Migration checksum mismatch` | Stale local dev DB volume | `docker compose down -v && docker compose up -d && pnpm db:migrate` |
```
