---
name: gh-monorepo-workflows
category: 02-github-git-ops
tags: [monorepo, turborepo, nx, pnpm-workspaces, changesets]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Architects multi-package monorepo CI/CD and workspace orchestration across
  Turborepo, Nx, and pnpm/npm workspaces with affected-graph execution,
  content-addressed remote caching, boundary lint rules, and Changesets releases.
  Use when designing monorepo CI pipelines, configuring Turborepo or Nx task
  graphs, enabling affected-only PR testing, securing remote build caches, or
  coordinating multi-package Changesets versioning.
  Do not use when authoring single-package GitHub Actions workflows without
  workspace DAGs (use gh-actions-cicd), cutting single-repo releases (use
  gh-release-changelog), triaging third-party dependency PRs (use
  gh-dependency-update-triage), writing repository CODEOWNERS governance (use
  gh-branch-protection-codeowners), or building OSS README landing pages (use
  gh-oss-readme-landing).
---

# GitHub Monorepo Workflows & Workspace Orchestration

Keep multi-package repository CI latency sub-linear as package counts scale by driving every build, test, and release off the exact internal dependency graph rather than brute-force full-repo runs.

## Pre-Flight Inspection Gate

Inspect the workspace topology and task runner configuration before altering any workflow:

1. **Identify Workspace Manager & Task Orchestrator**: Read `pnpm-workspace.yaml`, root `package.json` (`workspaces`), `turbo.json`, `nx.json`, or Bazel/Moon manifests to verify exact workspace globs and internal `workspace:*` protocol usage.
2. **Audit Git Fetch Depth & Base Ref**: Check existing `.github/workflows/*.yml` for `actions/checkout` `fetch-depth`; shallow clones (`fetch-depth: 1`) break affected-graph diff calculations (`origin/main...HEAD`).
3. **Inspect Cache Key Completeness**: Audit declared environment variables (`env`, `globalEnv`, `passThroughEnv`) and output directories (`outputs`) in `turbo.json` or `nx.json` for hidden implicit inputs that poison caches.
4. **Verify Release Coupling**: Inspect `.changeset/config.json` (or Nx Release config) for `fixed`, `linked`, and `ignore` package groups so private apps never trigger accidental public npm publishes.

## Deterministic Execution Protocol

Build or optimize monorepo orchestration in strict order using [monorepo-orchestration-guide.md](references/monorepo-orchestration-guide.md):

1. **Replace Naive Path Filters with Graph-Aware Affected Filters**:
   - Never rely exclusively on GitHub Actions `on.pull_request.paths` for internal libraries—modifying `packages/ui` must automatically re-test downstream `apps/web` and `apps/admin`.
   - Run `turbo run build test lint --filter=...[origin/main]` or `nx affected -t build,test,lint --base=origin/main --head=HEAD`.
   - Trigger full-graph verification automatically when root infrastructure files change (`pnpm-lock.yaml`, `tsconfig.base.json`, `turbo.json`, `.github/workflows/**`).
2. **Declare Deterministic Task DAGs & Cache Inputs**:
   - Encode topological dependencies (`"dependsOn": ["^build"]`) so upstream packages compile before downstream typechecks start.
   - Enumerate every build-affecting environment variable in `env` / `globalEnv`, leaving secret runtime-only tokens out of cache keys (`passThroughEnv` only when strictly needed).
3. **Isolate Remote Cache Trust Boundaries**:
   - Grant **read-only** remote cache credentials to untrusted pull request workflows (`pull_request`) and **read-write** cache push privileges exclusively to trusted protected branches (`main`, merge queue).
   - Pin cache artifact eviction/TTL policies and verify cache-hit determinism via `--dry=json` or `nx show project`.
4. **Enforce Architectural Module Boundaries**:
   - Prevent circular workspace dependencies and forbidden cross-layer imports (`apps/*` importing another `apps/*`) using Nx `enforce-module-boundaries`, ESLint workspace rules, or `syncpack` version alignment checks.
5. **Coordinate Multi-Package Versioning via Changesets**:
   - Require a `.changeset/*.md` file on PRs modifying publishable `packages/*` (exempting docs/internal-only PRs via label or bot check).
   - Run the Changesets version PR workflow on `main` so multi-package SemVer bumps, internal `workspace:*` resolution, and per-package changelogs ship atomically.

## Quantitative & Structural Guardrails

- **Checkout Depth Invariant**: Every affected-graph CI job must configure `fetch-depth: 0` (or explicit base-commit fetch) so merge-base calculation never fails with `fatal: Not a valid object name`.
- **Cache Poisoning Isolation**: Untrusted fork PRs must receive `0` write permissions to shared remote build caches (`TURBO_TOKEN` / `NX_CLOUD_ACCESS_TOKEN` scoped read-only or omitted on forks).
- **Zero Undeclared Env Leakage**: 100% of environment variables altering build artifacts (e.g., `NEXT_PUBLIC_*`, `NODE_ENV`, `API_BASE_URL`) must appear in `turbo.json` `env`/`globalEnv` or `nx.json` `namedInputs`.
- **Root-Config Fallback**: Any diff touching root lockfiles, root TypeScript config, or task-runner manifests must invalidate affected-only pruning and trigger full-workspace verification.
- **Required Check Stability**: Never skip a required branch-protection check with workflow-level `paths:`; keep the job triggered and emit a fast `0`-second pass when no packages are affected so PRs never hang permanently in `Pending`.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Using `on.pull_request.paths` on a required status check, causing untouched PRs to hang forever waiting for a skipped required job.
- **Strictly Forbidden**: Allowing fork PRs to write into the shared production remote cache, enabling malicious artifact poisoning across future main builds.
- **Strictly Forbidden**: Running `npm install` inside individual workspace subdirectories instead of a single root frozen lockfile install (`pnpm install --frozen-lockfile`).
- **Strictly Forbidden**: Hardcoding relative `../../packages/shared/src` paths across package boundaries instead of declared workspace dependencies (`workspace:*`).
- **Strictly Forbidden**: Publishing monorepo packages manually from developer laptops without synchronized git tags and updated cross-package version ranges.

## Progressive References & Worked Example

- Affected-graph DAG, cache security & Changesets guide: [references/monorepo-orchestration-guide.md](references/monorepo-orchestration-guide.md)
- Complete Turborepo + pnpm + Changesets CI pipeline overhaul: [examples/turborepo-pnpm-changesets-ci.md](examples/turborepo-pnpm-changesets-ci.md)
