# Zero-Dependency POSIX & `clig.dev` CLI Engineering Playbook

## 1. Standard Exit Code Contract

| Exit Code | Meaning | Example |
| --- | --- | --- |
| `0` | Success | Verification passed, files installed, query returned cleanly |
| `1` | General runtime / validation / check failure | Lint error found, network failure, safe-overwrite conflict |
| `2` | Invalid CLI usage / bad arguments | Unknown flag `--foo`, missing required `--bundle <name>` |
| `130` | Terminated by `SIGINT` (`Ctrl+C`) | Clean signal handler teardown without stack trace |

## 2. Stream & Terminal Environment Rules

| Signal / Variable | Required CLI Behavior |
| --- | --- |
| `stdout` vs `stderr` | Primary output/JSON -> `stdout`; errors, warnings, progress -> `stderr` |
| `NO_COLOR` (any non-empty value) | Emit **zero** ANSI color/style escape codes (https://no-color.org/) |
| `!process.stdout.isTTY` | Disable colors, spinners, and interactive cursor rewrites automatically |
| `CI=true` or `!process.stdin.isTTY` | Never block on `Are you sure? [y/N]`; require explicit `--yes`/`--force` or exit `2` |
| `--` terminator | Stop option parsing so filenames starting with `-` (e.g., `-- -weird.txt`) parse as positionals |

## 3. Built-In Zero-Dependency Parsers by Runtime

- **Node.js 20+**: `import { parseArgs } from 'node:util'` supports `--long`, `-s`, `strict: true` (auto-rejects unknown flags!), `allowPositionals`, and typed `string`/`boolean` options with `0` npm dependencies.
- **Python 3.10+**: `argparse.ArgumentParser` with `subparsers`, `exit_on_error`, and clean `sys.exit(2)` usage errors.
- **Go 1.22+**: `flag.NewFlagSet(subcmd, flag.ContinueOnError)` with custom `Usage` printer directing errors to `os.Stderr`.
- **Rust**: Simple `std::env::args()` state-machine loop for ultra-minimal zero-crate binaries (`< 300 KB` stripped) when heavy proc-macro compile times aren't justified.

## 4. High-Craft Help Output & Error Anatomy
Every error printed to `stderr` follows the **What + Why + Fix** 2-line formula:
```text
Error: Unknown bundle "fulstack".
Hint:  Did you mean "fullstack"? Run `mycli list --bundles` to see all available bundles.
```
Never dump an unhandled `TypeError` stack trace for predictable user mistakes; reserve stack traces strictly for `--debug` / `DEBUG=1`.

## 5. Interactive vs. Non-Interactive Stream & Signal Matrix
| Condition | Detection Mechanism | Mandatory CLI Behavior |
| --- | --- | --- |
| `NO_COLOR` set or stdout piped | `process.env.NO_COLOR` or `!process.stdout.isTTY` | Strip all ANSI escape codes and progress spinners automatically |
| `--json` flag active | Explicit machine-output option | Emit single valid JSON document on `stdout`; send warnings/progress strictly to `stderr` |
| `SIGINT` / `SIGTERM` received | Signal handler hook | Flush partial state, delete temp files, restore cursor, exit `130` / `143` |
| Missing required operand | Argument parser pre-check | Print 1-line error + exact `Usage:` synopsis to `stderr`, exit `2` |
| Destructive action (`delete`/`reset`) | Non-TTY or missing `--yes`/`--force` | Refuse silently proceeding in non-interactive shells unless `--yes` is explicitly passed |
| Broken pipe (`head -n 5`) | `EPIPE` on `stdout` | Exit cleanly with code `0` without dumping an unhandled stack trace |
