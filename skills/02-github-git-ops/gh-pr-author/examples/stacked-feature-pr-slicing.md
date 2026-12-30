# Worked Example: Slicing a 920-LOC Feature Into a 3-PR Stack

## Input Request

A developer has finished a local branch `feat/audit-csv-export` implementing tenant-scoped CSV audit-log exports across PostgreSQL, a background worker, an authenticated REST endpoint, and a React download drawer. Running `git diff --stat origin/main...HEAD` shows `19 files changed, 874 insertions(+), 46 deletions(-)` (920 LOC total). Package this work into crisp, reviewable PRs ready for fast team review.

---

## Frontier-Grade Output

### 1. Stack Decomposition Plan

Instead of opening one monolithic 920-LOC PR, partition the branch into three atomic, independently green PRs:

| Stack Order | Branch Name | Base Branch | Scope | Net LOC | Safe in Prod Alone? |
| --- | --- | --- | --- | --- | --- |
| **1 of 3** | `feat/audit-export-1-schema` | `main` | Expand-only `audit_export_jobs` SQL migration, TypeScript domain types, Zod request schema | `+148 / -0` | Yes (unused table & types) |
| **2 of 3** | `feat/audit-export-2-worker` | `feat/audit-export-1-schema` | Cursor-paginated CSV streaming generator, S3 signed-URL upload adapter, unit + integration tests | `+392 / -14` | Yes (worker gated by env flag `AUDIT_EXPORT_ENABLED=false`) |
| **3 of 3** | `feat/audit-export-3-api-ui` | `feat/audit-export-2-worker` | `POST /api/v1/audit-exports` RBAC route, `ExportDrawer` UI component, Playwright E2E spec | `+334 / -32` | Yes (UI hidden unless tenant flag enabled) |

### 2. Commands to Slice and Open the Stack

```bash
# Inspect original commits and verify clean working tree
git status --short
git log --oneline origin/main..feat/audit-csv-export

# Slice 1: Schema + contracts off origin/main
git switch -c feat/audit-export-1-schema origin/main
git checkout feat/audit-csv-export -- \
  db/migrations/20261229_create_audit_export_jobs.sql \
  src/types/auditExport.ts \
  src/schemas/auditExportSchema.ts \
  test/schemas/auditExportSchema.test.ts
git diff --check
npm run typecheck && npm test -- test/schemas/auditExportSchema.test.ts
git commit -m "feat(audit): add audit_export_jobs table and request schema"
git push -u origin feat/audit-export-1-schema

# Slice 2: Streaming export worker stacked on Slice 1
git switch -c feat/audit-export-2-worker feat/audit-export-1-schema
git checkout feat/audit-csv-export -- \
  src/workers/auditCsvExporter.ts \
  src/storage/signedExportUploader.ts \
  test/workers/auditCsvExporter.test.ts
npm run lint && npm run typecheck && npm test -- test/workers/auditCsvExporter.test.ts
git commit -m "feat(audit): implement streaming CSV export worker behind flag"
git push -u origin feat/audit-export-2-worker

# Slice 3: RBAC endpoint + UI drawer stacked on Slice 2
git switch -c feat/audit-export-3-api-ui feat/audit-export-2-worker
git checkout feat/audit-csv-export -- \
  src/routes/auditExports.ts \
  web/components/ExportDrawer.tsx \
  e2e/auditExport.spec.ts
npm run lint && npm run typecheck && npm test
git commit -m "feat(audit): expose audit export endpoint and admin UI drawer"
git push -u origin feat/audit-export-3-api-ui
```

### 3. Authored PR Description for PR 2 of 3 (`#512`)

```markdown
> **PR Stack:** #511 (Schema, merged/open) -> **#512 (Worker — this PR)** -> #513 (API & UI)

## Why
Refs #498 — Enterprise admins cannot export > 10,000 audit events without timing out the synchronous JSON endpoint (30s gateway limit). This PR adds the asynchronous streaming CSV worker that processes cursor-paginated batches with bounded memory.

## What
- Added `src/workers/auditCsvExporter.ts` streaming 1,000-row keyset-paginated chunks into RFC 4180 CSV with formula-injection escaping (`=`, `+`, `-`, `@` prefixed with `'`).
- Added `src/storage/signedExportUploader.ts` writing gzipped CSV to object storage and generating 15-minute pre-signed download URLs.
- Added 11 unit and integration tests covering empty ranges, CSV quoting/injection escaping, tenant boundary filtering, and mid-stream storage retry cleanup.

## Risk & Blast Radius
- **Area:** Background job runner (`audit-worker` queue).
- **Memory ceiling:** Keyset cursor caps heap allocation at ~18 MB for 250k-row exports instead of buffering full result sets.
- **Dark-launch isolation:** Worker listener registers only when `AUDIT_EXPORT_ENABLED=true` (defaults to `false`). No public HTTP route calls this worker until PR #513 merges.

## Rollback Plan
- Set `AUDIT_EXPORT_ENABLED=false` and restart worker pods to stop dequeuing export jobs immediately.
- Safe to `git revert` cleanly; no schema or public API contracts depend on this PR yet.

## Verification Evidence
- `git diff --check` -> exit `0`
- `npm run lint` -> exit `0` (0 errors, 0 warnings)
- `npm run typecheck` -> exit `0`
- `npm test -- test/workers/auditCsvExporter.test.ts` -> exit `0` (11/11 tests passed in 1.84s)
- Benchmark fixture (100,000 rows): peak RSS `64 MB`, wall time `4.2s`.
```

### 4. CLI Creation & Retarget Verification Output

```text
$ gh pr create --base main --title "feat(audit): add audit_export_jobs schema and types (1/3)" --body-file pr1.md
https://github.com/acme/platform/pull/511

$ gh pr create --base feat/audit-export-1-schema --title "feat(audit): implement streaming CSV export worker (2/3)" --body-file pr2.md
https://github.com/acme/platform/pull/512

$ gh pr create --base feat/audit-export-2-worker --title "feat(audit): expose audit export endpoint and UI drawer (3/3)" --body-file pr3.md
https://github.com/acme/platform/pull/513

$ gh pr list --author "@me" --json number,baseRefName,additions,deletions
[
  {"number": 511, "baseRefName": "main", "additions": 148, "deletions": 0},
  {"number": 512, "baseRefName": "feat/audit-export-1-schema", "additions": 392, "deletions": 14},
  {"number": 513, "baseRefName": "feat/audit-export-2-worker", "additions": 334, "deletions": 32}
]
```
