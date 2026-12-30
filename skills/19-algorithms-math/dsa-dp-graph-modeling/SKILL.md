---
name: dsa-dp-graph-modeling
category: 19-algorithms-math
tags: [dynamic-programming, graph-algorithms, shortest-path, state-space, topological-sort]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Formulates formal Dynamic Programming state definitions, base cases, transitions, and space compression alongside rigorous graph modeling (BFS/0-1 BFS/Dijkstra/Bellman-Ford/SCC/DAG DP/Flow) with exact preconditions. Use when designing non-trivial DP recurrences, tree/bitmask DP, or shortest-path/connectivity graph algorithms. Do not use when doing general Big-O constraint triage (use dsa-complexity-algorithm-choice), building randomized brute-force stress harnesses (use dsa-stress-test-oracle), implementing game navmesh FSMs (use game-fsm-behavior-trees), or writing SQL window analytics (use sql-window-analytics-mastery).
---

# Dynamic Programming & Graph Modeling Specialist

## Pre-Flight Inspection Gate
1. Verify problem structure before choosing DP vs. Graph: check whether transitions form an **acyclic DAG** (DP / topological order) or allow **cycles** (BFS / Dijkstra / Bellman-Ford / SCC condensation / state-expanded shortest path).
2. Inspect edge weight properties explicitly: unweighted (`1`), binary (`0/1`), non-negative (`>= 0`), or negative weights / negative cycles — choosing Dijkstra on negative edges produces silent wrong answers!
3. Check state-space cardinality (`|States| × Avg_Transitions <= 2e7` ops) and table memory (`|States| × bytes`) before writing recurrences so impossible states are pruned or compressed upfront.

## Deterministic Execution Protocol
1. **Write the Formal 4-Tuple DP Specification Before Coding**:
   - **State Definition**: Exact mathematical meaning of `dp[i][j]` (including whether `i` is inclusive/exclusive prefix, count, or exact endpoint).
   - **Base Cases & Sentinels**: Exact initial values (`0`, `+INF`, `-INF`) distinguishing *unreachable* from *zero cost*.
   - **Transition Recurrence**: Complete equation with boundary checks and clear dependency direction (evaluating strictly from already-computed subproblems).
   - **Answer Extraction & Optional Path Reconstruction**: Exact formula (`dp[N]`, `min_j dp[N][j]`) plus parent pointer storage only when reconstruction is requested.
2. **Apply Safe Space & Transition Compression**: Compress `O(N * M)` 2D tables to `O(M)` rolling arrays ONLY after verifying loop iteration order (`reverse` for 0/1 knapsack, `forward` for unbounded knapsack); optimize `O(N^2)` range transitions via prefix sums, monotonic queues, or convex hull trick when bounds require.
3. **Select the Exact Graph Algorithm by Precondition Matrix**:
   - Unweighted shortest path -> **BFS** `O(V + E)`
   - `0/1` weights -> **0-1 BFS with Deque** `O(V + E)`
   - Non-negative weights -> **Dijkstra with Binary Heap** `O((V + E) log V)` (skipping stale heap entries `if d > dist[u]: continue`)
   - Negative edges / cycle detection -> **Bellman-Ford** `O(V * E)` (or SPFA only on non-adversarial graphs)
   - Dependencies / cycle detection -> **Kahn's Topological Sort** or **Tarjan/Kosaraju SCC** `O(V + E)`
4. **Model Complex Constraints as Layered State Graphs**: Encode extra constraints (`<= K` coupons used, keys collected bitmask, parity) cleanly as augmented graph vertices `(node, state)` rather than mutating visited arrays ad hoc.
5. **Convert Deep Tree/Graph DFS to Iterative Order**: Use iterative Euler tour / reverse-BFS postorder for Tree DP on `N >= 1e5` nodes so deep degenerate paths never trigger stack overflow.

## Quantitative & Structural Guardrails
- Always declare **Sentinel `INF`** safely (`INF <= MAX_INT / 4` so `INF + w` never overflows into negative numbers!).
- In Dijkstra, `100%` of implementations MUST include the stale-entry discard guard (`if (d !== dist[u]) continue;`) and NEVER run on graphs containing negative edge weights.
- For rolling-array 0/1 Knapsack, inner capacity loop MUST iterate **strictly descending** (`w = W down to weight[i]`); ascending iteration silently converts 0/1 knapsack into unbounded knapsack.
- State cardinality × transitions MUST fit comfortably inside time/memory budgets (`<= 5e7` simple transitions in C++/Go/Rust, `<= 1e7` in Python/JS).
- When using `dp` over graphs with cycles, ALWAYS contract strongly connected components (SCCs) into a condensation DAG first.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Dijkstra With Negative Edges**: Applying priority-queue Dijkstra when any edge weight is `< 0`, producing silently suboptimal distances or exponential re-expansions.
- **Wrong Rolling-Array Direction**: Iterating `for w in range(weight, W+1)` in a 1D 0/1 knapsack, accidentally reusing the same item multiple times.
- **`INT_MAX + weight` Overflow**: Initializing `dist[] = INT_MAX` and computing `dist[u] + w`, wrapping around to `-2147483640` and corrupting every shortest path.
- **Missing Stale-Pop Skip in Dijkstra**: Re-relaxing all outgoing edges of a node popped 50 times from a lazy heap, degrading performance to `O(V * E)` on dense graphs.
- **Ambiguous Memoization Sentinels**: Using `-1` or `0` to mean "uncomputed" when valid DP answers can legitimately equal `-1` or `0`, causing exponential re-computation.

## Progressive References & Worked Example
- DP pattern taxonomy, graph algorithm precondition matrix, and iterative Tree DP template: [references/dp-and-graph-preconditions.md](references/dp-and-graph-preconditions.md)
- Complete worked example: [examples/layered-dijkstra-and-knapsack-dp.md](examples/layered-dijkstra-and-knapsack-dp.md)
