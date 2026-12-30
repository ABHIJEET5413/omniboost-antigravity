---
name: db-vector-hybrid-search
category: 06-databases-storage
tags: [pgvector, qdrant, hnsw, hybrid-search, rrf]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Architects and benchmarks vector and hybrid lexical-semantic retrieval engines
  across pgvector, Qdrant, and Milvus including HNSW/IVFFlat tuning, filtered
  ANN selectivity, and Reciprocal Rank Fusion. Use when architecting pgvector,
  Qdrant, or Milvus similarity collections, trading off HNSW (m,
  ef_construction, ef_search) against IVFFlat (lists, probes), balancing
  pre-filtering versus post-filtering under tenant metadata selectivity, fusing
  dense cosine scores with BM25 via Reciprocal Rank Fusion (RRF), or measuring
  recall@k latency budgets. Do not use when tuning lexical-only PostgreSQL
  tsvector or trigram queries without embeddings (use db-fulltext-search-tuning),
  designing relational B-Tree or JSONB schemas (use
  db-postgres-schema-indexing), profiling general SQL EXPLAIN (ANALYZE, BUFFERS)
  joins (use db-query-plan-optimization), modeling MongoDB or DynamoDB
  single-table partitions (use db-nosql-document-modeling), or optimizing LLM
  document chunking and prompt citations (use ai-rag-chunking-retrieval).
---

# Vector & Hybrid Retrieval Storage Engineering

Build predictable, high-recall vector and hybrid BM25+dense storage layers that survive multi-tenant metadata filters without silent recall collapse or runaway RAM bills.

## Pre-Flight Inspection Gate

Measure corpus dimensions, RAM budget, and filter selectivity before choosing an index type or vector engine:

1. **Quantify Corpus & Embedding Geometry**: Capture vector count `N`, embedding dimensionality `D` (e.g., 768, 1536, 3072), dtype (`float32`, `halfvec`/FP16, scalar `int8`, binary), and normalized distance metric (`cosine`, inner product `<#>`, or `L2`). Verify unit-norm normalization before using inner-product distance (`vector_ip_ops`).
2. **Compute Raw vs. HNSW RAM Footprint**: Estimate raw vector size (`N * D * bytes_per_dim`) plus HNSW graph overhead (`~1.5x`–`2.2x` raw bytes depending on `m`). Verify the active graph fits inside physical RAM (or plan `halfvec` / scalar quantization / on-disk mmap).
3. **Profile Metadata Filter Selectivity**: Measure the fraction of vectors matching typical tenant/ACL filters (`selectivity = matching_rows / N`). Filtering `< 1%` of a collection breaks naive post-filtered ANN graphs unless iterative scans, partitioned indexes, or filter-aware HNSW traversal are enabled.
4. **Establish Ground-Truth Recall Set**: Sample `>= 200` representative queries (covering both dense semantic and exact-identifier/acronym queries) and compute exact brute-force top-`k` IDs (`enable_indexscan = off` or flat scan) to benchmark `recall@k` objectively.

## Deterministic Execution Protocol

1. **Select the Right Vector Index & Quantization Tier**:
   - **HNSW** (default for dynamic corpora & low-latency SLAs): Tune `m = 16`–`32` (graph edges/node), `ef_construction = 128`–`256` (build quality), and query-time `ef_search = 64`–`200` (`ef_search >= 2 * k`). Supports streaming inserts without periodic full rebuilds.
   - **IVFFlat** (memory-constrained or static batch corpora): Build *after* bulk data load; set `lists = round(sqrt(N))` (or `N / 1000` for `N > 1M`) and query `probes = max(10, round(sqrt(lists)))`. Rebuild whenever corpus size or distribution shifts > 2x.
   - **Compression**: Store `halfvec` (FP16, 2x smaller, < 0.3% recall loss) or int8 scalar quantization (4x smaller) with oversampling (`3x`–`4x` candidates) + exact FP32 rescoring when corpus RAM exceeds node memory.
2. **Solve Filtered ANN Selectivity (Pre-Filter vs. Post-Filter vs. Iterative)**:
   - **High selectivity (`< 1%` rows match `tenant_id = $1`)**: Partition by `tenant_id` (PostgreSQL declarative/hash partitioning or Qdrant payload index with `is_tenant: true` co-located HNSW subgraphs) or fall back to exact flat scan when tenant cardinality is `< 5,000` vectors.
   - **Moderate selectivity (`1%`–`20%`)**: Enable `pgvector >= 0.8.0` iterative index scans (`SET LOCAL hnsw.iterative_scan = relaxed_order;`) or Qdrant/Milvus filter-aware HNSW traversal so queries never return fewer than `k` results due to post-filter starvation.
   - **Loose selectivity (`> 20%`)**: Standard filter-aware HNSW or oversampled post-filter (`limit = 3 * k`) suffices.
3. **Implement Hybrid Retrieval via Reciprocal Rank Fusion (RRF)**:
   - Run lexical BM25 / `ts_rank_cd` (capturing exact SKUs, error codes, proper nouns) and dense ANN similarity in parallel, fetching `candidate_k = max(50, 5 * final_k)` from each branch under identical tenant/ACL filters.
   - Fuse using scale-invariant RRF rather than brittle raw score addition:
     `rrf_score(d) = w_dense / (k_rrf + rank_dense(d)) + w_lex / (k_rrf + rank_lex(d))` with `k_rrf = 60` default.
   - Apply optional cross-encoder reranking solely to the top `20`–`50` fused candidates to keep p95 latency bounded.
4. **Benchmark `recall@k` vs. p95 Latency Across Parameter Sweeps**:
   - Sweep `ef_search` (e.g., `40`, `80`, `120`, `200`) under realistic tenant filters and concurrent load; select the lowest `ef_search` achieving target `recall@10` within the p95 latency budget.
5. **Enforce Index Maintenance & Build Isolation**:
   - Size `maintenance_work_mem` above the HNSW graph size during `CREATE INDEX CONCURRENTLY` in pgvector so graph construction stays in memory rather than degrading into multi-hour disk thrashing.

## Quantitative & Structural Guardrails

- **Recall Quality Floor**: Production ANN retrieval must achieve `recall@10 >= 0.92` (and `>= 0.95` for compliance/medical/financial search) measured against exact brute-force ground truth under representative metadata filters.
- **Query Latency Budget**: Keep storage-layer hybrid retrieval (dense ANN + lexical + RRF, excluding external reranker HTTP hops) at `p95 <= 60 ms` for `N <= 10M` vectors.
- **Filter-Starvation Zero-Tolerance**: Filtered top-`k` queries must return full `k` results whenever `>= k` matching documents exist in the tenant slice (verified via `hnsw.iterative_scan` in pgvector 0.8+ or Qdrant `is_tenant: true` payload indexes).
- **Candidate Over-Fetch Ratio**: Each hybrid branch must retrieve `candidate_k >= max(50, 4 * final_k)` before RRF merging so high-rank hits from one modality are not truncated prior to fusion.
- **HNSW Memory Sizing**: Keep active HNSW index size `<= 70%` of dedicated vector-node RAM (use `halfvec` or scalar quantization + rescore before swapping to SSD).

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Creating an IVFFlat index on an empty table before loading data (k-means centroids train on zero rows, collapsing recall to near-zero).
- **Strictly Forbidden**: Adding raw cosine similarity (`0.0`–`1.0`) directly to unbounded BM25 scores (`0.0`–`45.0`) without rank-based RRF or calibrated min-max normalization—BM25 silently drowns out semantic matches.
- **Strictly Forbidden**: Running naive `ORDER BY embedding <=> $1 LIMIT 10` with a restrictive `WHERE tenant_id = $2` (0.2% selectivity) on pgvector without `hnsw.iterative_scan` or tenant partitioning, returning 0–2 rows instead of 10.
- **Strictly Forbidden**: Deploying HNSW parameters blindly without running a `>= 200`-query brute-force `recall@k` benchmark against real filtered workloads.
- **Strictly Forbidden**: Storing unnormalized embeddings in an inner-product (`vector_ip_ops` / `Dot`) index, causing long-norm vectors to hijack top results regardless of semantic angle.

## Progressive References & Worked Example

- HNSW vs. IVFFlat math, quantization RAM calculator, filtered ANN strategy matrix, and RRF calibration formulas: [references/ann-hnsw-rrf-tuning-guide.md](references/ann-hnsw-rrf-tuning-guide.md)
- Complete pgvector 0.8 (`halfvec` HNSW + iterative scan + `tsvector` RRF) and Qdrant tenant-aware hybrid config with Python `recall@10` benchmark script and recorded results: [examples/pgvector-qdrant-hybrid-benchmark.md](examples/pgvector-qdrant-hybrid-benchmark.md)
