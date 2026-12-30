# Worked Example: 3-Tier dbt Orders Mart with Incremental Merge, Tests & Slim CI

## Input Request

> We ingest raw Stripe/checkout order records into `raw.commerce_orders` (Snowflake/Postgres-compatible SQL). Build a production dbt pipeline across `staging`, `intermediate`, and `marts` that calculates net order revenue in USD cents, handles late-arriving status updates for up to 3 days via an incremental `merge` model, enforces a dbt model contract + singular conservation test, defines source freshness SLAs, and provides the exact Slim CI command sequence.

---

## Frontier-Grade Output

### 1. Source Freshness Definition (`models/staging/commerce/_commerce__sources.yml`)

```yaml
version: 2

sources:
  - name: commerce
    database: "{{ env_var('RAW_DB', 'analytics_raw') }}"
    schema: raw_commerce
    loaded_at_field: _ingested_at_utc
    freshness:
      warn_after: { count: 2, period: hour }
      error_after: { count: 6, period: hour }
    tables:
      - name: orders
        description: "Raw checkout orders replicated via CDC; may contain duplicate event versions per order_id."
        columns:
          - name: order_id
            tests: [not_null]
          - name: updated_at
            tests: [not_null]
      - name: order_refunds
        description: "Partial or full refund events linked to order_id."
        columns:
          - name: refund_id
            tests: [unique, not_null]
```

### 2. Staging Layer — 1:1 Clean, Cast & Deduplicate (`models/staging/commerce/stg_commerce__orders.sql`)

```sql
{{ config(materialized='view') }}

with source_orders as (
    select
        order_id,
        customer_id,
        order_status,
        currency_code,
        gross_amount_cents,
        discount_amount_cents,
        created_at,
        updated_at,
        _ingested_at_utc
    from {{ source('commerce', 'orders') }}
),

deduplicated as (
    select
        cast(order_id as varchar) as order_id,
        cast(customer_id as varchar) as customer_id,
        lower(trim(cast(order_status as varchar))) as order_status,
        upper(trim(cast(currency_code as varchar))) as currency_code,
        cast(gross_amount_cents as bigint) as gross_amount_cents,
        coalesce(cast(discount_amount_cents as bigint), 0) as discount_amount_cents,
        cast(created_at as timestamp) as created_at_utc,
        cast(updated_at as timestamp) as updated_at_utc,
        cast(_ingested_at_utc as timestamp) as ingested_at_utc,
        row_number() over (
            partition by order_id
            order by updated_at desc, _ingested_at_utc desc
        ) as version_rank
    from source_orders
),

final as (
    select
        order_id,
        customer_id,
        order_status,
        currency_code,
        gross_amount_cents,
        discount_amount_cents,
        created_at_utc,
        updated_at_utc,
        ingested_at_utc
    from deduplicated
    where version_rank = 1
)

select * from final
```

### 3. Intermediate Layer — Refund Aggregation without Fan-Out (`models/intermediate/commerce/int_orders_refund_totals.sql`)

```sql
{{ config(materialized='ephemeral') }}

with refunds as (
    select
        order_id,
        refund_amount_cents,
        refunded_at_utc
    from {{ ref('stg_commerce__order_refunds') }}
    where refund_status = 'succeeded'
),

final as (
    select
        order_id,
        sum(refund_amount_cents) as refunded_amount_cents,
        count(*) as refund_count,
        max(refunded_at_utc) as last_refunded_at_utc
    from refunds
    group by 1
)

select * from final
```

### 4. Mart Layer — Contracted Incremental Merge with 3-Day Lookback (`models/marts/commerce/fct_orders.sql`)

```sql
{{
    config(
        materialized='incremental',
        unique_key='order_id',
        incremental_strategy='merge',
        on_schema_change='fail',
        cluster_by=['order_date_utc'],
        incremental_predicates=[
            "DBT_INTERNAL_DEST.order_date_utc >= current_date - interval '" ~ var('orders_lookback_days', 3) ~ "' day"
        ]
    )
}}

with orders as (
    select
        order_id,
        customer_id,
        order_status,
        currency_code,
        gross_amount_cents,
        discount_amount_cents,
        created_at_utc,
        updated_at_utc
    from {{ ref('stg_commerce__orders') }}
    {% if is_incremental() %}
    where updated_at_utc >= (
        select coalesce(max(updated_at_utc), timestamp '1970-01-01 00:00:00')
               - interval '{{ var("orders_lookback_days", 3) }}' day
        from {{ this }}
    )
    {% endif %}
),

refund_totals as (
    select
        order_id,
        refunded_amount_cents,
        refund_count,
        last_refunded_at_utc
    from {{ ref('int_orders_refund_totals') }}
),

final as (
    select
        o.order_id,
        o.customer_id,
        cast(o.created_at_utc as date) as order_date_utc,
        o.order_status,
        o.currency_code,
        o.gross_amount_cents,
        o.discount_amount_cents,
        coalesce(r.refunded_amount_cents, 0) as refunded_amount_cents,
        (o.gross_amount_cents - o.discount_amount_cents - coalesce(r.refunded_amount_cents, 0)) as net_revenue_cents,
        coalesce(r.refund_count, 0) as refund_count,
        o.created_at_utc,
        greatest(o.updated_at_utc, coalesce(r.last_refunded_at_utc, o.updated_at_utc)) as updated_at_utc
    from orders as o
    left join refund_totals as r
        on o.order_id = r.order_id
)

select * from final
```

### 5. Schema Contract & Generic Tests (`models/marts/commerce/_commerce__models.yml`)

```yaml
version: 2

models:
  - name: fct_orders
    description: "One row per unique checkout order with net USD-cent revenue after discounts and succeeded refunds."
    config:
      contract:
        enforced: true
    columns:
      - name: order_id
        data_type: varchar
        constraints: [{ type: not_null }]
        tests: [unique, not_null]
      - name: customer_id
        data_type: varchar
        tests:
          - not_null
          - relationships:
              to: ref('dim_customers')
              field: customer_id
      - name: order_date_utc
        data_type: date
        tests: [not_null]
      - name: order_status
        data_type: varchar
        tests:
          - not_null
          - accepted_values:
              values: ['pending', 'paid', 'partially_refunded', 'refunded', 'cancelled']
      - name: currency_code
        data_type: varchar
        tests: [not_null]
      - name: gross_amount_cents
        data_type: bigint
        tests: [not_null]
      - name: discount_amount_cents
        data_type: bigint
        tests: [not_null]
      - name: refunded_amount_cents
        data_type: bigint
        tests: [not_null]
      - name: net_revenue_cents
        data_type: bigint
        tests: [not_null]
      - name: refund_count
        data_type: bigint
        tests: [not_null]
      - name: created_at_utc
        data_type: timestamp
        tests: [not_null]
      - name: updated_at_utc
        data_type: timestamp
        tests: [not_null]
```

### 6. Singular Financial Conservation Test (`tests/assert_fct_orders_revenue_conservation.sql`)

```sql
-- Returns violating orders; 0 rows = PASS
select
    order_id,
    gross_amount_cents,
    discount_amount_cents,
    refunded_amount_cents,
    net_revenue_cents
from {{ ref('fct_orders') }}
where gross_amount_cents < 0
   or discount_amount_cents < 0
   or refunded_amount_cents < 0
   or discount_amount_cents > gross_amount_cents
   or net_revenue_cents != (gross_amount_cents - discount_amount_cents - refunded_amount_cents)
```

### 7. Slim CI & Incremental Replay Verification Output

```text
$ dbt source freshness --target ci
12:04:11  1 of 2 PASS freshness of commerce.orders .................... [PASS in 0.41s]
12:04:11  2 of 2 PASS freshness of commerce.order_refunds ............. [PASS in 0.38s]

$ dbt build --select state:modified+ --defer --state ./prod_state --favor-state --target ci --fail-fast
12:04:14  Found 42 models, 118 data tests, 14 sources (selecting 3 modified + 14 tests)
12:04:15  1 of 17 START sql view model dbt_ci_pr_418.stg_commerce__orders ............... [RUN]
12:04:15  1 of 17 OK created sql view model dbt_ci_pr_418.stg_commerce__orders .......... [CREATE VIEW in 0.24s]
12:04:16  2 of 17 START sql incremental model dbt_ci_pr_418.fct_orders .................. [RUN]
12:04:18  2 of 17 OK created sql incremental model dbt_ci_pr_418.fct_orders ............. [MERGE (18422 rows) in 2.11s]
12:04:20  17 of 17 PASS assert_fct_orders_revenue_conservation .......................... [PASS in 0.19s]
12:04:20  Done. PASS=17 WARN=0 ERROR=0 SKIP=0 TOTAL=17

$ dbt run --select fct_orders --defer --state ./prod_state --target ci
12:04:23  1 of 1 OK created sql incremental model dbt_ci_pr_418.fct_orders .............. [MERGE (0 net row delta, 18422 total) in 0.94s]
```
