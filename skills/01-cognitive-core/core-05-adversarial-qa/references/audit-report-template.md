# Audit Report Template (`docs/AUDIT_REPORT.md`)

Write every pre-handoff audit report using this structure so verdict, mechanical evidence, and remediation status are immediately verifiable.

---

## Audit Metadata
- **Date**: `YYYY-MM-DD`
- **Audited Scope**: List of milestones, directories, or PR commit range
- **Spec Reference**: `docs/SPEC.md` / `docs/SCHEMATICS.md`
- **Verdict**: `PASS` | `FAIL — REMEDIATION REQUIRED`

## 1. Mechanical Verification Gate Results

| Check | Exact Command | Exit Code | Summary |
| --- | --- | --- | --- |
| Stub & Secret Scan | `node scripts/check-stubs.mjs` | `0` | 0 violations |
| Typecheck / Build | `<build/typecheck cmd>` | `0` | Clean |
| Linter | `<lint cmd>` | `0` | 0 errors |
| Automated Tests | `<test cmd>` | `0` | N passed, 0 failed, 0 skipped |
| Diagram Syntax | `node scripts/validate-diagrams.mjs` | `0` | N/N blocks valid |

## 2. Adversarial Dimension Scorecard

| Audit Lens | Status | Notes |
| --- | --- | --- |
| Spec & Requirement Traceability | PASS / FAIL | FR-01..FR-xx verified |
| Boundary & Malformed Inputs | PASS / FAIL | Empty, negative, oversized checks |
| Concurrency & Partial Failures | PASS / FAIL | Atomic updates, idempotency, timeouts |
| Security & Secret Hygiene | PASS / FAIL | Auth/RBAC, parameterized SQL, zero leaks |
| Performance & Resource Hygiene | PASS / FAIL | Zero N+1 queries, bounded handles/memory |

## 3. Findings Register

| ID | Severity | Location (`file:line`) | Defect & Reproduction Input | Required Remediation | Status |
| --- | --- | --- | --- | --- | --- |
| F-01 | P0 / P1 / P2 | `path/to/file.ts:42` | Concrete failure mode and trigger | Minimal root-cause fix | Open / Resolved |

*(If zero findings remain, explicitly state: "0 P0, 0 P1, 0 P2 open findings.")*

## 4. Final Sign-Off Criteria
- [ ] All mechanical verification commands exited `0`
- [ ] Zero open P0 or P1 findings
- [ ] `PROJECT_STATE.md` ready for update via `core-06-state-keeper`
