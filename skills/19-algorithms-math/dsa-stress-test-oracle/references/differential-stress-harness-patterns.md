# Differential Stress Testing & Adversarial Generator Reference

## 1. Why Small-Domain Fuzzing Catches 10x More Bugs
| Generator Parameter | Weak Default (Avoid) | High-Signal Adversarial Range (Required) |
| --- | --- | --- |
| Array length `N` | Fixed `N = 100` | Random `N in [0, 10]` (plus dedicated `N = 1, 2`) |
| Element values `A[i]` | `1..1,000,000,000` | Tight `[-3, 3]` or `[0, 4]` (maximizes ties, zeros, duplicates) |
| String alphabet | All 26 lowercase letters | Binary alphabet `{'a', 'b'}` (forces max overlaps & palindromes) |
| Tree topology | Random Prufer / parent `rand(0, i-1)` | Mix of **Path/Line**, **Star**, **Caterpillar**, **Binary**, and **Random** |
| Graph density | Sparse uniform random | Mix of **Empty (`E=0`)**, **Disconnected**, **Cycle**, **Complete**, **Multi-edge** |
| Boundary values | Mid-range numbers | Dedicated extreme suite: `MIN_INT`, `MAX_INT`, `0`, `1`, `MAX_N` |

## 2. Three-Component Differential Architecture
1. **`oracle_brute(case)`**: Uses brute-force bitmask enumeration (`2^N`), full permutation search (`N!`), or textbook `O(N^3)` loops. Zero clever optimizations, zero shared helpers with `fast`.
2. **`validate_answer(case, ans)`** *(for multi-answer tasks)*: Verifies structural legality (indices in range, constraints satisfied, no duplicates) AND checks objective equality `eval_score(case, fast_ans) == eval_score(case, brute_ans)`.
3. **`shrink_counterexample(case)`**: Once `fast(case) != oracle(case)` triggers, iteratively attempts:
   - Drop one element/edge at a time while mismatch persists.
   - Halve positive coordinates / move values toward `0` while mismatch persists.
   - Stops at a minimal `N = 3–5` human-readable reproducer that reveals the bug in 10 seconds.

## 3. Specialized Adversarial Structural Generators
- **Path / Chain Tree (`N` nodes)**: Connect `i -> i+1`, then randomly permute vertex labels `0..N-1` (catches recursion stack overflow & worst-case centroid/LCA bugs).
- **Star Tree**: Connect `center -> all other nodes` (catches `O(deg^2)` adjacency loops).
- **Anti-Quicksort / Anti-Hash Inputs**: Sorted, reverse-sorted, organ-pipe `[1,2,3,4,3,2,1]`, and multiples of common hash table prime capacities.
- **Weighted Negative / Zero-Cycle Graphs**: Mix `w in {-2, -1, 0, 1, 2}` to verify Bellman-Ford/Johnson behavior and catch zero-weight infinite relaxations.

## 4. Two-Phase Execution Budget
| Phase | Target `N` | Iterations | Oracle Active? | Defect Classes Caught |
| --- | --- | --- | --- | --- |
| **Phase A: Correctness Fuzz** | `0..10` | `10,000–50,000` | Yes (exact brute force) | Logic flaws, greedy counterexamples, off-by-one, tie-breaks |
| **Phase B: Scale & Stack Stress** | `MAX_N` (`2e5`) | `5–10` worst-case shapes | No (runs checker + timer) | TLE (`O(N^2)` leaks), MLE, recursion stack overflow, `int64` overflow |

## 5. Harness Verification Checklist
- [ ] PRNG seed is deterministic and printed in the failure banner (`--seed <int>` reproduces identically).
- [ ] Zero shared implementation modules between `fast` and `oracle_brute`.
- [ ] Multi-answer problems compare **validity + objective score**, never raw sequence equality.
- [ ] Harness exits with code `1` on first mismatch and `0` only after both Correctness Fuzz and Scale Stress pass.
