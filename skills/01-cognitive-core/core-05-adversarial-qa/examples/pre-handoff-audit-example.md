# Worked Example: Adversarial Pre-Handoff Audit (`core-05-adversarial-qa`)

## Input Context

> "The Spec Builder just finished implementing the team billing API (`POST /api/v1/teams/:teamId/plan`, `GET /api/v1/teams/:teamId/invoices`) and reports all unit tests pass. Run an independent adversarial audit before merging."

---

## Frontier-Grade Output (`docs/AUDIT_REPORT.md`)

### Audit Metadata
- **Date**: `2026-12-07`
- **Audited Scope**: `src/billing/routes.mjs`, `src/billing/service.mjs`, `tests/billing/routes.test.mjs`
- **Spec Reference**: `docs/SPEC.md` (FR-01..FR-04, NFR-01..NFR-03)
- **Verdict**: **FAIL — REMEDIATION REQUIRED** (1 P0 Blocker, 1 P1 High)

### 1. Mechanical Verification Gate Results

| Check | Exact Command | Exit Code | Summary |
| --- | --- | --- | --- |
| Stub & Secret Scan | `node scripts/check-stubs.mjs --path src/billing` | `0` | 0 violations |
| Syntax / Typecheck | `npm run typecheck` | `0` | Clean |
| Unit Tests | `npx vitest run tests/billing/` | `0` | 8 passed, 0 failed, 0 skipped |

### 2. Adversarial Dimension Scorecard

| Audit Lens | Status | Notes |
| --- | --- | --- |
| Spec & Requirement Traceability | FAIL | FR-02 (`OWNER`/`ADMIN` role check) bypassed on plan downgrade |
| Boundary & Malformed Inputs | PASS | Zod rejects invalid plan tiers and negative seat counts |
| Concurrency & Partial Failures | FAIL | Missing `Idempotency-Key` guard on plan upgrade charge |
| Security & Secret Hygiene | FAIL | Cross-tenant IDOR possible via unchecked `:teamId` param |
| Performance & Resource Hygiene | PASS | Batched invoice line-item fetch executes in 2 queries |

### 3. Findings Register

| ID | Severity | Location | Defect & Reproduction Input | Required Remediation | Status |
| --- | --- | --- | --- | --- | --- |
| F-01 | **P0 Blocker** | `src/billing/routes.mjs:27` | Route middleware checks `requireAuth` (valid JWT) but never verifies that `req.user.teamId === req.params.teamId` OR `req.user.role === 'OWNER'`. Any authenticated `MEMBER` from Team B can send `POST /api/v1/teams/<teamA>/plan` with `{ "tier": "enterprise" }` and mutate Team A's subscription. | Add strict `requireTeamRole(['OWNER', 'ADMIN'])` guard checking membership table against `(req.user.id, req.params.teamId)` and add 403 integration tests for both `MEMBER` and cross-tenant tokens. | **Open** |
| F-02 | **P1 High** | `src/billing/service.mjs:64` | `upgradePlan()` charges payment provider without passing or persisting `Idempotency-Key`. Double-click or gateway timeout retry creates duplicate charges. | Require `Idempotency-Key` header on `POST /plan`, enforce unique `(team_id, idempotency_key)` constraint, and forward key to payment API. | **Open** |
| F-03 | **P2 Medium** | `src/billing/routes.mjs:51` | `GET /invoices?limit=999999` accepts unbounded `limit`, enabling memory exhaustion on large workspaces. | Clamp Zod schema `limit` to `z.coerce.number().int().min(1).max(100).default(25)`. | **Open** |

### 4. Exact Remediation Patches Verified on Re-Audit

After routing findings `F-01`, `F-02`, and `F-03` back to `core-03-spec-builder`:
1. **`F-01` Fixed (`src/billing/routes.mjs:18-34`)**: Added `requireTeamRole(db, ['OWNER', 'ADMIN'])` middleware querying `team_members(team_id, user_id)` against authenticated `req.user.id` + `:teamId`. Added automated `403` integration tests for both same-team `MEMBER` and cross-tenant `OWNER` tokens.
2. **`F-02` Fixed (`src/billing/service.mjs:58-79`)**: Required `Idempotency-Key` header (`1..128` chars), backed by `UNIQUE (team_id, idempotency_key)` and payload SHA-256 hash comparison (returning `200` on identical replay and `409` on payload mismatch).
3. **`F-03` Fixed (`src/billing/schemas.mjs:11-14`)**: Clamped `limit` to `z.coerce.number().int().min(1).max(100).default(25)`.

### 5. Post-Remediation Gate Re-Run (PASS)

| Check | Exact Command | Exit Code | Summary |
| --- | --- | --- | --- |
| Portable Stub & Diagram Scan | `node cli/verify.mjs --path src/billing` | `0` | `0` violations |
| Typecheck & Linter | `npm run typecheck && npm run lint` | `0` | Clean |
| Full Billing Integration Suite | `npx vitest run tests/billing/` | `0` | `15 passed, 0 failed, 0 skipped` |

- **Final Re-Audit Verdict**: **PASS** (`0` P0, `0` P1, `0` P2 open findings) — approved for merge and handoff to `core-06-state-keeper`.
