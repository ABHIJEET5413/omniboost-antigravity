---
name: gh-dependency-update-triage
category: 02-github-git-ops
tags: [dependabot, renovate, lockfile, semver, dependency-triage]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Triages automated Dependabot and Renovate dependency pull requests using semver
  blast-radius grading, changelog breaking-change audits, lockfile integrity checks,
  grouping rules, and safe auto-merge gates.
  Use when triaging Dependabot or Renovate PRs, evaluating major/minor/patch
  dependency upgrades, verifying lockfile hash diffs, writing grouping rules, or
  configuring dependency auto-merge policies.
  Do not use when investigating active CVEs or private GHSA disclosures (use
  gh-security-advisory-cve), reviewing human feature PRs (use gh-pr-reviewer),
  authoring generic GitHub Actions pipelines (use gh-actions-cicd), orchestrating
  monorepo affected builds (use gh-monorepo-workflows), or cutting repository
  releases (use gh-release-changelog).
---

# GitHub Dependency Update Triage

Convert noisy automated dependency pull requests into bounded, risk-graded merge decisions without introducing silent ABI breaks, supply-chain regressions, or CI runner exhaustion.

## Pre-Flight Inspection Gate

Inspect the repository state before touching any dependency PR or bot config:

1. **Locate Bot & Manifest Files**: Read `.github/dependabot.yml`, `renovate.json` (or `.renovaterc.json`), package manifests (`package.json`, `Cargo.toml`, `pyproject.toml`, `go.mod`), and committed lockfiles.
2. **Verify Runtime & Engine Constraints**: Capture declared runtime floors (`engines.node`, `rust-version`, `requires-python`, Go toolchain directive) so incoming bumps that raise minimum runtime versions are caught immediately.
3. **Inspect Open Bot Queue**: List open bot PRs with `gh pr list --author "app/dependabot"` or `app/renovate` to spot duplicates, overlapping transitive upgrades, and superseded versions.
4. **Check Release Cooldown Age**: Verify the published timestamp of each candidate version on its registry (npm, PyPI, crates.io, Go proxy); treat releases under 72 hours old as elevated supply-chain risk unless patching an active exploit.

## Deterministic Execution Protocol

Execute triage in strict sequence using [dependency-triage-matrix.md](references/dependency-triage-matrix.md):

1. **Grade Blast Radius**:
   - Classify each PR as **Tier 1 (Patch / Dev-Tool Minor)**, **Tier 2 (Runtime Minor / Peer Shift)**, or **Tier 3 (Major / Pre-1.0 `0.x` Minor / Native Binding)**.
   - Treat every `0.x.y` minor bump (`0.14 -> 0.15`) as a **Tier 3 breaking upgrade** because SemVer 2.0.0 grants zero backwards-compatibility guarantee below `1.0.0`.
2. **Audit Upstream Changelog & Diff**:
   - Read release notes spanning **every intermediate version** between current and target (`v3.2.0 -> v4.1.0` includes `v4.0.0` migration notes).
   - Search for removed exports, ESM/CJS dual-package flips, changed default timeouts/encodings, TypeScript strictness breaks, and peer-dependency range shifts.
3. **Verify Lockfile Integrity & Scope**:
   - Inspect lockfile diffs for unexpected registry URL swaps, missing integrity hashes (`sha512-`), newly added `postinstall`/`install` lifecycle scripts, or transitive bloat (> 10 new indirect packages for a patch bump).
   - Confirm lockfile resolution cleanly reproduces with frozen install (`npm ci`, `pnpm install --frozen-lockfile`, `cargo build --locked`, `uv sync --frozen`).
4. **Consolidate & Configure Grouping**:
   - Group tightly coupled ecosystems (e.g., `@types/*`, ESLint plugins, OpenTelemetry SDKs, AWS SDK v3 clients) so CI runs once per cohesive group rather than spawning 15 conflicting PRs.
   - Cap concurrent open dependency PRs (`open-pull-requests-limit` / `prConcurrentLimit`) between `5` and `10`.
5. **Apply Auto-Merge Gates**:
   - Permit auto-merge **only** for Tier 1 bumps satisfying all four gates: release age >= `3 days`, green required status checks, zero lockfile integrity anomalies, and non-major SemVer delta.
   - Require explicit human review + migration test evidence for every Tier 2/3 upgrade.

## Quantitative & Structural Guardrails

- **Cooldown Floor**: Non-security upgrades must enforce a minimum release soak window of `72 hours` (`minimumReleaseAge: "3 days"` in Renovate or scheduled weekly cooldowns in Dependabot) to dodge newly published compromised tarballs.
- **PR Queue Cap**: Active bot PR concurrency must stay `<= 10` via grouping rules and schedule batching to prevent CI saturation and rebase thrash.
- **Zero Blind Major Auto-Merge**: Automated merge rules must explicitly exclude `major` updates and `0.x` minor updates (`matchUpdateTypes: ["patch", "digest"]` or audited dev-only minors).
- **Lifecycle Script Audit**: Any upgrade introducing a new `preinstall`, `install`, or `postinstall` hook in lockfile metadata triggers mandatory manual inspection before merge.
- **Frozen Install Reproducibility**: Every triaged dependency branch must pass frozen lockfile installation with exit code `0` and zero orphaned peer-dependency mismatches.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Enabling auto-merge on `major` or `0.x` dependency bumps without a human changelog audit and test verification.
- **Strictly Forbidden**: Merging a dependency PR solely because CI passed when no unit or integration tests exercise the upgraded library's call paths.
- **Strictly Forbidden**: Deleting and regenerating the entire lockfile from scratch to silence a single-package update conflict, silently shifting dozens of unrelated transitive versions.
- **Strictly Forbidden**: Leaving 30+ ungrouped Dependabot/Renovate PRs open simultaneously, burning CI minutes on cascading rebase loops.
- **Strictly Forbidden**: Ignoring `engines` or peer-dependency range bumps that break downstream consumers or production container runtime versions.

## Progressive References & Worked Example

- Blast-radius grading & bot config playbook: [references/dependency-triage-matrix.md](references/dependency-triage-matrix.md)
- Complete Renovate queue triage & config walkthrough: [examples/renovate-major-upgrade-audit.md](examples/renovate-major-upgrade-audit.md)
