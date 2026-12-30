# Worked Example: Cutting Breaking SemVer Release `v2.0.0`

## Input Request

Prepare and cut release `v2.0.0` for `acme/envguard-cli` from `main` (previous tag `v1.8.3`). Commits since `v1.8.3`:
- `feat!: drop Node.js 18 support; require Node.js >= 20.11`
- `feat!: rename --strict-mode flag to --fail-on-warn`
- `feat(output): add SARIF 2.1.0 report formatter (--format sarif)`
- `fix(parser): normalize Windows CRLF newlines in quoted multiline values`
- `security(deps): mitigate prototype pollution in nested YAML merge keys (GHSA-xxxx-yyyy-zzzz)`

Produce the `CHANGELOG.md` update, exact tagging + checksum generation commands, GitHub Release creation payload, and verification output.

---

## Frontier-Grade Output

### 1. Updated `CHANGELOG.md` Section

```markdown
# Changelog

All notable changes to this project will be documented in this file.
The format follows [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.0.0] - 2026-12-29

### Breaking Changes & Migration Guide

1. **Minimum Node.js Runtime Raised to `>= 20.11.0`**
   - Upgrade local and CI runners from Node 18 to Node 20 LTS or Node 22 LTS before installing `v2.0.0`.
2. **CLI Flag `--strict-mode` Renamed to `--fail-on-warn`**
   - Old invocation (`v1.x`):
     ```bash
     envguard check --strict-mode .env.production
     ```
   - New invocation (`v2.0.0`):
     ```bash
     envguard check --fail-on-warn .env.production
     ```

### Added
- Added SARIF 2.1.0 output formatter via `envguard check --format sarif` for GitHub Code Scanning uploads (#412).

### Changed
- Raised minimum supported runtime to Node.js `>= 20.11.0` (#405).
- Renamed `--strict-mode` flag to `--fail-on-warn` for clarity with exit-code rules (#409).

### Removed
- Removed deprecated `--strict-mode` alias and Node.js 18 compatibility shims (#405, #409).

### Fixed
- Normalized Windows CRLF (`\r\n`) endings inside quoted multiline `.env` entries so parsing behaves identically across Linux, macOS, and Windows (#418).

### Security
- Blocked `__proto__` and `constructor` key merges in nested YAML config overrides to prevent prototype pollution (#421).

[Unreleased]: https://github.com/acme/envguard-cli/compare/v2.0.0...HEAD
[2.0.0]: https://github.com/acme/envguard-cli/compare/v1.8.3...v2.0.0
[1.8.3]: https://github.com/acme/envguard-cli/compare/v1.8.2...v1.8.3
```

### 2. Release Cut, Signed Tag, & Checksum Execution Commands

```bash
# 1. Verify clean tree and green CI on release commit
git switch main && git pull --ff-only origin main
test -z "$(git status --porcelain)"
npm version 2.0.0 --no-git-tag-version
npm run lint && npm run typecheck && npm test

# 2. Commit release manifest + changelog and create signed annotated tag
git add package.json package-lock.json CHANGELOG.md
git commit -S -m "chore(release): prepare v2.0.0"
git tag -s v2.0.0 -m "Release v2.0.0 — Node 20+, SARIF output, --fail-on-warn"
git tag -v v2.0.0
git push origin main v2.0.0

# 3. Build deterministic release archives and generate verified SHA256SUMS.txt
npm run build:release-archives
(
  cd dist
  sha256sum envguard-v2.0.0-linux-x64.tar.gz \
            envguard-v2.0.0-darwin-arm64.tar.gz \
            envguard-v2.0.0-win32-x64.zip > SHA256SUMS.txt
  sha256sum -c SHA256SUMS.txt
)

# 4. Stage draft GitHub Release with notes and assets, inspect, then promote
gh release create v2.0.0 \
  dist/envguard-v2.0.0-linux-x64.tar.gz \
  dist/envguard-v2.0.0-darwin-arm64.tar.gz \
  dist/envguard-v2.0.0-win32-x64.zip \
  dist/SHA256SUMS.txt \
  --draft \
  --title "v2.0.0" \
  --notes-file dist/RELEASE_NOTES_v2.0.0.md

gh release view v2.0.0 --json tagName,isDraft,isPrerelease,assets
gh release edit v2.0.0 --draft=false --latest
```

### 3. Verification Output Log

```text
$ git tag -v v2.0.0
object 8e31c4f9b2a7d0e15c83a6d4910fb7e5a2c61d89
type commit
tag v2.0.0
tagger Release Maintainer <releases@acme.example> 1798560000 +0000
Release v2.0.0 — Node 20+, SARIF output, --fail-on-warn
Good "git" signature for releases@acme.example with ED25519 key SHA256:9xK...

$ (cd dist && sha256sum -c SHA256SUMS.txt)
envguard-v2.0.0-linux-x64.tar.gz: OK
envguard-v2.0.0-darwin-arm64.tar.gz: OK
envguard-v2.0.0-win32-x64.zip: OK

$ gh release view v2.0.0 --json tagName,isDraft,isLatest,assets --jq '{tagName, isDraft, isLatest, assetCount: (.assets | length)}'
{"tagName":"v2.0.0","isDraft":false,"isLatest":true,"assetCount":4}
```
