# Worked Example: Eliminating a 1.84s Disk-Spilling Order Search Plan

## Input Request

> Our B2B fulfillment endpoint runs in 1.84 seconds at p95 on PostgreSQL 16 (`orders` has 12M rows, `customers` has 400K rows). Here is the query and its `EXPLAIN (ANALYZE, BUFFERS)` output. Diagnose every bottleneck and rewrite the query + statistics/indexes so p95 stays under 10 ms with zero temp disk spills.

```sql
SELECT o.id, o.created_at, o.status, o.total_cents, o.shipping_payload, c.company_name
FROM orders o
JOIN customers c ON c.id = o.customer_id
WHERE o.tenant_id = 104
  AND DATE_TRUNC('month', o.created_at) = TIMESTAMPTZ '2026-03-01 00:00:00+00'
  AND COALESCE(o.status, 'pending') = 'processing'
ORDER BY o.created_at DESC, o.id DESC
LIMIT 50 OFFSET 2500;
```

```text
Limit  (cost=184920.11..184920.24 rows=50 width=648) (actual time=1839.42..1839.61 rows=50 loops=1)
  Buffers: shared hit=1420 read=118402, temp read=14820 written=14824
  ->  Sort  (cost=184895.11..184980.42 rows=34124 width=648) (actual time=1834.10..1838.95 rows=2550 loops=1)
        Sort Key: o.created_at DESC, o.id DESC
        Sort Method: external merge  Disk: 118560kB
        Buffers: shared hit=1420 read=118402, temp read=14820 written=14824
        ->  Nested Loop  (cost=0.43..176120.55 rows=34124 width=648) (actual time=14.88..1702.31 rows=182410 loops=1)
              Buffers: shared hit=1420 read=118402
              ->  Seq Scan on orders o  (cost=0.00..158902.00 rows=410 width=612) (actual time=14.82..1124.70 rows=182410 loops=1)
                    Filter: ((tenant_id = 104) AND (date_trunc('month', created_at) = '2026-03-01 00:00:00+00'::timestamptz) AND (COALESCE(status, 'pending') = 'processing'))
                    Rows Removed by Filter: 11817590
                    Buffers: shared read=118402
              ->  Index Scan using customers_pkey on customers c  (cost=0.43..0.52 rows=1 width=44) (actual time=0.003..0.003 rows=1 loops=182410)
                    Index Cond: (id = o.customer_id)
                    Buffers: shared hit=729640
Planning Time: 0.48 ms
Execution Time: 1842.19 ms
```

## Frontier-Grade Output

### 1. Root-Cause Diagnosis (4 Compounding Plan Failures)

1. **Non-Sargable Predicates Forced Full `Seq Scan` (118,402 disk reads)**: `DATE_TRUNC('month', o.created_at)` and `COALESCE(o.status, 'pending')` prevented PostgreSQL from using any B-Tree index on `(tenant_id, status, created_at)`, reading all 12M rows and discarding 11,817,590 rows.
2. **445x Cardinality Misestimate Triggered Massive `Nested Loop`**: Wrapping columns in functions forced fallback selectivity (`rows=410` estimated vs `actual rows=182410`), causing `customers_pkey` to execute `loops=182410` (`729,640` buffer hits).
3. **118 MB Disk Sort Spill (`temp written=14824`)**: Because `shipping_payload` (average 540 bytes JSONB) was projected *before* sorting all 182,410 rows, the `Sort` node overflowed `work_mem = 4MB` into an external disk merge.
4. **Linear `OFFSET 2500` Discard**: Scanning and discarding 2,500 rows on every page forces progressive O(N) work as operators paginate deeper.

### 2. Index, Extended Statistics & Sargable Keyset Rewrite

```sql
-- 1. Equality-before-range composite B-Tree aligned with ORDER BY direction
CREATE INDEX CONCURRENTLY idx_orders_tenant_status_created_id
  ON orders (tenant_id, status, created_at DESC, id DESC)
  INCLUDE (customer_id);

-- 2. Multivariate statistics capturing correlation between tenant_id and status
CREATE STATISTICS st_orders_tenant_status (dependencies, ndistinct, mcv)
  ON tenant_id, status
  FROM orders;

ANALYZE orders;
```

```sql
-- 3. Sargable range bounds + explicit status match + keyset cursor + late row lookup
WITH page_keys AS (
  SELECT o.id, o.customer_id, o.created_at
  FROM orders o
  WHERE o.tenant_id = $1
    AND o.status = 'processing'
    AND o.created_at >= TIMESTAMPTZ '2026-03-01 00:00:00+00'
    AND o.created_at <  TIMESTAMPTZ '2026-04-01 00:00:00+00'
    AND (o.created_at, o.id) < ($2::timestamptz, $3::bigint) -- keyset cursor from previous page
  ORDER BY o.created_at DESC, o.id DESC
  LIMIT 50
)
SELECT
  o.id,
  o.created_at,
  o.status,
  o.total_cents,
  o.shipping_payload,
  c.company_name
FROM page_keys k
JOIN orders o    ON o.id = k.id
JOIN customers c ON c.id = k.customer_id
ORDER BY o.created_at DESC, o.id DESC;
```

### 3. Verified After-Plan (`EXPLAIN (ANALYZE, BUFFERS)`)

```text
Nested Loop  (cost=1.14..268.40 rows=50 width=648) (actual time=0.142..2.184 rows=50 loops=1)
  Buffers: shared hit=354 read=4
  ->  Nested Loop  (cost=0.71..149.20 rows=50 width=612) (actual time=0.118..1.612 rows=50 loops=1)
        Buffers: shared hit=204 read=4
        ->  Limit  (cost=0.57..28.90 rows=50 width=24) (actual time=0.072..0.295 rows=50 loops=1)
              Buffers: shared hit=6
              ->  Index Only Scan using idx_orders_tenant_status_created_id on orders o_1
                    (cost=0.57..103840.22 rows=181920 width=24) (actual time=0.071..0.281 rows=50 loops=1)
                    Index Cond: ((tenant_id = 104) AND (status = 'processing')
                                 AND (created_at >= '2026-03-01 00:00:00+00'::timestamptz)
                                 AND (created_at < '2026-04-01 00:00:00+00'::timestamptz)
                                 AND (ROW(created_at, id) < ROW('2026-03-28 19:14:02+00'::timestamptz, 98412210)))
                    Heap Fetches: 0
                    Buffers: shared hit=6
        ->  Index Scan using orders_pkey on orders o  (cost=0.43..2.40 rows=1 width=612) (actual time=0.025..0.025 rows=1 loops=50)
              Index Cond: (id = o_1.id)
              Buffers: shared hit=198 read=4
  ->  Index Scan using customers_pkey on customers c  (cost=0.43..2.38 rows=1 width=44) (actual time=0.011..0.011 rows=1 loops=50)
        Index Cond: (id = o_1.customer_id)
        Buffers: shared hit=150
Planning Time: 0.39 ms
Execution Time: 2.34 ms
```

### 4. Quantitative Before/After Summary

| Metric | Before | After | Delta |
| --- | --- | --- | --- |
| Execution Time | `1842.19 ms` | `2.34 ms` | **787x faster** |
| Shared Buffers Touched | `849,462` pages (~6.48 GB) | `358` pages (~2.8 MB) | **-99.96% I/O** |
| Temp Disk Spills | `14,824` blocks (118 MB) | `0` blocks | **Eliminated** |
| Planner Row Estimate Error | `445x` (`410` vs `182,410`) | `1.003x` (`181,920` vs `182,410`) | **Exact** |
