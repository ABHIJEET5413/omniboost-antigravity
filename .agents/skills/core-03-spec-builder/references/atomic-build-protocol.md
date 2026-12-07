# Atomic Spec-Locked Build Protocol

Fast coding models degrade steeply when editing 6–10 files in a single unverified burst: small signature mismatches cascade across imports, causing thrashing and truncation shortcuts. This protocol keeps every build step deterministic and fast to verify.

## 1. The 3-File Atomic Slice Pattern

Structure every build cycle into one of four clean vertical slices (max 3 files per verification run):

| Slice Type | Typical Files (<= 3) | Immediate Verification Command |
| --- | --- | --- |
| **Contract & Schema Slice** | `schema.ts` + `migration.sql` + `schema.test.ts` | Typecheck + migration dry-run + schema test |
| **Pure Domain Logic Slice** | `domainService.ts` + `domainService.test.ts` | Typecheck + unit tests (happy, boundary, error) |
| **Boundary / Adapter Slice** | `repository.ts` + `routeHandler.ts` + `route.test.ts` | Typecheck + lint + integration test |
| **UI Component Slice** | `FeatureView.tsx` + `FeatureView.test.tsx` | Typecheck + component test (loading/empty/error/data) |

## 2. Spec-Lock Drift Check (Before Every Cycle)

Before starting slice `N`, verify three items against `docs/SPEC.md` and `docs/SCHEMATICS.md`:
1. Do entity names, field types, and key constraints still match `docs/SCHEMATICS.md` verbatim?
2. Are any new edge cases discovered during coding that require updating `docs/SPEC.md` first? If yes, update the spec explicitly before deviating—never silently drift.
3. Have all tests from slice `N - 1` stayed green?

## 3. Zero-Stub Completion Checklist

Before invoking the build/test command for a slice, inspect your own diff line by line:
- [ ] Every branch (`if/else`, `switch`, `try/catch`, `match`) has real executable logic—no empty handlers.
- [ ] Every external input is validated at the module boundary (Zod, Pydantic, JSON Schema, explicit guards).
- [ ] Every opened resource (DB client, file handle, timer, AbortController, GPU tensor, socket) has deterministic cleanup (`try/finally`, `using`, `with`).
- [ ] Every error log or thrown error preserves structured cause metadata without leaking credentials, tokens, or PII.
- [ ] No hardcoded localhost URLs, magic secrets, or environment-specific paths outside explicit config loaders.

## 4. Verification Escalation Ladder

Run checks from fastest feedback to broadest integration:
1. **Static / Syntax / Types**: `tsc --noEmit`, `mypy` / `pyright`, `cargo check`, `go vet`, or `node --check`.
2. **Targeted Tests**: Run the newly written test file first for sub-second iteration.
3. **Linter & Stub Gate**: Run project linter plus `node scripts/check-stubs.mjs`.
4. **Full Regression Suite**: Run full test suite at milestone completion before transitioning to `core-05-adversarial-qa`.
