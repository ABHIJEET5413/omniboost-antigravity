---
name: gh-branch-protection-codeowners
category: 02-github-git-ops
tags: [branch-protection, github-rulesets, codeowners, signed-commits, merge-policies]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Designs enforceable GitHub repository rulesets, required status checks, linear vs squash
  merge policies, last-match .github/CODEOWNERS path ownership rules, and cryptographic
  commit signature mandates. Use when configuring GitHub repository rulesets or branch
  protection policies, authoring .github/CODEOWNERS path-ownership rules with last-match
  precedence, selecting squash vs rebase linear merge strategies, enforcing required CI
  status checks and merge queues, or mandating GPG/SSH commit signature verification. Do
  not use when building the underlying GitHub Actions CI workflows that emit status checks
  (use gh-actions-cicd), setting up community files like SECURITY.md or issue forms (use
  gh-repo-health-maintainer), conducting a line-by-line pull request code review (use
  gh-pr-reviewer), creating stacked outgoing pull requests (use gh-pr-author), or
  orchestrating multi-package monorepo build graphs (use gh-monorepo-workflows).
---

# Branch Protection Rulesets & CODEOWNERS Governance (`gh-branch-protection-codeowners`)

Harden default and release branches against unreviewed pushes, broken merges, unsigned commits, and orphaned ownership using GitHub Repository Rulesets and mechanically verified `.github/CODEOWNERS` files.

## Pre-Flight Inspection Gate

Before modifying branch rulesets or `.github/CODEOWNERS`:

1. **Inspect Existing Protections & Rulesets**: Query active rules via `gh api repos/{owner}/{repo}/rulesets` and legacy branch protections via `gh api repos/{owner}/{repo}/branches/main/protection` so new rulesets never clash with or silently weaken existing gates.
2. **Inventory Exact CI Check Context Names**: Run `gh api repos/{owner}/{repo}/commits/main/check-runs --jq '.check_runs[].name'` to capture verbatim check-run names (mismatched names or conditional path-filtered jobs will permanently deadlock PR merges).
3. **Validate Team Slugs & Repo Write Permissions**: Confirm every `@org/team-slug` planned for `.github/CODEOWNERS` actually exists and holds explicit **Write** (or higher) repository permission—otherwise GitHub silently ignores that owner entry.

## Deterministic Execution Protocol

Configure branch integrity and ownership across six steps:

1. **Step 1 — Prefer Repository Rulesets Over Legacy Branch Protection**:
   - Target `~DEFAULT_BRANCH` and `refs/heads/release/*` using GitHub Repository Rulesets (`POST /repos/{owner}/{repo}/rulesets`), which support layered stacking, audit-first `evaluate` mode, tag protection (`refs/tags/v*`), and scoped `bypass_actors`.
   - Roll out brand-new strict rulesets in `enforcement: evaluate` for 48 hours on active teams, inspect Rule Insights, then flip to `enforcement: active`.
2. **Step 2 — Enforce Pull-Request Review & Code-Owner Approval**:
   - Enable `pull_request` rule with `required_approving_review_count >= 1` (`>= 2` for security/payments/infra repos), `dismiss_stale_reviews_on_push: true`, `require_code_owner_review: true`, `require_last_push_approval: true`, and `required_review_thread_resolution: true`.
3. **Step 3 — Bind Required Status Checks Safely (Avoid Matrix & Path-Filter Deadlocks)**:
   - Require a single aggregator check job (e.g., `ci-required-gate` using `if: always()`) instead of listing 12 conditional matrix/path-filtered jobs individually.
   - Enable `strict_required_status_checks_policy: true` (or GitHub Merge Queue for `> 15` merges/day) so every PR tests cleanly against current `main` before merging.
4. **Step 4 — Lock Merge Policy & History Linearity**:
   - Choose one explicit repository merge model using [references/rulesets-and-codeowners-spec.md](references/rulesets-and-codeowners-spec.md):
     - **Squash-only + `required_linear_history`** (best default for clean `main` history & easy single-commit reverts).
     - **Rebase-only + `required_linear_history`** (best for curated atomic stacked commits).
   - Disable force pushes (`non_fast_forward`) and branch deletion (`deletion`) unconditionally on default and release branches.
5. **Step 5 — Author & Mechanically Validate `.github/CODEOWNERS`**:
   - Order rules from broadest fallback (`* @org/core-maintainers`) at the top to narrowest high-risk paths (`/.github/workflows/ @org/security-eng`, `/db/migrations/ @org/data-eng`) at the bottom, respecting **last-matching-pattern wins** precedence.
   - Verify zero syntax or unknown-team errors via `gh api repos/{owner}/{repo}/codeowners/errors`.
6. **Step 6 — Enforce Cryptographic Commit Signatures (`required_signatures`)**:
   - Enable `required_signatures` on `~DEFAULT_BRANCH` and `refs/tags/v*` rulesets after confirming contributors have GPG or SSH commit signing configured (`git config gpg.format ssh` + GitHub signing key uploaded) and bots/CI use GitHub's signed API commits.

## Quantitative & Structural Guardrails

- **Zero CODEOWNERS Lint Errors**: `gh api repos/{owner}/{repo}/codeowners/errors` must return `{"errors": []}` (`0` syntax, invalid-team, or missing-permission defects).
- **Minimal Bypass Surface**: `bypass_actors` lists `<= 2` explicitly justified actors (e.g., Release Automation App or Repository Admin emergency role); never exempt broad developer teams.
- **No Unprotected Tag Rewrites**: Pair branch rulesets with a tag ruleset targeting `refs/tags/v*` blocking `deletion` and `update` (prevents supply-chain tag rewrites).
- **Stale Approval Dismissal**: `dismiss_stale_reviews_on_push: true` and `require_last_push_approval: true` prevent self-approving unreviewed late pushes.
- **Zero Path-Filter Check Deadlocks**: Every check listed under `required_status_checks` must run unconditionally on every PR (via an always-run aggregator job if underlying sub-jobs are path-filtered).

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Placing a catch-all `* @org/everyone` rule at the **bottom** of `.github/CODEOWNERS`, which silently overrides every narrower security/infra rule above it due to last-match precedence.
- **Strictly Forbidden**: Assigning individual personal usernames (`@alice`) instead of GitHub teams (`@org/backend-team`) as sole owners of critical paths—creating single-point-of-failure merge blocks whenever one person is offline.
- **Strictly Forbidden**: Adding conditional path-filtered workflow jobs directly to `required_status_checks`, leaving non-matching PRs stuck in `Expected — Waiting for status to be reported` forever.
- **Strictly Forbidden**: Enabling `required_signatures` organization-wide without verifying CI release bots and contributor SSH/GPG keys first (breaks automated release/merge commits immediately).
- **Strictly Forbidden**: Allowing admins or bots unrestricted force-push (`non_fast_forward` bypassed) on `main` or published `v*` release tags.

## Progressive References & Worked Example

- Rulesets JSON schema, merge strategy tradeoffs, CODEOWNERS precedence rules, and SSH signing setup: [references/rulesets-and-codeowners-spec.md](references/rulesets-and-codeowners-spec.md)
- Complete `.github/CODEOWNERS`, Rulesets API payloads (branch + tag), and `gh api` verification trace: [examples/ruleset-api-and-codeowners.md](examples/ruleset-api-and-codeowners.md)
