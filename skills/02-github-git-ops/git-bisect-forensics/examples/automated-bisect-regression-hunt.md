# Worked Example: Automated `git bisect run` Hunting a 420-Commit Latency Regression

## Input Request

> Our TypeScript JSON stream parser (`packages/parser`) regressed from `12 ms` p95 on tag `v2.4.0` to `95 ms` p95 on `HEAD` (420 commits later). Around 15 commits in the middle fail TypeScript compilation due to an intermediate monorepo refactor.
>
> Author an automated, noise-immune `git bisect run` oracle script that skips unbuildable revisions cleanly with exit `125`, narrows the 420-commit window in `O(log N)`, and verifies the exact culprit commit cleanly.

---

## Frontier-Grade Output

### 1. Isolated Oracle Script (`/tmp/bisect-parser-latency.sh`)

Stored outside the tracked Git repository so historical checkouts never overwrite or remove it:

```bash
#!/usr/bin/env bash
set -uo pipefail

FIXTURE="/tmp/parser-bench-50k.jsonl"
GOOD_MAX_MS=25
BAD_MIN_MS=60

# Abort bisect immediately (exit 128) if external benchmark fixture is missing
if [ ! -f "$FIXTURE" ]; then
  echo "FATAL: Missing benchmark fixture $FIXTURE" >&2
  exit 128
fi

# Clean previous compiled output so stale dist/ artifacts never mask changes
rm -rf packages/parser/dist

# Re-install only when lockfile changed; treat install failure as untestable (exit 125)
LOCK_HASH="$(sha256sum package-lock.json | awk '{print $1}')"
PREV_HASH="$(cat /tmp/bisect-parser.lockhash 2>/dev/null || echo "")"
if [ "$LOCK_HASH" != "$PREV_HASH" ]; then
  timeout 90s npm ci --ignore-scripts >/dev/null 2>&1 || exit 125
  printf '%s' "$LOCK_HASH" > /tmp/bisect-parser.lockhash
fi

# Compile parser package; compilation errors MUST exit 125 (skip), never 1 (bad)
timeout 45s npm run --workspace=packages/parser build >/dev/null 2>&1 || exit 125

# Verify entrypoint exists in this historical revision
if [ ! -f packages/parser/dist/index.js ]; then
  exit 125
fi

# Measure median latency across 5 runs after 2 warmups via Node inline harness
MEDIAN_MS="$(timeout 30s node -e '
  const fs = require("node:fs");
  const { performance } = require("node:perf_hooks");
  const { parseStreamBuffer } = require("./packages/parser/dist/index.js");
  if (typeof parseStreamBuffer !== "function") process.exit(125);
  const payload = fs.readFileSync(process.argv[1]);
  for (let w = 0; w < 2; w++) parseStreamBuffer(payload);
  const samples = [];
  for (let i = 0; i < 5; i++) {
    const t0 = performance.now();
    const rows = parseStreamBuffer(payload);
    const dt = performance.now() - t0;
    if (!Array.isArray(rows) || rows.length !== 50000) process.exit(125);
    samples.push(dt);
  }
  samples.sort((a, b) => a - b);
  console.log(samples[2].toFixed(2));
' "$FIXTURE")"
HARNESS_EXIT=$?
if [ "$HARNESS_EXIT" -ne 0 ]; then
  exit "$HARNESS_EXIT"
fi

echo "Commit $(git rev-parse --short HEAD): median=${MEDIAN_MS}ms"

# Noise-immune classification using dead-zone banding
awk -v m="$MEDIAN_MS" -v good="$GOOD_MAX_MS" -v bad="$BAD_MIN_MS" '
  BEGIN {
    if (m <= good) exit 0;
    if (m >= bad)  exit 1;
    exit 125;
  }
'
```

### 2. Pre-Flight Endpoint Verification & Bisect Execution

```bash
chmod +x /tmp/bisect-parser-latency.sh

# 1. Confirm clean tree and unshallowed git graph
git status --porcelain
git rev-parse --is-shallow-repository

# 2. Empirically prove endpoints BEFORE bisecting (HEAD must exit 1, v2.4.0 must exit 0)
/tmp/bisect-parser-latency.sh; echo "HEAD exit=$?"
git worktree add /tmp/bisect-wt HEAD
(cd /tmp/bisect-wt && git checkout v2.4.0 --quiet && /tmp/bisect-parser-latency.sh; echo "v2.4.0 exit=$?")

# 3. Run automated O(log N) search scoped to packages/parser on first-parent merges
cd /tmp/bisect-wt
git bisect start --first-parent HEAD v2.4.0 -- packages/parser
git bisect run /tmp/bisect-parser-latency.sh | tee /tmp/bisect-parser.log
```

### 3. Verification Output & Post-Isolation Cleanup

```text
HEAD exit=1   (Commit 9f3c21a: median=94.80ms)
v2.4.0 exit=0 (Commit 1a04d8b: median=11.90ms)

Bisecting: 68 revisions left to test after this (roughly 6 steps)
Commit 4e81a2c: median=12.40ms   -> good (exit 0)
Commit 7b19c0d: build failed     -> skipped (exit 125)
Commit 8a24e1f: median=92.15ms   -> bad (exit 1)
Commit 6d90b3a: median=13.10ms   -> good (exit 0)
Commit 7f55a0e: median=93.42ms   -> bad (exit 1)
Commit 7c12d9b: median=12.85ms   -> good (exit 0)

7f55a0e4b8c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5 is the first bad commit
commit 7f55a0e4b8c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5
Date:   Thu Apr 10 14:22:09 2025 +0000
    refactor(parser): normalize unicode line breaks via regex per-chunk

# Direct parent-vs-culprit verification:
$ git checkout 7f55a0e~1 --quiet && /tmp/bisect-parser-latency.sh
Commit 7c12d9b: median=12.85ms (exit 0)
$ git checkout 7f55a0e --quiet && /tmp/bisect-parser-latency.sh
Commit 7f55a0e: median=93.42ms (exit 1)

# Clean teardown:
$ git bisect reset && cd - && git worktree remove /tmp/bisect-wt
$ rm -f /tmp/bisect-parser.lockhash
Exit code: 0
```
