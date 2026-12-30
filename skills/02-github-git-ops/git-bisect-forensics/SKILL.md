---
name: git-bisect-forensics
category: 02-github-git-ops
tags: [git-bisect, regression-hunting, forensics, automation, binary-search]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Automates Git regression forensics via git bisect run using deterministic
  exit-0/1/125/128 oracle scripts, O(log N) commit-range pruning, unbuildable
  commit skipping, and statistical flake or performance thresholds.
  Use when hunting the exact commit that introduced a functional, latency, or
  build regression across git history, writing git bisect run test oracles,
  handling unbuildable intermediate commits with exit 125, or narrowing merge
  histories with --first-parent.
  Do not use when resolving active merge or rebase conflict markers (use
  git-conflict-resolver), rewriting or recovering branch history via rebase or
  reflog (use git-history-hygiene), diagnosing a runtime crash directly on HEAD
  without history search (use core-04-root-debugger), or stabilizing flaky CI
  suites without regression hunting (use qa-flaky-test-forensics).
---

# Git Bisect Regression Forensics

Isolate the exact commit introducing a functional bug, memory jump, or latency regression across hundreds of revisions in `O(log2 N)` steps using an automated, side-effect-free `git bisect run` oracle.

## Pre-Flight Inspection Gate

Lock down the working tree and endpoint assumptions before calling `git bisect start`:

1. **Verify Clean Workspace & Full Commit Graph**: Run `git status --porcelain` (must be empty) and verify the repository is not a shallow clone (`git rev-parse --is-shallow-repository` must return `false`; if `true`, run `git fetch --unshallow`).
2. **Store Oracle Outside Tracked History**: Place the bisect test script outside Git's checkout tree (e.g., `/tmp/bisect-oracle.sh` or an ignored untracked scratch directory) so checking out older commits never deletes or alters the script mid-run.
3. **Verify Both Endpoints Empirically**: Execute the oracle script directly against `<bad-ref>` (must exit `1`) and `<good-ref>` (must exit `0`) **before** starting `git bisect run`. Never assume an older tag is good without running the oracle on it.
4. **Scope the Search Surface**: Check merge topology (`git log --oneline --first-parent <good>..<bad> | wc -l`) and determine whether `--first-parent` or `-- <pathspec>` safely collapses irrelevant commits.

## Deterministic Execution Protocol

Execute automated regression isolation using [bisect-oracle-engineering.md](references/bisect-oracle-engineering.md):

1. **Engineer a Strict Exit-Code Oracle Script**:
   - Map **exact** exit codes per `git-bisect(1)`:
     - `0` -> revision is **good** (invariant holds).
     - `1` (any `1..124`, `126..127`) -> revision is **bad** (regression reproduces).
     - `125` -> revision is **untestable** (compile error, missing dependency, syntax break, infra flake) -> instructs Git to skip cleanly.
     - `>= 128` (e.g., `128`) -> **abort bisect immediately** (broken environment or missing fixture).
   - Reset build artifacts and sync lockfile dependencies idempotently inside the oracle before executing the target test; enforce a per-commit execution timeout (`timeout 60s`).
2. **Handle Non-Functional Regressions Statistically**:
   - **Performance/Latency Regressions**: Run warmup passes + odd-numbered sample trials (e.g., 5 runs) and classify based on median runtime vs a clear gap threshold (e.g., `<= 25 ms` good, `>= 60 ms` bad, ambiguous band -> exit `125`).
   - **Intermittent Flakes**: Repeat the reproducer up to `K` trials (`K = 10`); exit `1` on first failure, exit `0` only if all `K` trials succeed.
3. **Launch Bounded Automated Binary Search**:
   - Start with `git bisect start [--first-parent] <bad-ref> <good-ref> [-- <paths>]`.
   - Use custom terms (`git bisect start --term-old=broken --term-new=fixed`) when hunting the commit that *resolved* an issue instead of breaking it.
   - Run `git bisect run /tmp/bisect-oracle.sh | tee /tmp/bisect.log`.
4. **Validate Culprit & Restore Workspace**:
   - Inspect the identified commit (`git show <culprit>`) and its immediate parent (`git show <culprit>^`), confirming the oracle flips cleanly from exit `0` on `<culprit>^` to exit `1` on `<culprit>`.
   - Record `git bisect log` for the incident ticket, then always run `git bisect reset` to return to the original branch.

## Quantitative & Structural Guardrails

- **Endpoint Proof Before Launch**: Zero `git bisect run` sessions start without verbatim exit code `1` on `<bad-ref>` and exit code `0` on `<good-ref>`.
- **Strict Exit-125 Build Separation**: Compile, typecheck, or dependency-install failures inside the oracle must exit `125`—never exit `1`—so broken intermediate commits never falsely blame an innocent change.
- **Per-Commit Timeout Ceiling**: Every oracle command must enforce a hard timeout (`<= 120s` per step) to prevent infinite loops or deadlocks on historical commits from hanging bisect indefinitely.
- **Logarithmic Step Bound**: A 512-commit range must resolve in `<= 10` evaluations (`ceil(log2 512) + 1`), shrinking further when `--first-parent` or path filters apply.
- **Clean Post-Bisect Reset**: Always execute `git bisect reset` after capturing `git bisect log` so the workspace never remains stuck in detached `HEAD` state.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Saving the bisect test script inside a Git-tracked path that gets overwritten or deleted when Git checks out older historical commits.
- **Strictly Forbidden**: Letting compilation or `npm ci` errors return exit code `1`, tricking `git bisect` into misclassifying an unrelated build break as the regression culprit.
- **Strictly Forbidden**: Running `git bisect` blindly across 300 commits by hand clicking and guessing instead of spending 2 minutes writing a deterministic exit-0/1/125 script.
- **Strictly Forbidden**: Bisecting a noisy performance metric with a single un-warmed measurement where CPU jitter flips good/bad classifications randomly.
- **Strictly Forbidden**: Forgetting to verify `<culprit>^` (parent) vs `<culprit>` directly after `git bisect` finishes, especially when multiple commits were skipped (`exit 125`).

## Progressive References & Worked Example

- Exit-code contract, flake/latency oracle patterns & `--first-parent` rules: [references/bisect-oracle-engineering.md](references/bisect-oracle-engineering.md)
- Complete 420-commit latency regression hunt with exit-125 build skipping: [examples/automated-bisect-regression-hunt.md](examples/automated-bisect-regression-hunt.md)
