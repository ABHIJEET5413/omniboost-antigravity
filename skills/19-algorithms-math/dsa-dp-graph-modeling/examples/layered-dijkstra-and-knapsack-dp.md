# Worked Example: Layered State-Space Dijkstra With Up to `K` Free-Pass Coupons

## Input Request
> "Given a directed weighted graph (`1 <= V <= 50,000`, `1 <= E <= 150,000`, non-negative edge costs `0 <= w <= 10^9`), find the minimum cost from node `0` to node `V-1` if you may halve the cost (`floor(w / 2)`) of at most `K` edges (`0 <= K <= 10`) along the path. Prove preconditions and implement cleanly in Python."

## Frontier-Grade Output

### 1. Graph & State-Space Modeling Analysis
- **Precondition Verification**: All edge weights satisfy `w >= 0` and halved weights `w // 2 >= 0` -> **Non-negative weights guaranteed** -> **Dijkstra is exact and optimal**.
- **Why Greedy "Halve the K Largest Edges on the Shortest Path" Fails**: Counterexample: Path A has edges `[10, 10]` (cost 20, with `K=1` -> `15`); Path B has edges `[1, 22]` (cost 23, with `K=1` -> `12` — strictly better even though Path B wasn't the original unweighted shortest path!).
- **Layered State Representation**: Flatten `(node u, coupons_used c)` into integer ID `state = u * (K + 1) + c`.
  - Total states `V' = V * (K + 1) <= 550,000`.
  - Total transitions `E' <= 2 * E * (K + 1) <= 3.3e6` (`use coupon` vs `pay full`).
  - Time: `O((V' + E') log V')`, Space: `O(V')` flat `array`/`list` with safe sentinel `INF = 10**18`.

### 2. Verified Implementation (`layered_coupon_dijkstra.py`)
```python
import heapq
from typing import List, Tuple

INF = 10**18

def min_cost_with_coupons(
    num_nodes: int,
    edges: List[Tuple[int, int, int]],
    max_coupons: int,
) -> int:
    """Returns minimum cost from 0 to num_nodes - 1 using <= max_coupons half-price edges, or -1 if unreachable."""
    if num_nodes <= 1:
        return 0

    adj: List[List[Tuple[int, int]]] = [[] for _ in range(num_nodes)]
    for u, v, w in edges:
        if w < 0:
            raise ValueError(f"Negative edge weight {w} violates Dijkstra precondition")
        adj[u].append((v, w))

    stride = max_coupons + 1
    dist = [INF] * (num_nodes * stride)
    dist[0] = 0
    heap: List[Tuple[int, int]] = [(0, 0)]  # (distance, encoded_state)

    while heap:
        cur_d, state = heapq.heappop(heap)
        if cur_d != dist[state]:
            continue  # Mandatory stale-entry discard guard

        u, used = divmod(state, stride)
        if u == num_nodes - 1:
            return cur_d  # First pop of target node across any coupon layer is globally optimal

        for v, w in adj[u]:
            # Transition 1: Pay full edge weight (same coupon layer)
            next_state = v * stride + used
            cand = cur_d + w
            if cand < dist[next_state]:
                dist[next_state] = cand
                heapq.heappush(heap, (cand, next_state))

            # Transition 2: Spend 1 coupon (next coupon layer)
            if used < max_coupons:
                coupon_state = next_state + 1
                cand_half = cur_d + (w // 2)
                if cand_half < dist[coupon_state]:
                    dist[coupon_state] = cand_half
                    heapq.heappush(heap, (cand_half, coupon_state))

    return -1
```

### 3. Invariant & Edge-Case Verification
- **Early Exit Proof**: Because all edge weights (full and halved) are `>= 0`, the min-heap pops states in non-decreasing distance order; therefore, the first popped state with `u == num_nodes - 1` (regardless of `used <= max_coupons`) is guaranteed optimal.
- **Boundary Checks**:
  - `num_nodes == 1`: returns `0` immediately.
  - `max_coupons == 0`: `stride = 1`, degrades cleanly to standard Dijkstra.
  - Unreachable destination: exhausts heap cleanly and returns `-1` (never returns `INF`).
  - `w = 0` self-loop or parallel edge: handled safely without infinite loops because strict `<` relaxation prevents equal-cost re-pushes.
