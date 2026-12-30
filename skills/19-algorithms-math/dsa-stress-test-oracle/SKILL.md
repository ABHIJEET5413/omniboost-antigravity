---
name: dsa-stress-test-oracle
category: 19-algorithms-math
tags: [stress-testing, differential-testing, brute-force-oracle, counterexample, fuzzing]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Builds deterministic randomized differential stress-test harnesses pairing a fast optimal algorithm against a simple obviously-correct brute-force oracle to discover minimal failing counterexamples before shipping. Use when proving tricky greedy, DP, data-structure, or parsing algorithms correct against subtle edge cases. Do not use when testing production HTTP API contracts (use qa-integration-contract-tests), writing general property-based web test suites (use qa-property-mutation-testing), picking initial Big-O complexity (use dsa-complexity-algorithm-choice), or debugging an active runtime crash (use core-04-root-debugger).
---

# Differential Stress-Test & Brute-Force Oracle Engineer

## Pre-Flight Inspection Gate
1. Confirm the exact input domain grammar and constraints (sortedness, uniqueness, connectivity, tree vs. DAG vs. general graph, duplicate edges, multi-valid-answer rules).
2. Determine whether the problem admits **unique output** (direct equality `fast(x) == brute(x)`) or **multiple valid outputs** (requires a separate **Checker Validator** `is_valid(x, out)` + comparing optimal scalar value against oracle).
3. Verify determinism requirements: seed the PRNG explicitly (`seed = 42` or printable random seed) so any discovered failing counterexample replays identically on command.

## Deterministic Execution Protocol
1. **Implement a Zero-Cleverness Brute-Force Oracle**: Write the simplest exhaustive reference solver (`O(2^N)`, `O(N!)`, `O(N^3)` on tiny inputs `N <= 8–12`) using completely independent logic from the fast algorithm — NEVER copy helper code between oracle and candidate.
2. **Build a Stratified Adversarial Generator**: Combine **Tiny Exhaustive / Small Random (`N = 1..8`)** (catches 95% of logic bugs cleanly), **Targeted Corner Generators** (all zeros, all equal, max duplicates, stars/chains/cliques for graphs, alternating signs), and **Max-Scale Performance Fuzz (`N = max`)** (verifies time/memory/overflow without oracle).
3. **Run High-Volume Differential Loop + Automatic Counterexample Minimizer**: Execute `5,000–50,000` randomized cases; on the VERY FIRST mismatch, shrink the failing input (try reducing `N`, shrinking element values toward `0`, deleting edges) until you print the **smallest human-readable counterexample**.
4. **Promote Every Failing Counterexample Into a Permanent Unit Test**: Freeze the minimized failing input + expected oracle output into the test suite BEFORE patching the fast algorithm so regressions can never re-enter.
5. **Verify Zero Disagreements + Max-Scale Latency Ceiling**: Re-run the full stress loop (`>= 10,000` small cases + `10` adversarial max-`N` benchmarks) confirming `0` mismatches and wall-clock time strictly within budget.

## Quantitative & Structural Guardrails
- Keep small-input oracle tests tiny (`N <= 8–12`, value range `[-5, 5]` or `[0, 6]`) specifically to force high collision density, duplicate keys, zero sums, and ties! (Testing random `1..10^9` numbers hides 80% of tie-breaking bugs!)
- Every stress harness MUST print the **exact PRNG seed**, **exact input**, **oracle output**, and **candidate output** on failure, exiting non-zero immediately (`exit 1`).
- Run at least `3` distinct input distributions: uniform tiny-range, skewed/all-equal/extreme-bounds, and structural extremes (degenerate tree chains, star graphs, disconnected graphs).
- Always include a separate **Max-Scale Benchmark Mode** (`N = max_constraint`) testing wall-clock time, peak memory, and recursion depth — because small oracle tests never catch `O(N^2)` TLE or stack overflows!
- For multi-answer problems (e.g., "output *any* valid path"), NEVER compare raw arrays with `==`; verify `checker(input, fast_out)` AND `score(fast_out) == score(brute_out)`.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Correlated Bug Sharing**: Copy-pasting a buggy helper function or flawed assumption into both `fast()` and `brute()`, guaranteeing they agree on the exact same wrong answer.
- **Huge Random Values Only (`[1, 10^9]`)**: Missing duplicate-element, zero-weight, and tie-breaking bugs because uniform `10^9` samples almost never collide.
- **Comparing Multi-Solution Outputs With Raw `==`**: Failing valid solutions on tie-breaks because the fast solver returned a different valid index than the brute-force solver.
- **Testing Only Random Uniform Trees/Graphs**: Random Erdos-Renyi graphs have shallow diameter (`O(log N)`) and never catch stack overflows or quadratic worst-case paths that line/star/broom graphs expose instantly.
- **Throwing Away Found Counterexamples**: Fixing the bug after printing a counterexample without saving that case as a permanent regression test.

## Progressive References & Worked Example
- Stratified adversarial generator recipes, graph/tree generators, and counterexample shrinking rules: [references/differential-stress-harness-patterns.md](references/differential-stress-harness-patterns.md)
- Complete worked example: [examples/interval-scheduling-stress-oracle.md](examples/interval-scheduling-stress-oracle.md)
