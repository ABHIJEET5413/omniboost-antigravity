# Stacked PR Slicing & Author Self-Review Playbook

## 1. Diff Size Tiers & Expected Review Latency

| Non-Generated LOC | Classification | Reviewer Comprehension | Required Author Strategy |
| --- | --- | --- | --- |
| `<= 200` lines | Optimal Atomic PR | High defect detection; `< 15 min` review | Open directly after local self-review and green checks |
| `201 – 400` lines | Standard Bounded PR | Solid review quality; `15 – 30 min` | Group related files cleanly; add 1–3 author guide comments on non-obvious hunks |
| `401 – 600` lines | Upper Tolerance | Diminishing focus; requires navigation cues | Justify why further slicing breaks atomicity OR split into 2 stacked PRs |
| `> 600` lines | Oversized (Split Required) | Rubber-stamp risk rises sharply | Mandatory decomposition into stacked PRs unless auto-generated lockfile/snapshot/codemod |

## 2. Canonical PR Description Template

```markdown
## Why
<!-- Link issue and state the concrete user or system problem being solved. -->
Fixes #342 — Webhook retries currently double-credit seats during transient DB timeouts.

## What
- Added unique `processed_events(event_id)` table via expand-only migration `0041`.
- Wrapped invoice update and event ledger insert in a single SQL transaction.
- Added integration test verifying idempotent replay behavior.

## Risk & Blast Radius
- **Area:** Billing webhook ingress (`POST /webhooks/billing`).
- **Migration safety:** Additive table creation only; zero locks on existing `invoices` table.
- **Feature flag:** Controlled by `ENABLE_WEBHOOK_DEDUP` (default `true` in staging, `false` in prod until smoke test passes).

## Rollback Plan
- Instant mitigation: Set `ENABLE_WEBHOOK_DEDUP=false` (zero deploy required).
- Code rollback: Safe to `git revert` commit; unused `processed_events` table remains benign.

## Verification Evidence
- `npm run lint` -> exit 0 (0 warnings)
- `npm run typecheck` -> exit 0
- `npm test -- test/webhooks/billing.test.ts` -> exit 0 (14/14 passed, including duplicate-replay test)
```

## 3. Stacked PR Slicing Architecture

When building a multi-layer feature, stack branches so every PR compiles, passes CI, and can deploy safely behind a dark-launch flag:

```mermaid
flowchart LR
    Main["main"] --> PR1["PR 1: Expand Schema + Types<br/>(+140 LOC, flag off)"]
    PR1 --> PR2["PR 2: Domain Service + Unit Tests<br/>(+260 LOC, dark-launched)"]
    PR2 --> PR3["PR 3: Route Wiring + UI + E2E<br/>(+210 LOC, flag gated)"]
```

### Git & `gh` CLI Commands for Managing a 3-PR Stack

```bash
# Create PR 1 off main
git switch -c feat/audit-export-1-schema origin/main
# ... commit schema & types ...
git push -u origin feat/audit-export-1-schema
gh pr create --base main --title "feat(audit): add export_jobs schema and types (1/3)" --body-file pr1.md

# Create PR 2 stacked on PR 1
git switch -c feat/audit-export-2-worker feat/audit-export-1-schema
# ... commit worker & tests ...
git push -u origin feat/audit-export-2-worker
gh pr create --base feat/audit-export-1-schema --title "feat(audit): implement streaming CSV export worker (2/3)" --body-file pr2.md

# After PR 1 squash-merges into main, retarget and rebase PR 2 cleanly
git fetch origin
git switch feat/audit-export-2-worker
git rebase --onto origin/main feat/audit-export-1-schema
git push --force-with-lease origin feat/audit-export-2-worker
gh pr edit --base main
```

## 4. Pre-Open Author Self-Review Gate (10-Point Checklist)

1. `git diff --check` reports zero whitespace errors or conflict markers.
2. Zero stray `console.log`, `debugger`, `print(`, or commented-out dead code left in diff.
3. No unintended lockfile or generated snapshot churn outside the feature scope.
4. Every new public function/endpoint has at least one happy-path and one negative-path test.
5. Error messages avoid leaking stack traces, internal SQL, or secrets.
6. Database migrations separate expand steps from destructive column/table drops.
7. Feature flag defaults keep production behavior unchanged until rollout verification.
8. PR title follows Conventional Commits (`<type>(<scope>): <imperative summary>`).
9. Base branch matches intended stack parent (never accidentally targeting `main` with unmerged parent commits).
10. Draft status converted to Ready only after CI status checks turn green.
