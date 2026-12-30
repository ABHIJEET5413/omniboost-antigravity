# Time-Series Hypertables, ClickHouse & Event Sourcing Playbook

Deep reference for chunk sizing, columnar compression tuning, continuous aggregate refresh watermarks, optimistic event-stream persistence, snapshot cadence, and zero-downtime projection rebuilds.

## 1. Time-Series Partitioning & Chunk Sizing Formulas

### TimescaleDB `chunk_time_interval` Calibration

Target every active chunk (heap + B-tree indexes) to occupy `<= 25%` of host RAM (leaving room for OS page cache, query work memory, and concurrent connections):

```text
chunk_bytes_per_day = rows_per_day * (avg_row_bytes + index_overhead_bytes_per_row)
max_chunk_bytes     = 0.25 * host_ram_bytes / active_hypertables
target_interval     = floor_standard_unit(max_chunk_bytes / chunk_bytes_per_day)
```

| Ingest Rate | Row + Index Size | Daily Volume | Recommended `chunk_time_interval` (32 GB RAM) | Compression Policy After |
| --- | --- | --- | --- | --- |
| `100` rows/sec | `180 B` | `1.55 GB/day` | `INTERVAL '1 day'` | `INTERVAL '7 days'` |
| `5,000` rows/sec | `180 B` | `77.7 GB/day` | `INTERVAL '2 hours'` | `INTERVAL '24 hours'` |
| `50,000` rows/sec | `140 B` | `604 GB/day` | `INTERVAL '15 minutes'` | `INTERVAL '6 hours'` |
| Low-volume audit (`5` rows/sec) | `320 B` | `138 MB/day` | `INTERVAL '7 days'` | `INTERVAL '30 days'` |

### ClickHouse `MergeTree` Partitioning & Sorting Key Matrix

| Design Axis | Recommended Pattern | Failure Mode If Misconfigured |
| --- | --- | --- |
| `PARTITION BY` | `toYYYYMM(recorded_at)` (12–36 partitions kept hot) | Per-hour or high-cardinality user partitions explode part counts (`> 300` parts triggers `TOO_MANY_PARTS`) |
| `ORDER BY` (Primary Key) | `(tenant_id, metric_key, toStartOfHour(recorded_at), recorded_at)` | Putting raw nanosecond `recorded_at` first forces full granule scans on tenant-filtered queries |
| Insert Batching | Buffer `5,000–50,000` rows per insert or enable `async_insert = 1` + `wait_for_async_insert = 1` | Row-by-row inserts saturate background merge threads and exhaust disk IOPS |
| Column Codecs | `recorded_at DateTime64(3) CODEC(DoubleDelta, ZSTD(1))`, `value Float64 CODEC(Gorilla, ZSTD(1))`, `metric LowCardinality(String)` | Raw `LZ4` on float telemetry yields `~2x` vs `8x–15x` with delta/Gorilla + ZSTD |
| Retention TTL | `TTL recorded_at + INTERVAL 90 DAY DELETE` with `SETTINGS ttl_only_drop_parts = 1` | Row-level TTL mutations rewrite huge parts and spike compaction I/O |

## 2. TimescaleDB Compression `segmentby` / `orderby` Guidelines

TimescaleDB packs up to `1,000` rows per compressed mini-batch per unique `segmentby` value:

- **Good `segmentby`**: Columns filtered with `=` in almost every query that accumulate `>= 100` rows per chunk (e.g., `tenant_id, device_id`).
- **Bad `segmentby`**: Monotonic IDs (`reading_id`), timestamps, or high-cardinality tags with `< 10` rows per chunk (results in bloated segments and poor compression ratios `< 2x`).
- **Optimal `orderby`**: Match the dominant time-range query direction (`recorded_at DESC, sequence_no DESC`).
- **Backfill compatibility**: On TimescaleDB 2.11+, compressed chunks accept sparse inserts/updates, but bulk backfills should decompress target chunks (`decompress_chunk`), load sorted rows, and recompress (`compress_chunk`).

## 3. Continuous Aggregates & Late-Arrival Watermarks

When edge sensors buffer data offline for up to `L` minutes before uploading:

- Set `start_offset = L + 2 * bucket_width` so late events still trigger bucket recomputation during scheduled refreshes.
- Set `end_offset = 1 * bucket_width` (never `0`) so the actively mutating current bucket is queried live via `materialized_only = false` (real-time aggregate) instead of being repeatedly rewritten every minute.
- Keep continuous aggregate expressions strictly algebraic (`sum`, `count`, `min`, `max`, TimescaleDB `percentile_agg` / `stats_agg`)—never `AVG()` across pre-averaged buckets (always store `sum_val` and `sample_count` or `stats_agg`).

## 4. Append-Only Event Store Schema & Concurrency Contract

Canonical PostgreSQL event-log table design:

| Column | Type | Constraint / Role |
| --- | --- | --- |
| `global_seq` | `BIGINT GENERATED ALWAYS AS IDENTITY` | Primary key; strictly monotonic global cursor for projection workers |
| `stream_id` | `TEXT NOT NULL` | Aggregate identifier (`order:<uuid>`) |
| `stream_version` | `INTEGER NOT NULL CHECK (stream_version > 0)` | `UNIQUE (stream_id, stream_version)` enforces optimistic concurrency |
| `event_id` | `UUID NOT NULL` | `UNIQUE (stream_id, event_id)` guarantees idempotent retry safety |
| `event_type` | `TEXT NOT NULL` | Immutable verb-past-tense name (`OrderItemReserved`) |
| `schema_version` | `SMALLINT NOT NULL DEFAULT 1` | Enables deterministic read-time upcasting without mutating history |
| `payload` | `JSONB NOT NULL` | Event domain payload |
| `metadata` | `JSONB NOT NULL DEFAULT '{}'::jsonb` | `correlation_id`, `causation_id`, `actor_id` |
| `recorded_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` | Ingestion wall clock |

### Snapshot Cadence & Upcaster Rules

1. **Snapshot Trigger**: Persist snapshot asynchronously or inside the command transaction when `new_version % 100 === 0` (adjust between `50` and `250` based on p95 aggregate payload size).
2. **Upcaster Chain**: Maintain pure, deterministic transformation functions `v1 -> v2 -> v3` invoked during stream read before `apply(state, event)`. Never rewrite persisted `payload` JSONB in place.
3. **Out-of-Order Global Sequence Visibility Trap (PostgreSQL)**: Because `BIGSERIAL`/`IDENTITY` sequences allocate before commit, transaction `T2` (`global_seq = 102`) can commit milliseconds before `T1` (`global_seq = 101`). Projection pollers MUST either:
   - Use PostgreSQL `pg_snapshot_xmin(pg_current_snapshot())` with an `xid8` column (`WHERE tx_id < pg_snapshot_xmin(pg_current_snapshot())`) so uncommitted lower sequences are never skipped, OR
   - Consume logical replication / EventStoreDB `$all` stream where global commit positions are strictly ordered.

## 5. Blue/Green Projection Rebuild Checklist

1. Provision `read_model_v2` and register checkpoint row `projection_name = 'orders_summary_v2'`, `last_global_seq = 0`.
2. Run batch catch-up worker (`LIMIT 2000` per transaction) with `isReplay = true` (external side-effect dispatchers disabled).
3. Monitor lag (`max(global_seq) - last_global_seq < 500`); verify aggregate parity checksums against `read_model_v1` where schema overlaps.
4. Atomically swap reader pointer (`ALTER VIEW orders_summary_active AS SELECT * FROM read_model_v2`) inside a brief lock-timeout guarded transaction (`SET LOCAL lock_timeout = '2s'`).
5. Retain `read_model_v1` for 24–72 hours as a fast rollback target before dropping.
