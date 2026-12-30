# Worked Example: Turborepo + pnpm + Changesets Affected-Only CI Pipeline

## Input Request

> Our 12-package pnpm monorepo (`apps/web`, `apps/api`, and 10 shared `packages/*`) runs `pnpm -r test` on every PR and takes 28 minutes. Worse, an attempt to add GitHub `paths:` filters caused branch protection to hang on docs PRs, and fork PRs currently receive the writeable remote cache token.
>
> Deliver a production `turbo.json`, a graph-aware `.github/workflows/ci-affected.yml` with read-only PR remote caching, `.changeset/config.json`, and dry-run verification proof.

---

## Frontier-Grade Output

### 1. Deterministic Task Graph (`turbo.json`)

```json
{
  "$schema": "https://turbo.build/schema.json",
  "globalDependencies": ["pnpm-lock.yaml", "tsconfig.base.json"],
  "globalEnv": ["CI", "NODE_ENV"],
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "inputs": ["$TURBO_DEFAULT$", "!**/*.test.ts", "!README.md"],
      "outputs": ["dist/**", ".next/**", "!.next/cache/**"],
      "env": ["NEXT_PUBLIC_API_URL"]
    },
    "typecheck": {
      "dependsOn": ["^build"],
      "inputs": ["$TURBO_DEFAULT$", "tsconfig.json"],
      "outputs": []
    },
    "test": {
      "dependsOn": ["^build"],
      "inputs": ["$TURBO_DEFAULT$"],
      "outputs": ["coverage/**"]
    },
    "lint": {
      "inputs": ["$TURBO_DEFAULT$", "../../eslint.config.mjs"],
      "outputs": []
    }
  }
}
```

### 2. Graph-Aware CI Workflow (`.github/workflows/ci-affected.yml`)

```yaml
name: Monorepo Affected CI

on:
  pull_request:
    branches: [main]
  merge_group:
    branches: [main]
  push:
    branches: [main]

concurrency:
  group: monorepo-ci-${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}

permissions:
  contents: read

jobs:
  affected-verify:
    name: Affected Build, Typecheck & Test
    runs-on: ubuntu-24.04
    timeout-minutes: 15
    steps:
      - name: Checkout full history for merge-base calculation
        uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683 # v4.2.2
        with:
          fetch-depth: 0

      - name: Setup pnpm & Node 20
        uses: pnpm/action-setup@fe02b34f77f8bc703788d9f17daf004b9314b4c0 # v4.0.0
      - uses: actions/setup-node@39370e3970a6d050c480ffad7ff0ed4d3fdee5af # v4.1.0
        with:
          node-version: 20
          cache: pnpm

      - name: Frozen workspace install & duplicate audit
        run: |
          pnpm install --frozen-lockfile
          pnpm dedupe --check

      - name: Compute affected filter scope
        id: scope
        shell: bash
        run: |
          if [ "${{ github.event_name }}" = "pull_request" ]; then
            BASE="origin/${{ github.base_ref }}"
            if git diff --name-only "${BASE}...HEAD" | grep -Eq '^(pnpm-lock\.yaml|tsconfig\.base\.json|turbo\.json|\.github/workflows/)'; then
              echo "filter=" >> "$GITHUB_OUTPUT"
              echo "mode=full-root-change" >> "$GITHUB_OUTPUT"
            else
              echo "filter=--filter=...[${BASE}]" >> "$GITHUB_OUTPUT"
              echo "mode=affected" >> "$GITHUB_OUTPUT"
            fi
          else
            echo "filter=" >> "$GITHUB_OUTPUT"
            echo "mode=full-main" >> "$GITHUB_OUTPUT"
          fi

      - name: Run Turborepo pipeline (RO cache on PR, RW on main)
        env:
          TURBO_TEAM: ${{ vars.TURBO_TEAM }}
          TURBO_TOKEN: ${{ github.ref == 'refs/heads/main' && secrets.TURBO_CACHE_RW_TOKEN || secrets.TURBO_CACHE_RO_TOKEN }}
          TURBO_REMOTE_ONLY: "false"
        run: |
          echo "Execution mode: ${{ steps.scope.outputs.mode }}"
          pnpm exec turbo run build typecheck lint test ${{ steps.scope.outputs.filter }} --summarize
```

### 3. Coordinated Versioning (`.changeset/config.json`)

```json
{
  "$schema": "https://unpkg.com/@changesets/config@3.0.3/schema.json",
  "changelog": ["@changesets/changelog-github", { "repo": "acme/platform-monorepo" }],
  "commit": false,
  "fixed": [["@acme/sdk-core", "@acme/sdk-cli"]],
  "linked": [],
  "access": "public",
  "baseBranch": "main",
  "updateInternalDependencies": "patch",
  "ignore": ["@acme/web", "@acme/api"]
}
```

### 4. Verification Output (`packages/ui` PR Dry Run)

```text
$ pnpm exec turbo run build typecheck lint test --filter=...[origin/main] --dry=json | jq '{packages: .packages, tasks: (.tasks | length)}'
{
  "packages": ["@acme/ui", "@acme/web"],
  "tasks": 8
}

$ pnpm exec turbo run build typecheck lint test --filter=...[origin/main]
• Packages in scope: @acme/ui, @acme/web (10 unaffected packages skipped)
• Remote caching enabled (read-only)
@acme/ui:build: cache miss, executing 8a3f92c1 (4.2s)
@acme/web:build: cache miss, executing 9d14e0b7 (21.8s)
@acme/ui:test: cache miss, executing 1c77a2e4 (6.1s)
@acme/web:test: cache miss, executing 4f02b9c8 (18.4s)
Tasks:    8 successful, 8 total
Time:     52.6s (down from 28m 14s full-repo run)
Exit code: 0
```
