# PostgreSQL Index Access Methods, Column Alignment & Bloat Diagnostics

## 1. Access Method & Operator Class Decision Matrix

| Workload Pattern | Access Method | Operator Class / Options | Key Trade-Offs & Boundaries |
| --- | --- | --- | --- |
| Equality + single range + `ORDER BY` | `btree` | Default (`deduplicate_items = on`) | O(log N) lookup; supports `INCLUDE` covering scans; range column terminates key prefix utility |
| Sparse active subset (`< 10%` of rows) | Partial `btree` | `WHERE predicate` | Tiny footprint stays resident in `shared_buffers`; query `WHERE` must logically imply index predicate |
| `jsonb` containment (`@>`, `@?`, `@@`) | `gin` | `jsonb_path_ops` | ~60% smaller than `jsonb_ops`, faster builds; does NOT accelerate `?`, `?|`, or `?&` existence checks |
| `jsonb` key existence + containment, or `text[]` overlap (`&&`, `@>`) | `gin` | Default (`jsonb_ops`, `array_ops`), `fastupdate = on` | Set `gin_pending_list_limit = 4096` (4 MB) to prevent latency spikes during synchronous pending-list flushes |
| Non-overlapping bookings (`tstzrange`, `daterange`) + scalar key | `gist` | `btree_gist` (`tenant_id WITH =, period WITH &&`) | Powers `EXCLUDE USING gist`; supports k-NN `<->` distance ordering |
| Strictly append-only time/sequence data (> 10 GB) | `brin` | `pages_per_range = 32`, `autosummarize = on` | Sub-megabyte index size; ineffective if `pg_stats.correlation < 0.90` or heavy out-of-order updates occur |
| Exact equality on long strings/hashes (no range, no sort) | `hash` | Default (WAL-logged since PG 10) | Constant-size 4-byte bucket hashes; cannot serve `ORDER BY`, `UNIQUE`, or multi-column lookups |

## 2. Composite B-Tree Column Ordering Rules (ESR Adapted for PostgreSQL)

1. **Equality (`=`) columns first**: Always lead with mandatory multi-tenant isolation keys (`tenant_id`) followed by other exact-match columns (`account_id`, `currency`).
2. **Sort / Range (`>`, `<`, `BETWEEN`, `ORDER BY`) column last in key**: Only one range column can narrow B-Tree leaf traversal effectively. A second range column requires index filtering rather than range bounding.
3. **Avoid redundant direction suffixes unless mixed**: PostgreSQL scans single-column B-Trees backward at equal speed; specify `(tenant_id ASC, created_at DESC, id DESC)` only when mixed directions are needed for keyset pagination.
4. **Covering payload via `INCLUDE`**: Columns referenced solely in `SELECT` (never in `WHERE` or `ORDER BY`) belong inside `INCLUDE (...)` so branch nodes stay narrow and fan-out stays high. Remember that Index-Only Scans still hit the heap whenever the Visibility Map (`pg_visibility`) bit is unset—autovacuum must keep up.

## 3. Tuple Padding & Column Ordering Reference

PostgreSQL aligns tuple attributes on CPU word boundaries (typically 8 bytes on x86_64/ARM64):

- **8-byte alignment**: `bigint`, `timestamptz`, `timestamp`, `double precision`, `money`, `interval` (16B)
- **4-byte alignment**: `integer`, `date`, `real`, `oid`
- **2-byte alignment**: `smallint`
- **1-byte alignment**: `boolean`, `char(1)`, `"char"`
- **Variable / 4-byte or 1-byte varlena header**: `text`, `bytea`, `jsonb`, `numeric`, `uuid` (1-byte aligned, 16 bytes fixed)

Interleaving `(boolean, bigint, boolean, bigint)` inserts 14 bytes of alignment padding per row—at 100M rows that wastes **1.4 GB** of heap pages and buffer cache. Placing fixed 8B -> 4B -> 2B -> 1B -> varlena columns eliminates inter-column padding holes.

## 4. Production Diagnostic Queries (Read-Only Catalog Checks)

### A. Find Foreign Keys Missing a Supporting Leftmost Index

```sql
SELECT
  c.conrelid::regclass AS child_table,
  c.conname AS fk_name,
  string_agg(a.attname, ', ' ORDER BY u.ord) AS fk_columns,
  pg_size_pretty(pg_relation_size(c.conrelid)) AS child_size
FROM pg_constraint c
CROSS JOIN LATERAL unnest(c.conkey) WITH ORDINALITY AS u(attnum, ord)
JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = u.attnum
WHERE c.contype = 'f'
  AND NOT EXISTS (
    SELECT 1
    FROM pg_index i
    WHERE i.indrelid = c.conrelid
      AND i.indisvalid
      AND i.indpred IS NULL
      AND (i.indkey::smallint[])[0:array_length(c.conkey, 1) - 1] = c.conkey
  )
GROUP BY c.conrelid, c.conname
ORDER BY pg_relation_size(c.conrelid) DESC;
```

### B. Detect Unused & Prefix-Redundant Indexes

```sql
SELECT
  s.relid::regclass AS table_name,
  s.indexrelid::regclass AS index_name,
  s.idx_scan,
  pg_size_pretty(pg_relation_size(s.indexrelid)) AS index_size,
  pg_get_indexdef(s.indexrelid) AS definition
FROM pg_stat_user_indexes s
JOIN pg_index i ON i.indexrelid = s.indexrelid
WHERE NOT i.indisunique
  AND NOT i.indisprimary
  AND s.idx_scan < 50
  AND pg_relation_size(s.indexrelid) > 10 * 1024 * 1024
ORDER BY pg_relation_size(s.indexrelid) DESC;
```

### C. Monitor HOT Update Ratio, Dead Tuples & Table Bloat

```sql
SELECT
  relid::regclass AS table_name,
  n_live_tup,
  n_dead_tup,
  round(100.0 * n_dead_tup / NULLIF(n_live_tup + n_dead_tup, 0), 2) AS dead_pct,
  n_tup_upd,
  round(100.0 * n_tup_hot_upd / NULLIF(n_tup_upd, 0), 2) AS hot_upd_pct,
  last_autovacuum
FROM pg_stat_user_tables
WHERE n_live_tup + n_dead_tup > 100000
ORDER BY n_dead_tup DESC
LIMIT 20;
```

## 5. Remediation Thresholds

| Metric | Healthy Target | Action Threshold | Online Remediation |
| --- | --- | --- | --- |
| `dead_pct` (`n_dead_tup / total`) | `< 5%` | `> 15%` | Lower `autovacuum_vacuum_scale_factor` to `0.02`, increase `autovacuum_vacuum_cost_limit` |
| `hot_upd_pct` on update-heavy table | `> 75%` | `< 40%` | Drop indexes on churned columns; set `ALTER TABLE t SET (fillfactor = 80)` + `pg_repack` |
| B-Tree leaf density (`pgstatindex.avg_leaf_density`) | `>= 70%` | `< 50%` on `> 256 MB` | `REINDEX INDEX CONCURRENTLY idx_name;` |
| Heap free space (`pgstattuple_approx.approx_free_percent`) | `< 15%` | `> 30%` on `> 512 MB` | Online `pg_repack --table schema.t` (never `VACUUM FULL` during live traffic) |
