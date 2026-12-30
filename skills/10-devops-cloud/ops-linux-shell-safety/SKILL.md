---
name: ops-linux-shell-safety
category: 10-devops-cloud
tags: [bash, posix-shell, shellcheck, systemd, linux-ops]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces defensive Bash/POSIX shell scripting and hardened systemd service
  execution with strict error propagation, quoted expansion, temporary file traps,
  atomic replacements, and kernel sandboxing.
  Use when authoring Bash or POSIX shell automation scripts, cron or systemd
  service/timer units, init hooks, host provisioning scripts, or auditing shellcode
  with shellcheck.
  Do not use when writing multi-stage Dockerfiles (use ops-docker-multistage-hardening),
  debugging DNS, TLS handshakes, or TCP sockets (use ops-networking-dns-tls-debug),
  provisioning cloud resources in HCL (use ops-terraform-opentofu-iac), deploying
  serverless edge functions (use ops-serverless-edge-workers), or rotating Vault/KMS
  credentials (use ops-secrets-rotation-vault).
---

# Linux Shell Safety & Systemd Hardening

Author shell scripts and host daemons that fail loudly on undefined state, survive arbitrary filenames containing spaces or leading hyphens, clean up ephemeral files on any exit signal, and execute inside tight `systemd` privilege sandboxes.

## Pre-Flight Inspection Gate

Before modifying shell scripts, cron entries, or `systemd` unit files:

1. **Detect Target Shell & Coreutils Dialect**: Check the shebang (`#!/usr/bin/env bash` vs `#!/bin/sh`), host `/bin/sh` symlink (`dash`, `ash`, or `bash`), and GNU vs BSD/BusyBox flag availability (`mktemp`, `sed -i`, `stat`, `readlink -f`).
2. **Audit Execution Privilege & Environment**: Confirm the running UID/GID, ambient `PATH`, `umask`, writable mount points, and whether the script runs interactively, under `cron`, or via `systemd`.
3. **Check Installed Static Validators**: Verify availability of `shellcheck`, `shfmt`, `bash -n`, and `systemd-analyze` so verification commands match the target environment.

## Deterministic Execution Protocol

Execute these concrete hardening controls on every script and host unit (consult [references/bash-posix-systemd-hardening.md](references/bash-posix-systemd-hardening.md)):

1. **Lock Strict Mode & Clean Field Splitting**:
   - Start every Bash script with `set -Eeuo pipefail`, `shopt -s inherit_errexit` (Bash >= 4.4), and `IFS=$'\n\t'`.
   - For POSIX `#!/bin/sh` scripts, use `set -eu` and avoid Bashisms (`[[ ]]`, arrays, `pipefail`, process substitution `<(...)`).
2. **Quote Every Expansion & Guard Destructive Paths**:
   - Wrap all parameter and command expansions in double quotes (`"$var"`, `"${items[@]}"`, `"$(cmd)"`) unless deliberate word-splitting is explicitly documented.
   - Insert `--` end-of-options markers before variable paths (`rm -rf -- "${TARGET_DIR:?}/stage"`, `mv -f -- "$tmp" "$dest"`) so filenames starting with `-` cannot inject CLI flags.
   - Validate non-empty critical directory variables with `${VAR:?error message}` before any recursive deletion or permission change.
3. **Use `mktemp`, `umask 077`, and Signal Traps**:
   - Allocate scratch files and directories exclusively via `mktemp` / `mktemp -d` under `"${TMPDIR:-/tmp}"`; never hardcode predictable `/tmp/app.tmp` paths (prevents symlink clobber attacks).
   - Register a single idempotent `cleanup()` function via `trap cleanup EXIT INT TERM` that removes temporary paths and releases `flock` descriptors without masking the original exit status.
4. **Perform Atomic File Mutations & Safe Path Traversal**:
   - Stage config or artifact updates into a temp file on the **same filesystem** as the destination, set exact `chmod`/`chown`, flush if critical, and swap atomically with `mv -f -- "$staged" "$target"`.
   - Iterate files with `find ... -print0 | while IFS= read -r -d '' path; do ... done` (or glob arrays with `shopt -s nullglob`) instead of parsing `ls` output.
5. **Sandbox `systemd` Units & Pass Static Gates**:
   - Drop root privileges via `DynamicUser=yes` or a dedicated non-login `User=`, and enable `NoNewPrivileges=yes`, `PrivateTmp=yes`, `ProtectSystem=strict`, `ProtectHome=yes`, `CapabilityBoundingSet=`, `MemoryMax=`, and explicit `ReadWritePaths=`.
   - Gate merges on `bash -n <script>` (or `sh -n`), `shellcheck -S warning -x <script>`, and `systemd-analyze verify` + `systemd-analyze security <unit>`.

## Quantitative & Structural Guardrails

- **Zero ShellCheck Warnings**: `shellcheck -S warning -x <script>` must exit `0` with `0` error/warning diagnostics (any rare `# shellcheck disable=SCxxxx` directive must state a 1-line rationale immediately above it).
- **100% Trap & `mktemp` Coverage**: Every script that creates temporary artifacts uses `mktemp` and registers `trap cleanup EXIT`; zero static `/tmp/<name>` literals.
- **Explicit Exit Codes**: Scripts return `0` on success, `2` on CLI usage/argument errors, `1` on runtime failures, and propagate child failure codes cleanly (`set -o pipefail`).
- **Systemd Exposure Score <= 2.5**: Every non-privileged service unit audited by `systemd-analyze security <unit>` targets `EXPOSURE <= 2.5` (`SAFE` / low `OK`) with explicit `TimeoutStartSec` and `TimeoutStopSec`.
- **Single-Instance Concurrency Lock**: Cron/timer jobs wrap execution in `flock -n` (non-blocking lockfile) so overlapping schedules exit cleanly without corrupting shared state.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Executing `eval` on untrusted or interpolated input, or piping remote scripts directly into a shell (`curl -sSL ... | bash`).
- **Strictly Forbidden**: Running unquoted recursive removal (`rm -rf $DIR/*`) or omitting `${VAR:?}` checks that can collapse to `rm -rf /` when a variable is unset.
- **Strictly Forbidden**: Parsing `ls` output in a `for f in $(ls ...)` loop or using unquoted `$@` / `$*` instead of `"$@"`.
- **Strictly Forbidden**: Leaving `chmod 777` on scripts/directories, embedding plaintext passwords on process command lines (visible in `ps aux` / `/proc/<pid>/cmdline`), or suppressing errors with blind `|| true` around mutating commands.
- **Strictly Forbidden**: Shipping `systemd` services as `User=root` without `ProtectSystem=strict`, `NoNewPrivileges=yes`, and bounded `MemoryMax` / `RestartSec`.

## Progressive References & Worked Example

- Defensive Bash/POSIX idioms, ShellCheck rule matrix & systemd sandboxing directives: [references/bash-posix-systemd-hardening.md](references/bash-posix-systemd-hardening.md)
- Complete worked example (atomic backup script + hardened systemd service/timer + verification): [examples/atomic-backup-systemd-timer.md](examples/atomic-backup-systemd-timer.md)
