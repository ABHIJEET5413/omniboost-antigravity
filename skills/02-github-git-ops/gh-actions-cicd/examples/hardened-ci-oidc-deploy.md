# Worked Example: Hardened CI Matrix & Keyless AWS OIDC Deployment Workflow

## Input Request

Refactor an insecure legacy `.github/workflows/ci-deploy.yml` for a Node.js 20/22 TypeScript service (`acme/orders-api`). The legacy workflow uses `@v4` floating tags, omits `permissions:`, runs `npm install`, uses static AWS access keys, cancels deploys mid-flight, and interpolates `${{ github.event.pull_request.title }}` directly in bash. Produce a hardened workflow and verification trace.

---

## Frontier-Grade Output

### 1. Hardened `.github/workflows/ci-deploy.yml`

```yaml
name: CI and OIDC Deploy

on:
  pull_request:
    branches: [main]
  push:
    branches: [main]

# Lock down default GITHUB_TOKEN to zero permissions globally; grant minimally per job.
permissions: {}

concurrency:
  group: ${{ github.workflow }}-${{ github.event.pull_request.number || github.ref }}
  # Cancel stale PR runs immediately, but never abort an in-progress main branch deploy.
  cancel-in-progress: ${{ github.event_name == 'pull_request' }}

jobs:
  validate-and-test:
    name: Test (Node ${{ matrix.node }} / ${{ matrix.os }})
    runs-on: ${{ matrix.os }}
    timeout-minutes: 15
    permissions:
      contents: read
    strategy:
      fail-fast: false
      matrix:
        os: [ubuntu-24.04]
        node: ['20', '22']
    steps:
      - name: Checkout repository without persisting token
        uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683 # v4.2.2
        with:
          persist-credentials: false

      - name: Setup Node.js with deterministic npm cache
        uses: actions/setup-node@39370e3970a6d050c480ffad7ff0ed4d3fdee5af # v4.1.0
        with:
          node-version: ${{ matrix.node }}
          cache: npm
          cache-dependency-path: package-lock.json

      - name: Install locked dependencies
        shell: bash
        run: |
          set -euo pipefail
          npm ci

      - name: Lint, typecheck, and run unit suite with coverage
        shell: bash
        run: |
          set -euo pipefail
          npm run lint
          npm run typecheck
          npm test -- --coverage

      - name: Validate PR title safely via environment variable
        if: github.event_name == 'pull_request'
        shell: bash
        env:
          PR_TITLE: ${{ github.event.pull_request.title }}
        run: |
          set -euo pipefail
          if [[ ! "$PR_TITLE" =~ ^(feat|fix|chore|docs|refactor|test|perf)(\([a-z0-9-]+\))?!?:[[:space:]].+ ]]; then
            echo "::error::PR title must follow Conventional Commits format."
            exit 1
          fi

      - name: Upload JUnit and coverage diagnostics (bounded retention)
        if: always() && matrix.node == '22'
        uses: actions/upload-artifact@ea165f8d65b6e75b540449e92b4886f43607fa02 # v4.6.2
        with:
          name: test-reports-node-${{ matrix.node }}
          path: |
            coverage/lcov.info
            reports/junit.xml
          retention-days: 7
          if-no-files-found: warn

  deploy-production:
    name: Deploy Production via AWS OIDC
    needs: [validate-and-test]
    if: github.event_name == 'push' && github.ref == 'refs/heads/main'
    runs-on: ubuntu-24.04
    timeout-minutes: 20
    environment:
      name: production
      url: https://api.orders.acme.example
    permissions:
      contents: read
      id-token: write
    steps:
      - name: Checkout release commit
        uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683 # v4.2.2
        with:
          persist-credentials: false

      - name: Assume short-lived AWS IAM role via OIDC
        uses: aws-actions/configure-aws-credentials@e3dd6a429d7300a6a4c196c26e071d42e0343502 # v4.0.2
        with:
          role-to-assume: ${{ vars.AWS_PROD_DEPLOY_ROLE_ARN }}
          role-session-name: gha-orders-api-${{ github.run_id }}
          aws-region: us-east-1

      - name: Build and roll out immutable service revision
        shell: bash
        env:
          GIT_SHA: ${{ github.sha }}
        run: |
          set -euo pipefail
          npm ci
          npm run build
          ./scripts/deploy-ecs.sh --image-tag "$GIT_SHA"
```

### 2. Verification & Audit Output

```text
$ actionlint .github/workflows/ci-deploy.yml
(no output — exit code 0)

$ zizmor .github/workflows/ci-deploy.yml
No findings to report (0 high, 0 medium, 0 low, 0 informational).

$ grep -E "uses:\s*[^@]+@v[0-9]" .github/workflows/ci-deploy.yml || echo "0 unpinned action tags"
0 unpinned action tags
```
