# Worked Example: Triaging Two Incoming Issues (Bug Repro + Good First Issue)

## Input Request

Triage two newly filed issues in `acme/config-cli`:
- **Issue `#842`**: *"CLI crashes when loading .env on Windows!"* — Body: *"Just updated to v2.3.1 on Windows 11 (Node 20.18). Running `cfg-cli validate --file .env.prod` throws `SyntaxError: Unexpected token '\r'` when `.env.prod` uses CRLF line endings. Worked fine on macOS LF files. Expected exit 0 and parsed keys."*
- **Issue `#847`**: *"Add `--json` output flag to `cfg-cli version`"* — Body: *"Our CI scripts parse `cfg-cli version` with grep/awk. Could `cfg-cli version --json` output `{\"version\":\"2.3.1\",\"node\":\"v20.18.0\",\"platform\":\"linux\"}`?"*

---

## Frontier-Grade Output

### 1. Pre-Flight Duplicate & Label Check

```bash
$ gh label list --limit 50 --json name --jq '.[].name'
type/bug
type/feature
priority/p0
priority/p1
priority/p2
priority/p3
status/needs-triage
status/needs-repro
status/confirmed
status/duplicate
area/cli
area/parser
good first issue
help wanted

$ gh issue list --state all --search '"Unexpected token" OR "CRLF" OR "version --json"' --json number,state,title
[]
```

Zero duplicates found; neither issue exposes a security vulnerability.

---

### 2. Triage Action for Issue `#842` (Confirmed P1 Bug)

**MRE Audit:**
- Version/OS present: `v2.3.1`, Windows 11, Node 20.18 -> PASS.
- Repro command present: `cfg-cli validate --file .env.prod` with CRLF file -> PASS.
- Observed error present: `SyntaxError: Unexpected token '\r'` -> PASS.
- Local repro on `main`: confirmed in `src/parser/envParser.ts:28` (`raw.split('\n')` leaves trailing `\r` inside quoted JSON values).

**Commands Executed:**

```bash
gh issue edit 842 \
  --remove-label "status/needs-triage" \
  --add-label "type/bug,priority/p1,status/confirmed,area/parser" \
  --milestone "v2.3.2"

gh issue comment 842 --body "$(cat <<'EOF'
### Triage Summary
- **Status:** Confirmed (`status/confirmed`)
- **Priority:** `priority/p1` — breaks core `validate` command for Windows CRLF `.env` files with no flag-level workaround other than manual `dos2unix` conversion.
- **Root Cause Pointer:** `src/parser/envParser.ts:28` splits on `\n` without normalizing `\r\n` -> `\n` prior to tokenizing quoted values.
- **Next Step:** Scheduled for patch release `v2.3.2`. Regression test must cover both LF and CRLF fixtures.
EOF
)"
```

---

### 3. Triage Action for Issue `#847` (Scoped `good first issue`)

**Qualification Check:**
- Localized to 2 files (`src/commands/version.ts` and `test/commands/version.test.ts`) -> PASS.
- Zero breaking changes (additive `--json` flag; default human text output unchanged) -> PASS.
- Fast local verification (`npm test -- test/commands/version.test.ts` runs in `< 2s`) -> PASS.
- Exact JSON schema agreed (`version`, `node`, `platform`) -> PASS.

**Commands Executed:**

```bash
gh issue edit 847 \
  --remove-label "status/needs-triage" \
  --add-label "type/feature,priority/p2,status/confirmed,area/cli,good first issue,help wanted"

gh issue comment 847 --body "$(cat <<'EOF'
### Triage Summary — Scoped as `good first issue`
Confirmed as a clean, additive CLI enhancement (`priority/p2`). Great starter task for a first-time contributor!

#### Starter File Pointers
- Command handler: `src/commands/version.ts` (register boolean `--json` option in `registerVersionCommand`)
- Existing tests: `test/commands/version.test.ts`

#### Acceptance Criteria
1. Running `cfg-cli version` without `--json` preserves existing plain-text output byte-for-byte.
2. Running `cfg-cli version --json` writes valid single-line JSON to `stdout` with exact keys:
   `{"version":"<pkg.version>","node":"<process.version>","platform":"<process.platform>"}` and exits `0`.
3. Passing `--json` writes zero ANSI color codes or log banners to `stdout`.
4. Unit tests in `test/commands/version.test.ts` parse `stdout` via `JSON.parse()` and assert all 3 keys and exit code `0`.

#### Out of Scope
- Do not add `--json` to other subcommands in this PR (tracked separately).

#### Local Verification Command
```bash
npm run lint && npm run typecheck && npm test -- test/commands/version.test.ts
```
EOF
)"
```

### 4. Verification Output

```text
$ gh issue list --label "status/confirmed" --json number,labels,milestone --jq '.[] | {number, labels: [.labels[].name], milestone: .milestone.title}'
{"number":842,"labels":["type/bug","priority/p1","status/confirmed","area/parser"],"milestone":"v2.3.2"}
{"number":847,"labels":["type/feature","priority/p2","status/confirmed","area/cli","good first issue","help wanted"],"milestone":null}
```
