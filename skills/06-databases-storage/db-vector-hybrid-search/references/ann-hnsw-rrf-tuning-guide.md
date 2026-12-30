# Vector Index Sizing, Filtered ANN Selectivity & RRF Tuning Reference

## 1. HNSW vs. IVFFlat vs. Flat Exact Comparison Matrix

| Dimension | Flat Exact Scan | IVFFlat (`lists`, `probes`) | HNSW (`m`, `ef_construction`, `ef_search`) |
| --- | --- | --- | --- |
| Corpus Sweet Spot | `< 10,000` vectors (or small tenant slice) | `100K`–`5M` static/batch corpora on tight RAM | `50K`–`50M+` dynamic corpora with low-latency SLA |
| Build Speed | None (0 ms) | Fast (minutes) | Slow (5x–15x slower than IVFFlat; RAM-bound) |
| RAM Overhead | `1.0x` raw vectors | `~1.05x` raw vectors | `~1.6x`–`2.2x` raw vectors (`m=16..32`) |
| Incremental Inserts | O(1) | Degrades centroids if corpus drifts > 2x | O(log N) native streaming insert support |
| Typical Recall@10 | `1.000` (exact) | `0.85`–`0.95` (requires tuning `probes`) | `0.94`–`0.99` (tunable per-query `ef_search`) |
| Critical Pitfall | O(N) latency explosion above 20K rows | Empty-table build produces broken centroids | `maintenance_work_mem` too small causes 10x slower builds |

## 2. Memory & Quantization Footprint Calculator (`N = 5,000,000`, `D = 1536`)

| Precision / Quantization | Bytes / Vector | Raw Vector Size | Est. HNSW Graph RAM (`m=16`) | Recall@10 Impact (with 3x rescore) |
| --- | --- | --- | --- | --- |
| `float32` (`vector(1536)`) | `6,144 B` | `28.6 GB` | `~48 GB` | Baseline (`0.972`) |
| `float16` (`halfvec(1536)`) | `3,072 B` | `14.3 GB` | `~25 GB` | `-0.002` (`0.970`) |
| Scalar `int8` (Qdrant SQ / Milvus `HNSW_SQ8`) | `1,536 B` | `7.2 GB` | `~13 GB` | `-0.008` (`0.964` with FP32 rescore) |
| Binary `1-bit` (`bit(1536)` Hamming) | `192 B` | `0.9 GB` | `~2.4 GB` | `-0.04` to `-0.09` (requires `8x`–`16x` oversample + FP16 rescore) |

## 3. Metadata Filtering Strategy by Selectivity Band

| Filter Selectivity (`matching / N`) | Failure Mode of Naive Post-Filter | Production Architecture |
| --- | --- | --- |
| **Ultra-low (`< 0.5%`, e.g., single small SaaS tenant)** | Post-filtering `ef_search=100` returns `0`–`2` rows instead of `10` | **pgvector**: Partition by `tenant_id` (or flat exact scan when tenant `< 5K` rows) + `hnsw.iterative_scan = relaxed_order`. **Qdrant**: Payload index `tenant_id` with `is_tenant: true` + `payload_m: 16`, `m: 0` global disables cross-tenant graph pollution. |
| **Low-to-Medium (`0.5%`–`15%`, e.g., `category` + `date` range)** | HNSW graph disconnects across filtered holes, dropping recall below `0.70` | **pgvector >= 0.8.0**: `SET LOCAL hnsw.iterative_scan = strict_order` (or `relaxed_order`), `hnsw.max_scan_tuples = 20000`. **Qdrant/Milvus**: Indexed keyword/range payload filters inside ACORN/filter-aware HNSW traversal. |
| **Broad (`> 20%`, e.g., `locale = 'en'`)** | Minimal starvation | Standard filtered HNSW with `ef_search >= max(64, 4 * k)`. |

## 4. Reciprocal Rank Fusion (RRF) Mathematical Specification

Given a document `d` appearing at 1-based rank `r_dense(d)` in the dense vector candidate list (size `K_c`) and `r_lex(d)` in the BM25 / lexical list (size `K_c`):

```text
RRF(d) = (w_dense / (k_rrf + r_dense(d))) + (w_lex / (k_rrf + r_lex(d)))
```

- **Standard constant**: `k_rrf = 60` dampens single-modality top-1 outliers while rewarding documents ranked well by both systems.
- **Weighting guidance**: Start symmetric (`w_dense = 1.0`, `w_lex = 1.0`). Shift to `w_dense = 1.2, w_lex = 0.8` for conceptual/multilingual Q&A; shift to `w_dense = 0.8, w_lex = 1.4` for legal clauses, part numbers, or log/error-code search.
- **Missing-branch handling**: If `d` appears in only one list of size `K_c`, contribute `0` from the absent modality (equivalent to `FULL OUTER JOIN` with `COALESCE(..., 0.0)`).

## 5. Exact Recall@k Evaluation Formula

For each benchmark query `q` in evaluation set `Q` (`|Q| >= 200`), let `G_k(q)` be the exact top-`k` document IDs returned by a brute-force scan under the exact same metadata filter, and `A_k(q)` be the top-`k` IDs returned by the ANN index:

```text
Recall@k(q) = |A_k(q) ∩ G_k(q)| / min(k, |G_k(q)|)
MeanRecall@k = (1 / |Q|) * sum_{q in Q} Recall@k(q)
```

Track both **Mean Recall@10** and **p5 Recall@10** (worst 5% of queries)—a healthy mean (`0.95`) can hide catastrophic `0.20` recall on small tenants if filter-starvation occurs.
