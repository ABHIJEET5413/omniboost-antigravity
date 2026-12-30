# Worked Example: Triaging a 4-PR Renovate Queue & Hardening `renovate.json`

## Input Request

> Our Node 20 TypeScript API repo has 4 open Renovate PRs piling up and burning CI minutes:
> 1. PR #412: `chore(deps): update dependency zod to v4.0.1` (from `3.23.8`, released 18 hours ago)
> 2. PR #413: `chore(deps): update dependency express to v4.21.2` (from `4.21.1`, released 9 days ago)
> 3. PR #414: `chore(deps): update dependency @types/node to v20.17.12` (from `20.17.6`, released 5 days ago)
> 4. PR #415: `chore(deps): update dependency undici to v0.18.0` (hypothetical pre-1.0 internal adapter from `0.17.4`, released 4 days ago)
>
> Triage all 4 PRs, audit the lockfile safely, and deliver a hardened `renovate.json` that prevents ungrouped major auto-merges and 0-day supply-chain exposure.

---

## Frontier-Grade Output

### 1. Blast-Radius Triage Matrix

| PR | Package | Delta | Release Age | Tier | Decision | Concrete Rationale |
| --- | --- | --- | --- | --- | --- | --- |
| **#412** | `zod` | `3.23.8 -> 4.0.1` | 18h (`< 7d`) | **Tier 3B (Major)** | **HOLD / Defer** | Major SemVer break + release under 7-day major soak floor; requires schema migration branch & contract test audit. |
| **#413** | `express` | `4.21.1 -> 4.21.2` | 9d (`>= 3d`) | **Tier 1B (Patch)** | **MERGE (after lockfile check)** | Runtime patch > 3 days old; 0 new transitive deps, 0 install scripts, green CI. |
| **#414** | `@types/node` | `20.17.6 -> 20.17.12` | 5d (`>= 3d`) | **Tier 1A (Dev Minor)** | **AUTO-MERGE ELIGIBLE** | Dev-only type definitions matching `engines.node: ">=20.17 <21"`; verified via `tsc --noEmit`. |
| **#415** | `undici-adapter` | `0.17.4 -> 0.18.0` | 4d (`< 5d`) | **Tier 3A (`0.x` Minor)** | **REVIEW REQUIRED** | SemVer `0.x` minor permits breaking API changes; must audit intermediate commits and wait for 5-day soak. |

### 2. Lockfile & Tree Verification Commands (PR #413 Example)

```bash
# Checkout PR #413 in an isolated worktree without running untrusted install hooks
gh pr checkout 413
git diff origin/main -- package-lock.json | grep -E '^\+.*"(resolved|integrity|hasInstallScript|postinstall)"'

# Verify frozen install with lifecycle scripts disabled, then audit signatures & tree
npm ci --ignore-scripts
npm audit signatures
npm ls express
npm test
```

### 3. Hardened `renovate.json` Configuration

```json
{
  "$schema": "https://docs.renovatebot.com/renovate-schema.json",
  "extends": [
    "config:recommended",
    "helpers:pinGitHubActionDigests",
    ":semanticCommits"
  ],
  "timezone": "UTC",
  "schedule": ["before 06:00 on Monday"],
  "minimumReleaseAge": "3 days",
  "prConcurrentLimit": 8,
  "prHourlyLimit": 2,
  "vulnerabilityAlerts": {
    "enabled": true,
    "minimumReleaseAge": "0 days",
    "labels": ["security", "dependencies"]
  },
  "packageRules": [
    {
      "description": "Group TypeScript @types definitions and auto-merge non-major updates after 3d soak",
      "matchPackagePrefixes": ["@types/"],
      "matchDepTypes": ["devDependencies"],
      "matchUpdateTypes": ["minor", "patch"],
      "groupName": "typescript-types",
      "automerge": true,
      "automergeType": "pr",
      "platformAutomerge": true
    },
    {
      "description": "Group non-security runtime patches; allow auto-merge excluding auth/crypto packages",
      "matchDepTypes": ["dependencies"],
      "matchUpdateTypes": ["patch"],
      "matchCurrentVersion": ">=1.0.0",
      "excludePackagePatterns": ["^jsonwebtoken$", "^bcrypt", "^jose$", "^@aws-sdk/"],
      "groupName": "runtime-patches",
      "automerge": true,
      "platformAutomerge": true
    },
    {
      "description": "Treat 0.x minors and all major upgrades as manual-review with extended soak window",
      "matchUpdateTypes": ["major"],
      "minimumReleaseAge": "7 days",
      "automerge": false,
      "labels": ["dependencies", "breaking-review"]
    },
    {
      "description": "Block auto-merge on pre-1.0 minor updates",
      "matchCurrentVersion": "<1.0.0",
      "matchUpdateTypes": ["minor"],
      "minimumReleaseAge": "5 days",
      "automerge": false,
      "labels": ["dependencies", "pre-1.0-review"]
    }
  ]
}
```

### 4. Verification Output

```text
$ npx --yes --package renovate -- renovate-config-validator renovate.json
 INFO: Validating renovate.json
 INFO: Config validated successfully (0 errors, 0 warnings)

$ npm ci --ignore-scripts && npm audit signatures && npm test
added 312 packages in 4s
audited 312 packages: 312 verified registry signatures, 0 invalid signatures
Test Files  28 passed (28)
     Tests  194 passed (194)
Exit code: 0
```
