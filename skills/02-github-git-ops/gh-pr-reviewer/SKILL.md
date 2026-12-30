---
name: gh-pr-reviewer
category: 02-github-git-ops
tags: [code-review, pull-requests, github-reviews, diff-triage, security-boundaries]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Executes structured GitHub pull request reviews with severity grading (P0/P1/P2/Nit),
  invariant and trust-boundary inspection, diff-scoped line comments, and paste-ready patch
  suggestions. Use when inspecting someone else's open GitHub pull request diff, assigning
  P0/P1/P2/Nit review severities, posting line-scoped inline review comments with GitHub
  suggestion blocks, or deciding between Approve, Comment, and Request Changes verdicts.
  Do not use when packaging or slicing your own outgoing pull request (use gh-pr-author),
  conducting standalone local pre-handoff adversarial audits outside a PR thread (use
  core-05-adversarial-qa), configuring repository branch rulesets or CODEOWNERS routing
  (use gh-branch-protection-codeowners), triaging CVEs or security advisories (use
  gh-security-advisory-cve), or resolving git merge conflicts (use git-conflict-resolver).
---

# GitHub Pull Request Reviewer (`gh-pr-reviewer`)

Deliver high-signal, diff-scoped PR reviews that catch correctness failures, state-invariant regressions, and security boundary leaks without nitpicking formatter noise or hijacking scope.

## Pre-Flight Inspection Gate

Before commenting on a single line of the diff:

1. **Read PR Metadata & CI Status First**: Inspect the PR description, linked issue acceptance criteria, target branch, file count, line churn (`+add/-del`), and CI check outcomes via `gh pr view <num> --json title,body,baseRefName,additions,deletions,statusCheckRollup`.
2. **Enforce Size & CI Gate**: If automated lint, typecheck, or unit tests are red for clear author-owned breaks, flag the failing check concisely before doing deep line-by-line review. If net non-generated diff exceeds 800 lines without justification, request a split before approving.
3. **Map Changed Trust Boundaries**: Classify modified files into risk tiers—auth/crypto/IAM, database migrations/queries, public API contracts, concurrency/locking, and UI/docs—so review effort concentrates on blast radius rather than alphabetical file order.

## Deterministic Execution Protocol

Execute the review in five sequential passes and consolidate all remarks into a single atomic GitHub review submission (`gh pr review` or batch review UI):

1. **Pass 1 — Contract & Invariant Verification**:
   - Check whether the diff satisfies the stated problem without silently mutating public API signatures, serialization wire formats, DB constraints, or idempotency semantics.
   - Verify callers and backward compatibility for rolling deployments (old code running alongside new schema or payload shape).
2. **Pass 2 — Failure Modes & Concurrency Inspection**:
   - Trace null/empty inputs, partial write rollbacks, retry storms, duplicate delivery handling, lock ordering, timeout bounds, and resource disposal (`finally`/RAII/`defer`).
   - Confirm newly added branches have deterministic unit or integration assertions covering both happy and failure paths.
3. **Pass 3 — Security & Data-Exposure Boundary Check**:
   - Audit every new ingress point for authentication, tenant/object-level authorization (IDOR/BOLA), parameterized queries, output encoding, SSRF/path-traversal normalization, and PII redaction in logs/metrics.
4. **Pass 4 — Severity Grading & Actionable Inline Drafting**:
   - Tag every comment with an explicit prefix from [references/review-severity-rubric.md](references/review-severity-rubric.md): `[P0 Blocker]`, `[P1 Major]`, `[P2 Follow-up]`, or `[Nit]`.
   - Attach a GitHub ```` ```suggestion ```` fenced patch whenever the fix spans <= 12 localized lines and is unambiguous; otherwise state the exact invariant broken, concrete trigger input, and concise fix direction.
5. **Pass 5 — Verdict Emission**:
   - Issue **Request Changes** if `P0 >= 1` or `P1 >= 1`.
   - Issue **Approve** (with non-blocking `[P2]`/`[Nit]` notes explicitly marked optional) when `P0 == 0` and `P1 == 0` and required CI checks pass.
   - Summarize verdict counts (`P0: x | P1: y | P2: z | Nit: w`) and top 1–3 themes in the top-level review body.

## Quantitative & Structural Guardrails

- **Diff-Scoped Relevance**: >= 90% of review comments must anchor directly to modified hunks or direct callers broken by those hunks; move unrelated legacy refactors to separate tracked issues.
- **Nit Budget Cap**: Emit at most 3 `[Nit]` comments per PR, and 0 style comments for rules enforceable by ESLint, Ruff, Prettier, `gofmt`, or `rustfmt`.
- **Single Atomic Submission**: Batch all inline comments into 1 submitted review payload instead of triggering N separate notification emails via individual comments.
- **Evidence Over Opinion**: Every `[P0]` and `[P1]` comment must cite exact `path:line`, a concrete failure input or race sequence, user/system impact, and a concrete remediation or ```` ```suggestion ```` block.
- **Verdict Consistency**: Never click Approve while leaving unresolved `[P0]` or `[P1]` blockers ("Approve with one critical security fix").

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Rubber-stamping ("LGTM") on diffs touching auth, migrations, concurrency, or billing without verifying boundary invariants and test assertions.
- **Strictly Forbidden**: Blocking merges over personal naming tastes, formatting preferences already handled by CI, or speculative micro-optimizations lacking measurement evidence.
- **Strictly Forbidden**: Leaving passive-aggressive, sarcastic, or person-directed criticism ("Why would you write this?") instead of neutral, code-focused technical claims.
- **Strictly Forbidden**: Demanding out-of-scope rewrites of untouched legacy modules as a condition for merging a focused bugfix PR.
- **Strictly Forbidden**: Suggesting untested code patches inside ```` ```suggestion ```` blocks that break compilation, drop error handling, or change line indentation inconsistently.

## Progressive References & Worked Example

- Severity definitions, decision matrix, and `gh` CLI batch review commands: [references/review-severity-rubric.md](references/review-severity-rubric.md)
- End-to-end PR review walkthrough with inline `suggestion` blocks and verdict summary: [examples/payment-webhook-pr-review.md](examples/payment-webhook-pr-review.md)
