---
name: dsa-complexity-algorithm-choice
category: 19-algorithms-math
tags: [big-o, complexity-budget, data-structures, algorithm-selection, constraints]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Derives strict time, space, recursion-stack, and integer-width budgets from input constraints (`N`, `M`, `Q`, value bounds) BEFORE coding, selecting optimal data structures and verifying corner cases. Use when solving algorithmic problems, picking data structures for hot-path code, or preventing TLE/MLE/overflow bugs. Do not use when modeling state-transition recurrences or shortest-path graphs specifically (use dsa-dp-graph-modeling), building randomized brute-force verification harnesses (use dsa-stress-test-oracle), solving floating-point/matrix stability tasks (use math-numerical-stability-scipy), or running full interview coaching loops (use career-tech-interview-prep).
---

# Complexity-First Algorithm & Data Structure Strategist

## Pre-Flight Inspection Gate
1. Read EVERY numeric constraint (`N`, `M`, `Q`, coordinate range, negative values, duplicates, graph connectivity, multi-test `T` sum of `N`, time/memory limits) before proposing any data structure.
2. Check target language runtime constants (`C++` ~`2e8` ops/s, `Rust/Go/Java` ~`1e8` ops/s, `JS/Node` ~`3e7` ops/s, `Python` ~`1e7` ops/s) and recursion stack limits (Python default `1000`, Node ~`10,000`, Windows C++ default `1 MB`).
3. Verify integer overflow bounds: check whether intermediate sums (`N * max(A_i)`), products (`A_i * B_j`), or squares (`x^2 + y^2`) exceed 32-bit signed `2.14e9`, JS safe integer `2^53 - 1`, or 64-bit `9.22e18`.

## Deterministic Execution Protocol
1. **Derive the Complexity Ceiling From Constraints First**: Map max `N` directly to the tightest allowable asymptotic complexity (`N <= 20` -> `O(2^N)`, `N <= 500` -> `O(N^3)`, `N <= 5,000` -> `O(N^2)`, `N <= 2e5` -> `O(N log N)`, `N <= 1e7` -> `O(N)`, `N <= 1e18` -> `O(log N)` or `O(1)`).
2. **Audit Exact Data-Structure Operations & Constant Factors**: Match query/update ratios to the leanest structure (prefix sums, monotonic deque, binary search on answer, Fenwick/BIT over heavy Segment Tree when invertible, hash map with anti-hack salt or sorted array over red-black tree).
3. **Prove Correctness via Invariant & Counterexample Check**: State the core loop invariant or greedy exchange-argument proof in 2–4 lines, and explicitly test whether a counterexample breaks greedy choice (forcing DP or binary search instead).
4. **Budget Memory, Stack Depth & Numeric Precision**: Calculate exact byte footprint (`N * struct_bytes <= 0.7 * memory_limit`), convert deep recursion (`depth > 10^4`) to explicit iterative stacks, and select `int64` / `BigInt` / `__int128` where products overflow.
5. **Enumerate the 8 Mandatory Boundary Cases Before Finalizing**: Verify `N = 0 / 1`, all identical values, strictly sorted & reverse-sorted, max/min negative values, disconnected components, and duplicate keys.

## Quantitative & Structural Guardrails
- Always write an explicit **Constraint -> Complexity -> Operations Budget** line before emitting code (e.g., `"N = 2e5 -> O(N log N) ~= 3.5e6 ops (< 50 ms in Python/JS)"`).
- Never use `O(N^2)` string concatenation (`s += ch` in immutable languages), `array.shift()` inside BFS loops (`O(N^2)` in JS/Python `list.pop(0)`), or unguarded recursive DFS on chains of length `N = 2e5`.
- Guard hash tables against adversarial collision hacks (`O(N^2)` worst case in C++ `unordered_map` / Python int hashes) by using custom splitmix64 hash, sorted arrays, or coordinate compression when inputs are untrusted.
- Explicitly check modular arithmetic negative residues (`((a % MOD) + MOD) % MOD`) and intermediate multiplication overflow before taking `% MOD`.
- Keep memory overhead strictly `<= 70%` of the problem or service memory budget using flat typed arrays (`Int32Array`, `vector<int>`, `array('q')`) over boxed object graphs.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Code-First, Complexity-Later Guessing**: Writing a nested loop (`O(N^2)`) on `N = 200,000` (`4e10` ops) that instantly hits Time Limit Exceeded.
- **Unproven Greedy Jumps**: Assuming "always pick the smallest/earliest item" works without running a 30-second counterexample check (classic 0/1 knapsack / coin-change trap).
- **Hidden `O(N)` Library Traps**: Using `list.pop(0)` in Python, `Array.prototype.shift()` in JS, `std::distance()` on `std::set` iterators, or `in list` membership checks inside loops.
- **32-Bit / `Number.MAX_SAFE_INTEGER` Overflow**: Summing `10^5` elements of `10^9` in `int32` (`10^14` overflows!) or multiplying two `10^9` ints inside JS IEEE-754 floats (`> 2^53`).
- **Unbounded Recursion Stack Overflow**: Writing recursive DFS on a `200,000`-node path graph without converting to an explicit iterative stack.

## Progressive References & Worked Example
- Constraint-to-Big-O lookup table, data structure trade matrix, and hidden-cost traps: [references/complexity-budget-reference.md](references/complexity-budget-reference.md)
- Complete worked example: [examples/sliding-window-and-binary-search-budget.md](examples/sliding-window-and-binary-search-budget.md)
