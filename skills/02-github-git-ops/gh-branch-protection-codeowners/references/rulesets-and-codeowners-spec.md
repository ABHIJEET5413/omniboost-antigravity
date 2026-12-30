# GitHub Repository Rulesets, Merge Policies & CODEOWNERS Reference

## 1. Repository Rulesets vs Legacy Branch Protection

| Capability | Legacy Branch Protection | Repository Rulesets (Recommended) |
| --- | --- | --- |
| Multiple layered policies | No (1 rule per pattern; conflicts confuse admins) | Yes (most restrictive union applies cleanly) |
| Tag protection (`refs/tags/v*`) | Separate Tag Protection (deprecated) | Unified Ruleset API (`target: "tag"`) |
| Safe dry-run rollout | No (immediate hard enforcement) | Yes (`enforcement: "evaluate"` logs violations first) |
| Granular bypass actors | Admins all-or-nothing (`enforce_admins`) | Specific Role ID, Team ID, or GitHub App Integration ID |
| Target aliases | Regex/fnmatch only | Supports `~DEFAULT_BRANCH` and `~ALL` natively |

## 2. Merge Strategy Decision Matrix

| Policy | Linear History? | Commit Attribution | Bisect & Revert Profile | Best Fit |
| --- | --- | --- | --- | --- |
| **Squash & Merge** (`allow_squash_merge: true`) | Yes | 1 commit per PR (requires clean PR title) | Single-commit `git revert` per PR; hides noisy WIP fixups | Most product/SaaS teams & open-source repos |
| **Rebase & Merge** (`allow_rebase_merge: true`) | Yes | Preserves each atomic commit verbatim | Fine-grained `git bisect`; breaks signatures unless commits re-signed via API | Disciplined stacked-commit / kernel-style repos |
| **Merge Commit** (`allow_merge_commit: true`) | No (DAG) | Preserves original commit SHAs & signatures intact | `git bisect --first-parent`; noisy graph on high-velocity repos | Strict GPG commit-signature verification without squash |
| **GitHub Merge Queue** | Configurable | Tests exact speculative merged state against `main` | Eliminates semantic merge breaks on `> 15` PRs/day | High-throughput monorepos & busy trunk branches |

> **Signature Caveat:** GitHub automatically signs Squash commits created via the Web UI/API with GitHub's web-flow key (`Verified`), whereas **Rebase & Merge** invalidates contributor commit signatures because commit timestamps/parent hashes change during rebase. Pair `required_signatures` with **Squash & Merge** or **Merge Commits**, NOT Rebase & Merge.

## 3. `.github/CODEOWNERS` Exact Precedence & Pattern Mechanics

GitHub evaluates `.github/CODEOWNERS` top-to-bottom and applies **ONLY the last matching pattern** (similar to `.gitignore`):

| Pattern | Matches | Does NOT Match |
| --- | --- | --- |
| `*` | Every file in the repository (place FIRST as fallback) | Nothing excluded |
| `/docs/` | All files recursively inside top-level `docs/` | `packages/a/docs/` |
| `docs/` | Any `docs/` directory at any depth | Files named `docs` |
| `/docs/*` | Direct child files in `/docs/` ONLY (non-recursive!) | `/docs/guides/intro.md` |
| `*.sql` | Any `.sql` file anywhere in the repository | `.sql.bak` |
| `/src/auth/**` | All files recursively under `/src/auth/` | `/tests/auth/` |

### Mandatory Team Permission Rules
- Every `@org/team` listed in `CODEOWNERS` MUST have explicit **Write**, **Maintain**, or **Admin** access directly on the repository (indirect org-member read access is silently ignored by GitHub).
- Place `.github/CODEOWNERS` itself under security/platform ownership (`/.github/CODEOWNERS @org/platform-admins`) so contributors cannot remove themselves from review gates.

## 4. SSH Commit Signing Setup (Modern Alternative to GPG)

```bash
# Configure Git (>= 2.34) to sign commits and tags with an existing Ed25519 SSH key
git config --global gpg.format ssh
git config --global user.signingkey ~/.ssh/id_ed25519.pub
git config --global commit.gpgsign true
git config --global tag.gpgsign true

# Verify locally (after registering key as a "Signing Key" in GitHub Settings -> SSH & GPG keys)
git log --show-signature -n 1
```

## 5. Audit & Validation Commands

```bash
# Validate CODEOWNERS syntax, path matching, and team permissions directly via GitHub API
gh api repos/{owner}/{repo}/codeowners/errors

# List all active repository rulesets
gh api repos/{owner}/{repo}/rulesets --jq '.[] | {id, name, target, enforcement}'

# Inspect exact required status check names emitted on HEAD
gh api repos/{owner}/{repo}/commits/$(git rev-parse HEAD)/check-runs --jq '.check_runs[].name'
```
