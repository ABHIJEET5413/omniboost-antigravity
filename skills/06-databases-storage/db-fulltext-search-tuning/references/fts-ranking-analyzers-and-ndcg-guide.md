# Full-Text Search Analyzers, Ranking & NDCG Evaluation Reference

Technical guide for selecting search engines, configuring PostgreSQL `tsvector`/`pg_trgm` weights and normalization flags, tuning OpenSearch/Meilisearch analyzers and BM25, synchronizing indexes without drift, and computing offline relevance metrics.

## 1. Search Engine Selection Matrix

| Dimension | PostgreSQL `tsvector` + `pg_trgm` | Meilisearch | OpenSearch / Elasticsearch |
| --- | --- | --- | --- |
| Sweet-spot corpus size | `< 5M–10M` docs | `< 30M–50M` docs | `10M` to `10B+` docs (sharded) |
| Consistency with OLTP DB | **Strong ACID** (same transaction) | Eventual (outbox/CDC) | Eventual (outbox/CDC, ~1s refresh) |
| Typo tolerance & prefix search | Manual (`pg_trgm` `word_similarity` + fallback) | **Built-in** (default 1–2 edit typo ladder) | Configurable (`fuzziness: AUTO`, `search_as_you_type`) |
| Ranking algorithm | `ts_rank` / `ts_rank_cd` (cover density, no corpus IDF!) | Deterministic tie-breaking bucket rules (`words`, `typo`, `proximity`, `attribute`, `exactness`) | **BM25** (TF-IDF with saturation `k1` & length norm `b`) + LTR / script score |
| Multi-facet aggregations | Costly on high-cardinality filters | Fast precomputed facets | **Best-in-class** nested/range/histogram aggregations |
| Operational overhead | Zero extra infra | Single lightweight binary | Dedicated JVM cluster, shard/ILM ops |

## 2. PostgreSQL `tsvector` Weighting & `ts_rank_cd` Normalization Flags

PostgreSQL stores weights `A`, `B`, `C`, `D` per lexeme (default weights array `{0.1, 0.2, 0.4, 1.0}` for `{D, C, B, A}`).

- Prefer `ts_rank_cd(weights, vector, query, normalization)` over `ts_rank` when phrase proximity matters (cover density rewards matching terms occurring close together).
- Bitmask `normalization` parameter (combine with bitwise OR `|`):

| Bit Value | Effect | When to Enable |
| --- | --- | --- |
| `0` | Ignores document length | Short uniform titles only |
| `1` | Divides rank by `1 + log(doc_length)` | **Recommended baseline** for mixed-length articles/products |
| `2` | Divides rank by `doc_length` | Strongly penalizes verbose descriptions stuffed with keywords |
| `4` | Divides rank by mean harmonic distance between extents | Multi-word phrase precision |
| `16` | Divides rank by `1 + log(unique_words)` | Controls vocabulary-spam documents |
| `32` | Divides rank by `rank + 1` (maps score into `[0, 1)`) | **Mandatory** before blending `ts_rank_cd` linearly with `pg_trgm` `word_similarity()`! |

**Important PostgreSQL Limitation**: `ts_rank_cd` does not compute corpus-wide IDF (rare words like `"thermocouple"` get the same base weight as common domain words like `"pro"`). Mitigate by placing rare high-signal nouns in weight `A`/`B`, maintaining a domain stopword list, or migrating to OpenSearch BM25 once IDF sensitivity drives relevance gaps.

## 3. Analyzer, Stemming & Synonym Configuration Rules

1. **Preserve Exact Identifiers (`simple` / `.keyword`)**: Never pass SKUs (`"RTX-4090-TI"`), error codes (`"ERR_504"`), or brand names solely through an English snowball stemmer—index them with `simple` (PG) or a `.keyword` + lowercase normalizer subfield (OpenSearch) at highest boost (`A` / `^4`).
2. **Synonym Graph Placement**:
   - **Query-time `synonym_graph`** (preferred in OpenSearch): Handles multi-word synonyms (`"nvme ssd" => "solid state drive"`) without corrupting phrase positions and allows updating synonym files via `_reload_search_analyzers` without full reindexing.
   - **Index-time canonical folding**: Safe only for 1-to-1 equivalences (`"colour" => "color"`, `"wifi" => "wi-fi"`).
3. **Trigram Guardrails (`pg_trgm`)**:
   - Use `word_similarity(query, title)` with operator `<%` (bound by `pg_trgm.word_similarity_threshold`, default `0.6`, tune `0.45–0.55` for short queries) rather than full-string `similarity()` (`%`) which penalizes short queries against long titles.
   - Restrict `gin_trgm_ops` to concise columns (`title`, `brand`, `sku`, `< 200` chars); avoid trigram-indexing 20 KB article bodies.

## 4. Zero-Downtime External Index Sync & Alias Cutover

- **Outbox Schema**: `search_outbox (seq BIGSERIAL PRIMARY KEY, entity_id UUID, action TEXT, payload JSONB, created_at TIMESTAMPTZ)`. Worker batches `500` events -> OpenSearch `_bulk` with `version = seq` and `version_type = external` (stale replays return `409` and are safely skipped).
- **Mapping Migrations**: Create `products_v5` -> enable dual-write (or replay outbox from snapshot watermark) -> backfill via parallel scroll/keyset scan -> validate doc count parity & `NDCG@10` -> execute atomic `_aliases` swap (`remove: products_v4`, `add: products_v5` under `products_live`).

## 5. Offline Relevance Metrics (`NDCG@10`, `MRR`, Zero-Result Rate)

For query $q$ returning ranked documents $d_1, \dots, d_k$ with human relevance grades $rel_i \in \{0, 1, 2, 3\}$:

$$\text{DCG@k}(q) = \sum_{i=1}^{k} \frac{2^{rel_i} - 1}{\log_2(i + 1)}, \qquad \text{NDCG@k}(q) = \frac{\text{DCG@k}(q)}{\text{IDCG@k}(q)}$$

- **`NDCG@10`**: Primary graded ranking metric (rewards putting grade-3 exact matches at positions 1–3 over grade-1 partials).
- **`MRR@10`**: Mean Reciprocal Rank of the first relevant result (`rel >= 2`)—critical for navigational/SKU lookup queries.
- **Zero-Result Rate (ZRR)**: Percentage of queries returning `0` results (target `< 3%` on e-commerce/docs catalogs after synonym + trigram fallback).
- **CI Gate Policy**: Fail build if macro-averaged `NDCG@10` drops by `> 0.005`, `MRR@10` drops by `> 0.01`, or `p95` latency exceeds budget (`<= 50 ms` PG / `<= 30 ms` OpenSearch).
