# Kafka, Redpanda & Flink Streaming Invariants Reference

## 1. Producer & Consumer Production Configuration Matrix

| Role | Parameter | Production Value | Failure Prevented |
| --- | --- | --- | --- |
| **Producer** | `acks` | `all` (`-1`) | Prevents acknowledged message loss on leader crash before follower replication. |
| **Producer** | `enable.idempotence` | `true` | Prevents duplicate frames and out-of-order retries via broker sequence numbers. |
| **Producer** | `max.in.flight.requests.per.connection` | `<= 5` | Required upper bound for Kafka idempotent ordering guarantee. |
| **Producer** | `compression.type` | `lz4` or `zstd` | Cuts broker network & disk I/O 3–5x; pair with `linger.ms=10..50` and `batch.size=65536`. |
| **Producer** | `delivery.timeout.ms` | `120000` (2 min) | Bounds retry window cleanly instead of hanging indefinitely on partition outage. |
| **Consumer** | `enable.auto.commit` | `false` | Eliminates at-most-once silent loss when worker dies after auto-commit before DB write. |
| **Consumer** | `auto.offset.reset` | `earliest` (new groups) | Prevents silently skipping unconsumed backlog when a new consumer group initializes. |
| **Consumer** | `isolation.level` | `read_committed` | Hides aborted transactional producer messages when consuming EOS topics. |
| **Consumer** | `partition.assignment.strategy` | `CooperativeStickyAssignor` | Eliminates stop-the-world rebalance pauses across unaffected partitions. |
| **Consumer** | `max.poll.records` / `max.poll.interval.ms` | `200–500` / `300000` (5 min) | Prevents false consumer eviction during slow downstream flush bursts. |

---

## 2. Schema Registry Compatibility Modes & Upgrade Sequence

| Compatibility Mode | Permitted Schema Evolutions | Mandatory Rollout Order | Recommended Use Case |
| --- | --- | --- | --- |
| **`BACKWARD`** | Delete fields; add **optional** fields with defaults | Upgrade **Consumers first**, then Producers | Default for event logs where consumers replay historical offsets. |
| **`BACKWARD_TRANSITIVE`** | Backward-compatible across **all** prior versions (not just `v-1`) | Upgrade **Consumers first**, then Producers | **Preferred default** for long-retention (> 7d) or compacted topics. |
| **`FORWARD`** | Add fields; delete **optional** fields with defaults | Upgrade **Producers first**, then Consumers | High-fanout public events where consumers lag behind producer deploys. |
| **`FULL_TRANSITIVE`** | Only add/delete **optional** fields with defaults across all versions | Either order safely | Core enterprise domain events shared by 10+ independent teams. |
| **`NONE`** | Arbitrary breaking edits | **Forbidden in production** | Local ephemeral dev sandboxes only. |

---

## 3. Partition Sizing Formula & Ordering Rules

```text
partitions = max(
    ceil(peak_throughput_mb_s / target_partition_write_mb_s),   # typically 10 MB/s per partition
    ceil(peak_consumer_concurrency_needed)                      # max parallel consumer instances
)
```

- **Hard Ordering Rule**: Kafka/Redpanda guarantees strict FIFO ordering **only within a single partition**. Never increase partition count on an active key-ordered topic without draining/migrating to a new versioned topic (`orders.events.v2`), because `murmur2(key) % P_new != murmur2(key) % P_old`.
- **Compacted Topics (`cleanup.policy=compact`)**: Tombstone deletions MUST emit `key = entity_id, value = null` and set `delete.retention.ms` > maximum consumer downtime so offline consumers observe tombstones before compaction purges them.

---

## 4. Apache Flink Event-Time Watermark & Checkpoint Guardrails

| Flink Setting | Recommended Baseline | Operational Rationale |
| --- | --- | --- |
| **Watermark Strategy** | `forBoundedOutOfOrderness(Duration.ofSeconds(L))` where `L >= P99_arrival_lag` | Balances window emit latency against late-arrival completeness. |
| **Idle Partition Timeout** | `.withIdleness(Duration.ofSeconds(60))` | Prevents one quiet Kafka partition from stalling `min(watermark)` across all parallel subtasks. |
| **Late Data Handling** | `.allowedLateness(Duration.ofMinutes(15)).sideOutputLateData(lateTag)` | Re-emits updated window results within grace window and preserves ultra-late records for audit/backfill. |
| **State Backend** | `EmbeddedRocksDBStateBackend` (incremental checkpoints enabled) | Bounds JVM heap usage for large keyed windows (`> 10 GB` state) and speeds checkpoint upload. |
| **Checkpoint Config** | `interval=60s`, `minPauseBetweenCheckpoints=30s`, `checkpointTimeout=180s`, `EXACTLY_ONCE` | Prevents checkpoint queuing backpressure while guaranteeing consistent Kafka offset + RocksDB snapshots. |
| **State TTL** | `StateTtlConfig.newBuilder(Duration.ofDays(7)).cleanupInRocksdbCompactFilter(1000)` | Eliminates unbounded state growth on deduplication keys and session windows. |

---

## 5. Poison-Pill vs. Transient Error Routing Decision Table

| Exception Category | Example Cause | Action | Offset Advance? |
| --- | --- | --- | --- |
| **Deserialization / Schema Fault** | Corrupt Avro magic byte, invalid UTF-8, missing mandatory `event_id` | Produce raw bytes + metadata headers to `<topic>.dlq` (`acks=all`) | **Yes**, only after DLQ ack succeeds |
| **Business Validation Fault** | Negative quantity, unknown enum version outside contract | Produce to `<topic>.dlq` with `x-dlq-error-class=ValidationError` | **Yes**, after DLQ ack |
| **Transient Downstream Outage** | Postgres connection reset, ClickHouse 503, network timeout | Pause partition (`consumer.pause`), exponential backoff retry (`1s..60s`), alert if `lag > SLA` | **No** (replay once sink recovers) |
| **Duplicate Replayed Event** | Rebalance replay after sink committed before offset commit | Sink `ON CONFLICT (event_id) DO NOTHING` / monotonic version check | **Yes** (idempotent no-op) |
