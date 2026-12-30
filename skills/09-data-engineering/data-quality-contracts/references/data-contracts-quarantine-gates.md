# Data Contracts, Quarantine Routing & Schema Evolution Reference

## 1. Schema Evolution Compatibility Matrix (CI Gate Rules)

| Proposed Schema Change | SemVer Classification | CI Gate Action | Required Rollout Strategy |
| --- | --- | --- | --- |
| Add new **nullable** column with default `NULL` | `MINOR` (Backward-compatible) | **PASS** | Notify consumers via changelog; update contract `v1.X -> v1.(X+1)`. |
| Add new **non-nullable** column (`required: true`) | `MAJOR` (Breaking for historical replays) | **FAIL** unless `v(N+1)` | Add as nullable first -> backfill -> enforce `not_null` in next major version. |
| Drop or rename an existing column | `MAJOR` (Breaking) | **FAIL** | Emit both old + new column for `>= 30 days` deprecation window, then publish `v(N+1)`. |
| Narrow data type (`int64 -> int32`, `decimal(18,4) -> decimal(10,2)`) | `MAJOR` (Breaking / truncation risk) | **FAIL** | Publish new column or `v(N+1)` contract with explicit overflow test. |
| Widen data type (`int32 -> int64`, `varchar(32) -> varchar(128)`) | `MINOR` (Safe widening) | **PASS** (verify downstream DDL supports widening) | Confirm BI/warehouse target accepts widened precision before promotion. |
| Add new value to an enum (`status` gains `'disputed'`) | `MAJOR` for strict consumers / `MINOR` if open enum | **FAIL** unless `open_enum: true` | Pre-register new enum value with downstream CASE/switch consumers first. |
| Tighten constraint (`null_rate < 5%` -> `< 1%`, stricter regex) | `MINOR` (Producer-tightening) | **PASS** after validating 30-day history | Run dry-run quarantine check against trailing 30d data before enforcing. |

---

## 2. Validation Tool Selection Guide

| Tool | Execution Boundary | Primary Strength | Quarantine Support |
| --- | --- | --- | --- |
| **Pandera** (Pandas / Polars / PySpark) | In-flight Python dataframe ingestion & feature pipelines | Strict typing, `lazy=True` cell-level `failure_cases`, zero extra infra, fast unit tests | Native row-index splitting (`df.drop(bad_indices)` -> valid + quarantine outputs) |
| **Soda Core / SodaCL** | Warehouse SQL tables (Snowflake, BigQuery, Postgres, DuckDB) | Readable YAML checks (`freshness`, `missing_percent`, `anomaly detection`), pushdown SQL | Supports `failed rows` sampling & custom SQL quarantine routing queries |
| **Great Expectations (GX)** | Multi-engine data quality checkpoints & Data Docs | Rich statistical expectations (`expect_column_kl_divergence_to_be_less_than`), audit HTML docs | `UnexpectedIndexQuery` + Checkpoint actions to route failures & halt promotion |
| **JSON Schema / Avro + ODCS YAML** | Producer APIs, event payloads, Git-tracked contract specs | Language-agnostic CI contract diffing before code reaches staging | Validation error array maps cleanly to `failed_rules` column in quarantine table |

---

## 3. Canonical Quarantine / DLQ Table Schema

Every dataset utilizing row-level quarantine MUST persist rejected rows in a companion table (`<dataset>_quarantine`) with deterministic replay metadata:

```sql
CREATE TABLE IF NOT EXISTS data_quarantine.subscription_events_quarantine (
    quarantine_id       VARCHAR(64)  NOT NULL,
    batch_id            VARCHAR(64)  NOT NULL,
    contract_name       VARCHAR(128) NOT NULL,
    contract_version    VARCHAR(32)  NOT NULL,
    source_record_id    VARCHAR(128),
    failed_rules        JSONB        NOT NULL,   -- [{"column": "amount_cents", "check": "ge(0)", "value": -50}]
    raw_payload         JSONB        NOT NULL,   -- Exact unmodified input row for lossless replay
    quarantined_at_utc  TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    reprocessed_at_utc  TIMESTAMPTZ,             -- NULL until remediated and replayed
    PRIMARY KEY (quarantine_id)
);
```

### Quarantine Operational Policy
1. **Circuit Breaker Threshold**: Abort the entire batch (write 0 rows to target) if `quarantined_count / total_count > max_quarantine_rate` (default `0.02` for behavioral telemetry, `0.0005` for payments/ledger).
2. **Retention & Replay SLA**: Retain quarantined rows for `>= 90 days` (respecting GDPR/PII erasure rules); page producer team if unresolved quarantine backlog exceeds `24 hours`.
3. **Zero Silent Loss**: Emit structured metrics (`contract_rows_total`, `contract_rows_valid`, `contract_rows_quarantined`, `contract_quarantine_ratio`) on every run.

---

## 4. Quantitative Freshness & Volume Anomaly Bounds

### Day-of-Week Seasonality Volume Guard (SQL Formula)
Avoid false alarms from Monday-vs-Sunday traffic swings by comparing today's batch count `N_t` against the median `M_dow` and median absolute deviation `MAD_dow` of the last 8 matching weekdays:

```text
modified_z_score = 0.6745 * (N_t - M_dow) / max(MAD_dow, 1.0)
FAIL if N_t == 0
FAIL if N_t < min_contract_floor
FAIL if abs(modified_z_score) > 3.5 AND (N_t < 0.65 * M_dow OR N_t > 1.60 * M_dow)
```

### Write-Audit-Publish (WAP) Promotion Gate Sequence
1. **Write**: Load incoming batch into isolated staging branch/table (`stg_billing_batch_<run_id>` or Iceberg/Nessie branch `audit_<run_id>`).
2. **Audit**: Run schema contract check + row quarantine split + SodaCL/GX volume/freshness checks against the staged table.
3. **Publish**: Only on `exit 0` (and `quarantine_ratio <= circuit_breaker`), atomically swap/merge validated rows into production consumer table and emit contract-passed lineage event.
