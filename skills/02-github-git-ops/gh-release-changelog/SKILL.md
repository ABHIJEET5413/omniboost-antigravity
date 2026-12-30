---
name: gh-release-changelog
category: 02-github-git-ops
tags: [semver, changelog, github-releases, checksums, release-engineering]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Executes SemVer 2.0.0 release cuts with Keep-a-Changelog formatting, breaking-change
  migration callouts, signed annotated git tags, SHA-256 release asset checksums, and
  automated GitHub Release checklists. Use when cutting a versioned SemVer software release,
  curating Keep-a-Changelog entries with breaking-change upgrade guides, creating signed
  annotated git tags, computing SHA-256 checksum manifests for release binaries, or executing
  a pre-publish GitHub Release checklist. Do not use when building general CI test/deploy
  Actions workflows (use gh-actions-cicd), publishing private vulnerability advisories or
  GHSA CVE patches (use gh-security-advisory-cve), rewriting unpublished local commit history
  before release (use git-history-hygiene), designing repository landing README copy (use
  gh-oss-readme-landing), or packaging an individual feature pull request (use gh-pr-author).
---

# SemVer Release & Changelog Engineering (`gh-release-changelog`)

Ship verifiable, reproducible software releases where every version bump strictly obeys SemVer 2.0.0, every breaking delta ships with an executable upgrade path, and every binary asset carries a verified SHA-256 digest.

## Pre-Flight Inspection Gate

Before tagging any commit or publishing a GitHub Release:

1. **Audit Commit Range Since Last Tag**: Run `git describe --tags --abbrev=0` and `git log <last-tag>..HEAD --oneline` to inspect every merged commit, PR, and breaking-change footer (`BREAKING CHANGE:` or `!:`).
2. **Verify Release Commit Readiness**: Confirm `HEAD` sits on the protected release branch (`main` or `release/vX.Y`), `git status --porcelain` is empty, and all required CI checks on that exact SHA are green.
3. **Sync Version Manifests**: Locate every versioned manifest (`package.json`, `Cargo.toml`, `pyproject.toml`, lockfiles, CLI version constants) so tag, manifest version, and `CHANGELOG.md` heading match identically.

## Deterministic Execution Protocol

Execute six release stages in strict order:

1. **Stage 1 — Compute Exact SemVer 2.0.0 Bump**:
   - Classify the delta since `<last-tag>` using [references/semver-release-checksum-spec.md](references/semver-release-checksum-spec.md):
     - **MAJOR (`X.0.0`)**: Any removed/renamed public API, incompatible schema/config change, or raised minimum runtime version (for `>= 1.0.0`).
     - **MINOR (`x.Y.0`)**: Backward-compatible new features, flags, or deprecations.
     - **PATCH (`x.y.Z`)**: Backward-compatible bug fixes, security patches, or doc/perf fixes.
   - Use prerelease identifiers (`-alpha.1`, `-beta.1`, `-rc.1`) for release candidates and mark them `--prerelease` on GitHub.
2. **Stage 2 — Curate Keep-a-Changelog 1.1.0 Entry**:
   - Move curated items out of `## [Unreleased]` into `## [X.Y.Z] - YYYY-MM-DD` grouped strictly under canonical headings (`Added`, `Changed`, `Deprecated`, `Removed`, `Fixed`, `Security`).
   - Write user-facing impact sentences (never raw `git log` dumps like "fix lint" or "wip") and update the bottom `[Unreleased]` and `[X.Y.Z]` GitHub compare URLs.
3. **Stage 3 — Author Breaking-Change Migration Callouts (Mandatory for MAJOR)**:
   - Include a dedicated `### Breaking Changes & Migration Guide` section detailing exact removed/changed symbols, before/after code or CLI config diffs, and any automated migration command.
4. **Stage 4 — Create Signed Annotated Git Tag**:
   - Commit version bump + `CHANGELOG.md` (`chore(release): prepare vX.Y.Z`), then create a signed annotated tag (`git tag -s vX.Y.Z -m "Release vX.Y.Z"`, or `-a` only if signing keys are unavailable) and verify with `git show --stat vX.Y.Z`.
   - Never use lightweight `git tag vX.Y.Z` (lacks tagger identity, timestamp, and GPG/SSH signature).
5. **Stage 5 — Build Deterministic Assets & Generate `SHA256SUMS.txt`**:
   - Produce release archives/binaries cleanly from the tagged commit, generate `SHA256SUMS.txt` (`sha256sum dist/* > dist/SHA256SUMS.txt`), and self-verify with `sha256sum -c dist/SHA256SUMS.txt`.
6. **Stage 6 — Stage Draft GitHub Release, Verify, Then Publish**:
   - Create a `--draft` release first via `gh release create`, attach binaries + `SHA256SUMS.txt`, verify rendered notes and asset downloads, and promote via `gh release edit vX.Y.Z --draft=false` (with `--latest=false` for maintenance patches on older major branches).

## Quantitative & Structural Guardrails

- **Manifest-Tag Parity**: Tag name (`vX.Y.Z`), `CHANGELOG.md` top version heading (`[X.Y.Z]`), and all project manifest files must agree 100% before pushing the tag.
- **100% Asset Checksum Coverage**: Every binary, tarball, or wheel attached to a GitHub Release must appear in `SHA256SUMS.txt` and pass `sha256sum -c` with exit code `0`.
- **Zero Retagged Public Releases**: Once `vX.Y.Z` is pushed and published, never delete and force-move that tag to a different commit; cut `vX.Y.(Z+1)` instead so downstream checksums and package mirrors never break.
- **Mandatory Migration Diff on Major Cuts**: Every `MAJOR` bump (`X.0.0`) must include >= 1 concrete before/after migration example for each breaking item.
- **ISO-8601 Dating & Compare Links**: Every released changelog header uses strict `YYYY-MM-DD` format and links to `https://github.com/<org>/<repo>/compare/vPrev...vNext`.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Force-moving or re-creating an already published SemVer tag (`git push --force origin v1.4.0`), which corrupts Go module proxies, Nix/Homebrew hashes, and downstream lockfiles.
- **Strictly Forbidden**: Shipping breaking API or minimum-runtime changes inside a `PATCH` (`x.y.Z`) or `MINOR` (`x.Y.0`) release for `>= 1.0.0` packages.
- **Strictly Forbidden**: Dumping unedited commit subjects ("merge branch main", "fix typo", "oops") directly into user-facing release notes.
- **Strictly Forbidden**: Uploading unsigned release binaries without a `SHA256SUMS.txt` checksum file.
- **Strictly Forbidden**: Marking an old maintenance branch backport (e.g., `v1.9.4` when `v2.2.0` exists) as `--latest`, which silently downgrades consumers following `/releases/latest`.

## Progressive References & Worked Example

- SemVer 2.0.0 rules, Keep-a-Changelog format spec, checksum commands, and release checklist: [references/semver-release-checksum-spec.md](references/semver-release-checksum-spec.md)
- Complete v2.0.0 breaking release cut with changelog diff, signed tag, and SHA-256 verification: [examples/v2-breaking-release-cut.md](examples/v2-breaking-release-cut.md)
