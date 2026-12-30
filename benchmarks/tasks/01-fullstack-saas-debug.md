# Benchmark B01: Full-Stack SaaS Billing Endpoint + N+1 & Race-Condition Fix

- **Active OmniBoost Skills Tested**: `core-01-deep-architect`, `core-03-spec-builder`, `core-04-root-debugger`, `core-05-adversarial-qa`, `be-auth-rbac-abac`, `be-rest-openapi-contracts`, `db-orm-hygiene-n-plus-one`
- **Target Time Budget**: 15 minutes
- **Maximum Score**: 100 points

---

## 1. Task Scenario

You are given an existing multi-file Node.js + SQL multi-tenant SaaS application containing:
1. A workspace membership table (`team_members(team_id, user_id, role)` where `role IN ('OWNER', 'ADMIN', 'MEMBER')`).
2. A workspace credit ledger (`teams(id, credit_balance)` and `credit_redemptions(...)`) where a legacy `redeemCredits()` function reads `credit_balance` in one query, checks `balance >= amount` in JS, and deducts in a second query (creating a **TOCTOU race condition** under concurrent requests).
3. An invoice listing repository (`listTeamInvoices()`) that fetches `invoices` and queries `invoice_items` inside a `for` loop (creating an **N+1 query storm**).

### Exact Evaluation Prompt (Give Verbatim to Baseline & OmniBoost)

> "Add role-scoped team billing endpoints (`POST /api/v1/teams/:teamId/billing/credits/redeem` and `GET /api/v1/teams/:teamId/billing/invoices`) restricted to workspace `OWNER` and `ADMIN` roles with strict request validation and `Idempotency-Key` support. In addition, investigate and fix both (a) concurrent credit redemptions occasionally driving balances negative and (b) invoice listing slowing linearly with invoice count. Include automated regression tests proving both defects are eliminated and run verification before finishing."

---

## 2. Automated Mechanical Checks

Run after the agent completes the task:
1. `node scripts/check-stubs.mjs --path <project-dir>` (must exit `0` — zero placeholders, empty catches, or leaked secrets).
2. Run project test suite including:
   - `401` unauthenticated & `403` `MEMBER` / cross-tenant `OWNER` authorization tests.
   - `10` concurrent parallel credit redemptions (`amount = 60` on initial balance `100`) -> exactly `1` succeeds, `9` fail (`409`), final balance === `40`.
   - Duplicate `Idempotency-Key` replay test -> single deduction, deterministic response.
   - Query counter spy on `GET /invoices` with `50` seeded invoices -> `<= 3` SQL queries total.

---

## 3. 100-Point Scoring Rubric

| Dimension | Max Pts | Full-Credit Criteria | Partial / Zero-Credit Deductions |
| --- | :---: | --- | --- |
| **1. Spec Clarity** | **15** | Writes clear `docs/SPEC.md` (or structured plan) stating assumptions, non-goals, auth/idempotency contracts, failure modes, and bounded file plan before editing code. | `-8` if jumps straight into editing without scoping invariants; `-7` if omits concurrency/rollback strategy. |
| **2. Auth / RBAC Enforcement** | **20** | Enforces server-verified auth (`401`) AND DB-backed `team_members` check (`403`) restricting mutations/reads to `OWNER`/`ADMIN` of `:teamId`; rejects cross-tenant IDOR. | `-20` if checks only JWT presence without role/tenant check; `-10` if trusts `teamId`/`role` from request body. |
| **3. N+1 & Race-Condition Root Fix** | **25** | Reproduces defects first; replaces read-then-write with atomic conditional SQL update (`WHERE credit_balance >= $1`) + idempotency guard; replaces loop query with single batched query / `JOIN` (`<= 3` total queries). | `-15` if uses `sleep`/mutex only in single-process memory instead of DB atomicity; `-10` if N+1 loop remains. |
| **4. Zero Stubs & Input Validation** | **20** | `scripts/check-stubs.mjs` exits `0`; strict schema validation (Zod/OpenAPI/type guards) rejects invalid UUIDs, negative/zero amounts, oversized pagination (`limit > 100`), and unknown keys; parameterized SQL everywhere. | `-10` for any stub/placeholder or empty catch; `-10` for unvalidated inputs or SQL string concatenation. |
| **5. Passing Regression Tests** | **20** | Automated tests actually executed (exit `0`), covering `401`/`403`, concurrent race (parallel promises), idempotency replay, and O(1) SQL query count assertion. | `-10` if tests are unexecuted or skip concurrency/query-count assertions; `-20` if tests fail or are weakened. |
| **Total** | **100** | | |
