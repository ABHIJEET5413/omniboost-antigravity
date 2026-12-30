# Worked Example: Differential Stress Harness & Counterexample Shrinker (Weighted Interval Scheduling)

## Input Request
> "Write a self-contained Node.js differential stress-test harness that fuzzes an `O(N log N)` Weighted Interval Scheduling solver against an `O(2^N)` brute-force oracle, checks multi-solution validity, automatically shrinks any failing counterexample, and benchmarks `N = 100,000` worst-case runtime."

## Frontier-Grade Output (`stress_weighted_intervals.mjs`)

```js
// Deterministic Mulberry32 PRNG for reproducible counterexamples
function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 1. Independent O(2^N) Brute-Force Oracle (zero shared helpers)
function oracleBruteMaxWeight(intervals) {
  const n = intervals.length;
  let best = 0;
  const totalMasks = 1 << n;
  for (let mask = 0; mask < totalMasks; mask += 1) {
    const picked = [];
    let sum = 0;
    for (let i = 0; i < n; i += 1) {
      if ((mask & (1 << i)) !== 0) {
        picked.push(intervals[i]);
        sum += intervals[i].weight;
      }
    }
    picked.sort((a, b) => a.start - b.start);
    let ok = true;
    for (let i = 1; i < picked.length; i += 1) {
      if (picked[i].start < picked[i - 1].end) {
        ok = false;
        break;
      }
    }
    if (ok && sum > best) best = sum;
  }
  return best;
}

// 2. Fast O(N log N) DP + Binary Search Candidate (returns total weight + chosen IDs)
function fastMaxWeightedIntervals(intervals) {
  const n = intervals.length;
  if (n === 0) return { totalWeight: 0, chosenIds: [] };
  const sorted = intervals
    .map((item, idx) => ({ ...item, id: idx }))
    .sort((a, b) => a.end - b.end || a.start - b.start);

  const dp = new Array(n + 1).fill(0);
  const prevIdx = new Int32Array(n);

  for (let i = 0; i < n; i += 1) {
    // Upper bound: largest j < i with sorted[j].end <= sorted[i].start
    let lo = 0;
    let hi = i;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (sorted[mid].end <= sorted[i].start) lo = mid + 1;
      else hi = mid;
    }
    prevIdx[i] = lo; // 1-based count of compatible prefix jobs
    dp[i + 1] = Math.max(dp[i], dp[lo] + sorted[i].weight);
  }

  // Reconstruct valid chosen interval IDs
  const chosenIds = [];
  let i = n;
  while (i > 0) {
    if (dp[i] === dp[i - 1]) {
      i -= 1;
    } else {
      chosenIds.push(sorted[i - 1].id);
      i = prevIdx[i - 1];
    }
  }
  return { totalWeight: dp[n], chosenIds };
}

// 3. Multi-Answer Validity Checker
function verifySolution(intervals, result, expectedMax) {
  const seen = new Set();
  const picked = [];
  let sum = 0;
  for (const id of result.chosenIds) {
    if (id < 0 || id >= intervals.length || seen.has(id)) return 'Invalid or duplicate interval ID';
    seen.add(id);
    picked.push(intervals[id]);
    sum += intervals[id].weight;
  }
  picked.sort((a, b) => a.start - b.start);
  for (let i = 1; i < picked.length; i += 1) {
    if (picked[i].start < picked[i - 1].end) return 'Selected intervals overlap';
  }
  if (sum !== result.totalWeight) return `Reported weight ${result.totalWeight} != sum ${sum}`;
  if (sum !== expectedMax) return `Suboptimal: fast=${sum} vs oracle=${expectedMax}`;
  return null;
}

// 4. Automatic Counterexample Minimizer
function shrinkCase(failingCase) {
  let minimal = failingCase.slice();
  let improved = true;
  while (improved && minimal.length > 1) {
    improved = false;
    for (let i = 0; i < minimal.length; i += 1) {
      const candidate = minimal.filter((_, idx) => idx !== i);
      const err = verifySolution(candidate, fastMaxWeightedIntervals(candidate), oracleBruteMaxWeight(candidate));
      if (err) {
        minimal = candidate;
        improved = true;
        break;
      }
    }
  }
  return minimal;
}

// 5. Phase A (10,000 Tight-Domain Correctness Tests) + Phase B (N=100k Scale Benchmark)
const SEED = 202606;
const rng = createRng(SEED);
for (let t = 0; t < 10_000; t += 1) {
  const n = Math.floor(rng() * 10); // Tight N in [0..9]
  const intervals = [];
  for (let i = 0; i < n; i += 1) {
    const start = Math.floor(rng() * 6);           // Tight [0..5] forces heavy overlaps & touching endpoints!
    const end = start + Math.floor(rng() * 5) + 1; // Half-open [start, end)
    const weight = Math.floor(rng() * 5);          // Includes weight = 0 edge cases!
    intervals.push({ start, end, weight });
  }
  const expected = oracleBruteMaxWeight(intervals);
  const actual = fastMaxWeightedIntervals(intervals);
  const err = verifySolution(intervals, actual, expected);
  if (err) {
    console.error(`FAIL (seed=${SEED}, trial=${t}): ${err}`);
    console.error('Minimized counterexample:', JSON.stringify(shrinkCase(intervals)));
    process.exit(1);
  }
}

const big = Array.from({ length: 100_000 }, (_, i) => ({
  start: i % 500,
  end: (i % 500) + (i % 17) + 1,
  weight: (i % 100) + 1,
}));
const t0 = performance.now();
const bigRes = fastMaxWeightedIntervals(big);
const elapsedMs = (performance.now() - t0).toFixed(1);
console.log(`PASS: 10,000 differential tests matched oracle | N=100,000 solved in ${elapsedMs}ms (best=${bigRes.totalWeight})`);
```
