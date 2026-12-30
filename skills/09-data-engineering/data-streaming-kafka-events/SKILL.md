---
name: data-streaming-kafka-events
category: 09-data-engineering
tags: [kafka, redpanda, flink, schema-registry, event-streaming]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Designs fault-tolerant event-streaming pipelines on Kafka, Redpanda, Flink, and ksqlDB
  enforcing per-key partition ordering, Schema Registry compatibility, at-least-once
  idempotent sinks, event-time watermarks, and dead-letter topic isolation.
  Use when architecting Kafka or Redpanda topic partitioning and key ordering invariants,
  enforcing Schema Registry BACKWARD or FULL compatibility, tuning consumer-group manual
  offset commits with idempotent sink deduplication, configuring Flink/ksqlDB event-time
  watermarks and allowed lateness, or routing poison-pill events to DLQ topics.
  Do not use when scheduling batch Airflow or Dagster DAGs (use data-airflow-dagster-pipelines),
  running offline PySpark or Polars Parquet batch jobs (use data-spark-polars-scale),
  modeling warehouse dbt tables (use data-dbt-modeling-tests), authoring offline Pandera
  or Soda tabular contracts (use data-quality-contracts), or building relational SQL
  partition-replace ETL scripts (use data-idempotent-sql-etl).
---

# Event Streaming Pipelines (Kafka, Redpanda, Flink & ksqlDB)

Engineer continuous event-driven pipelines that survive broker failovers, consumer rebalances, schema upgrades, poison-pill payloads, and out-of-order network arrivals without silent data loss or duplicate state corruption.

## Pre-Flight Inspection Gate

Before creating topics, writing producer/consumer services, or deploying stateful Flink/ksqlDB jobs:

1. **Lock Ordering Domain & Throughput Envelope**: Identify the exact business entity requiring strict causal ordering (`account_id`, `order_id`, `device_id`), peak messages/sec, average serialized payload bytes, and retention SLA (`retention.ms` or `cleanup.policy=compact`) so partition counts are sized before launch—changing partition counts later breaks key-to-partition modulo routing.
2. **Audit Broker Durability & Schema Registry Policy**: Verify `replication.factor >= 3`, `min.insync.replicas >= 2`, Schema Registry mode (`BACKWARD_TRANSITIVE` or `FULL_TRANSITIVE`), and serialization format (Avro or Protobuf with integer schema IDs—avoid untyped raw JSON on high-fanout topics).
3. **Determine Event-Time Skew & Sink Delivery Semantics**: Measure P99 mobile/edge arrival lag (seconds vs. minutes vs. hours) to size watermark bounded-out-of-orderness delays, and confirm whether downstream sinks support deterministic primary-key upserts (Postgres/ClickHouse/Iceberg) or require Kafka transactional EOS (`isolation.level=read_committed`).

## Deterministic Execution Protocol

Apply these five invariants across every streaming producer, consumer, and stateful processor (consult [references/kafka-flink-streaming-invariants.md](references/kafka-flink-streaming-invariants.md) for producer/consumer config flags, compatibility rules, and rebalance tuning):

1. **Enforce Deterministic Partition Keys for Ordering Without Hot Partitions**:
   - Always supply a non-null business entity key (`key = order_id.encode("utf-8")`) whenever causal ordering matters (`Created -> Authorized -> Settled`).
   - Enable producer idempotence (`enable.idempotence=true`, `acks=all`, `max.in.flight.requests.per.connection <= 5`) so broker retries never reorder or duplicate frames inside a partition.
   - Verify no single partition receives `> 2x` average traffic; if an entity key is severely hot (e.g., global system tenant), isolate high-volume telemetry onto a separate unkeyed or sub-sharded topic.
2. **Enforce Schema Registry Wire Compatibility (`BACKWARD_TRANSITIVE` / `FULL_TRANSITIVE`)**:
   - Register every event schema in Confluent/Redpanda Schema Registry under TopicNameStrategy (`<topic>-value`) with mandatory `event_id` (UUIDv7/ULID), `event_ts_ms` (UTC epoch millis), and `schema_version` envelope metadata.
   - Require default values on all newly added Avro fields and never reuse Protobuf field numbers so consumers upgrade asynchronously without deserialization crashes.
3. **Pair Manual Offset Commits with Idempotent Sink Deduplication (At-Least-Once -> Effectively-Once)**:
   - Disable auto-commit (`enable.auto.commit=false`). Commit offsets **strictly after** the downstream sink durably flushes the batch (`commitSync()` per flushed batch or checkpoint barrier in Flink).
   - Because crashes between sink commit and offset commit replay the last batch, every sink write MUST deduplicate deterministically via `INSERT ... ON CONFLICT (event_id) DO NOTHING` / `DO UPDATE WHERE EXCLUDED.event_ts_ms > target.event_ts_ms` or stateful RocksDB deduplication with TTL.
   - Use `CooperativeStickyAssignor` (`partition.assignment.strategy`) and keep `max.poll.records` bounded so processing never exceeds `max.poll.interval.ms` (preventing endless rebalance loops).
4. **Drive Stateful Windows Strictly on Event-Time Watermarks + Side-Output Late Events**:
   - Assign timestamps from the event payload (`event_ts_ms`), never broker ingestion wall clock (`ProcessingTime`), so replays and consumer lag spikes yield identical window aggregates.
   - Configure `WatermarkStrategy.forBoundedOutOfOrderness(Duration.ofSeconds(L))` plus `withIdleness(Duration.ofSeconds(I))` (so idle partitions never freeze global watermark progression), finite `allowedLateness`, and a `.sideOutputLateData(LATE_TAG)` sink for post-watermark arrivals.
5. **Isolate Deserialization & Business Poison Pills via Structured DLQ Topics**:
   - Never let a single malformed message crash-loop a consumer partition forever or skip silently: catch non-retryable deserialization/validation faults, produce the raw bytes plus headers (`x-dlq-source-topic`, `x-dlq-partition`, `x-dlq-offset`, `x-dlq-error-class`, `x-dlq-failed-at-utc`) to `<topic>.dlq`, wait for DLQ `acks=all` confirmation, and only then advance the consumer offset.
   - Route transient downstream outages (DB timeout, HTTP 503) to exponential retry or pause/resume (`consumer.pause(partitions)`)—never send transient infra failures directly to DLQ without retry backoff.

## Quantitative & Structural Guardrails

- **Durability Baseline**: Production topics MUST configure `replication.factor >= 3`, `min.insync.replicas >= 2`, and producers MUST set `acks=all` + `enable.idempotence=true`.
- **Zero Auto-Commit Data Loss**: `enable.auto.commit=false` on 100% of production consumers; offset commits occur strictly post-sink flush.
- **Rebalance Stability**: `max.poll.interval.ms` MUST exceed `3x` worst-case batch flush latency, and `partition.assignment.strategy` MUST include `CooperativeStickyAssignor`.
- **Schema Registry Discipline**: `0` topics set to compatibility `NONE` in production; minimum `BACKWARD` (preferred `BACKWARD_TRANSITIVE` or `FULL_TRANSITIVE`).
- **Watermark Liveness & Checkpoint SLA**: Every Flink stateful job MUST configure `withIdleness(...)`, RocksDB incremental checkpoints (`interval <= 60s`), and an explicit late-event side output (`0` silent drops).

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Leaving `enable.auto.commit=true` on consumers writing to databases or object storage, silently losing messages when a worker crashes mid-batch.
- **Strictly Forbidden**: Swallowing `SerializationException` or malformed JSON inside a consumer loop without publishing the raw payload and offset headers to a DLQ topic.
- **Strictly Forbidden**: Aggregating windowed streaming metrics by `ProcessingTime` instead of event-time watermarks, producing wildly different totals whenever consumers recover from lag.
- **Strictly Forbidden**: Producing with `acks=0` or `acks=1` on financial, billing, or state-transition topics where broker leader failover silently drops acknowledged events.
- **Strictly Forbidden**: Performing unbounded synchronous HTTP calls per message inside a Kafka poll loop, tripping `max.poll.interval.ms` and causing infinite consumer-group rebalance thrashing.

## Progressive References & Worked Example

- Kafka/Redpanda producer-consumer flags, Schema Registry compatibility & Flink checkpoint matrix: [references/kafka-flink-streaming-invariants.md](references/kafka-flink-streaming-invariants.md)
- Complete worked example (idempotent Kafka consumer with Postgres dedup + DLQ router + Flink event-time watermarked aggregation): [examples/kafka-idempotent-consumer-flink-watermark.md](examples/kafka-idempotent-consumer-flink-watermark.md)
