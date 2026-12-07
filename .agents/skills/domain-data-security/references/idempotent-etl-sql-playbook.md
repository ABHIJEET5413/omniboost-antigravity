# Idempotent SQL/ETL Pipelines & Data Quality Playbook

## 1. Two Proven Idempotent Load Patterns

Never write a bare `INSERT INTO target SELECT ... FROM source` that duplicates rows on job retry or backfill. Use one of these atomic patterns:

### Pattern A: Transactional Partition Replace (Best for Date-Partitioned Fact Tables)
```sql
BEGIN;

CREATE TEMP TABLE stg_orders_partition ON COMMIT DROP AS
SELECT
    order_id::uuid           AS order_id,
    tenant_id::uuid          AS tenant_id,
    event_date::date         AS event_date,
    net_amount_cents::bigint AS net_amount_cents,
    updated_at::timestamptz  AS updated_at
FROM (
    SELECT
        *,
        ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY updated_at DESC) AS rn
    FROM raw_orders
    WHERE event_date = $1::date
) deduped
WHERE rn = 1;

-- Blocking Data Quality Gate before mutating target
DO $$
DECLARE
    null_keys bigint;
    dup_keys  bigint;
BEGIN
    SELECT COUNT(*) INTO null_keys
    FROM stg_orders_partition
    WHERE order_id IS NULL OR tenant_id IS NULL OR net_amount_cents < 0;

    IF null_keys > 0 THEN
        RAISE EXCEPTION 'DQ_FAILED: % invalid or null key rows in partition', null_keys;
    END IF;

    SELECT COUNT(*) - COUNT(DISTINCT order_id) INTO dup_keys FROM stg_orders_partition;
    IF dup_keys > 0 THEN
        RAISE EXCEPTION 'DQ_FAILED: % duplicate order_id rows in partition', dup_keys;
    END IF;
END $$;

DELETE FROM mart_daily_orders WHERE event_date = $1::date;

INSERT INTO mart_daily_orders (order_id, tenant_id, event_date, net_amount_cents, updated_at)
SELECT order_id, tenant_id, event_date, net_amount_cents, updated_at
FROM stg_orders_partition;

COMMIT;
```

### Pattern B: Deterministic `MERGE` / `ON CONFLICT DO UPDATE` (Best for Mutable Dimensions / SCD1)
- Deduplicate the staging batch first (`ROW_NUMBER() OVER (PARTITION BY pk ORDER BY updated_at DESC) = 1`) so PostgreSQL/Snowflake/BigQuery `MERGE` never fails with *"ON CONFLICT DO UPDATE cannot affect row a second time"*.
- Update only when incoming `EXCLUDED.updated_at >= target.updated_at` so late-arriving stale events never overwrite newer state!

## 2. Schema-Evolution & Late-Arriving Data Safeguards

- **Explicit Schema Contracts**: Declare expected source columns and types in code/dbt `schema.yml`. Fail fast on unexpected column removals or incompatible type widening rather than silently casting invalid strings to `NULL`.
- **Lookback Watermark Window**: For event streams with delayed mobile/webhook ingestion, reprocess `[run_date - 2 days, run_date]` idempotently on each daily batch so late events are captured cleanly without duplicating prior days.
- **Timezone Normalization**: Convert all timestamps to **UTC** at the raw -> staging boundary; compute `event_date` explicitly in UTC (or documented business timezone) so DST shifts never drop or double-count an hour.

## 3. Five Mandatory Data Quality Assertions (Staging -> Mart Gate)

| Assertion | SQL / dbt Test | Failure Action |
| --- | --- | --- |
| Primary Grain Uniqueness | `COUNT(*) = COUNT(DISTINCT pk)` | Abort load & keep prior partition intact |
| Critical Column Not-Null | `COUNT(*) FILTER (WHERE col IS NULL) = 0` | Abort load & quarantine bad rows |
| Referential Integrity | Left anti-join against dimension PK = 0 | Abort or route orphan keys to quarantine table |
| Domain / Range Validity | `amount_cents >= 0`, `status IN (...)` | Abort load & alert pipeline owner |
| Volume Anomaly Guard | `row_count > 0` and within expected historical band | Halt promotion before downstream dashboards break |
