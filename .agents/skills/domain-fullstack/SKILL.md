---
name: domain-fullstack
description: >
  Enforces senior full-stack web engineering guardrails covering schema-first
  API contracts, strict auth/RBAC on mutating routes, N+1 query prevention,
  transactional migrations, idempotent mutations, startup env validation, and
  accessible responsive UI states.
  Use when building web apps, REST or GraphQL APIs, SaaS dashboards, frontend
  React/Next.js/Vue views, web auth/RBAC middleware, or application database
  migrations. Do not use when training ML/AI models (use domain-ml-training),
  writing game engine physics loops (use domain-gamedev), authoring Kubernetes
  or container CI/CD infrastructure (use domain-systems-devops), building native
  mobile or desktop apps (use domain-mobile-desktop), or designing standalone
  warehouse ETL pipelines and STRIDE threat models (use domain-data-security).
---

# Domain Pack — Full-Stack Web & SaaS Engineering

Inject production full-stack engineering invariants alongside Tier 1 skills when designing, building, or auditing web frontends, HTTP/GraphQL backends, relational schemas, and SaaS workflows.

## Pre-Flight Inspection Gate

Before authoring routes, database queries, or frontend views:

1. **Inspect Stack Manifests**: Check `package.json`, `pyproject.toml`, `prisma/schema.prisma`, `drizzle.config.*`, or OpenAPI specs to verify exact framework, ORM, and validator versions (e.g., Zod v3/v4, Pydantic v2, Next.js App vs. Pages router).
2. **Audit Existing Auth & Tenant Context**: Locate session/JWT verification middleware and verify how `userId`, `tenantId`, and `role` are resolved server-side.
3. **Inspect Startup Config Loader**: Locate environment variable validation (e.g., `src/config/env.ts`) and verify missing required secrets fail fast at boot.

## Deterministic Execution Protocol

Apply these steps during every full-stack milestone (consult [references/api-auth-rbac-playbook.md](references/api-auth-rbac-playbook.md) and [references/database-and-frontend-checklist.md](references/database-and-frontend-checklist.md)):

1. **Lock Schema-First Contracts Before Coding Handlers**:
   - Define request params, query parameters, request body, and response envelopes via OpenAPI, Zod, or Pydantic schemas before implementing route handlers or UI fetchers.
   - Enforce explicit bounds on strings, arrays, pagination (`limit <= 100`), and numeric quantities.
2. **Enforce Auth, Tenant Isolation & RBAC on Every Route**:
   - Require server-verified authentication (`401`) and explicit role/ownership authorization (`403`) on every mutating and tenant-scoped route.
   - Derive `actorId` and membership role from server session/DB—never trust `role` or `ownerId` from client payloads.
3. **Protect Data Integrity & Query Efficiency**:
   - Wrap multi-table mutations in ACID transactions; use conditional `UPDATE ... WHERE` or row locking for balances/quotas/inventory.
   - Require `Idempotency-Key` support on billing, checkout, and external side-effect mutations.
   - Batch child fetches (`JOIN`, `WHERE id = ANY($1)`, DataLoader) to guarantee O(1) query counts—zero N+1 loops.
   - Author reversible, transactional DB migrations (expand-and-contract for zero-downtime column changes).
4. **Validate Startup Configuration**:
   - Parse and validate all required env vars (`DATABASE_URL`, `AUTH_SECRET`, API keys) synchronously on startup with clear error messages; never silently fall back to hardcoded defaults in production.
5. **Ship Complete Accessible Frontend States**:
   - Every async UI view MUST implement all four states explicitly: **Loading** (skeleton/spinner with `aria-busy`), **Empty** (clear CTA), **Error** (actionable retry without raw stack traces), and **Populated** (keyboard-accessible, semantic HTML, responsive layout).
6. **Verify End-to-End**:
   - Execute integration tests covering happy path, `400` validation rejection, `401` unauthenticated, `403` cross-tenant/wrong-role, duplicate idempotency replay, and query-count assertions.

## Quantitative & Structural Guardrails

- **100% Contract Coverage**: Zero unvalidated `req.body` / `req.query` accesses; every endpoint parses through a typed schema.
- **100% Mutating Route RBAC**: Every `POST`, `PUT`, `PATCH`, and `DELETE` handler executes explicit auth + role/tenant checks with automated `401`/`403` tests.
- **O(1) Query Budget**: Collection endpoints must issue **<= 3 SQL queries** regardless of page size `N` (zero N+1 loops).
- **4-State UI Completeness**: Every data-driven component explicitly handles loading, empty, error, and success states with semantic landmarks and keyboard focus support.
- **Fail-Fast Boot**: Missing or malformed environment variables exit process cleanly within `< 1 s` at boot.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Trusting `userId`, `tenantId`, `role`, or `priceCents` from unverified client JSON bodies.
- **Strictly Forbidden**: Issuing database queries inside a `for`/`map` loop over parent rows (N+1 query storm).
- **Strictly Forbidden**: Building raw SQL via string interpolation or unescaped template literals.
- **Strictly Forbidden**: Shipping frontend data screens that render blank screens or unhandled crashes during loading, empty, or HTTP 500 states.
- **Strictly Forbidden**: Applying destructive irreversible migrations (`DROP COLUMN` without phased rollout) or hardcoding fallback auth secrets (`process.env.JWT_SECRET || 'dev-secret'`).

## Progressive References & Worked Example

- API contracts, auth/RBAC & idempotency playbook: [references/api-auth-rbac-playbook.md](references/api-auth-rbac-playbook.md)
- Database migrations, N+1 & accessible UI checklist: [references/database-and-frontend-checklist.md](references/database-and-frontend-checklist.md)
- Complete worked example: [examples/tenant-billing-endpoint-example.md](examples/tenant-billing-endpoint-example.md)
