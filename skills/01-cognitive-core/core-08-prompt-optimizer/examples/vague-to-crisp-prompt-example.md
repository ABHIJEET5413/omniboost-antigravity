# Worked Example: Transforming a Vague Prompt Into a Deterministic Spec (`core-08-prompt-optimizer`)

## Input Request

> "Rewrite my prompt so a fast coding model builds a rock-solid CSV import feature without making mistakes:
> *'Hey, please add CSV upload to our Express + Postgres app so users can import contacts. Make it fast, handle big files cleanly, make sure it is secure and well-tested.'*"

---

## Frontier-Grade Output

### 1. Ambiguities Diagnosed in Original Prompt (6 Gaps)
1. **No manifest inspection**: Model may guess `multer` / `csv-parse` / ORM APIs not installed in `package.json`.
2. **Unbounded "big files"**: No max file size, row limit, streaming requirement, or timeout -> OOM crash on 50 MB CSV.
3. **Missing security boundaries**: No auth/tenant scoping, MIME/size limit, SQL parameterization rule, or CSV formula-injection defense (`=CMD|...`).
4. **Undefined duplicate/partial-failure behavior**: Unclear whether malformed row 412 aborts the whole batch or returns per-row error report, or what happens on duplicate emails.
5. **No atomic file cap or output paths**: Risk of sprawling edits across 10 files at once.
6. **No mechanical exit gate**: "well-tested" gives no exact command or assertion list.

### 2. Optimized Copy-Paste Prompt (218 Words)

```text
Inspect `package.json`, `src/routes/`, and `db/migrations/` first so you only use
installed library versions and existing auth/DB helpers.

Goal:
Implement `POST /api/v1/workspaces/:workspaceId/contacts/import` for streaming CSV
contact imports (`email,full_name,company`) scoped strictly to the authenticated
workspace.

Explicit Non-Goals:
- Do NOT add background queues (Redis/BullMQ), Excel (.xlsx) parsing, or frontend UI in this turn.

Output Contract & Constraints:
1. Stream CSV parsing with hard limits: max file size `5 MB`, max `10,000` rows, reject
   non-CSV content types with HTTP `415` and oversized payloads with HTTP `413`.
2. Enforce authentication (`401`) and `OWNER`/`ADMIN` workspace membership (`403`) via
   existing RBAC middleware; never trust `workspaceId` from CSV rows.
3. Deduplicate on `(workspace_id, lower(email))` using parameterized batched `UNNEST`
   `INSERT ... ON CONFLICT DO UPDATE` (batch size `500`, zero row-by-row queries).
4. Validate each row with Zod; collect invalid row numbers + reasons without crashing
   the batch, and return `{ imported, updated, rejectedCount, errors: first50 }`.
5. Neutralize leading formula characters (`=`, `+`, `-`, `@`) on export/storage if echoed.

Anti-Pattern Firewall:
- Edit <= 3 files per build/test cycle. Zero stubs, zero empty catches, zero full-file
  `fs.readFileSync` buffering of uploads into RAM.

Verification Gate:
Write integration tests covering valid 1,200-row import, duplicate idempotency replay,
malformed rows, >5 MB rejection (`413`), and cross-tenant `403`. Run `npm run typecheck`,
`npm test`, and `node cli/verify.mjs` and report exact exit codes.
```

### 3. Verification Delta
- **Before**: 31 words, `0` numeric bounds, `0` HTTP status codes, `0` verification commands.
- **After**: 218 words, `9` falsifiable invariants, `4` security/memory firewalls, `3` executable exit gates.
