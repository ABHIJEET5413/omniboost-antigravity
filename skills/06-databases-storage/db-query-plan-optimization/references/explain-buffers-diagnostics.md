# EXPLAIN (ANALYZE, BUFFERS) Diagnostic Reference & Rewrite Playbook

## 1. Reading Critical Plan Signals

| Plan Output Signal | Root Cause | Concrete Fix |
| --- | --- | --- |
| `Seq Scan` with `Rows Removed by Filter: 980,000` | Missing index, non-sargable predicate, or `random_page_cost` set too high (4.0 on NVMe SSD) | Rewrite predicate to sargable form; add composite/partial index; tune `random_page_cost = 1.1` on SSD |
| `actual rows=45000` vs `rows=12` (`3750x` off) | Stale stats, correlated columns, or expression/JSONB selectivity guess (`0.005` default) | `ANALYZE tbl`; `CREATE STATISTICS (dependencies, mcv)` on correlated columns; functional index for expression stats |
| `Nested Loop` with `loops=18000` on inner `Seq Scan` | Severe outer row underestimate tricks planner into O(N*M) nested loop | Fix outer estimate via `ANALYZE` / extended stats so planner chooses `Hash Join` or `Merge Join` |
| `Hash` showing `Batches: 16 (originally 2)` + `temp written=12400` | Hash table exceeded `work_mem * hash_mem_multiplier`, spilling partitions to disk | Narrow `SELECT` columns before join; push selective filters earlier; use scoped `SET LOCAL work_mem` |
| `Sort Method: external merge Disk: 84200kB` | Sort input exceeded `work_mem`, writing run files to `base/pgsql_tmp` | Align index order with `ORDER BY`; apply late row lookup (`pk`-only sort); raise scoped `SET LOCAL work_mem` |
| `Index Scan` with `Rows Removed by Index Recheck` (lossy) | `Bitmap Heap Scan` exceeded `work_mem` and downgraded per-tuple pointers to page-level lossy bitmap | Increase `work_mem` slightly or narrow index selectivity so bitmap stays exact |
| `Index Only Scan` with `Heap Fetches: 94000` | Visibility Map pages not marked all-visible due to recent writes or lagging autovacuum | Run `VACUUM tbl;` and lower `autovacuum_vacuum_scale_factor` |
| `Buffers: shared read=64000` vs `shared hit=200` | Cold working set or full-table bloat exceeding `shared_buffers` | Inspect table/index bloat; tighten index selectivity; ensure `effective_cache_size` matches OS+PG RAM |

## 2. Non-Sargable to Sargable SQL Rewrite Catalog

| Non-Sargable Anti-Pattern | Sargable Rewrite | Index Requirement |
| --- | --- | --- |
| `WHERE DATE_TRUNC('month', created_at) = '2026-03-01'` | `WHERE created_at >= '2026-03-01'::timestamptz AND created_at < '2026-04-01'::timestamptz` | Standard B-Tree on `(created_at)` |
| `WHERE EXTRACT(YEAR FROM paid_at) = 2026` | `WHERE paid_at >= '2026-01-01'::timestamptz AND paid_at < '2027-01-01'::timestamptz` | Standard B-Tree on `(paid_at)` |
| `WHERE LOWER(email) = LOWER($1)` | Keep expression identical to functional index OR use `citext` / nondeterministic case-insensitive collation | `CREATE INDEX ON users (lower(email))` |
| `WHERE COALESCE(deleted_at, '9999-12-31') > now()` | `WHERE deleted_at IS NULL OR deleted_at > now()` (or partial index `WHERE deleted_at IS NULL`) | Partial B-Tree `WHERE deleted_at IS NULL` |
| `WHERE price_cents * 1.10 > 5500` | `WHERE price_cents > 5000` | Standard B-Tree on `(price_cents)` |
| `WHERE id::text = $1` (implicit type mismatch) | Bind exact typed parameter `$1::bigint` (`WHERE id = $1`) | Primary Key / B-Tree on `(id)` |
| `WHERE a = $1 OR b = $2` (forces Seq Scan or slow BitmapOr) | `SELECT ... WHERE a = $1 UNION SELECT ... WHERE b = $2` (or `UNION ALL` if disjoint) | Separate B-Tree on `(a)` and `(b)` |
| `ORDER BY created_at DESC LIMIT 20 OFFSET 40000` | `WHERE (created_at, id) < ($cursor_ts, $cursor_id) ORDER BY created_at DESC, id DESC LIMIT 20` | B-Tree on `(created_at DESC, id DESC)` |

## 3. Multivariate Extended Statistics Checklist

Standard single-column `pg_statistic` histograms assume column independence (`P(A AND B) = P(A) * P(B)`). Whenever two columns are functionally dependent or correlated (e.g., `tenant_id` + `plan_tier`, or `state` + `city`), the planner multiplies two small fractions and severely underestimates row count, triggering catastrophic `Nested Loop` plans.

```sql
-- Diagnose correlation errors and attach MCV + functional dependency stats
CREATE STATISTICS st_orders_tenant_status (dependencies, ndistinct, mcv)
  ON tenant_id, status
  FROM orders;

ANALYZE orders;

-- Inspect stored multivariate MCV combinations
SELECT m.*
FROM pg_statistic_ext s
JOIN pg_statistic_ext_data d ON d.stxoid = s.oid
CROSS JOIN LATERAL pg_mcv_list_items(d.stxdmcv) m
WHERE s.stxname = 'st_orders_tenant_status'
ORDER BY m.frequency DESC
LIMIT 10;
```

## 4. Late Row Lookup Pattern for Wide-Row Sorting

When a table stores large `jsonb` / `text` payloads (`> 1 KB/row`) and a query sorts 50,000 filtered rows to return 25:

```sql
WITH top_ids AS (
  SELECT id
  FROM audit_events
  WHERE tenant_id = $1
    AND severity IN ('error', 'critical')
  ORDER BY occurred_at DESC, id DESC
  LIMIT 25
)
SELECT e.id, e.occurred_at, e.severity, e.payload_jsonb, e.stack_trace
FROM top_ids t
JOIN audit_events e ON e.id = t.id
ORDER BY e.occurred_at DESC, e.id DESC;
```

Sorting `(occurred_at, id)` takes ~24 bytes per tuple instead of 2,500 bytes, keeping the `top-N heapsort` comfortably inside 4 MB `work_mem` with zero disk spills.

## 5. SSD Planner Cost Tuning Sanity Reference

| Parameter | PostgreSQL Default (Spinning HDD) | NVMe / Cloud SSD Starting Point | Effect |
| --- | --- | --- | --- |
| `random_page_cost` | `4.0` | `1.1` – `1.3` | Stops planner from abandoning selective index scans prematurely |
| `effective_io_concurrency` | `1` | `100` – `200` (Linux) | Prefetches heap blocks during `Bitmap Heap Scan` |
| `effective_cache_size` | `4GB` | `0.65 * total_RAM` | Models OS page-cache hit probability (does not allocate memory) |
| `jit_above_cost` | `100000` | `500000` (OLTP) | Prevents 40–150 ms LLVM JIT compilation overhead on short medium-cost OLTP queries |
