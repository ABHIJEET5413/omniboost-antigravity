# Dependency Update Triage & Auto-Merge Playbook

## 1. SemVer Blast-Radius Grading Matrix

| Tier | Upgrade Class | Production Runtime Exposure | Minimum Soak Age | Required Verification Gate | Auto-Merge Allowed? |
| --- | --- | --- | --- | --- | --- |
| **Tier 1A** | Dev-only `patch` / `minor` (`@types/*`, linters, formatters) | None (build/CI only) | `3 days` | Frozen install + lint/typecheck + unit tests | Yes (after all gates) |
| **Tier 1B** | Runtime `patch` (`>= 1.0.0`, e.g., `4.18.2 -> 4.18.3`) | Direct or transitive | `3 days` | Frozen install + lockfile diff audit + full CI | Yes (if non-crypto/auth) |
| **Tier 2** | Runtime `minor` (`>= 1.0.0`, e.g., `2.4.0 -> 2.5.0`) | Direct production | `3 days` | Changelog scan + deprecation audit + integration tests | Human approval required |
| **Tier 3A** | Pre-1.0 `0.x` minor (`0.11.0 -> 0.12.0`) | Any | `5 days` | Full intermediate changelog + targeted contract tests | Never |
| **Tier 3B** | Any `major` (`v3 -> v4`), native addons, auth/crypto libs | Direct production | `7 days` | Migration guide checklist + staging smoke + rollback plan | Never |

## 2. Lockfile Diff Inspection Checklist

Before approving any automated bump, inspect the lockfile diff (`git diff origin/main -- pnpm-lock.yaml package-lock.json Cargo.lock poetry.lock go.sum`) for five concrete anomalies:

1. **Registry Host Drift**: Verify every `resolved` URL still points to the canonical registry (`https://registry.npmjs.org/`, `https://pypi.org/`, `https://crates.io/`) and not an unexpected tarball URL or git commit hash.
2. **Integrity Digest Presence**: Confirm every newly added entry retains a `sha512-` (npm/pnpm) or `sha256:` (Cargo/uv/Poetry) checksum; reject stripped hashes.
3. **Lifecycle Script Additions**: Diff `hasInstallScript` (npm/pnpm) or `build.rs` additions (Cargo). Run:
   ```bash
   git diff origin/main -- package-lock.json | grep -E '^\+.*"(hasInstallScript|postinstall|preinstall|install)"'
   ```
4. **Transitive Fan-Out Explosion**: Flag any patch bump that introduces `> 5` net-new transitive packages or duplicates an existing major version in the dependency tree (`npm ls <pkg>` / `pnpm why <pkg>`).
5. **Engine & Peer Range Shifts**: Compare `engines` and `peerDependencies` in the upgraded manifest against `.nvmrc`, `Dockerfile`, and `pyproject.toml`.

## 3. Ecosystem Frozen-Install & Tree Audit Commands

| Ecosystem | Frozen Install Command | Dependency Tree / Duplication Check | Lockfile Integrity Audit |
| --- | --- | --- | --- |
| **npm** | `npm ci --ignore-scripts` | `npm ls --all --depth=3` | `npm audit signatures` |
| **pnpm** | `pnpm install --frozen-lockfile --ignore-scripts` | `pnpm why <pkg>` | `pnpm audit --prod` |
| **Python (uv)** | `uv sync --frozen --no-dev` | `uv tree --package <pkg>` | `uv lock --check` |
| **Rust (Cargo)** | `cargo build --locked --offline` | `cargo tree -d` (duplicates) | `cargo deny check bans` |
| **Go** | `go mod download && go vet ./...` | `go mod graph \| grep <mod>` | `go mod verify` |

## 4. Grouping & Rate-Limit Rules

### Renovate Recommended Baseline Rules
- Enforce `minimumReleaseAge: "3 days"` globally (override to `"0 days"` strictly for explicit vulnerability alerts via `vulnerabilityAlerts`).
- Set `prConcurrentLimit: 8` and `prHourlyLimit: 2` so branch updates do not starve human PR CI queues.
- Group monorepo ecosystems by `matchPackagePrefixes` (e.g., `@opentelemetry/`, `@aws-sdk/`, `@tanstack/`, `@types/`).
- Pin GitHub Actions to full 40-character commit SHAs (`helpers:pinGitHubActionDigests`) while keeping `# v4.x.y` inline comments for human readability.

### Dependabot Recommended Baseline Rules
- Use `schedule.interval: "weekly"` with explicit `day` and `time` for non-security ecosystems; keep `open-pull-requests-limit: 8`.
- Define `groups` with `applies-to: version-updates` separating `dev-dependencies` (`minor`, `patch`) from `production-patches` (`patch` only).
- Explicitly declare `ignore` blocks with an expiration date comment for pinned major versions awaiting a scheduled migration sprint.

## 5. Changelog Breaking-Change Audit Heuristics

When reviewing a Tier 2 or Tier 3 PR, extract every item across intermediate releases matching:
- **Module Format Changes**: CJS-to-ESM-only shifts (`"type": "module"` without `require` export condition).
- **Default Behavior Shifts**: Altered HTTP timeouts, stricter input parsing, changed date/timezone serialization, or silent null coercion removals.
- **Type Signature Narrowing**: Generic parameter additions or stricter return types breaking downstream TypeScript callers.
- **Removed Feature Flags / Env Vars**: Renamed configuration keys that silently fall back to insecure defaults if unmigrated.
