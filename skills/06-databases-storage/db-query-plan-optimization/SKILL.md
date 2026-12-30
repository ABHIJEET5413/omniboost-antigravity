---
name: db-query-plan-optimization
category: 06-databases-storage
tags: [explain-analyze, query-planner, sql-tuning, sargable, buffers]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Diagnoses slow SQL queries using EXPLAIN (ANALYZE, BUFFERS) execution plans,
  cardinality misestimates, join and sort memory spills, and sargable predicate
  rewrites. Use when reading EXPLAIN (ANALYZE, BUFFERS) execution trees,
  diagnosing sequential scans on filtered predicates, correcting planner
  cardinality misestimates via ANALYZE and extended statistics, resolving
  hash-join batches or work_mem disk sort spills, or rewriting non-sargable
  WHERE clauses into indexable range bounds. Do not use when authoring initial
  PostgreSQL table constraints or GIN/GiST DDL (use
  db-postgres-schema-indexing), orchestrating lock-safe online schema rollouts
  (use db-zero-downtime-migrations), fixing application ORM lazy-load loops (use
  db-orm-hygiene-n-plus-one), investigating lock contention or serialization
  failures (use db-transactions-locking), tuning BM25/tsvector relevance scoring
  (use db-fulltext-search-tuning), or configuring HNSW vector recall parameters
  (use db-vector-hybrid-search).
---

# SQL Query Plan Analysis & Execution Optimization

Eliminate slow SQL queries with evidence from real `EXPLAIN (ANALYZE, BUFFERS)` trees—never by guessing indexes blindly or optimizing unmeasured subplans.

## Pre-Flight Inspection Gate

Capture a reproducible baseline before altering any SQL statement, planner statistic, or session memory knob:

1. **Run Full Instrumented Plan**: Execute `EXPLAIN (ANALYZE, BUFFERS, SETTINGS, VERBOSE)` on a representative production-scale dataset (never an empty dev database where every table fits in 2 pages). Wrap mutating queries inside `BEGIN; EXPLAIN (ANALYZE, BUFFERS) ...; ROLLBACK;`.
2. **Record Warm vs. Cold I/O**: Run the exact query twice (or check `shared hit` vs `shared read` block counts) so you separate disk-cache misses from CPU/algorithmic plan regressions.
3. **Inspect Planner Configuration**: Check `work_mem`, `random_page_cost`, `effective_cache_size`, `default_statistics_target`, and `jit` in `SETTINGS` output—SSD deployments stuck on `random_page_cost = 4.0` systematically over-favor sequential scans.
4. **Pull Top Offenders from Telemetry**: When triaging cluster-wide latency, sort `pg_stat_statements` by `total_exec_time` and `shared_blks_read + temp_blks_written` to prioritize queries causing actual buffer pressure.

## Deterministic Execution Protocol

1. **Read the Plan Bottom-Up and Locate the True Bottleneck**:
   - Multiply `actual time` by `loops` for every inner node (especially beneath `Nested Loop` joins) to isolate self-time vs inclusive time.
   - Measure total I/O work in 8 KB pages: `shared hit + shared read + temp read + temp written`. Reducing page touches beats micro-tweaking millisecond timing jitter.
2. **Detect Planner Cardinality Misestimates (Estimated vs. Actual Rows)**:
   - Flag any node where `actual rows` diverges from `planned rows` by `>= 10x`.
   - If statistics are stale (`pg_stat_user_tables.n_mod_since_analyze`), run `ANALYZE <table>;`.
   - If two filtered columns are correlated (e.g., `country` + `postal_code`, or `status` + `archived_at`), create multivariate statistics (`CREATE STATISTICS st_tbl_cols (dependencies, ndistinct, mcv) ON col_a, col_b FROM tbl;`) and run `ANALYZE`.
   - For highly skewed single columns, raise `ALTER TABLE tbl ALTER COLUMN col SET STATISTICS 500;` (up to `1000` where warranted).
3. **Rewrite Non-Sargable Predicates into Indexable Bounds**:
   - Replace function-wrapped columns (`DATE_TRUNC('day', created_at) = '2026-04-01'`, `LOWER(email) = $1`, `amount + 100 > 500`) with range bounds (`created_at >= ... AND created_at < ...`), matching functional/expression indexes, or algebraic isolation (`amount > 400`).
   - Replace leading-wildcard `LIKE '%foo%'` or `OR` across disparate columns with `UNION ALL` branches (when deduplication is safe or handled explicitly) or dedicated trigram/GIN lookups.
   - Replace deep `OFFSET N` pagination with keyset seeks (`WHERE (created_at, id) < ($1, $2)`).
4. **Fix Join Algorithm Mismatches & Disk Spills**:
   - When `Nested Loop` executes `> 1,000 loops` against an unindexed or high-cardinality inner table due to an underestimated outer row count, fix the outer cardinality estimate so the planner shifts to `Hash Join` or `Merge Join`.
   - When `Sort Method: external merge Disk: ...kB` or `Hash ... Batches: > 1` appears, first narrow projected columns (avoid dragging wide `text`/`jsonb` blobs through sort nodes via late row lookup), then test a scoped `SET LOCAL work_mem = '64MB'` inside the transaction—never globally blindly.
5. **Eliminate Excess Rows Removed by Filter & Heap Fetches**:
   - High `Rows Removed by Filter` inside an `Index Scan` signals wrong column order or missing composite/partial index predicates.
   - High `Heap Fetches` inside an `Index Only Scan` indicates a lagging Visibility Map; trigger `VACUUM <table>` and verify heap fetches drop toward zero.
6. **Verify Before/After Metrics Side-by-Side**:
   - Re-run `EXPLAIN (ANALYZE, BUFFERS)` and verify both total buffers (`shared hit + shared read`), zero `temp written`, and actual execution latency improved under identical parameter bindings.

## Quantitative & Structural Guardrails

- **Row Estimate Accuracy**: Every top-cost scan and join node should keep `max(actual/est, est/actual) <= 10x` after statistics tuning.
- **Zero Temp Disk Spills on OLTP**: Interactive OLTP queries (`p95 < 100 ms`) must report `0` `temp written` blocks and `Hash Batches: 1` (no `external merge Disk` sorts).
- **Buffer-to-Row Efficiency**: Point and paginated OLTP queries should touch `<= 25` shared buffers per returned row (alert whenever `shared_hit + shared_read > 10,000` for a `< 100`-row API page).
- **Late Row Lookup**: For queries sorting large tables with wide columns (`> 500 bytes/row`) and returning `LIMIT <= 100`, sort only `(sort_key, pk)` first and join back to the base table for the final `<= 100` IDs.
- **Safe `work_mem` Budget**: Calculate worst-case memory as `max_connections * avg_sort_hash_nodes_per_query * work_mem <= 0.25 * total_RAM`; prefer per-transaction `SET LOCAL work_mem` for heavy reporting queries.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Tuning queries from plain `EXPLAIN` without `ANALYZE, BUFFERS`—planner estimates hide real `loops`, `Rows Removed by Filter`, and `temp written` disk spills.
- **Strictly Forbidden**: Wrapping indexed columns in casts, `COALESCE()`, `DATE()`, or arithmetic inside `WHERE` clauses (`WHERE COALESCE(status, 'open') = 'open'`).
- **Strictly Forbidden**: Setting global `work_mem = '512MB'` on a 500-connection OLTP cluster, risking Linux OOM-killer crashes under concurrent multi-node hash/sort queries.
- **Strictly Forbidden**: Using `OFFSET 50000 LIMIT 50` for infinite scroll or batch jobs (forces linear O(N) discard of 50,000 tuples on every page).
- **Strictly Forbidden**: Disabling planner strategies permanently in production (`SET enable_seqscan = off`) instead of fixing stale stats, `random_page_cost`, or non-sargable predicates.

## Progressive References & Worked Example

- Complete `EXPLAIN (ANALYZE, BUFFERS)` node anatomy, spill math, and sargability rewrite table: [references/explain-buffers-diagnostics.md](references/explain-buffers-diagnostics.md)
- Real before/after `EXPLAIN (ANALYZE, BUFFERS)` optimization eliminating a 1.8s disk-spilling seq scan down to 2.4ms: [examples/order-search-plan-rewrite.md](examples/order-search-plan-rewrite.md)
