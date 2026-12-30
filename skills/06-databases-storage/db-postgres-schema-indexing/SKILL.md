---
name: db-postgres-schema-indexing
category: 06-databases-storage
tags: [postgresql, indexing, schema-design, constraints, bloat]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Designs high-throughput PostgreSQL relational schemas, composite B-Tree and
  covering indexes, GIN/GiST operator classes, integrity constraints, and tuple
  bloat controls. Use when authoring PostgreSQL table DDL, composite B-Tree
  equality-before-range column ordering, partial or INCLUDE covering indexes,
  GIN/GiST JSONB and array operator classes, foreign-key supporting indexes,
  CHECK or EXCLUDE USING gist integrity constraints, or diagnosing
  pg_stat_user_tables tuple bloat. Do not use when inspecting EXPLAIN (ANALYZE,
  BUFFERS) runtime plans (use db-query-plan-optimization), executing online
  expand-and-contract DDL rollouts (use db-zero-downtime-migrations), fixing ORM
  eager-loading or N+1 loops (use db-orm-hygiene-n-plus-one), debugging
  deadlocks or isolation anomalies (use db-transactions-locking), tuning
  tsvector ranking or trigrams (use db-fulltext-search-tuning), or modeling NoSQL
  document partitions (use db-nosql-document-modeling).
---

# PostgreSQL Schema & Index Architecture

Engineer PostgreSQL tables, constraints, and secondary indexes that keep heap pages compact, maintain index-only visibility coverage, and prevent silent write amplification or missing-index cascade stalls.

## Pre-Flight Inspection Gate

Before proposing DDL or index modifications, gather ground truth from the target PostgreSQL cluster or migration repository:

1. **Confirm Engine Version & Extensions**: Query `SELECT version();` and `pg_extension` to verify PostgreSQL major version (`>= 14` for B-Tree deduplication & `pg_stat_statements` `query_id`, `>= 15` for `NULLS NOT DISTINCT`) and whether `btree_gist` or `pgstattuple` is installed.
2. **Inventory Workload Cardinality**: Collect table sizes (`pg_total_relation_size`), row counts (`reltuples`), top read predicates, and write-to-read ratios (`n_tup_ins + n_tup_upd + n_tup_del` vs `seq_scan + idx_scan`) from `pg_stat_user_tables`.
3. **Audit Existing Constraints & Redundant Indexes**: Inspect `pg_indexes` and `pg_constraint` for unindexed foreign keys, prefix-duplicate B-Tree indexes (`(a)` covered by `(a, b)`), and `idx_scan = 0` dead indexes consuming write IOPS.
4. **Check Autovacuum & Bloat Baseline**: Read `n_dead_tup`, `last_autovacuum`, and `reloptions` (`fillfactor`, `autovacuum_vacuum_scale_factor`) on tables above 100 MB.

## Deterministic Execution Protocol

1. **Select Compact, Alignment-Aware Column Types**:
   - Order fixed-width 8-byte columns (`bigint`, `timestamptz`, `double precision`) ahead of 4-byte (`int`, `real`), 2-byte (`smallint`), 1-byte (`boolean`), and variable-length (`text`, `jsonb`, `numeric`) columns to eliminate struct-padding waste per tuple.
   - Prefer `bigint GENERATED ALWAYS AS IDENTITY` or UUIDv7 (`uuid` with monotonic prefix) over random UUIDv4 on high-insert B-Tree primary keys to avoid 50% leaf-page splits.
   - Use `text` with explicit `CHECK (char_length(col) <= N)` instead of `varchar(N)` so future length increases avoid metadata rewrites.
2. **Encode Invariants Inside the Schema**:
   - Enforce domain bounds with named `CHECK` constraints (`chk_<table>_<rule>`).
   - Enforce non-overlapping temporal or spatial ranges with `EXCLUDE USING gist` (requiring `btree_gist` for scalar equality + `tstzrange` overlap).
   - Require `UNIQUE NULLS NOT DISTINCT` (PG 15+) or partial unique indexes (`WHERE deleted_at IS NULL`) for soft-deleted uniqueness.
3. **Design Composite B-Tree Keys by Equality-Before-Range**:
   - Place exact-match equality predicates (`=`, `IN` on low-cardinality sets) first, sorted from highest-selectivity or most-universally-filtered tenant key (`tenant_id`) onward, followed by a single range or `ORDER BY` column (`created_at DESC`).
   - Append non-key payload columns via `INCLUDE (status, total_cents)` when enabling Index-Only Scans without bloating upper B-Tree branch pages.
   - Scope hot-subset queries (`status = 'pending'`, `processed_at IS NULL`) with partial index `WHERE` clauses matching the exact query predicate.
4. **Match Non-Scalar Types to Specialized Index Access Methods**:
   - For `jsonb` containment (`@>`, `@?`, `@@`), create `GIN` with `jsonb_path_ops` (compact hashes, ~3x smaller than default `jsonb_ops`) unless key-existence operators (`?`, `?|`, `?&`) are required.
   - For range overlap (`&&`), nearest-neighbor geometry, or exclusion constraints, use `GiST`; for strictly append-only multi-gigabyte timestamp columns with physical correlation `> 0.95`, evaluate `BRIN` (`pages_per_range = 32`).
5. **Index Every Foreign Key Referenced by Deletes or Joins**:
   - Create a supporting B-Tree index on every child FK column (`fk_child_parent_id`) whenever parent rows can be deleted, updated on PK, or joined from parent-to-child.
6. **Configure HOT Updates & Bloat Controls**:
   - On update-heavy tables (> 30% updates), lower table `fillfactor` to `70`–`85` and avoid indexing rapidly mutating columns (`updated_at`, counters) so Heap-Only Tuple (HOT) updates stay inside the same 8 KB page.
   - Override `autovacuum_vacuum_scale_factor = 0.02` and `autovacuum_analyze_scale_factor = 0.01` on tables exceeding 5 million rows so dead tuples clear before bloat exceeds 20%.

## Quantitative & Structural Guardrails

- **Index Count Ceiling**: Maintain `<= 6` secondary indexes per OLTP write-heavy table (`> 500 writes/sec`); every additional index must justify its write-amplification and WAL cost against measured read latency savings.
- **Prefix Redundancy Zero-Tolerance**: Never keep `(a)` alongside `(a, b)` unless `(a)` is a `UNIQUE` constraint or has a distinct partial `WHERE` filter.
- **Bloat Threshold**: Trigger `pg_repack` or `REINDEX INDEX CONCURRENTLY` whenever dead-tuple or free-space bloat exceeds `25%` on relations larger than `256 MB` (verified via `pgstattuple_approx`).
- **Covering Index Width**: Keep `INCLUDE` payloads `<= 64 bytes` per entry; never stuff unbounded `text` or `jsonb` blobs into `INCLUDE` (exceeding PostgreSQL's ~2,704-byte B-Tree tuple limit causes runtime `INSERT` failures).
- **Foreign-Key Coverage**: `100%` of foreign keys with `ON DELETE CASCADE` or `ON DELETE SET NULL` must have a leftmost-prefix supporting index on the referencing table.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Indexing low-cardinality boolean or 2-state status columns as standalone B-Tree indexes on multi-million-row tables instead of partial indexes (`WHERE status = 'queued'`).
- **Strictly Forbidden**: Using random UUIDv4 as a clustered/primary B-Tree key on tables exceeding 10 million rows without acknowledging random I/O page-split amplification (use `bigint` identity or UUIDv7).
- **Strictly Forbidden**: Placing a range column (`created_at >= $1`) ahead of an equality filter (`tenant_id = $2`) in a composite B-Tree index.
- **Strictly Forbidden**: Leaving `jsonb` columns with default `jsonb_ops` GIN indexes when queries only execute `@>` containment lookups, wasting 2x–4x index storage and vacuum time.
- **Strictly Forbidden**: Using `SELECT *` or `VACUUM FULL` as routine bloat remediation on online production tables (`VACUUM FULL` takes `ACCESS EXCLUSIVE` for the full rewrite duration).

## Progressive References & Worked Example

- Index access-method selection, alignment math, and bloat diagnostics: [references/postgres-indexing-bloat-matrix.md](references/postgres-indexing-bloat-matrix.md)
- Complete multi-tenant billing ledger DDL, exclusion constraints, partial covering indexes, and catalog verification: [examples/multitenant-ledger-schema-indexes.md](examples/multitenant-ledger-schema-indexes.md)
