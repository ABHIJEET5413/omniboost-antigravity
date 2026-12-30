---
name: db-fulltext-search-tuning
category: 06-databases-storage
tags: [fulltext-search, tsvector, pg-trgm, opensearch, bm25-ndcg]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Engineers high-relevance lexical and typo-tolerant full-text search across PostgreSQL
  tsvector/pg_trgm, OpenSearch/Elasticsearch, and Meilisearch with weighted field ranking,
  stemming and synonym analyzers, CDC/outbox index synchronization, and offline NDCG@10
  relevance evaluation.
  Use when building PostgreSQL tsvector/tsquery or pg_trgm search indexes, tuning
  setweight/ts_rank_cd or BM25 scoring, configuring custom stemmers, ASCII folding, and
  synonym dictionaries, designing trigram typo tolerance, syncing search indexes via
  outbox/CDC pipelines, or benchmarking search relevance with NDCG@10 and MRR.
  Do not use when building pgvector/HNSW dense embedding or vector-hybrid ANN search
  (use db-vector-hybrid-search), designing general OLTP B-tree schemas
  (use db-postgres-schema-indexing), profiling general SQL EXPLAIN plans
  (use db-query-plan-optimization), modeling MongoDB or DynamoDB documents
  (use db-nosql-document-modeling), eliminating ORM N+1 queries
  (use db-orm-hygiene-n-plus-one), or chunking documents for LLM RAG pipelines
  (use ai-rag-chunking-retrieval).
---

# Full-Text Search Engineering & Relevance Tuning

Deliver sub-50ms lexical and typo-tolerant search backed by deterministic analyzers, weighted field rankings, drift-free index synchronization, and quantitative `NDCG@10` relevance regression gates instead of gut-feel weight tweaks.

## Pre-Flight Inspection Gate

Before creating text-search indexes, analyzers, or ranking formulas:

1. **Profile Corpus Scale & Query Telemetry**: Measure total searchable documents, average document bytes, dominant language(s), exact-identifier lookup rate (SKUs, error codes, UUIDs), and observed typo / zero-result rate in query logs.
2. **Choose Engine Tier Deliberately**:
   - **PostgreSQL `tsvector` + `pg_trgm`**: Ideal up to `~10M` documents when transactional consistency, zero extra infrastructure, and simple faceting suffice.
   - **Meilisearch**: Ideal for sub-20ms instant prefix/typo-tolerant SaaS search (`< 50M` docs) with minimal tuning overhead.
   - **OpenSearch / Elasticsearch**: Required for multi-language custom analyzer graphs, complex nested facets/aggregations, high-QPS sharded corpora, or custom BM25 (`k1`/`b`) + function-score tuning.
3. **Audit Golden Relevance Dataset**: Confirm (or bootstrap) a version-controlled JSONL golden judgment set of `>= 50` representative queries (head, torso, tail, typo, SKU, synonym) with graded relevance labels (`0–3`) before modifying weights or analyzers.

## Deterministic Execution Protocol

Execute these six search-engineering stages (consult [references/fts-ranking-analyzers-and-ndcg-guide.md](references/fts-ranking-analyzers-and-ndcg-guide.md)):

1. **Materialize Weighted `tsvector` Columns & Multi-Field Analyzers**:
   - In PostgreSQL, persist a precomputed `GENERATED ALWAYS AS (...) STORED` `tsvector` column indexed with `GIN` (`CREATE INDEX CONCURRENTLY ... USING GIN (search_tsv)`) so read queries never recompute `to_tsvector()` per row.
   - Assign explicit field tiers via `setweight`: `A` (`1.0`) for exact title/SKU, `B` (`0.4`) for brand/category/tags, `C` (`0.2`) for summary/highlights, `D` (`0.1`) for long body text. Use `simple` dictionary for SKU/model-number tokens so stemming never strips alphanumeric codes.
   - In OpenSearch/Elasticsearch, configure `asciifolding` + language stemmer + `keyword` subfield (`.exact`) for SKU/brand boosts, and tune BM25 `k1` (`0.6–1.5`, lower when repeated words shouldn't dominate) and `b` (`0.3–0.75`, lower for short-title catalogs).
2. **Parse Untrusted User Queries Safely**:
   - Always use `websearch_to_tsquery` (PostgreSQL 11+) or structured `simple_query_string` / `multi_match` (OpenSearch) — never feed raw user input into `to_tsquery()` or Lucene `query_string` (syntax errors and wildcard DoS).
3. **Configure Stemming, Unaccenting & Synonym Dictionaries Without Phrase Corruption**:
   - Apply `unaccent` + lowercase folding at **both** index and query time (using an immutable PostgreSQL custom text-search configuration so `GENERATED` columns stay deterministic).
   - Apply multi-word synonyms (`"usb c" => "usbc, usb-c"`) via query-time `synonym_graph` in OpenSearch or canonical token normalization in PostgreSQL to avoid offset/position mismatch and zero-downtime dictionary reloads without full reindexing.
4. **Layer Bounded Trigram Typo Tolerance (`pg_trgm` / Fuzziness)**:
   - Combine lexical `tsvector` matching with a `pg_trgm` GIN index (`gin_trgm_ops`) on short high-signal fields (`title`, `brand`) using `word_similarity` (`<%`) or fallback-on-low-recall (`< 5` exact lexical hits) so typo tolerance never degrades exact-match precision or p99 latency.
   - On OpenSearch/Meilisearch, require `prefix_length >= 1` (`2` for high-QPS prefixes) and disallow fuzziness on short tokens (`length <= 3`) to prevent combinatorial term-expansion latency spikes.
5. **Sync External Search Indexes Reliably via Transactional Outbox / CDC**:
   - Write index mutations (`doc_id`, `op`, `version_seq`) into a `search_outbox` table inside the same ACID transaction as the primary DB write; stream outbox batches into OpenSearch/Meilisearch with monotonic version guards (`version_type=external`) so out-of-order deliveries never overwrite fresher documents.
   - Support zero-downtime reindexing via versioned index names (`catalog_v4`) + atomic alias swap (`catalog_live`).
6. **Gate Every Ranking or Analyzer Change on Quantitative Relevance Metrics**:
   - Run the offline relevance harness against the golden query set before and after every change, reporting `NDCG@10`, `MRR`, `Zero-Result Rate`, and `p95 latency`. Reject any PR that regresses `NDCG@10` by `> 0.01` or increases zero-result rate without explicit review.

## Quantitative & Structural Guardrails

- **Precomputed Index Coverage**: `0` runtime `to_tsvector()` scans over unindexed columns in production SQL (`EXPLAIN` must confirm `Bitmap Index Scan` on `GIN`/`GiST`).
- **Safe Query Parsing**: `100%` of user search strings parsed via `websearch_to_tsquery` / `plainto_tsquery` or OpenSearch `multi_match` / `simple_query_string` (`0` syntax-exception 500s on quotes, colons, or boolean operators).
- **Relevance Regression Floor**: Every analyzer/weight change passes golden-set evaluation (`>= 50` queries) with `NDCG@10` non-regression (`delta >= -0.005`) and `p95 query latency <= 50 ms` (PostgreSQL) or `<= 30 ms` (OpenSearch/Meilisearch).
- **Bounded Sync Lag & Version Safety**: External index sync pipelines enforce external monotonic versioning (`version_type=external`) and monitor outbox lag `< 5 seconds` p95.
- **Zero Leading-Wildcard Scans**: `0` unindexed `ILIKE '%term%'` queries on tables `> 50,000` rows; every substring/typo path uses `gin_trgm_ops` or dedicated search index.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Running `WHERE description ILIKE '%widget%'` without `pg_trgm` GIN indexing on large tables, forcing full sequential table scans on every keystroke.
- **Strictly Forbidden**: Passing raw user strings directly into PostgreSQL `to_tsquery()` or Elasticsearch `query_string`, triggering query syntax crashes on hyphens, colons, or unbalanced quotes.
- **Strictly Forbidden**: Performing synchronous HTTP calls to OpenSearch/Meilisearch inside the primary PostgreSQL write transaction, causing partial commits or pool exhaustion when the search cluster hiccups.
- **Strictly Forbidden**: Deploying BM25, `setweight`, or synonym edits based on 2–3 ad-hoc manual searches without running the golden-set `NDCG@10` / `MRR` benchmark.
- **Strictly Forbidden**: Reindexing an OpenSearch/Elasticsearch mapping change in place (deleting and recreating the live index name) instead of building `index_vN+1` and executing an atomic alias swap.

## Progressive References & Worked Example

- Engine selection matrix, PostgreSQL `ts_rank_cd` normalization flags, analyzer/synonym rules & NDCG formulas: [references/fts-ranking-analyzers-and-ndcg-guide.md](references/fts-ranking-analyzers-and-ndcg-guide.md)
- Complete worked example (PostgreSQL `tsvector`+`pg_trgm` weighted catalog search, OpenSearch BM25 mapping & Python `NDCG@10` evaluator): [examples/postgres-tsvector-trgm-and-ndcg-eval.md](examples/postgres-tsvector-trgm-and-ndcg-eval.md)
