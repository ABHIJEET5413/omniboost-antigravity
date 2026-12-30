# Constraint-to-Complexity Budget & Data Structure Reference

## 1. Input Size (`N`) -> Allowable Complexity Ceiling (~1–2s Time Limit)
| Max Constraint `N` | Target Worst-Case Big-O | Typical Algorithm Families |
| --- | --- | --- |
| `N <= 10–11` | `O(N!)` | Permutations, small exact TSP backtracking |
| `N <= 20–22` | `O(2^N * N)` or `O(2^N)` | Bitmask DP, subset enumeration, meet-in-the-middle (`N <= 40` -> `O(2^(N/2))`) |
| `N <= 400–500` | `O(N^3)` | Floyd-Warshall, interval DP, Gaussian elimination |
| `N <= 3,000–5,000` | `O(N^2)` | 2D DP, simple all-pairs checks (watch constant factor in Python!) |
| `N <= 100,000` | `O(N sqrt(N))` or `O(N log^2 N)` | Mo's algorithm, sqrt decomposition, heavy-light decomposition |
| `N <= 200,000–500,000` | `O(N log N)` | Sorting, binary search on answer, Fenwick/Segment Tree, Dijkstra, DSU |
| `N <= 2e6–1e7` | `O(N)` | Two pointers, monotonic stack/deque, prefix sums, counting/radix sort |
| `N <= 1e18` | `O(log N)` or `O(1)` | Binary exponentiation, matrix exponentiation, math closed form, GCD |

## 2. Query Pattern -> Leanest Data Structure Selector
| Required Operations | Optimal Structure | Time per Op | Space | Avoid Using |
| --- | --- | --- | --- | --- |
| Static range sum (`Q` queries, `0` updates) | 1D/2D Prefix Sums | `O(1)` | `O(N)` | Segment Tree (unneeded overhead) |
| Static range min/max (`Q` queries, idempotent) | Sparse Table | `O(1)` query | `O(N log N)` | Segment Tree unless memory tight |
| Point update + range sum/XOR | Fenwick Tree (BIT) | `O(log N)` | `O(N)` | Heavy pointer-based tree |
| Range update + range aggregate | Lazy Segment Tree | `O(log N)` | `O(4N)` | Naive `O(N)` range loops |
| Sliding window min/max (fixed width `K`) | Monotonic Deque | `O(1)` amortized | `O(K)` | `O(N log K)` heap when linear suffices |
| Dynamic connectivity (offline/union-only) | Disjoint Set Union (Rank + Path Comp) | `O(alpha(N))` | `O(N)` | Repeated BFS/DFS per edge |
| K-th largest in live stream | Two Heaps / Order-Statistic BIT | `O(log N)` | `O(N)` | Re-sorting array on every insert |
| Prefix lookup / word dictionary | Compressed Trie / Hash of prefixes | `O(L)` | `O(sum L)` | Linear scan over all strings |

## 3. Language-Specific Hidden Asymptotic Traps
| Language | Hidden `O(N)` / Slow Trap | Safe `O(1)` / Fast Alternative |
| --- | --- | --- |
| **Python** | `list.pop(0)`, `x in list`, recursive depth `> 1000` | `collections.deque.popleft()`, `set`, explicit iterative stack |
| **JavaScript / Node** | `arr.shift()`, `s += c` in tight loops, float overflow `> 2^53` | Head-index ring queue, `parts.push()` + `.join('')`, `BigInt` |
| **C++** | `unordered_map` hash collision blowup, `endl` flushing stdout | Custom `splitmix64` hash or sorted `vector`, `'\n'` + `ios::sync_with_stdio(false)` |
| **Java** | Autoboxing `ArrayList<Integer>`, `Scanner` slow I/O, `Arrays.sort(int[])` worst-case quicksort | Primitive `int[]`, `BufferedReader` / fast byte reader, shuffle or merge sort |
| **Go** | `fmt.Scan` unbuffered I/O, slice append reallocations | `bufio.NewReader` / `bufio.NewWriter`, preallocated `make([]int, 0, n)` |

## 4. Mandatory 8-Point Pre-Submit Edge-Case Checklist
- [ ] `N = 0` or `N = 1` minimal input handled without out-of-bounds access.
- [ ] All values equal (`[5, 5, 5, 5]`) and strictly monotonic ascending/descending.
- [ ] Negative numbers, zeros, and negative modulo residues (`-3 % 5` -> positive `2`).
- [ ] Maximum value bounds tested for intermediate overflow (`max(N) * max(A_i)`).
- [ ] Disconnected graphs, self-loops, and parallel multi-edges handled explicitly.
- [ ] Multi-test case state cleared cleanly (`O(N)` reset, never `O(MAX_N)` memset per small test!).
- [ ] Binary search bounds checked for off-by-one infinite loops (`lo + (hi - lo) // 2` vs upper mid).
- [ ] Memory footprint calculated cleanly (`<= 70%` of limit).
