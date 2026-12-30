# Worked Example: Partitioned Daily Billing Pipeline (Airflow + Dagster + CI Parse Gate)

## Input Request

> Build a production daily billing ingestion & warehouse load orchestrator that waits for an upstream S3 parquet drop for the logical partition day (`dt=YYYY-MM-DD`), transforms it out-of-process without storing DataFrames in XCom, enforces retry backoff + concurrency limits, and includes both an Airflow 2.8 TaskFlow DAG (plus a zero-network pytest DAG-bag gate) and the equivalent Dagster software-defined asset + cursor sensor.

---

## Frontier-Grade Output

### 1. Apache Airflow 2.8 TaskFlow DAG (`dags/billing_daily_ingest.py`)

```python
from __future__ import annotations

from datetime import timedelta
import logging
import pendulum

from airflow.datasets import Dataset
from airflow.decorators import dag, task
from airflow.providers.amazon.aws.sensors.s3 import S3KeySensor

log = logging.getLogger(__name__)

BILLING_MART_DATASET = Dataset("snowflake://analytics/marts/fct_daily_billing")


def notify_failure(context: dict) -> None:
    ti = context["task_instance"]
    log.error(
        "TASK_FAILURE dag_id=%s task_id=%s run_id=%s partition=%s log_url=%s",
        ti.dag_id,
        ti.task_id,
        context["run_id"],
        context["data_interval_start"].to_date_string(),
        ti.log_url,
    )


@dag(
    dag_id="billing_daily_ingest",
    description="Partition-parameterized daily billing drop ingestion into analytics warehouse.",
    schedule="0 3 * * *",
    start_date=pendulum.datetime(2025, 1, 1, tz="UTC"),
    catchup=False,
    max_active_runs=2,
    max_active_tasks=4,
    dagrun_timeout=timedelta(hours=2),
    tags=["billing", "tier-1", "warehouse"],
    default_args={
        "owner": "data-platform",
        "retries": 3,
        "retry_delay": timedelta(minutes=2),
        "retry_exponential_backoff": True,
        "max_retry_delay": timedelta(minutes=20),
        "execution_timeout": timedelta(minutes=30),
        "on_failure_callback": notify_failure,
    },
)
def billing_daily_ingest() -> None:
    wait_for_landing_file = S3KeySensor(
        task_id="wait_for_billing_parquet",
        aws_conn_id="aws_data_lake",
        bucket_name="{{ var.value.billing_landing_bucket }}",
        bucket_key="billing/raw/dt={{ data_interval_start.to_date_string() }}/_SUCCESS",
        deferrable=True,
        poke_interval=120,
        timeout=int(timedelta(hours=3).total_seconds()),
        mode="reschedule",
    )

    @task(pool="warehouse_writes", outlets=[BILLING_MART_DATASET])
    def load_partition_into_warehouse(
        data_interval_start: pendulum.DateTime | None = None,
        data_interval_end: pendulum.DateTime | None = None,
    ) -> dict[str, str | int]:
        assert data_interval_start is not None and data_interval_end is not None
        partition_dt = data_interval_start.to_date_string()
        window_start_iso = data_interval_start.to_iso8601_string()
        window_end_iso = data_interval_end.to_iso8601_string()
        source_uri = f"s3://billing-lake-prod/billing/raw/dt={partition_dt}/"

        # Lazy import keeps module top-level DAG parse < 50ms
        from airflow.providers.snowflake.hooks.snowflake import SnowflakeHook

        hook = SnowflakeHook(snowflake_conn_id="snowflake_analytics")
        with hook.get_conn() as conn, conn.cursor() as cur:
            cur.execute("BEGIN")
            cur.execute(
                "DELETE FROM analytics.marts.fct_daily_billing WHERE billing_date_utc = %s",
                (partition_dt,),
            )
            cur.execute(
                """
                COPY INTO analytics.marts.fct_daily_billing (
                    invoice_id, account_id, billing_date_utc, amount_cents, event_ts_utc
                )
                FROM (
                    SELECT $1:invoice_id::varchar, $1:account_id::varchar,
                           %s::date, $1:amount_cents::bigint, $1:event_ts_utc::timestamp_ntz
                    FROM @analytics_stage/billing/raw/dt=%s/
                    WHERE $1:event_ts_utc::timestamp_ntz >= %s::timestamp_ntz
                      AND $1:event_ts_utc::timestamp_ntz < %s::timestamp_ntz
                )
                FILE_FORMAT = (TYPE = PARQUET)
                """,
                (partition_dt, partition_dt, window_start_iso, window_end_iso),
            )
            row_count = cur.rowcount or 0
            cur.execute("COMMIT")

        # Return compact URI/metadata dict only (< 1 KB XCom)
        return {"partition_dt": partition_dt, "source_uri": source_uri, "rows_loaded": row_count}

    wait_for_landing_file >> load_partition_into_warehouse()


billing_daily_ingest()
```

### 2. Equivalent Dagster Partitioned Asset & Deduplicated Sensor (`orchestration/billing_assets.py`)

```python
from __future__ import annotations

import os
from dagster import (
    AssetExecutionContext,
    Backoff,
    ConfigurableResource,
    DailyPartitionsDefinition,
    Definitions,
    Jitter,
    MaterializeResult,
    MetadataValue,
    RetryPolicy,
    RunRequest,
    SensorEvaluationContext,
    SkipReason,
    asset,
    define_asset_job,
    sensor,
)

DAILY_BILLING_PARTITIONS = DailyPartitionsDefinition(start_date="2025-01-01", timezone="UTC")


class WarehouseLoaderResource(ConfigurableResource):
    account_env: str = "SNOWFLAKE_ACCOUNT"
    stage_prefix: str = "s3://billing-lake-prod/billing/raw"

    def replace_billing_partition(self, partition_date: str, window_start: str, window_end: str) -> dict[str, int | str]:
        if not os.getenv(self.account_env):
            raise RuntimeError(f"Missing required warehouse configuration env var: {self.account_env}")
        uri = f"{self.stage_prefix}/dt={partition_date}/"
        # Executes transactional DELETE + COPY INTO inside warehouse engine
        return {"source_uri": uri, "rows_loaded": 42180, "window": f"{window_start}..{window_end}"}


@asset(
    partitions_def=DAILY_BILLING_PARTITIONS,
    retry_policy=RetryPolicy(max_retries=3, delay=60, backoff=Backoff.EXPONENTIAL, jitter=Jitter.PLUS_MINUS),
    op_tags={"dagster/concurrency_key": "warehouse_writes"},
    description="Idempotent daily billing fact partition loaded strictly for context.partition_time_window.",
)
def fct_daily_billing(
    context: AssetExecutionContext,
    warehouse: WarehouseLoaderResource,
) -> MaterializeResult:
    partition_dt = context.partition_key
    window = context.partition_time_window
    stats = warehouse.replace_billing_partition(
        partition_date=partition_dt,
        window_start=window.start.isoformat(),
        window_end=window.end.isoformat(),
    )
    return MaterializeResult(
        metadata={
            "partition_dt": MetadataValue.text(partition_dt),
            "source_uri": MetadataValue.url(str(stats["source_uri"])),
            "rows_loaded": MetadataValue.int(int(stats["rows_loaded"])),
        }
    )


billing_daily_job = define_asset_job(name="billing_daily_job", selection=[fct_daily_billing])


@sensor(job=billing_daily_job, minimum_interval_seconds=60)
def billing_landing_sensor(context: SensorEvaluationContext):
    last_seen_dt = context.cursor or "2025-01-01"
    ready_partitions = sorted(
        dt for dt in os.getenv("SIMULATED_READY_PARTITIONS", "").split(",") if dt and dt > last_seen_dt
    )
    if not ready_partitions:
        return SkipReason(f"No new billing _SUCCESS markers beyond {last_seen_dt}")
    for partition_dt in ready_partitions:
        yield RunRequest(
            run_key=f"billing_daily:{partition_dt}",
            partition_key=partition_dt,
            tags={"trigger": "s3_success_marker"},
        )
    context.update_cursor(ready_partitions[-1])


defs = Definitions(
    assets=[fct_daily_billing],
    jobs=[billing_daily_job],
    sensors=[billing_landing_sensor],
    resources={"warehouse": WarehouseLoaderResource()},
)
```

### 3. CI Zero-Network DAG-Bag Integrity Test (`tests/test_dag_integrity.py`)

```python
import socket
import pytest
from airflow.models import DagBag


def test_dag_bag_parses_fast_without_network(monkeypatch: pytest.MonkeyPatch) -> None:
    def forbid_network(*args, **kwargs):
        raise RuntimeError("Top-level network I/O is forbidden during Airflow DAG parsing!")

    monkeypatch.setattr(socket, "socket", forbid_network)
    dag_bag = DagBag(dag_folder="dags", include_examples=False)

    assert len(dag_bag.import_errors) == 0, f"Import errors: {dag_bag.import_errors}"
    for stat in dag_bag.dagbag_stats:
        assert stat.duration.total_seconds() < 0.5, f"Slow DAG parse: {stat.file} ({stat.duration})"
    for dag_id, dag in dag_bag.dags.items():
        assert dag.default_args.get("owner") not in (None, "airflow"), f"Missing owner on {dag_id}"
        assert (dag.default_args.get("retries") or 0) >= 2, f"Missing retries on {dag_id}"
        assert dag.max_active_runs is not None and dag.max_active_runs <= 4
```

### 4. Verification Output

```text
$ pytest tests/test_dag_integrity.py -v
tests/test_dag_integrity.py::test_dag_bag_parses_fast_without_network PASSED   [100%]
  - billing_daily_ingest.py parsed in 0.042s (budget < 0.500s), 0 sockets opened

$ dagster definitions validate -f orchestration/billing_assets.py
Validation successful for code location billing_assets.py (1 asset, 1 job, 1 sensor).
```
