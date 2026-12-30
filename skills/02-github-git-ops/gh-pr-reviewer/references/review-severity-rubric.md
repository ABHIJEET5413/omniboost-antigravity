# Pull Request Review Severity Rubric & Decision Reference

## 1. Severity Taxonomy & Merge-Blocking Rules

| Tag | Merge Impact | Qualifying Defect Classes | Required Comment Anatomy |
| --- | --- | --- | --- |
| `[P0 Blocker]` | Blocks merge unconditionally (`REQUEST_CHANGES`) | Auth/RBAC bypass, IDOR/BOLA, SQLi/SSRF/RCE, data loss or irreversible corruption, broken rolling-deploy migration, guaranteed crash/deadlock, secret leak | Exact `file:line`, concrete exploit/repro input, blast radius, explicit required fix |
| `[P1 Major]` | Blocks merge unless waived with tracking issue (`REQUEST_CHANGES`) | Unhandled error or silent failure path, missing idempotency key on retryable write, N+1 query in hot endpoint, leaked file/DB handle, race condition under concurrency, missing test for critical branch | Exact `file:line`, failure scenario, measurable impact, patch suggestion or design adjustment |
| `[P2 Follow-up]` | Non-blocking (`APPROVE` or `COMMENT`) | Suboptimal abstraction increasing maintenance cost, missing structured metric/log context, non-critical edge case in cold path, minor duplication across <= 2 call sites | Concrete improvement rationale; explicitly mark "Non-blocking — can track in follow-up" |
| `[Nit]` | Strictly optional (`APPROVE`) | Typo in comment/docstring, clearer local variable name, small readability simplification | One-sentence note + optional ```` ```suggestion ```` block; cap at <= 3 per PR |

## 2. Risk-Ordered File Triage Matrix

Review files in descending blast-radius order instead of GitHub's default alphabetical view:

| Review Order | File Category | Primary Invariants to Verify |
| --- | --- | --- |
| 1 | Schema migrations (`migrations/`, `prisma/`, `alembic/`) | Expand-and-contract safety, `CONCURRENTLY` index creation, lock duration (`lock_timeout`), backfill idempotency, safe rollback path |
| 2 | AuthN / AuthZ / Crypto / Webhooks | Signature verification with constant-time compare, replay window validation, tenant scoping on every query, zero secret logging |
| 3 | Core Domain Logic & State Machines | State transition legality, idempotent retries, transaction isolation boundaries, numeric precision (cents/Decimal vs float) |
| 4 | API Controllers / Serializers / Schemas | Backward compatibility for active clients, bounded pagination/payload sizes, strict schema validation, deterministic HTTP status codes |
| 5 | Concurrency / Queues / Workers | Bounded timeouts, graceful cancellation, dead-letter handling, lock acquisition ordering, memory/descriptor cleanup |
| 6 | Tests & Fixtures | Assertions verify observable behavior (not just mocks calling mocks), edge cases and negative auth cases covered, zero flaky wall-clock sleeps |
| 7 | Config, Lockfiles & Docs | Pinned versions, least-privilege flags, no accidental `.env` or debug flag leaks |

## 3. Verdict Selection Rules

| Condition | GitHub Verdict | Reviewer Action |
| --- | --- | --- |
| `P0 >= 1` OR `P1 >= 1` | `REQUEST_CHANGES` | Block merge; list exact blocking items at top of summary so author knows precise exit criteria |
| `P0 == 0` AND `P1 == 0` AND all CI green | `APPROVE` | Approve immediately; mark any `[P2]`/`[Nit]` items explicitly optional so merge is unblocked |
| Unclear architecture or partial draft PR | `COMMENT` | Ask targeted clarification questions with proposed default options; avoid blocking drafts prematurely |
| Non-generated diff > 800 LOC without split rationale | `COMMENT` / `REQUEST_CHANGES` | Request logical slicing into stacked PRs (referencing `gh-pr-author`) before deep line review |

## 4. Inline Patch Suggestion Hygiene

Use GitHub multi-line or single-line suggestion fences only when:
- Replacement preserves exact surrounding indentation and imports.
- Change spans `<= 12` lines and requires no cross-file signature updates.
- Syntax compiles cleanly as-is when the author clicks **Commit suggestion**.

Never embed suggestions that reference undefined helpers or leave broken braces.

## 5. Batch Review Submission via `gh` CLI

Inspect PR context and submit a single atomic review with inline comments via the GitHub REST API:

```bash
# 1. Inspect metadata, checks, and changed file stats
gh pr view 418 --json number,title,baseRefName,headRefName,additions,deletions,changedFiles,statusCheckRollup

# 2. Fetch unified diff locally for full-context search across callers
gh pr diff 418 > /tmp/pr-418.diff

# 3. Submit one atomic review with line-anchored comments
gh api repos/{owner}/{repo}/pulls/418/reviews \
  --method POST \
  --input review-payload.json
```

Minimal `review-payload.json` structure:

```json
{
  "commit_id": "9f4c2b8a1e7d6c3b5a0f9e8d7c6b5a4f3e2d1c0b",
  "event": "REQUEST_CHANGES",
  "body": "Summary: P0: 1 | P1: 1 | P2: 1 | Nit: 0. Blocking on signature verification timing leak and missing idempotency key.",
  "comments": [
    {
      "path": "src/webhooks/stripe.ts",
      "line": 42,
      "side": "RIGHT",
      "body": "[P0 Blocker] Use crypto.timingSafeEqual instead of === for HMAC signature validation."
    }
  ]
}
```
