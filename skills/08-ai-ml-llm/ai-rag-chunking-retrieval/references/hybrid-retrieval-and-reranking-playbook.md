# Hybrid Retrieval, Structure-Aware Chunking & Reranking Playbook

## 1. Corpus-to-Chunking Strategy Decision Matrix

| Source Document Type | Recommended Splitter | Target Token Size | Overlap | Mandatory Context Header Fields |
| --- | --- | --- | --- | --- |
| Technical Docs / Markdown | Heading-tree (`H1 > H2 > H3`) + code-fence guard | `300–450` | `40` tokens (prose only) | `doc_title`, `heading_path`, `version`, `source_uri` |
| Financial / Legal PDFs | Layout-aware parser + Parent-Child hierarchy | Child `200`, Parent `900` | `30` tokens (child) | `doc_name`, `section_clause`, `page_num`, `effective_date` |
| Tabular Reports / CSV / HTML Tables | Row-group splitter repeating table header row | `<= 400` per table slice | `0` (repeat header instead) | `table_caption`, `column_schema`, `period` |
| Source Code Repositories | AST tree-sitter (`class` / `function` nodes) | `200–500` | `0` (include imports/signature) | `repo`, `file_path`, `symbol_name`, `commit_sha` |
| Support Tickets / Runbooks | Thread-atomic or symptom+resolution pair | `250–512` | `0` | `product_area`, `severity`, `resolution_status`, `updated_at` |

## 2. Retrieval Architecture Pipeline & Latency Budget

| Stage | Operation | Candidate Count | Typical p95 Latency | Failure Guard |
| --- | --- | --- | --- | --- |
| 1. Query Normalization | Trim, language detect, metadata filter extraction | 1 query | `<= 5 ms` | Deterministic regex/parser; reject missing `tenant_id` |
| 2. Dense Retrieval | Pre-filtered HNSW / IVF-PQ cosine search | Top `40` | `25–80 ms` | Enforce exact `ef_search >= 64`; validate embedding dim match |
| 3. Lexical Retrieval | Pre-filtered BM25 (`k1=1.2`, `b=0.75`) | Top `40` | `15–50 ms` | Preserve exact identifiers (`ERR_4092`, `v2.4.1`) in analyzer |
| 4. Rank Fusion | Reciprocal Rank Fusion ($k_{\text{rrf}} = 60$) | Merged `<= 60` -> Top `25` | `<= 2 ms` | Deduplicate by `chunk_id` and near-duplicate `simhash` |
| 5. Cross-Encoder Rerank | Pairwise `(query, chunk)` logit scoring | Top `25` -> Top `6` | `90–260 ms` | Sigmoid-calibrated cutoff `score >= tau` (e.g., `0.35`) |
| 6. Abstention Gate | Check `len(surviving_chunks) == 0` | `0` or `1..6` | `<= 1 ms` | Emit structured `NO_GROUNDED_EVIDENCE` without LLM call |

## 3. Reciprocal Rank Fusion (RRF) vs. Linear Score Blending

Always prefer **RRF** over raw score linear combinations unless both engines output identically calibrated probabilities:
- Cosine similarities live in `[-1, 1]` (often clustered in `[0.72, 0.89]`), while BM25 scores are unbounded `[0, +inf)` and shift drastically by query length.
- RRF operates purely on 1-indexed ranks:
  $$\text{RRF}(d) = \frac{w_{\text{dense}}}{60 + r_{\text{dense}}(d)} + \frac{w_{\text{bm25}}}{60 + r_{\text{bm25}}(d)}$$
- Default weights: $w_{\text{dense}} = 1.0, w_{\text{bm25}} = 1.0$. Shift to $w_{\text{bm25}} = 1.3$ for SKU/error-code/legal corpora; shift to $w_{\text{dense}} = 1.3$ for multilingual or colloquial FAQ queries.

## 4. Calibrating the Cross-Encoder Abstention Threshold (`tau`)

1. Collect `>= 100` positive `(query, relevant_chunk)` pairs and `>= 40` out-of-domain / unanswerable queries.
2. Record the max reranker score $s_{\max}(q)$ per query across both sets.
3. Sweep candidate thresholds $\tau \in [0.10, 0.90]$ in `0.02` increments and choose $\tau^*$ maximizing F1 between answerable recall (`>= 95%`) and negative abstention precision (`>= 90%`).
4. Re-calibrate $\tau^*$ whenever swapping embedding models, chunking granularity, or reranker checkpoints—raw logits are NOT portable across reranker versions!

## 5. Decoupled RAG Evaluation Metrics Formula Sheet

| Layer | Metric | Formula / Operational Definition | Target Floor |
| --- | --- | --- | --- |
| Retrieval | `Recall@k` | Fraction of queries with `>= 1` gold chunk in top `k` | `>= 0.85` at `k=10` |
| Retrieval | `MRR@k` | $\frac{1}{|Q|} \sum_{q \in Q} \frac{1}{\text{rank}_q}$ (0 if missing in top `k`) | `>= 0.70` at `k=10` |
| Retrieval | `nDCG@k` | Graded relevance gain normalized by ideal ranking | `>= 0.75` at `k=10` |
| Grounding | Citation Validity | Fraction of `[Cn]` tags pointing to actual delivered chunks | `1.00` (exact) |
| Grounding | Claim Faithfulness | Fraction of atomic answer claims entailed by cited chunks | `>= 0.95` |
| Safety | Negative Abstention | Fraction of unanswerable queries returning abstention | `>= 0.90` |

## 6. Incremental Indexing & Tombstone Hygiene

- Derive deterministic IDs: `chunk_id = sha256(f"{tenant_id}:{doc_id}:{section_path}:{chunk_index}")[:24]`.
- Track `doc_revision` and `content_sha256` per chunk; on document update, upsert changed chunks first, then delete stale chunks where `doc_id == target` and `doc_revision < current_revision` inside a single idempotent sync batch so searches never return stale policy clauses alongside new ones.
