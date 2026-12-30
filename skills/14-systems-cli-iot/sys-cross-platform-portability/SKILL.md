---
name: sys-cross-platform-portability
category: 14-systems-cli-iot
tags: [cross-platform, windows-posix, crlf, path-normalization, case-sensitivity]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Eliminates OS-specific breakage across Linux, macOS, and Windows: path
  separator/drive normalization, CRLF vs LF line-ending handling, case-sensitive
  filename hygiene, cross-platform process spawning, and UTF-8 encoding safety.
  Use when making Node.js, Python, Go, or Rust tools/tests work seamlessly on
  Windows, macOS, and Linux, debugging path/CRLF/case CI failures, or setting
  up multi-OS CI matrices. Do not use when designing CLI flags and UX
  (use sys-cli-ux-zero-dep), writing Linux-only Bash scripts
  (use ops-linux-shell-safety), or configuring GitHub Actions YAML broadly
  (use gh-actions-cicd).
---

# Systems — Cross-Platform Portability (Windows, macOS & Linux)

Ship scripts, builds, tests, and file-system tools that pass identically on Linux CI runners, macOS laptops, and Windows PowerShell without fragile `/` vs `\` assumptions, CRLF snapshot failures, or case-collision bugs.

## Pre-Flight Inspection Gate

Before auditing or authoring portable filesystem, process, or build code:

1. **Inspect OS-Sensitive Surface**: Grep for hardcoded `/` or `\` path joins, `/tmp/...` literals, `HOME` vs `USERPROFILE`, `child_process.exec` shell strings, `chmod` assumptions, and `.split('\n')` line splitting.
2. **Check Git Line-Ending & Case Config**: Inspect `.gitattributes` (enforcing `* text=auto eol=lf` for scripts/configs) and verify whether filenames differ only by case (e.g., `AGENTS.md` vs `agents.md` fails on Linux when developed on Windows/macOS!).
3. **Check Target CI Matrix**: Confirm whether tests run across `ubuntu-latest`, `macos-latest`, and `windows-latest`.

## Deterministic Execution Protocol

Follow [references/win-mac-linux-portability-checklist.md](references/win-mac-linux-portability-checklist.md):

1. **Use OS-Native Path APIs & Normalize Display/Manifest Slashes**:
   - Join/resolve filesystem paths strictly with `path.join` / `path.resolve` / `pathlib.Path` / `filepath.Join`—never string concatenation (`dir + '/' + file`).
   - Normalize paths stored in JSON manifests, lockfiles, or regex matchers to forward slashes (`rel.replace(/\\/g, '/')`) so Windows and Linux generate identical hashes and manifests!
   - Use `os.tmpdir()` and `os.homedir()` instead of hardcoding `/tmp` or `process.env.HOME`.
2. **Normalize Line Endings (`CRLF` vs `LF`) & Enforce UTF-8**:
   - Normalize text before splitting or hashing: `content.replace(/\r\n/g, '\n')`.
   - Always pass explicit UTF-8 encoding (`encoding='utf-8'` in Python `open()`—Windows defaults to `cp1252` and crashes on Unicode emojis/em-dashes!).
3. **Spawn Subprocesses Safely Without Shell Injection or Windows `ENOENT`**:
   - Prefer `execFile`/`spawnSync` with explicit argument arrays (`[process.execPath, scriptPath, '--flag']`) over shell-string `exec(...)` so paths with spaces (`C:\Users\...\major project\...`) never break word-splitting!
   - Never rely on POSIX-only shell utilities (`rm -rf`, `grep`, `sed`, `export VAR=1`) inside cross-platform `package.json` scripts—use Node/Python stdlib (`fs.rmSync`, `env` option in `spawn`).
4. **Prevent Case-Insensitive Filesystem & Windows File-Lock Bugs**:
   - Match import/link filename casing **byte-for-byte** (`AGENTS.md`, not `agents.md`).
   - Close every open file handle/stream before calling `fs.unlink`/`fs.rmSync`/`fs.renameSync` (Linux allows unlinking open files; Windows throws `EBUSY`/`EPERM`!).
   - Avoid Windows reserved filenames (`CON`, `PRN`, `AUX`, `NUL`, `COM1`, `LPT1`) and characters (`< > : " | ? *`).
5. **Verify Cross-Platform Determinism**:
   - Run unit tests with explicit CRLF fixtures, spaces in temporary directory paths, and case-exact filename assertions.

## Quantitative & Structural Guardrails

- **Zero Hardcoded `/tmp` or `HOME` Lookups**: 100% of temp/home path resolution uses `os.tmpdir()` / `os.homedir()` (or `tempfile.gettempdir()` / `Path.home()`).
- **100% Explicit UTF-8 File I/O**: Every Python `open()` / `read_text()` specifies `encoding="utf-8"`.
- **Zero Space-Breaking Shell Strings**: 100% of subprocess calls pass argv arrays cleanly (tested against paths containing spaces).
- **Byte-Identical Manifests Across OSes**: Manifest/snapshot paths use POSIX `/` separators and LF line endings regardless of host OS.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Using `filePath.split('/')` on OS paths (fails on Windows backslashes) or checking `path.includes('/src/')` without normalizing separators first.
- **Strictly Forbidden**: Calling Python `open(path)` without `encoding="utf-8"` (crashes with `UnicodeDecodeError: 'charmap'` on Windows).
- **Strictly Forbidden**: Using `NODE_ENV=test node app.js` or `rm -rf dist` directly inside cross-platform `package.json` scripts without Node APIs.
- **Strictly Forbidden**: Splitting files on `'\n'` without stripping `'\r'` before regex `$` anchors or exact string comparisons.

## Progressive References & Worked Example

- Windows/macOS/Linux portability pitfall matrix: [references/win-mac-linux-portability-checklist.md](references/win-mac-linux-portability-checklist.md)
- Portable Node.js path/CRLF/process helper & `.gitattributes`: [examples/portable-fs-and-subprocess-module.md](examples/portable-fs-and-subprocess-module.md)
