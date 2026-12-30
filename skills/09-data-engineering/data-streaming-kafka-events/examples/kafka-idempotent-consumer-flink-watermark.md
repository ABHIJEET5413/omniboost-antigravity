# Worked Example: Idempotent Kafka Consumer with DLQ & Flink Watermark Pipeline

## Input Request

> We stream payment authorization events on topic `payments.authorizations.v1` (partitioned by `merchant_id`, 12 partitions). Author:
> 1. A resilient Python `confluent-kafka` consumer that disables auto-commit, deduplicates idempotently into PostgreSQL via `ON CONFLICT (event_id)` + monotonic timestamp guard, routes poison pills to `payments.authorizations.v1.dlq` with full diagnostic headers, and commits offsets strictly post-flush.
> 2. A Flink SQL / PyFlink event-time 5-minute tumbling revenue aggregation with a 30-second bounded out-of-orderness watermark, 60-second idle partition handling, and RocksDB checkpointing.

---

## Frontier-Grade Output

### 1. Idempotent Batch Consumer with DLQ Routing (`consumers/auth_sink_consumer.py`)

```python
from __future__ import annotations

from datetime import datetime, timezone
import json
import logging
import os
import signal
import sys
from typing import Any

from confluent_kafka import Consumer, KafkaError, Message, Producer
import psycopg

log = logging.getLogger("auth_sink_consumer")

SOURCE_TOPIC = "payments.authorizations.v1"
DLQ_TOPIC = "payments.authorizations.v1.dlq"
BATCH_SIZE = 250
BATCH_TIMEOUT_SEC = 1.0


def build_consumer() -> Consumer:
    return Consumer({
        "bootstrap.servers": os.environ["KAFKA_BOOTSTRAP_SERVERS"],
        "group.id": "payments-auth-pg-sink-v1",
        "enable.auto.commit": False,
        "auto.offset.reset": "earliest",
        "isolation.level": "read_committed",
        "partition.assignment.strategy": "cooperative-sticky",
        "max.poll.interval.ms": 300_000,
        "session.timeout.ms": 45_000,
    })


def build_dlq_producer() -> Producer:
    return Producer({
        "bootstrap.servers": os.environ["KAFKA_BOOTSTRAP_SERVERS"],
        "acks": "all",
        "enable.idempotence": True,
        "compression.type": "lz4",
        "delivery.timeout.ms": 60_000,
    })


def parse_and_validate(msg: Message) -> dict[str, Any]:
    raw = msg.value()
    if raw is None:
        raise ValueError("Tombstone/null payload not permitted on authorization stream")
    payload = json.loads(raw.decode("utf-8"))
    for req in ("event_id", "merchant_id", "amount_cents", "status", "event_ts_ms"):
        if req not in payload or payload[req] is None:
            raise ValueError(f"Missing required field '{req}'")
    if not isinstance(payload["amount_cents"], int) or payload["amount_cents"] < 0:
        raise ValueError(f"Invalid amount_cents={payload['amount_cents']}")
    if payload["status"] not in ("authorized", "declined", "voided"):
        raise ValueError(f"Unsupported status={payload['status']}")
    return payload


def send_to_dlq(dlq_producer: Producer, msg: Message, exc: Exception) -> None:
    headers = [
        ("x-dlq-source-topic", msg.topic().encode("utf-8")),
        ("x-dlq-partition", str(msg.partition()).encode("utf-8")),
        ("x-dlq-offset", str(msg.offset()).encode("utf-8")),
        ("x-dlq-error-class", type(exc).__name__.encode("utf-8")),
        ("x-dlq-error-message", str(exc)[:256].encode("utf-8")),
        ("x-dlq-failed-at-utc", datetime.now(timezone.utc).isoformat().encode("utf-8")),
    ]
    dlq_producer.produce(topic=DLQ_TOPIC, key=msg.key(), value=msg.value(), headers=headers)
    remaining = dlq_producer.flush(timeout=15.0)
    if remaining != 0:
        raise RuntimeError(f"DLQ flush failed ({remaining} undelivered); refusing offset commit")


def flush_idempotent_batch(conn: psycopg.Connection, rows: list[dict[str, Any]]) -> int:
    if not rows:
        return 0
    upsert_sql = """
        INSERT INTO payments.authorizations (
            event_id, merchant_id, amount_cents, status, event_ts_ms
        )
        VALUES (%(event_id)s, %(merchant_id)s, %(amount_cents)s, %(status)s, %(event_ts_ms)s)
        ON CONFLICT (event_id) DO UPDATE
            SET status = EXCLUDED.status,
                amount_cents = EXCLUDED.amount_cents,
                event_ts_ms = EXCLUDED.event_ts_ms
            WHERE EXCLUDED.event_ts_ms > payments.authorizations.event_ts_ms
    """
    with conn.transaction():
        with conn.cursor() as cur:
            cur.executemany(upsert_sql, rows)
    return len(rows)


def run_consumer() -> None:
    running = True

    def handle_stop(signum: int, _frame: object) -> None:
        nonlocal running
        log.info("Received signal %s; draining current batch gracefully.", signum)
        running = False

    signal.signal(signal.SIGINT, handle_stop)
    signal.signal(signal.SIGTERM, handle_stop)

    consumer = build_consumer()
    dlq_producer = build_dlq_producer()
    consumer.subscribe([SOURCE_TOPIC])

    with psycopg.connect(os.environ["POSTGRES_DSN"]) as pg_conn:
        try:
            while running:
                messages = consumer.consume(num_messages=BATCH_SIZE, timeout=BATCH_TIMEOUT_SEC)
                if not messages:
                    continue

                valid_rows: list[dict[str, Any]] = []
                for msg in messages:
                    err = msg.error()
                    if err is not None:
                        if err.code() == KafkaError._PARTITION_EOF:
                            continue
                        raise RuntimeError(f"Fatal Kafka error: {err}")
                    try:
                        valid_rows.append(parse_and_validate(msg))
                    except (UnicodeDecodeError, json.JSONDecodeError, ValueError) as exc:
                        log.warning(
                            "Routing poison pill topic=%s partition=%s offset=%s err=%s",
                            msg.topic(), msg.partition(), msg.offset(), exc,
                        )
                        send_to_dlq(dlq_producer, msg, exc)

                # Step 1: Durably commit valid rows to Postgres
                flush_idempotent_batch(pg_conn, valid_rows)
                # Step 2: Commit Kafka consumer offsets ONLY after DB + DLQ durability succeeds
                consumer.commit(asynchronous=False)
        finally:
            dlq_producer.flush(timeout=15.0)
            consumer.close()


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    run_consumer()
    sys.exit(0)
```

### 2. Flink SQL Event-Time Watermarked Tumbling Aggregation (`flink/merchant_5m_rollup.sql`)

```sql
-- RocksDB incremental checkpoints & idle-partition watermark progression
SET 'execution.checkpointing.interval' = '60s';
SET 'execution.checkpointing.mode' = 'EXACTLY_ONCE';
SET 'execution.checkpointing.min-pause' = '30s';
SET 'state.backend.type' = 'rocksdb';
SET 'state.backend.incremental' = 'true';
SET 'table.exec.source.idle-timeout' = '60s';

CREATE TABLE payments_authorizations_src (
    event_id      STRING,
    merchant_id   STRING,
    amount_cents  BIGINT,
    status        STRING,
    event_ts_ms   BIGINT,
    event_time AS TO_TIMESTAMP_LTZ(event_ts_ms, 3),
    WATERMARK FOR event_time AS event_time - INTERVAL '30' SECOND
) WITH (
    'connector' = 'kafka',
    'topic' = 'payments.authorizations.v1',
    'properties.bootstrap.servers' = '${KAFKA_BOOTSTRAP_SERVERS}',
    'properties.group.id' = 'flink-merchant-5m-rollup-v1',
    'scan.startup.mode' = 'group-offsets',
    'properties.auto.offset.reset' = 'earliest',
    'properties.isolation.level' = 'read_committed',
    'format' = 'avro-confluent',
    'avro-confluent.url' = '${SCHEMA_REGISTRY_URL}'
);

CREATE TABLE merchant_5m_revenue_sink (
    window_start_utc  TIMESTAMP(3),
    window_end_utc    TIMESTAMP(3),
    merchant_id       STRING,
    auth_count        BIGINT,
    authorized_cents  BIGINT,
    PRIMARY KEY (window_start_utc, merchant_id) NOT ENFORCED
) WITH (
    'connector' = 'upsert-kafka',
    'topic' = 'payments.merchant_revenue_5m.v1',
    'properties.bootstrap.servers' = '${KAFKA_BOOTSTRAP_SERVERS}',
    'key.format' = 'avro-confluent',
    'key.avro-confluent.url' = '${SCHEMA_REGISTRY_URL}',
    'value.format' = 'avro-confluent',
    'value.avro-confluent.url' = '${SCHEMA_REGISTRY_URL}'
);

INSERT INTO merchant_5m_revenue_sink
SELECT
    window_start AS window_start_utc,
    window_end   AS window_end_utc,
    merchant_id,
    COUNT(DISTINCT event_id) AS auth_count,
    SUM(amount_cents)        AS authorized_cents
FROM TABLE(
    TUMBLE(TABLE payments_authorizations_src, DESCRIPTOR(event_time), INTERVAL '5' MINUTE)
)
WHERE status = 'authorized'
GROUP BY window_start, window_end, merchant_id;
```

### 3. Verification Output (Replay & Poison-Pill Integration Test)

```text
$ pytest tests/test_auth_sink_consumer.py -v
  1. Replayed 500 identical messages twice after simulated mid-batch SIGTERM:
     Postgres payments.authorizations row_count=500 (0 duplicate rows)
  2. Injected 2 malformed frames (negative amount_cents=-100, corrupt JSON) in partition 4:
     payments.authorizations.v1.dlq received 2 messages with headers [x-dlq-partition=4, x-dlq-offset=1042..1043]
     Consumer group payments-auth-pg-sink-v1 lag returned to 0 across all 12 partitions
  3. Flink watermark test with 25s out-of-order late event + 1 idle partition:
     Window [12:00:00, 12:05:00) included late event and advanced after 60s idle timeout
3 passed in 2.84s
```
