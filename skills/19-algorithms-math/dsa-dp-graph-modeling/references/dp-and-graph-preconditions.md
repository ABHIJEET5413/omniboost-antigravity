# Dynamic Programming & Graph Modeling Precondition Matrix

## 1. Shortest-Path & Connectivity Algorithm Preconditions
| Graph Property | Required Algorithm | Complexity | Critical Invariant / Trap |
| --- | --- | --- | --- |
| Unweighted (`w = 1`) | BFS (Queue) | `O(V + E)` | Mark visited **upon enqueue**, not dequeue, avoiding duplicate pushes |
| Binary weights (`w in {0, 1}`) | 0-1 BFS (Deque) | `O(V + E)` | `0`-weight pushes `front`, `1`-weight pushes `back` |
| Non-negative (`w >= 0`) | Dijkstra (Min-Heap) | `O((V + E) log V)` | Must guard `if d > dist[u]: continue`; forbidden if any `w < 0` |
| Negative edges (no neg cycle) | Bellman-Ford | `O(V * E)` | Run `V`-th pass to detect negative cycles reachable from source |
| All-pairs small graph (`V <= 450`) | Floyd-Warshall | `O(V^3)` | Outer loop MUST be intermediate vertex `k`, then `i`, then `j` |
| DAG longest/shortest path | Topo Sort + DP | `O(V + E)` | Handles negative weights in linear time; fails if graph has cycles |
| Minimum Spanning Tree | Kruskal (DSU) or Prim | `O(E log E)` | Disconnect check: MST exists iff `edges_used == V - 1` |
| Directed cycle / 2-SAT / condensation | Tarjan / Kosaraju SCC | `O(V + E)` | Iterative stack recommended when `V >= 1e5` |

## 2. Seven Canonical DP Pattern Signatures
| DP Family | Typical State Shape | Loop Order & Compression Rule |
| --- | --- | --- |
| **Linear / Sequence** | `dp[i]` (prefix `0..i` or ending at `i`) | Left-to-right; compress to `O(1)` if only `i-1, i-2` needed |
| **0/1 Knapsack** | `dp[w]` (best value at capacity `w`) | Outer items, inner `w` **descending** (`W -> wt[i]`) |
| **Unbounded Knapsack** | `dp[w]` (reusable items) | Outer items (combinations) vs outer `w` (permutations), `w` **ascending** |
| **Interval / Range DP** | `dp[l][r]` (subarray `[l..r]`) | Outer `len = 2..N`, inner `l = 0..N-len`, split `k in [l..r-1]` |
| **Tree DP (Subtree / Reroot)** | `dp[u][state]` (subtree rooted at `u`) | Bottom-up reverse-BFS order; 2nd top-down pass for all-roots rerooting |
| **Bitmask DP (`N <= 20`)** | `dp[mask][last]` | Iterate `mask = 0..(1<<N)-1`; check `(mask & (1<<v)) == 0` |
| **Digit DP (`N <= 10^18`)** | `dp[pos][tight][started][prop]` | Memoize strictly on states where `tight == false` across queries |

## 3. State-Expanded Graph Modeling Patterns
Whenever a graph problem adds extra path constraints, expand nodes into `(u, extra_state)`:
- **Up to `K` discount coupons / skipped edges (`K <= 20`)**: Vertices `(u, used)` -> `V*(K+1)` states, run Dijkstra cleanly.
- **Collect `P` keys to unlock doors (`P <= 12`)**: Vertices `(u, keyMask)` -> `V * 2^P` states, run BFS / Dijkstra.
- **Alternating edge colors or even/odd step parity**: Vertices `(u, parity in {0, 1})` -> `2V` states.
- **Minimum bottleneck edge (minimize max edge on path)**: Modified Dijkstra (`max(dist[u], w)`) OR binary search on edge threshold + BFS / Kruskal DSU.

## 4. Safe Sentinel & Reconstruction Hygiene
- **64-bit `INF`**: Use `1e18` (`1_000_000_000_000_000_000n` in JS/Python, `4e18` max in signed `int64`) — NEVER `INT64_MAX`, so `dist[u] + w` cannot overflow.
- **Path Reconstruction**: Store `parent[state]` and `choice[state]` arrays alongside `dp[]`; walk backwards from goal state to start and reverse once at the end (`O(path_len)`).
- **Iterative Tree Postorder (`N = 2e5`)**: Run BFS from root `0` recording `order[]` and `parent[]`; iterate `for u in reversed(order)` to aggregate children into `parent[u]` with zero recursion depth risk.
