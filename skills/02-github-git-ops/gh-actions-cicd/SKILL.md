---
name: gh-actions-cicd
category: 02-github-git-ops
tags: [github-actions, cicd-security, oidc-auth, workflow-hardening, matrix-builds]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Engineers hardened, fast GitHub Actions workflows with 40-character SHA-pinned actions,
  least-privilege GITHUB_TOKEN permissions, concurrency cancellation, dependency caching,
  matrix builds, OIDC cloud federation, and artifact retention hygiene. Use when writing or
  hardening .github/workflows YAML pipelines, pinning third-party Actions to full 40-char
  commit SHAs, scoping minimal GITHUB_TOKEN permissions, replacing static cloud credentials
  with OIDC federation, tuning concurrency/caches/matrices, or preventing script-injection
  via untrusted event expressions. Do not use when architecting multi-package path filters
  and workspace caching in monorepos (use gh-monorepo-workflows), authoring SemVer changelog
  tags or release asset checksums (use gh-release-changelog), enforcing required status
  checks in repository branch rulesets (use gh-branch-protection-codeowners), triaging
  Renovate or Dependabot dependency PRs (use gh-dependency-update-triage), or designing
  container/Kubernetes manifests outside Actions (use devops-docker-hardening).
---

# GitHub Actions CI/CD Hardening (`gh-actions-cicd`)

Build deterministic, supply-chain-hardened `.github/workflows/*.yml` pipelines that execute with zero static cloud secrets, minimal token scopes, bounded runtime timeouts, and fast cache hit rates.

## Pre-Flight Inspection Gate

Before creating or modifying any workflow YAML under `.github/workflows/`:

1. **Inventory Triggers & Untrusted Inputs**: Inspect `on:` triggers (`pull_request`, `pull_request_target`, `workflow_dispatch`, `issue_comment`, `push`) and classify whether untrusted fork code or user-controlled strings (`issue.title`, `head_ref`, `comment.body`) enter the pipeline.
2. **Audit Action Pinning & Token Defaults**: Check every `uses:` reference for floating mutable tags (`@v4`, `@main`) and inspect whether top-level `permissions:` defaults to broad read/write tokens.
3. **Verify Cloud Auth & Runner Footprint**: Identify any static cloud credentials (`AWS_ACCESS_KEY_ID`, JSON service account keys) slated for migration to short-lived OIDC federation (`id-token: write`), and check existing lockfiles (`package-lock.json`, `pnpm-lock.yaml`, `uv.lock`, `Cargo.lock`) for deterministic cache keys.

## Deterministic Execution Protocol

Author or refactor every workflow through six mandatory hardening layers:

1. **Layer 1 — Top-Level Zero-Privilege Token & Concurrency Lock**:
   - Declare `permissions: {}` (or `permissions: { contents: read }`) at workflow root, then grant only the minimal per-job scopes (`id-token: write`, `packages: write`, `security-events: write`) strictly on jobs that need them.
   - Add `concurrency:` with `group: ${{ github.workflow }}-${{ github.event.pull_request.number || github.ref }}` and `cancel-in-progress: ${{ github.event_name == 'pull_request' }}` (never cancel in-flight production deploys on `main`).
2. **Layer 2 — Full 40-Character Commit SHA Pinning**:
   - Pin EVERY external action (`actions/*` and third-party) to an immutable 40-hex commit SHA accompanied by a trailing semver comment (`uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683 # v4.2.2`).
   - Pass `persist-credentials: false` to `actions/checkout` unless a subsequent step explicitly pushes git commits/tags.
3. **Layer 3 — Script-Injection Defense & Bounded Timeouts**:
   - Never interpolate `${{ github.event.* }}` untrusted strings directly inside `run:` shell commands; bind them through step `env:` variables and double-quote `"$VAR"` in POSIX bash with `shell: bash` and `set -euo pipefail`.
   - Set an explicit `timeout-minutes:` on every job (`10`–`20` min for unit/lint, `30` min max for builds/E2E) instead of GitHub's 360-minute default.
4. **Layer 4 — Deterministic Dependency Caching & Matrix Strategy**:
   - Key caches off OS + runtime version + `hashFiles('**/lockfile')`, install with strict frozen-lockfile flags (`npm ci`, `pnpm install --frozen-lockfile`, `uv sync --frozen`, `cargo test --locked`), and configure `strategy.fail-fast: false` on cross-OS matrices so all platform failures surface in one pass.
5. **Layer 5 — Keyless OIDC Cloud Federation**:
   - Replace static IAM keys with `permissions: { id-token: write, contents: read }` + environment protection rules (`environment: production`) and cloud role trust policies scoped to exact `repo:org/name:environment:production` subject claims (see [references/actions-hardening-and-oidc.md](references/actions-hardening-and-oidc.md)).
6. **Layer 6 — Artifact Hygiene & Static Validation**:
   - Bound every `actions/upload-artifact` step with explicit `retention-days:` (`5`–`14` days for CI diagnostics) and exclude `.env` or secret files.
   - Lint every modified workflow with `actionlint` (and `zizmor` if installed) and confirm exit code `0`.

## Quantitative & Structural Guardrails

- **100% Immutable SHA Pinning**: `0` mutable `@main`, `@master`, or floating `@vN` tags on external `uses:` lines across `.github/workflows/`.
- **Zero Static Cloud Secrets**: `0` long-lived cloud IAM access keys or service-account JSON blobs in workflows targeting AWS, GCP, or Azure—use OIDC federation exclusively.
- **Explicit Job Timeouts**: 100% of jobs declare `timeout-minutes <= 30` (never fall back to the 6-hour default that burns runner minutes on hung processes).
- **Minimal Token Scope**: Root workflow `permissions:` never grants `write-all` or implicit write access; `id-token: write` lives strictly on the deploy job with an explicit `environment:` gate.
- **Bounded Artifact Retention**: Every uploaded diagnostic/coverage artifact specifies `retention-days <= 14` (`<= 90` only for signed release bundles).

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Checking out untrusted fork head code inside a `pull_request_target` workflow that holds write tokens or repository secrets (classic pwn-request vulnerability).
- **Strictly Forbidden**: Interpolating `${{ github.event.pull_request.title }}`, `${{ github.head_ref }}`, or `${{ github.event.comment.body }}` directly inside a `run:` shell script.
- **Strictly Forbidden**: Canceling concurrent production deployment jobs (`cancel-in-progress: true` on `push: branches: [main]` deploy pipelines), which leaves cloud state half-applied.
- **Strictly Forbidden**: Running `npm install` or `pip install` without lockfile enforcement (`--frozen-lockfile` / `npm ci` / `--require-hashes`), breaking reproducible builds.
- **Strictly Forbidden**: Uploading entire workspace directories (`.` or `**/*`) as build artifacts, risking accidental `.git` credential or `.env` exposure.

## Progressive References & Worked Example

- SHA-pinning rules, OIDC trust-policy claims, injection defenses, and `actionlint` checks: [references/actions-hardening-and-oidc.md](references/actions-hardening-and-oidc.md)
- Complete hardened CI matrix + AWS OIDC deployment workflow with validation log: [examples/hardened-ci-oidc-deploy.md](examples/hardened-ci-oidc-deploy.md)
