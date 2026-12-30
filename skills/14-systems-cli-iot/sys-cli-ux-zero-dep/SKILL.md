---
name: sys-cli-ux-zero-dep
category: 14-systems-cli-iot
tags: [cli-design, posix-flags, zero-dependencies, exit-codes, stdin-stdout]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Designs crisp, composable, zero-dependency command-line tools adhering to
  POSIX/clig.dev conventions: stdout/stderr separation, machine-readable --json,
  deterministic exit codes, NO_COLOR/TTY detection, --dry-run safety, and
  actionable help text.
  Use when building developer CLIs in Node.js, Python, Go, or Rust with minimal
  or zero external packages, parsing flags/subcommands, or auditing CLI usability.
  Do not use when writing Bash shell scripts (use ops-linux-shell-safety),
  parsing raw binary wire protocols (use sys-binary-protocol-parsing), or fixing
  OS path portability bugs alone (use sys-cross-platform-portability).
---

# Systems — Zero-Dependency CLI Design & Unix Composability

Build developer command-line tools that feel instant, script cleanly inside shell pipelines and CI logs, degrade gracefully across non-TTY pipes, and never surprise users with silent destructive mutations.

## Pre-Flight Inspection Gate

Before designing or modifying a CLI entrypoint:

1. **Inspect Runtime & Packaging**: Check target runtime (`Node.js 20+` `node:util` `parseArgs`, Python `argparse`, Go `flag`, Rust stdlib), shebang (`#!/usr/bin/env node`), `package.json` `bin` mapping, and zero-dependency requirements.
2. **Map Pipeline & Interactive Callers**: Identify whether the CLI will be piped (`mycli list --json | jq`), invoked in CI (non-TTY, no color, non-interactive), or run interactively by humans.
3. **Catalog Mutating vs. Read-Only Commands**: Flag every subcommand that creates, overwrites, or deletes disk/remote state so it ships with `--dry-run` and safe-overwrite/confirmation guards.

## Deterministic Execution Protocol

Follow [references/clig-posix-cli-standards.md](references/clig-posix-cli-standards.md):

1. **Enforce Strict `stdout` vs. `stderr` Stream Discipline**:
   - Send **primary machine/human data** strictly to `stdout`.
   - Send **diagnostics, warnings, spinners, progress bars, and error messages** strictly to `stderr` so `mycli export --json > out.json` never corrupts JSON with log noise!
2. **Implement Crisp Flag Parsing, `--help`, `--version` & `--json`**:
   - Support `-h` / `--help` on both root and every subcommand with copy-pasteable usage examples at the top.
   - Support `--json` on inspection commands (`list`, `status`, `search`, `doctor`) for deterministic CI automation.
   - Reject unknown flags loudly with exit code `2` (usage error) and suggest the closest valid flag—never silently ignore typos (`--bundel`).
3. **Respect TTY, `NO_COLOR`, `TERM=dumb` & Non-Interactive Signals**:
   - Disable ANSI color escapes automatically whenever `process.env.NO_COLOR` is set, `TERM === 'dumb'`, or `!process.stdout.isTTY`.
   - Never hang waiting for interactive `stdin` prompts when `!process.stdin.isTTY` (or `--yes`/`--non-interactive` is set)—fail fast with the exact required flag instead.
4. **Standardize Semantic Exit Codes & Safe Mutation Flags**:
   - Exit `0` on success, `1` on runtime/validation failure, `2` on invalid CLI arguments/usage, `130` on `SIGINT` (`Ctrl+C`).
   - Require `--dry-run` preview support and `--force` before overwriting user-modified files on every mutating subcommand.
5. **Write End-to-End Subprocess CLI Tests**:
   - Test actual subprocess execution (`spawnSync`) verifying `stdout`, `stderr`, exit codes (`0`, `1`, `2`), `--json` parseability, `NO_COLOR=1`, and unknown-flag rejection.

## Quantitative & Structural Guardrails

- **Zero `stdout` Pollution**: `mycli <cmd> --json` parses cleanly via `JSON.parse()` with `0` stray banners or ANSI codes on `stdout`.
- **100% Unknown-Flag Rejection**: Passing any unrecognized `--flag` exits with code `2` and prints usage guidance on `stderr`.
- **Zero Non-TTY Hangs**: Calling any command with `stdin: 'ignore'` exits cleanly within `< 5 s` instead of blocking on a prompt.
- **Cold-Start Budget**: Zero-dependency Node/Go/Rust CLIs start and render `--help` in `< 80 ms`.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Printing progress spinners, debug logs, or warning banners to `stdout` when `--json` is enabled or output is piped.
- **Strictly Forbidden**: Emitting raw ANSI escape sequences (`\x1b[32m`) into piped files or when `NO_COLOR` is set.
- **Strictly Forbidden**: Printing raw multi-page stack traces to end users on expected errors (file not found, bad flag, invalid JSON) instead of a 1-line actionable error + remediation hint.
- **Strictly Forbidden**: Pulling in 40 npm transitive packages (`chalk`, `yargs`, `ora`, `boxen`) when Node 20+ built-in `util.parseArgs` + 20 lines of pure ESM accomplishes the same job with zero dependencies.

## Progressive References & Worked Example

- POSIX & clig.dev CLI UX engineering checklist: [references/clig-posix-cli-standards.md](references/clig-posix-cli-standards.md)
- Zero-dependency Node 20+ `parseArgs` CLI with `--json`, `NO_COLOR` & exit codes: [examples/zero-dep-node-cli-template.md](examples/zero-dep-node-cli-template.md)
