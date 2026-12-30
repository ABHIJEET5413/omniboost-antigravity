---
name: gh-pr-author
category: 02-github-git-ops
tags: [pull-requests, stacked-diffs, pr-templates, atomic-commits, self-review]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Packages engineering changes into small, atomic, reviewer-friendly GitHub pull requests
  with structured Why/What/Risk/Rollback/Verification descriptions, pre-open self-reviews,
  and stacked PR slicing. Use when packaging your own local branch into a small atomic pull
  request, decomposing an oversized feature branch into reviewable stacked PRs, completing a
  pre-open self-review pass, or drafting a structured Why/What/Risk/Rollback/Verification PR
  description. Do not use when critiquing or grading a teammate's incoming pull request (use
  gh-pr-reviewer), cleaning or rewriting squashed commit graphs without opening PRs (use
  git-history-hygiene), configuring GitHub branch merge policies or required checks (use
  gh-branch-protection-codeowners), authoring repository-wide PR form templates and governance
  files (use gh-repo-health-maintainer), or resolving conflicting rebases (use
  git-conflict-resolver).
---

# GitHub Pull Request Author (`gh-pr-author`)

Optimize for reviewer comprehension speed and rollback safety. Treat every outgoing pull request as a documented production change record rather than a raw code dump.

## Pre-Flight Inspection Gate

Before opening or marking a PR ready for review:

1. **Measure Scope & Churn**: Run `git diff --stat origin/main...HEAD` to inspect changed file count, insertion/deletion totals, and unintended file drift (lockfiles, formatter churn, debug configs).
2. **Enforce Single-Responsibility Boundary**: Confirm the branch solves exactly one logical concern—never bundle unrelated refactoring, formatting sweeps, and behavioral changes inside one diff.
3. **Check Stack Eligibility**: If non-generated changes exceed 400 lines or span > 12 files across multiple layers (schema, backend service, UI), plan a vertical or layered stack using [references/stacked-pr-and-template-guide.md](references/stacked-pr-and-template-guide.md) before pushing.

## Deterministic Execution Protocol

Follow six concrete steps from local branch to ready-for-review PR:

1. **Step 1 — Partition Oversized Work Into Stacked PRs (When > 400 Non-Generated LOC)**:
   - Slice strictly in dependency order: `(1) Expand-only schema/types/flags` -> `(2) Core backend logic + tests behind feature flag` -> `(3) API/UI wiring + e2e verification` -> `(4) Cleanup/flag removal`.
   - Point each child PR's base branch to its parent (`gh pr create --base feat/step-1`) and include an explicit stack navigation table at the top of every PR body.
2. **Step 2 — Run Full Local Verification Suite**:
   - Execute formatter check, linter, typechecker, build, and unit/integration tests cleanly against the current `HEAD` commit. Capture exact command lines and concise pass summaries as proof.
3. **Step 3 — Perform Line-by-Line Self-Review**:
   - Inspect `git diff origin/main...HEAD` in full before requesting any human reviewer.
   - Strip dead imports, `console.log`/`print` artifacts, commented-out legacy blocks, unrelated whitespace edits, and unintended dependency bumps.
4. **Step 4 — Author Structured PR Description**:
   - Use Conventional PR Title format (`feat(scope): summary`, `fix(scope): summary`) capped at `<= 72` characters.
   - Populate all five mandatory sections: **Why** (problem + linked issue `Fixes #N`), **What** (bulleted design deltas), **Risk & Blast Radius** (migrations, feature flags, perf/auth touchpoints), **Rollback Plan** (exact revert or flag-off command), and **Verification Evidence** (executed commands, exit codes, screenshots/traces for UI).
5. **Step 5 — Annotate Tricky Hunks Proactively**:
   - Leave 1–3 brief author self-comments on non-obvious tradeoffs or intentional edge-case decisions so reviewers don't waste cycles reverse-engineering intent.
6. **Step 6 — Open as Draft Until Green, Then Assign Targeted Reviewers**:
   - Open via `gh pr create --draft` if CI checks take > 2 minutes; convert with `gh pr ready` only after CI passes and `CODEOWNERS` reviewers are assigned.

## Quantitative & Structural Guardrails

- **Target Diff Ceiling**: Keep standard PRs `<= 400` net non-generated lines (`<= 200` ideal for fast `< 15 min` review). Hard cap `<= 600` non-generated lines unless accompanied by an explicit non-splittable justification (e.g., mechanical rename).
- **Mandatory 5-Part Description**: Zero PRs opened with blank bodies or single-line descriptions; all five sections (Why, What, Risk, Rollback, Verification Evidence) must be filled with concrete facts.
- **Zero Mixed Refactor + Behavior**: Separate mechanical renames or formatting sweeps into dedicated `[no-behavior-change]` PRs ahead of functional commits.
- **Exact Rollback Readiness**: Every PR touching database schemas, environment variables, or public APIs must document whether `git revert` is safe or requires a staged flag toggle / down-migration.
- **Rebase Discipline on Stacked Merges**: After a parent PR merges, retarget child PRs to `main` and rebase with `git rebase --onto origin/main <old-parent-tip>` before requesting re-review.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Opening a 1,500+ line "kitchen-sink" PR mixing schema migrations, library upgrades, refactors, and UI features in one reviewable unit.
- **Strictly Forbidden**: Writing "tested locally" or "works on my machine" instead of verbatim test commands, counts, and exit status.
- **Strictly Forbidden**: Requesting reviewer attention while CI is red, merge conflicts remain unresolved, or self-review hasn't removed debug prints and stray files.
- **Strictly Forbidden**: Force-pushing (`git push --force-with-lease`) over commits already actively under review without notifying reviewers what changed between revisions (prefer incremental fixup commits during active review, squash on merge if policy dictates).
- **Strictly Forbidden**: Leaving linked issues unreferenced (`Fixes #123` / `Refs #123`) or omitting visual before/after captures on UI changes.

## Progressive References & Worked Example

- PR template, self-review checklist, and Git stacked-branch commands: [references/stacked-pr-and-template-guide.md](references/stacked-pr-and-template-guide.md)
- Complete walkthrough slicing a 920-LOC feature into a 3-PR stack with `gh` CLI output: [examples/stacked-feature-pr-slicing.md](examples/stacked-feature-pr-slicing.md)
