# Windows, macOS & Linux Cross-Platform Portability Checklist

## 1. The Ten Most Frequent Cross-OS Breakages

| Failure Mode | Breaks On | Root Cause | Portable Fix |
| --- | --- | --- | --- |
| `ENOENT` on `npx` / `npm` via `spawn` | Windows | `npx` is `npx.cmd` on Windows; `spawn('npx')` without `.cmd` fails when `shell: false` | Invoke `process.execPath` directly for Node scripts, or resolve `process.platform === 'win32' ? 'npm.cmd' : 'npm'` |
| `UnicodeDecodeError: 'charmap'` | Windows (Python) | Default locale encoding is `cp1252` instead of UTF-8 | Always pass `encoding="utf-8"` to `open()`, `read_text()`, `write_text()`, `subprocess.run()` |
| `EBUSY` / `EPERM` on `rmSync` / `renameSync` | Windows | Deleting/renaming an open file descriptor or dir with open handle | Explicitly `close()` all FDs/streams before `rm`/`rename`; add brief retry on `EBUSY` for AV scanners |
| `Cannot find module './Utils'` | Linux CI | macOS/Windows filesystems are case-insensitive; Linux ext4 is case-sensitive | Match exact file case everywhere; enable ESLint/TS `forceConsistentCasingInFileNames: true` |
| Broken snapshot / regex `$` matches | Windows | Git `core.autocrlf=true` checks out `\r\n` | Add `.gitattributes` (`* text=auto eol=lf`) AND normalize `.replace(/\r\n/g, '\n')` in parsers |
| Paths with spaces (`C:\Program Files\...`) | All OSes | Unquoted shell string splits path into 2 args | Use `spawnSync(exe, [arg1, arg2])` argv arrays (zero shell word splitting!) |
| Hardcoded `/tmp/foo` | Windows | `/tmp` maps to `C:\tmp` (may lack permissions or differ across drives) | Use `path.join(os.tmpdir(), 'foo')` / `tempfile.TemporaryDirectory()` |
| `process.env.HOME` is `undefined` | Windows | Windows sets `USERPROFILE`, not `HOME` | Always use `os.homedir()` / `pathlib.Path.home()` |
| `file://` URL conversion | Windows | `new URL(import.meta.url).pathname` yields `/C:/foo` (leading slash!) | Always use `fileURLToPath(import.meta.url)` and `pathToFileURL(p)` |
| `chmod +x` & symlinks | Windows | Non-admin Windows fails `fs.symlinkSync` without Developer Mode | Prefer copying or junction links (`'junction'`) on Windows; never require POSIX `chmod` bits |

## 2. Recommended `.gitattributes` Baseline

```gitattributes
* text=auto eol=lf
*.sh text eol=lf
*.mjs text eol=lf
*.ts text eol=lf
*.py text eol=lf
*.md text eol=lf
*.bat text eol=crlf
*.ps1 text eol=crlf
*.png binary
*.jpg binary
*.woff2 binary
```

## 3. Portable Path Canonicalization Pattern
- **Inside OS syscalls (`fs.*`, `spawn`)**: Always pass native `path.resolve(...)` / `path.join(...)`.
- **Inside serialized artifacts (`registry.json`, `.omniboost-manifest.json`, glob patterns, URLs, test assertions)**: Always convert via `relPath.split(path.sep).join('/')` so SHA-256 hashes and snapshot comparisons match 100% across `ubuntu-latest`, `macos-latest`, and `windows-latest`.
