---
name: db-timeseries-event-sourcing
category: 06-databases-storage
tags: [timescaledb, clickhouse, event-sourcing, hypertables, projections]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Architects high-throughput time-series storage and append-only event stores across
  TimescaleDB, ClickHouse, PostgreSQL event logs, and EventStoreDB with calibrated
  chunk partitioning, columnar compression, continuous aggregates, optimistic stream
  concurrency, aggregate snapshots, and idempotent projection rebuilds.
  Use when designing TimescaleDB hypertables, ClickHouse MergeTree tables, time-chunk
  retention or compression policies, continuous aggregate rollups, append-only event
  streams with expected_version concurrency checks, aggregate snapshot cadences, or
  checkpointed read-model projection rebuilds.
  Do not use when tuning general OLTP B-tree schemas (use db-postgres-schema-indexing),
  diagnosing EXPLAIN ANALYZE query plans (use db-query-plan-optimization), configuring
  ACID isolation or row locks for mutable rows (use db-transactions-locking), modeling
  MongoDB or DynamoDB document collections (use db-nosql-document-modeling), automating
  WAL archiving and PITR backups (use db-backup-restore-dr), or engineering Kafka topic
  partitioning and consumer groups (use data-streaming-kafka-events).
---

# Time-Series & Append-Only Event Sourcing

Engineer append-heavy telemetry and immutable domain event ledgers so write throughput stays linear, historical storage compresses cleanly, aggregate writes reject concurrent races deterministically, and read-model projections rebuild without downtime or drift.

## Pre-Flight Inspection Gate

Before defining hypertables, MergeTree tables, or event streams:

1. **Quantify Ingest & Cardinality Envelope**: Capture peak writes/sec, average row bytes, tag/series cardinality (e.g., distinct `device_id` or `tenant_id` count), retention window, and late-arriving data skew (e.g., offline IoT devices reporting up to `2 hours` late).
2. **Audit Existing Time-Series or Event Engine**: Inspect database extensions (`SELECT extversion FROM pg_extension WHERE extname = 'timescaledb'`), ClickHouse table engines (`MergeTree`, `ReplacingMergeTree`, `AggregatingMergeTree`), or EventStoreDB cluster settings.
3. **Profile Aggregate Stream Lengths & Replay SLA**: Measure median and p99 events per `stream_id`, total global event volume, and maximum acceptable rebuild window for downstream projections.
4. **Verify Schema Versioning Contract**: Confirm every event payload carries an explicit `schema_version` integer and an idempotent `event_id` (UUIDv7/UUIDv4) before writing append handlers.

## Deterministic Execution Protocol

Execute these six engineering stages (consult [references/hypertable-and-eventstore-playbook.md](references/hypertable-and-eventstore-playbook.md)):

1. **Size Time-Chunk Partitions Mathematically**:
   - **TimescaleDB**: Set `chunk_time_interval` so active chunks plus their B-tree indexes consume `<= 25%` of available host RAM (typically `1 day` to `7 days` for moderate telemetry, `1 hour` to `6 hours` for > 50k rows/sec).
   - **ClickHouse**: Keep `PARTITION BY` coarse (`toYYYYMM(recorded_at)` or `toYYYYMMDD`) so each partition receives substantial batch inserts (`>= 1,000` rows per batch) and active parts remain `< 300` per partition; order primary key `ORDER BY (tenant_id, metric_name, recorded_at)` from low-to-medium cardinality filters to timestamp.
2. **Automate Columnar Compression & Partition-Drop Retention**:
   - **TimescaleDB**: Enable native compression on chunks older than the late-arrival window (`compress_segmentby = 'tenant_id, device_id'`, `compress_orderby = 'recorded_at DESC'`), then attach `add_compression_policy` and `add_retention_policy` so expired history drops whole chunks in milliseconds instead of generating dead tuples via `DELETE`.
   - **ClickHouse**: Attach explicit column codecs (`Delta`/`DoubleDelta`/`Gorilla` + `ZSTD`) and table-level `TTL recorded_at + INTERVAL 90 DAY DELETE` with `ttl_only_drop_parts = 1`.
3. **Materialize Continuous Aggregates With Late-Data Watermarks**:
   - Precompute 1-minute, 1-hour, or daily rollups via TimescaleDB `MATERIALIZED VIEW ... WITH (timescaledb.continuous)` or ClickHouse `MATERIALIZED VIEW ... TO rollup_table` (`AggregatingMergeTree` using `avgState`/`quantileTDigestState`).
   - Calibrate refresh policy `start_offset` > maximum late-arrival window and `end_offset` >= 1 bucket width so open buckets are not repeatedly re-materialized.
4. **Enforce Optimistic Stream Concurrency on Event Appends**:
   - Store events in an immutable log keyed by `UNIQUE (stream_id, stream_version)` plus a strictly monotonic `global_seq BIGSERIAL/GENERATED ALWAYS AS IDENTITY` (or EventStoreDB native `ExpectedRevision`).
   - Require every write command to supply `expected_version` (`0` for new stream creation, `N` for existing stream). Execute the batch insert atomically; map unique-constraint violations (`23505`) or `WrongExpectedVersion` directly to a deterministic conflict error (`HTTP 409`) so callers reload and retry the domain invariant check.
5. **Bound Rehydration Cost With Out-of-Band Snapshots**:
   - Keep snapshots in a separate `aggregate_snapshots (stream_id, stream_version, state_jsonb, created_at)` table—never mutate or delete historical events.
   - Persist a snapshot whenever `current_version - last_snapshot_version >= snapshot_interval` (typically `50`–`200` events). Rehydrate by loading the latest snapshot `<= target_version` and applying only the trailing delta events (`stream_version > snapshot_version`).
6. **Run Checkpointed, Idempotent Projection Rebuilds**:
   - Advance each read model strictly by `global_seq` order, updating the read-model row and `projection_checkpoints (projection_name, last_global_seq)` inside the **same database transaction** (or deduplicating via deterministic event-ID keys in external stores).
   - For breaking read-model schema changes, build into a shadow table (`orders_view_v2`), catch up to live head via cursor replay, verify row checksums, and execute an atomic view/table swap.

## Quantitative & Structural Guardrails

- **Active Chunk RAM Cap**: TimescaleDB hot chunks + indexes must stay `<= 25%` of PostgreSQL host RAM; ClickHouse active parts must stay `< 300` per partition with batch sizes `>= 1,000` rows.
- **Zero Row-Level Retention Deletes**: `0` scheduled `DELETE FROM telemetry WHERE ts < ...` sweeps on tables exceeding `10M` rows; `100%` of expiration uses chunk/partition drop policies.
- **100% Optimistic Concurrency Coverage**: Every event-stream append enforces `expected_version` via `UNIQUE (stream_id, stream_version)` or EventStoreDB `ExpectedRevision` and deduplicates retries via `UNIQUE (stream_id, event_id)`.
- **Bounded Aggregate Rehydration**: Rebuilding any live aggregate reads `<= 200` delta events past its latest snapshot (`O(K)` bounded memory and latency).
- **100% Deterministic Replay Parity**: Truncating a projection table and replaying `global_seq 1..N` produces identical read-model counts, balances, and timestamps with `0` side-effect leaks (emails/webhooks never fire during replay).

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Executing `UPDATE` or `DELETE` against historical rows in an append-only event store to "fix" bad state—always append a compensating event or upcast on read.
- **Strictly Forbidden**: Using single-row `INSERT` loops into ClickHouse `MergeTree` tables at > 5 req/sec, which triggers `Too many parts (300)` write stalls.
- **Strictly Forbidden**: Choosing a high-cardinality unique UUID column (e.g., `event_id`) as TimescaleDB `compress_segmentby`, which collapses compression ratio toward `1.0x` by creating 1-row segments.
- **Strictly Forbidden**: Appending domain events without checking `expected_version`, silently allowing concurrent commands to double-spend balances or violate aggregate invariants.
- **Strictly Forbidden**: Triggering external HTTP calls, payment charges, or emails inside synchronous projection replay handlers without guarding against historical rebuild mode.

## Progressive References & Worked Example

- Chunk sizing formulas, ClickHouse codec matrix, compression tuning & event-store upcaster blueprint: [references/hypertable-and-eventstore-playbook.md](references/hypertable-and-eventstore-playbook.md)
- Complete worked example (TimescaleDB IoT hypertable + optimistic PostgreSQL event store with snapshots & projection rebuild): [examples/timescale-telemetry-and-event-stream.md](examples/timescale-telemetry-and-event-stream.md)
