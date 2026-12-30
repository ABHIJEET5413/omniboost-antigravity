# GitHub Actions Supply-Chain Hardening & OIDC Federation Reference

## 1. Workflow Security Threat & Defense Matrix

| Threat Vector | Vulnerable Pattern | Hardened Control |
| --- | --- | --- |
| Mutable tag hijack | `uses: third-party/action@v2` | Pin to 40-char commit SHA + version comment (`@<40-hex-sha> # v2.4.1`) |
| Shell script injection | `run: echo "${{ github.event.issue.title }}"` | Pass via `env: ISSUE_TITLE: ${{ github.event.issue.title }}` and quote `"$ISSUE_TITLE"` |
| Fork pwn-request exploit | `on: pull_request_target` + `actions/checkout` of PR head + `npm test` | Never execute untrusted PR code under `pull_request_target`; use `pull_request` (read-only token, zero secrets) |
| Over-privileged token | Omitting `permissions:` (defaults to read/write in legacy repos) | Set workflow-level `permissions: {}` and grant minimal job-level scopes only |
| Leaked git credential | Default `actions/checkout` (`persist-credentials: true`) | Set `with: persist-credentials: false` on every read-only CI checkout |
| Static IAM key theft | Long-lived cloud keys stored as repo secrets | Use `permissions: { id-token: write }` + OIDC role scoped to `repo:org/repo:environment:prod` |
| Hung job billing drain | Omitting `timeout-minutes` (defaults to 360 minutes) | Declare `timeout-minutes: 15` on CI jobs and `timeout-minutes: 20` on deploys |

## 2. Least-Privilege `permissions:` Scope Guide

| Job Archetype | Exact Required `permissions:` Block |
| --- | --- |
| Lint, typecheck, unit tests | `contents: read` |
| PR comment / coverage summary bot | `contents: read`, `pull-requests: write` |
| SARIF code scanning upload | `contents: read`, `security-events: write` |
| OCI container publish to GHCR | `contents: read`, `packages: write`, `attestations: write`, `id-token: write` |
| AWS / GCP / Azure OIDC deploy | `contents: read`, `id-token: write` (paired with protected `environment:`) |

## 3. OIDC Subject Claim Scoping (AWS & GCP)

Restrict the cloud IAM trust policy to an exact repository and protected deployment environment—never wildcard `repo:my-org/*`:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Federated": "arn:aws:iam::123456789012:oidc-provider/token.actions.githubusercontent.com"
      },
      "Action": "sts:AssumeRoleWithWebIdentity",
      "Condition": {
        "StringEquals": {
          "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
          "token.actions.githubusercontent.com:sub": "repo:acme/payments-api:environment:production"
        }
      }
    }
  ]
}
```

For Google Cloud Workload Identity Federation, enforce matching CEL attribute conditions:
`assertion.repository == 'acme/payments-api' && assertion.environment == 'production'`.

## 4. Concurrency & Caching Decision Rules

| Trigger Type | `cancel-in-progress` Value | Rationale |
| --- | --- | --- |
| `pull_request` CI checks | `true` | Immediately frees runners when author pushes a newer commit |
| `push` to `main` (CI tests) | `false` | Preserves per-commit test history for bisect attribution |
| Production / staging deploy | `false` | Serializes rollouts cleanly without aborting Terraform/Helm mid-apply |

Deterministic cache key formula:
`key: ${{ runner.os }}-node-${{ matrix.node }}-${{ hashFiles('**/package-lock.json') }}`

Always run lockfile-strict installers:
- Node (npm): `npm ci --ignore-scripts` (or `npm ci` when lifecycle builds are audited)
- Node (pnpm): `pnpm install --frozen-lockfile`
- Python (`uv`): `uv sync --frozen`
- Go: `go test -race ./...` (Go checksum database verified via `go.sum`)
- Rust: `cargo test --locked`

## 5. Static Workflow Verification Commands

```bash
# Resolve exact 40-char commit SHA for an action tag before pinning
gh api repos/actions/checkout/git/ref/tags/v4.2.2 --jq '.object.sha'

# Validate workflow syntax, expressions, shellcheck integration, and matrix typing
actionlint -color .github/workflows/*.yml

# Audit supply-chain security findings (unpinned actions, template injection, excessive permissions)
zizmor .github/workflows/
```
