# Apache Airflow & Dagster Production Orchestration Reference Matrix

## 1. Control-Plane Primitives Mapping (Airflow 2.8+ vs. Dagster 1.7+)

| Orchestration Concern | Apache Airflow 2.8+ | Dagster 1.7+ | Non-Negotiable Rule |
| --- | --- | --- | --- |
| **Logical Time Slice** | `data_interval_start`, `data_interval_end`, `ds`, `ts` | `TimeWindowPartitionsDefinition` -> `context.partition_time_window` | Never read wall-clock `datetime.now()` for data boundaries. |
| **Artifact Lineage** | Datasets (`outlets=[Dataset("s3://...")]`) & OpenLineage | `@asset(deps=[...])` + `MaterializeResult(metadata={...})` | Declare explicit upstream/downstream data dependencies; avoid cron-offset guessing. |
| **External Wait / Trigger** | Deferrable Operator (`deferrable=True`) or `mode="reschedule"` | `@sensor(minimum_interval_seconds=60)` + `cursor` + `run_key` | Never occupy synchronous worker slots while polling external files or APIs. |
| **Retry & Backoff** | `retries=3`, `retry_exponential_backoff=True`, `max_retry_delay=timedelta(minutes=30)` | `RetryPolicy(max_retries=3, delay=60, backoff=Backoff.EXPONENTIAL, jitter=Jitter.PLUS_MINUS)` | Add jitter/backoff so downstream warehouses or REST APIs do not suffer synchronized retry storms. |
| **Concurrency Guard** | `pool="warehouse_writes"`, `max_active_runs=2`, `max_active_tasks=8` | `op_tags={"dagster/concurrency_key": "warehouse_writes"}` + `BackfillPolicy.single_run()` | Cap simultaneous partition writes to protect warehouse slots and API rate limits. |
| **External Compute** | `KubernetesPodOperator`, `EmrServerlessStartJobOperator`, `BashOperator` -> dbt | Dagster Pipes (`PipesK8sClient`, `PipesSubprocessClient`), `dagster-dbt` | Keep orchestrator Python processes lightweight (`< 512 MB` RAM); run Spark/dbt/ML out-of-process. |
| **Freshness & SLA** | `sla=timedelta(hours=1)` + `sla_miss_callback` / `on_failure_callback` | `AutomationCondition` / `FreshnessCheck` + `@run_failure_sensor` | Route alerts with `run_id`, `partition_key`, `asset_key`, and direct UI log link. |

---

## 2. Airflow Sensor Mode Selection Guide

| Sensor Mode | Worker Slot Occupied While Waiting? | Requires Triggerer Daemon? | When Permitted | Required Guardrails |
| --- | --- | --- | --- | --- |
| **`deferrable=True`** | **No** (async `asyncio` coroutine in Triggerer) | Yes | **Default choice** for S3/GCS/Snowflake/HTTP/Time waits > 10s | Set `timeout` (`<= 14400s`), monitor Triggerer health & heartbeat. |
| **`mode="reschedule"`** | **No** (releases slot between checks) | No | When no deferrable provider exists and wait > 60s | Set `poke_interval >= 120` (avoid scheduler churn) and finite `timeout`. |
| **`mode="poke"`** | **Yes** (blocks slot continuously) | No | Strictly waits `< 60s` with `poke_interval <= 15` | Never deploy with `timeout > 300s`; verify `pool` has spare slots. |

---

## 3. DAG Parse Performance & CI Integrity Checklist

Run an automated pytest suite on every pull request touching `dags/` or `orchestration/`:

| Gate | Concrete Assertion | Failure Consequence |
| --- | --- | --- |
| **Zero Import Errors** | `len(DagBag(include_examples=False).import_errors) == 0` | Blocks PR merge; catches syntax errors and missing wheels before deploy. |
| **Parse Latency Ceiling** | Every DAG file parses in `< 500ms` (measured via `dagbag.dagbag_stats`) | Prevents Airflow `dag-processor` timeouts and stale scheduler cycles. |
| **Mandatory Metadata** | Every DAG sets `owner` (not `"airflow"`), `tags` (>= 1 domain tag), `retries >= 2`, `execution_timeout` | Blocks unowned, infinite-hang, or zero-retry pipelines. |
| **Catchup & Start Date Guard** | `start_date` is static timezone-aware UTC (`pendulum.datetime(2025, 1, 1, tz="UTC")`); `catchup=False` unless `max_active_runs <= 3` | Eliminates dynamic `days_ago()` drift and accidental backfill floods. |
| **No Top-Level Network I/O** | Monkeypatch `socket.socket` to raise in DAG-parse pytest fixture | Proves 0 accidental DB, HTTP, or `Variable.get()` calls at import time. |
| **Dagster Definitions Load** | `defs.validate_loadable()` + `materialize_to_memory` smoke test with mocked resource | Catches broken asset dependency graphs, duplicate keys, and bad partition mappings. |

---

## 4. Partition Backfill Safety Checklist

1. **Idempotent Sink Write**: Every partition task writes exclusively to partition `P` using `INSERT OVERWRITE` / atomic `DELETE WHERE dt = P` + `INSERT` / deterministic object-key prefix overwrite (`s3://bucket/layer/dt=YYYY-MM-DD/part-000.parquet`).
2. **Range vs. Per-Partition Backfill**:
   - Use **per-partition runs** (`BackfillPolicy.multi_run(max_partitions_per_run=1)`) when downstream APIs require strict per-day isolation or memory stays small.
   - Use **batched single-run backfills** (`BackfillPolicy.single_run()`) when warehouses like Snowflake/BigQuery charge per query/minimum 60s warehouse wake-up and can rewrite a 30-day range in one SQL statement.
3. **Downstream Cascade Isolation**: When backfilling historical partitions, verify whether downstream email/webhook notification tasks are guarded by `if data_interval_end >= now - timedelta(hours=24)` or explicitly excluded via `dag_run.run_type != DagRunType.BACKFILL` so historical replays never trigger customer alerts.
4. **Deterministic Sensor Run Keys**: In Dagster sensors, set `run_key=f"{bucket}:{object_key}:{etag}"` so sensor restarts or daemon failovers never schedule duplicate runs for the same landing file.

---

## 5. Dynamic Task Mapping & Fan-Out Limits

| Pattern | Airflow 2.8+ Syntax | Dagster 1.7+ Syntax | Safety Bound |
| --- | --- | --- | --- |
| **Bounded Fan-Out** | `process_chunk.override(max_active_tis_per_dag=8).expand(uri=uris)` | `DynamicPartitionsDefinition` + `op_tags={"dagster/concurrency_key": "chunk_proc"}` | Cap mapped task count `<= 256` per run; chunk larger lists into batched manifests. |
| **Empty Upstream Safety** | Upstream returns `[]` -> mapped task cleanly enters `SKIPPED` | Sensor returns `SkipReason(...)` | Always test `0`-element fan-out so downstream reducers use `trigger_rule="none_failed_min_one_success"` or handle empty aggregates. |
| **Failure Isolation** | `retries=3`, `execution_timeout=timedelta(minutes=15)` on mapped task | `RetryPolicy` per dynamic asset op | Re-run only failed mapped indexes (`airflow tasks clear --map-index N`) rather than restarting the full DAG run. |

---

## 6. Production Alerting, Heartbeat & Scheduler Hygiene

| Component | Metric / Signal | Alert Threshold | Immediate Mitigation |
| --- | --- | --- | --- |
| **Airflow Scheduler** | `scheduler_heartbeat` / `dag_processing.total_parse_time` | Heartbeat stale `> 60s` or parse loop `> 30s` | Profile slow DAG files via `airflow dags report`; remove top-level imports & DB calls. |
| **Airflow Triggerer** | `triggers.running` & heartbeat lag | Heartbeat stale `> 60s` | Restart Triggerer replicas; deferrable sensors resume cleanly from persisted DB triggers. |
| **Pool Saturation** | `pool.queued_slots` > `pool.open_slots` sustained | Queued `> 15 min` on Tier-1 pool | Inspect long-running tasks missing `execution_timeout` or accidental `mode="poke"` sensors. |
| **Dagster Daemon** | `dagster_daemon_sensor_tick_duration` | Sensor tick `> 30s` | Paginate S3/API listing inside sensor; persist cursor every batch (`<= 100` keys per tick). |
| **Data Freshness SLA** | `sla_miss_callback` / Dagster `FreshnessCheck` | Tier-1 mart overdue `> 1x` SLA window | Page on-call with exact `partition_key`, upstream failing task ID, and direct log permalink. |

