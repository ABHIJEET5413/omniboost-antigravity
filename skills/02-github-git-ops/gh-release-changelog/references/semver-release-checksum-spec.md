# SemVer 2.0.0, Keep-a-Changelog & Release Checksum Reference

## 1. SemVer 2.0.0 Increment Decision Table

| Change Category | Pre-1.0 (`0.y.z`) | Stable (`>= 1.0.0`) | Changelog Heading |
| --- | --- | --- | --- |
| Removed public function, CLI flag, or config key | Bump `MINOR` (`0.(y+1).0`) | Bump `MAJOR` (`(X+1).0.0`) | `Removed` + Breaking Migration Guide |
| Raised minimum runtime (e.g. Node 18 -> 20) | Bump `MINOR` | Bump `MAJOR` | `Changed` + Breaking Migration Guide |
| Changed default behavior or exit code contract | Bump `MINOR` | Bump `MAJOR` | `Changed` + Breaking Migration Guide |
| Added new backward-compatible API/flag/command | Bump `MINOR` or `PATCH` | Bump `MINOR` (`x.(Y+1).0`) | `Added` |
| Soft deprecation with warning (behavior preserved) | Bump `PATCH` | Bump `MINOR` | `Deprecated` |
| Bug fix, regression repair, internal refactor | Bump `PATCH` (`0.y.(z+1)`) | Bump `PATCH` (`x.y.(Z+1)`) | `Fixed` |
| Vulnerability patch (backward-compatible) | Bump `PATCH` | Bump `PATCH` | `Security` (link GHSA/CVE once public) |
| Release candidate before final cut | `0.y.z-rc.1` | `X.Y.Z-rc.1` | Separate prerelease tag (`--prerelease`) |

## 2. Keep-a-Changelog 1.1.0 Canonical Structure

Maintain sections in this exact order—omit empty headings rather than leaving blank bullets:

1. `Added` — newly introduced user-visible capabilities
2. `Changed` — modifications to existing behavior
3. `Deprecated` — features scheduled for removal in a future major release
4. `Removed` — features deleted in this release
5. `Fixed` — user-visible bug fixes
6. `Security` — vulnerability mitigations and dependency security updates

Mandatory footer compare references:

```markdown
[Unreleased]: https://github.com/org/repo/compare/v2.0.0...HEAD
[2.0.0]: https://github.com/org/repo/compare/v1.8.3...v2.0.0
[1.8.3]: https://github.com/org/repo/compare/v1.8.2...v1.8.3
```

## 3. Annotated Signed Tags vs Lightweight Tags

| Attribute | Lightweight (`git tag v2.0.0`) | Annotated (`git tag -a`) | Signed Annotated (`git tag -s`) |
| --- | --- | --- | --- |
| Stored as full Git object | No (ref pointer only) | Yes | Yes |
| Records tagger name, email, date | No | Yes | Yes |
| Cryptographic GPG/SSH verification | No | No | Yes (`git tag -v v2.0.0`) |
| Allowed for public releases | **Forbidden** | Fallback only | **Preferred Default** |

## 4. Checksum Manifest & Provenance Commands

Generate portable SHA-256 digests using relative basenames (no `dist/` directory prefix inside `SHA256SUMS.txt` so users can verify directly inside their download folder):

```bash
# Linux / GNU coreutils
(cd dist && sha256sum *.tar.gz *.zip > SHA256SUMS.txt && sha256sum -c SHA256SUMS.txt)

# macOS / BSD
(cd dist && shasum -a 256 *.tar.gz *.zip > SHA256SUMS.txt && shasum -a 256 -c SHA256SUMS.txt)

# Windows PowerShell
Get-ChildItem dist/*.zip, dist/*.tar.gz | ForEach-Object {
  $h = (Get-FileHash $_.FullName -Algorithm SHA256).Hash.ToLower()
  "$h  $($_.Name)"
} | Set-Content -Encoding utf8NoBOM dist/SHA256SUMS.txt
```

## 5. Pre-Publish GitHub Release Checklist

- [ ] `git status --porcelain` is clean on the exact release commit.
- [ ] All CI status checks on release `HEAD` are green (`gh run list --commit $(git rev-parse HEAD)`).
- [ ] `package.json` / `Cargo.toml` / `pyproject.toml` version matches `vX.Y.Z` without leading `v`.
- [ ] `CHANGELOG.md` has dated `[X.Y.Z] - YYYY-MM-DD`, zero raw commit dumps, updated compare links.
- [ ] Breaking changes (if `MAJOR`) have before/after upgrade snippets.
- [ ] Annotated signed tag pushed (`git push origin vX.Y.Z`) and verified (`git tag -v vX.Y.Z`).
- [ ] Release created as `--draft`, all binaries + `SHA256SUMS.txt` uploaded, and `--latest` flag verified (set `--latest=false` for older-major backports).
- [ ] Draft promoted (`gh release edit vX.Y.Z --draft=false`) and smoke-downloaded cleanly.
