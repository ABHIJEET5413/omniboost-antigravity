---
name: data-airflow-dagster-pipelines
category: 09-data-engineering
tags: [airflow, dagster, orchestration, dag-scheduling, asset-lineage]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Architects deterministic, partition-parameterized workflow orchestrators in Apache Airflow
  and Dagster with fast DAG parsing, reschedule/deferrable sensors, asset lineage, and
  bounded retry/SLA policies.
  Use when authoring Airflow DAGs or Dagster software-defined assets, parameterizing
  backfill intervals via data_interval_start or context.partition_key, tuning sensor
  reschedule or deferrable modes, wiring exponential retry backoff and SLA alerts, or
  eliminating heavy top-level DAG parse overhead.
  Do not use when building dbt SQL/YAML model layers (use data-dbt-modeling-tests),
  writing standalone SQL ETL merge scripts (use data-idempotent-sql-etl), tuning PySpark
  or Polars dataframe execution plans (use data-spark-polars-scale), enforcing Great
  Expectations or Soda dataset contracts (use data-quality-contracts), or operating
  continuous Kafka/Flink event streams (use data-streaming-kafka-events).
---

# Production Orchestration with Apache Airflow & Dagster

Treat the orchestrator strictly as a deterministic control plane—never a compute engine—so historical backfills replay cleanly, scheduler parse loops stay sub-second, and external waits never starve worker slots.

## Pre-Flight Inspection Gate

Before authoring or modifying an Airflow DAG or Dagster asset definition:

1. **Inspect Orchestrator Version & Executor Topology**: Check Airflow version (`>= 2.7`), executor (`KubernetesExecutor`, `CeleryExecutor`, `LocalExecutor`), pool limits, and triggerer availability—or Dagster version (`>= 1.6`), `Definitions` entrypoints, IO Managers, and daemon configuration (`dagster.yaml`).
2. **Verify Partition Cadence & Timezone Anchor**: Confirm the logical interval boundary (hourly/daily/weekly in UTC), catchup/backfill policy, and exact upstream arrival window so every run targets an immutable slice `[data_interval_start, data_interval_end)`.
3. **Audit Worker Slot & External API Quotas**: Identify pool concurrency caps (`max_active_runs`, `max_active_tasks`, Dagster `ConcurrencyKey` / `tag_concurrency_limits`) before declaring dynamic task mapping or multi-partition backfills.

## Deterministic Execution Protocol

Apply these five engineering disciplines on every orchestrated pipeline (consult [references/airflow-dagster-orchestration-matrix.md](references/airflow-dagster-orchestration-matrix.md) for side-by-side Airflow vs. Dagster syntax and tuning tables):

1. **Keep Module Top-Level Parse Zero-I/O and Sub-500ms**:
   - Never execute database queries, HTTP calls, `Variable.get()` (Airflow), S3 listings, or heavy `pandas`/`torch` imports at module top-level during DAG/code-location import.
   - Defer runtime lookups into task bodies, Jinja templates (`{{ var.value.my_key }}`), Airflow `Connection.get_connection_from_secrets`, or Dagster `ConfigurableResource` methods invoked only at execution time.
2. **Parameterize Every Task Strictly by Logical Partition Window**:
   - **Airflow**: Derive all date/time filters exclusively from `data_interval_start`, `data_interval_end`, `logical_date`, or `ds`—never `datetime.now()` or `date.today()`. Pass explicit boundaries into operators and SQL templates.
   - **Dagster**: Bind assets to `DailyPartitionsDefinition` / `HourlyPartitionsDefinition` / `TimeWindowPartitionsDefinition`, reading `context.partition_time_window` inside the asset body and emitting structured `MaterializeResult(metadata=...)` lineage metrics.
   - Enforce re-run idempotency per partition: overwrite partition prefixes (`s3://bucket/table/dt=2025-05-01/`) atomically or write via staging path + swap so clearing a task or re-running a backfill never duplicates records.
3. **Eliminate Worker Deadlocks with `reschedule` or Deferrable Sensors**:
   - Never run blocking sensors in `mode="poke"` for waits exceeding 60 seconds; use `deferrable=True` (backed by Airflow Triggerer) or `mode="reschedule"` with explicit `poke_interval`, `timeout`, and `soft_fail=False` (unless skip semantics are intentionally required).
   - In Dagster, implement lightweight `@sensor` or `@asset_sensor` ticks with durable cursor checkpoints (`context.update_cursor(...)`) that yield `RunRequest(run_key=...)` deduplicated by deterministic `run_key`.
4. **Separate Control Plane from Heavy Compute & Pass References, Not Payloads**:
   - Pass immutable object-storage URIs (`s3://...`, `gs://...`) or table partition identifiers via XCom or Dagster IO Managers—never pass multi-megabyte DataFrames or raw CSV blobs through the Airflow metadata DB.
   - Offload heavy memory/CPU tasks to `KubernetesPodOperator`, Databricks/Spark submit operators, dbt CLI runners, or Dagster Pipes external compute containers.
5. **Configure Explicit Retries, Exponential Backoff, Pools & SLA Alerts**:
   - Set bounded `retries=3`, `retry_delay=timedelta(minutes=2)`, `retry_exponential_backoff=True`, `max_retry_delay=timedelta(minutes=30)` (or Dagster `RetryPolicy(max_retries=3, delay=60, backoff=Backoff.EXPONENTIAL, jitter=Jitter.PLUS_MINUS)`).
   - Bind every production DAG/job to `execution_timeout`, `max_active_runs`, and failure/SLA callbacks (`on_failure_callback` / Dagster `@run_failure_sensor` + `FreshnessPolicy`) targeting PagerDuty/Slack with structured `dag_id`, `run_id`, `partition_key`, and log URL.

## Quantitative & Structural Guardrails

- **DAG Parse Budget**: Every Airflow DAG file MUST parse in `< 500ms` with `0` network or database calls executed at import time (`airflow dags test` / `pytest` DAG-bag integrity check).
- **Zero Wall-Clock Partition Drift**: `0` calls to `datetime.now()`, `datetime.utcnow()`, or `date.today()` for determining data extraction boundaries; 100% anchored to `data_interval_start`/`data_interval_end` or `context.partition_time_window`.
- **XCom Payload Ceiling**: Every Airflow XCom value MUST remain `<= 48 KB` (strictly URIs, row counts, and status dicts—never serialized DataFrames).
- **Sensor Slot Hygiene**: `0` sensors waiting `> 60s` in `mode="poke"`; 100% configured with `deferrable=True` or `mode="reschedule"` plus finite `timeout` (`<= 4h` unless documented).
- **Bounded Concurrency & Retries**: Every production DAG/job specifies explicit `max_active_runs`, `execution_timeout`, `retries >= 2` with exponential backoff, and deterministic `run_key` or partition overwrite semantics.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Calling `datetime.now()` or `time.time()` to compute extract SQL date filters inside orchestrated tasks, rendering historical backfills corrupt.
- **Strictly Forbidden**: Invoking `Variable.get()`, `BaseHook.get_connection()`, or external HTTP APIs at Airflow DAG top-level, crashing the scheduler parse loop under load.
- **Strictly Forbidden**: Running long-lived `mode="poke"` sensors that occupy worker slots indefinitely and trigger cluster-wide worker starvation deadlocks.
- **Strictly Forbidden**: Returning pandas DataFrames or raw JSON lists over Airflow XCom backed by Postgres/MySQL metadata tables.
- **Strictly Forbidden**: Setting `catchup=True` alongside a distant `start_date` and unbounded `max_active_runs`, unleashing a thundering-herd backfill storm on first deploy.

## Progressive References & Worked Example

- Airflow vs. Dagster operational matrix, sensor tuning & DAG-bag test checklist: [references/airflow-dagster-orchestration-matrix.md](references/airflow-dagster-orchestration-matrix.md)
- Complete worked example (partitioned Airflow TaskFlow DAG + equivalent Dagster Asset pipeline + DAG integrity test): [examples/partitioned-asset-dag-orchestration.md](examples/partitioned-asset-dag-orchestration.md)
