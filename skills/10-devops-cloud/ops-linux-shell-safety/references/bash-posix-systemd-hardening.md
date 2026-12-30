# Bash, POSIX Shell & Systemd Hardening Reference

## 1. Strict Header Matrix (Bash vs. POSIX `/bin/sh`)

| Runtime | Required Shebang | Strict Header | Notes |
| --- | --- | --- | --- |
| Bash >= 4.4 | `#!/usr/bin/env bash` | `set -Eeuo pipefail; shopt -s inherit_errexit; IFS=$'\n\t'` | `inherit_errexit` prevents command substitutions `$(...)` from silently ignoring `-e` |
| Bash 3.2–4.3 (macOS/legacy) | `#!/usr/bin/env bash` | `set -Eeuo pipefail; IFS=$'\n\t'` | Avoid associative arrays (`declare -A`) and `mapfile` if macOS Bash 3.2 compatibility is required |
| POSIX `/bin/sh` (`dash`, `ash`, Alpine) | `#!/bin/sh` | `set -eu; IFS=$(printf ' \t\n')` | Zero `[[ ]]`, zero `pipefail`, zero arrays, zero `local -a` |

### `set -e` Subtle Pitfalls & Safe Patterns
- **Assignment + command substitution**: `local out="$(failing_cmd)"` masks the exit code because `local` returns `0`! Always separate declaration and assignment:
  ```bash
  local out
  out="$(failing_cmd)"
  ```
- **Arithmetic increment**: `(( count++ ))` evaluates to `0` when `count=0`, which causes `set -e` to abort with exit status `1`. Always write `count=$((count + 1))` or `(( ++count ))`.
- **Conditional checks**: Never inspect `$?` manually under `set -e`. Use `if cmd; then ... else ... fi` directly.

## 2. Quoting, Globs & Safe Argument Handling

| Hazard | Broken Pattern | Hardened Replacement |
| --- | --- | --- |
| Empty dir deletion | `rm -rf $BUILD_DIR/out` | `rm -rf -- "${BUILD_DIR:?BUILD_DIR is unset}/out"` |
| Filename starting with `-` | `cp $src $dst` | `cp -- "$src" "$dst"` |
| Spaces/newlines in paths | `for f in $(find . -name '*.log')` | `find . -type f -name '*.log' -print0 \| while IFS= read -r -d '' f; do ... done` |
| Forwarding CLI args | `exec /usr/bin/app $*` | `exec /usr/bin/app "$@"` |
| Empty glob literal | `for f in *.json; do` (runs once with literal `*.json`) | `shopt -s nullglob` (Bash) or `[ -e "$f" ] \|\| continue` (POSIX) |
| Secret exposure in `ps` | `curl -u "user:$PASS" ...` | Pass via `--netrc-file <(printf ...)` or `--config` fd with `umask 077` |

## 3. Atomic Write & Overlap-Safe Locking Pattern

1. **Same-filesystem staging**: `mktemp` inside `"$(dirname -- "$dest")/.tmp.XXXXXX"` guarantees `rename(2)` (`mv -f --`) is atomic and never falls back to cross-device copy-then-delete (`EXDEV`).
2. **Permissions before rename**: Run `chmod 0640 -- "$staged"` before `mv`, never after, so readers never observe a world-readable window.
3. **Preserve original exit code in traps**:
   ```bash
   cleanup() {
     local exit_code=$?
     if [[ -n "${WORK_DIR:-}" && -d "$WORK_DIR" ]]; then
       rm -rf -- "$WORK_DIR"
     fi
     exit "$exit_code"
   }
   trap cleanup EXIT INT TERM
   ```
4. **Non-blocking cron/timer lock**:
   ```bash
   exec 9>"/run/lock/db-archive.lock"
   flock -n 9 || { printf 'Already running; exiting cleanly.\n' >&2; exit 0; }
   ```

## 4. High-Priority ShellCheck Rules Reference

| Rule | Meaning | Mandatory Fix |
| --- | --- | --- |
| `SC2086` | Unquoted variable expansion (globbing & word splitting) | Double-quote `"$var"` |
| `SC2155` | Declare and assign separately (`local x=$(...)` hides rc) | Split `local x; x="$(...)"` |
| `SC2012` | Parsing `ls` instead of globs or `find` | Use `find -print0` or glob + `nullglob` |
| `SC2034` | Unused variable (often a typo in variable name) | Fix typo or remove dead variable |
| `SC2115` | `rm -rf "${var}/"` when `$var` may be empty | Use `${var:?}` guard |
| `SC2164` | `cd` without failure guard (`cd dir` continues if missing) | `cd -- "$dir" \|\| exit 1` |
| `SC2064` | Double-quoted trap expands variables at define time | Use single quotes `trap 'cleanup' EXIT` |

## 5. Systemd Service Hardening Directive Checklist

| Directive | Recommended Value | Kernel Protection Enforced |
| --- | --- | --- |
| `User=` / `DynamicUser=` | Dedicated user or `DynamicUser=yes` | Eliminates root UID 0 inside service |
| `NoNewPrivileges=` | `yes` | Blocks SUID/SGID binaries and capability escalation (`PR_SET_NO_NEW_PRIVS`) |
| `ProtectSystem=` | `strict` | Mounts entire filesystem read-only except explicit `ReadWritePaths=` |
| `ProtectHome=` | `yes` | Makes `/home`, `/root`, `/run/user` inaccessible |
| `PrivateTmp=` | `yes` | Isolates `/tmp` and `/var/tmp` in a private mount namespace |
| `PrivateDevices=` | `yes` | Replaces `/dev` with minimal pseudo-devices (`/dev/null`, `/dev/urandom`) |
| `ProtectKernelTunables=` | `yes` | Blocks writes to `/proc/sys` and `/sys` |
| `ProtectKernelModules=` | `yes` | Blocks kernel module loading (`CAP_SYS_MODULE`) |
| `ProtectControlGroups=` | `yes` | Mounts `/sys/fs/cgroup` read-only |
| `CapabilityBoundingSet=` | Empty (or minimal e.g. `CAP_NET_BIND_SERVICE`) | Strips all unneeded Linux capabilities |
| `RestrictAddressFamilies=` | `AF_UNIX AF_INET AF_INET6` (or `none`) | Blocks raw packet sockets (`AF_PACKET`, `AF_NETLINK`) |
| `SystemCallFilter=` | `@system-service` + `~@privileged @resources` | Seccomp-BPF syscall allowlist |
| `MemoryMax=` / `CPUQuota=` | e.g., `512M` / `50%` | Cgroup v2 blast-radius cap against runaway loops |
| `UMask=` | `0077` | Ensures newly created files are owner-only (`0600`/`0700`) |

## 6. Verification Command Sequence

```bash
bash -n scripts/archive-state.sh
shellcheck -S warning -x scripts/archive-state.sh
shfmt -i 2 -ci -d scripts/archive-state.sh
systemd-analyze verify /etc/systemd/system/state-archive.service /etc/systemd/system/state-archive.timer
systemd-analyze security state-archive.service
```
