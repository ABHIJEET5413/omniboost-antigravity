# Git Bisect Oracle Engineering & Forensics Reference

## 1. Exact `git bisect run` Exit-Code Contract

Git interprets the child script's POSIX exit status strictly according to `git-bisect(1)`:

| Exit Code | Git Bisect Interpretation | Correct Oracle Usage |
| --- | --- | --- |
| **`0`** | **Good** (`--term-old`) | Target build succeeded AND regression invariant passed |
| **`1`–`124`, `126`–`127`** | **Bad** (`--term-new`) | Target build succeeded AND exact regression reproduced |
| **`125`** | **Skip (Untestable)** | Revision fails to compile, fails dependency install, lacks target module, or lands in inconclusive latency noise band |
| **`128`–`255`** (or killed by signal) | **Abort Immediately** | Missing external fixture, Docker daemon down, or fatal harness misconfiguration — stops search instead of corrupting state |

> **Subtle Bash Trap**: `set -e` causes any failing command (including `cargo build` or `tsc`) to exit `1` instead of `125`! Always wrap build/install steps explicitly: `npm run build || exit 125`.

## 2. Search-Space Pruning Techniques

| Flag / Mode | Command | When to Use | Complexity Impact |
| --- | --- | --- | --- |
| **Standard DAG Bisect** | `git bisect start HEAD v2.4.0` | Linear or rebase-merged history | `ceil(log2 N)` steps |
| **First-Parent Bisect** | `git bisect start --first-parent HEAD v2.4.0` | Merge-commit history where feature branch intermediates are unbuildable | Cuts steps to `ceil(log2 PRs)` and skips broken WIP commits |
| **Path-Scoped Bisect** | `git bisect start HEAD v2.4.0 -- packages/parser/` | Regression provably localized to specific subsystem files | Eliminates commits touching unrelated paths |
| **Reverse ("Fixed") Hunt** | `git bisect start --term-old=broken --term-new=fixed` | Finding which commit *accidentally fixed* a bug across branches | Same `O(log N)` without mental inversion |
| **Worktree Isolation** | `git worktree add ../bisect-wt HEAD` | Running bisect without disrupting your active editor branch or untracked files | Zero workspace contamination |

## 3. Oracle Patterns for Hard Regression Classes

### A. Unbuildable / Lockfile-Shifting Intermediate Commits
When lockfiles changed across the 6-month search window, re-install deterministically only when the lockfile hash differs from the previous run:
```bash
LOCK_HASH="$(sha256sum package-lock.json | awk '{print $1}')"
if [ "${LOCK_HASH}" != "$(cat /tmp/bisect.lockhash 2>/dev/null || true)" ]; then
  npm ci --ignore-scripts >/dev/null 2>&1 || exit 125
  printf '%s' "${LOCK_HASH}" > /tmp/bisect.lockhash
fi
```

### B. Performance / Latency Regressions (Noise-Immune Banding)
Never compare a single sample against a razor-thin threshold. Use:
1. `2` untimed warmup iterations to populate OS page cache / JIT tiering.
2. `5` measured runs; take the **median** (resistant to single GC pauses).
3. **Dead-zone banding**:
   - `median <= GOOD_MAX_MS` -> `exit 0`
   - `median >= BAD_MIN_MS` -> `exit 1`
   - `GOOD_MAX_MS < median < BAD_MIN_MS` -> `exit 125` (skip ambiguous commits rather than mis-routing binary search!)

### C. Intermittent / Flaky Failure Bisect
If a race condition fails ~30% of runs, running 1 trial yields a 70% false-good rate that corrupts binary search permanently. Run `K` trials where `(1 - p)^K < 0.01` (for `p = 0.30`, `K = 13` gives `< 1%` false-good probability):
```bash
for run in $(seq 1 13); do
  timeout 20s npm test -- --run test/race.test.ts >/dev/null 2>&1 || exit 1
done
exit 0
```

## 4. Handling "There are only 'skip'ped commits left to test"

If exit `125` skips land immediately adjacent to the regression, Git prints a narrow candidate set (e.g., 3 commits) instead of 1 exact commit:
1. Run `git bisect log` to record the exact candidate range.
2. Run `git log --stat <last-good>..<first-bad>` to inspect only those 2–4 candidate commits manually.
3. Cherry-pick or apply a temporary build-fix patch on a throwaway worktree if needed to distinguish the exact culprit commit.
4. Always conclude with `git bisect reset` and remove temporary scripts/caches in `/tmp`.
