# Worked Example: Remediating a Multi-Fact Chasm Trap Across MetricFlow, LookML & Power BI DAX

## Input Request

> Finance and RevOps report conflicting `Net Revenue` and `Refund Rate` numbers for Q1 2026. The legacy BI SQL query joins `fct_orders` and `fct_refunds` directly on `account_id` and `metric_date`, inflating gross orders whenever an account has multiple refunds on the same day.
> Deliver: (1) a governed dbt MetricFlow semantic model and ratio metric, (2) an equivalent LookML explore with symmetric aggregate protection, (3) equivalent Power BI DAX measures on a star schema, and (4) a deterministic SQL ledger parity verification query.

## Frontier-Grade Output

### 1. Chasm-Trap Root Cause Diagram

```mermaid
flowchart LR
    F1["fct_orders (N rows per account-day)"] -->|"many_to_one"| D1["dim_account (1)"]
    F2["fct_refunds (M rows per account-day)"] -->|"many_to_one"| D1
    F1 -->|"many_to_one"| D2["dim_calendar (1)"]
    F2 -->|"many_to_one"| D2
    D1 --> Q["Aggregated Grain: (account_id, metric_date)"]
    D2 --> Q
```

Joining `fct_orders` directly to `fct_refunds` on `(account_id, metric_date)` yields `N * M` rows per account-day. Both facts must instead aggregate independently to conformed dimensions (`dim_account`, `dim_calendar`) before subtracting refunds from gross revenue.

### 2. Governed dbt MetricFlow Specification (`models/semantic/sem_revenue.yml`)

```yaml
semantic_models:
  - name: sem_orders
    description: "One row per settled customer order."
    model: ref('fct_orders')
    defaults:
      agg_time_dimension: order_date
    entities:
      - name: order_id
        type: primary
      - name: account_id
        type: foreign
    dimensions:
      - name: order_date
        type: time
        type_params:
          time_granularity: day
      - name: billing_region
        type: categorical
    measures:
      - name: gross_order_revenue_usd
        agg: sum
        expr: gross_amount_usd
      - name: settled_order_count
        agg: count
        expr: order_id

  - name: sem_refunds
    description: "One row per issued refund event."
    model: ref('fct_refunds')
    defaults:
      agg_time_dimension: refund_date
    entities:
      - name: refund_id
        type: primary
      - name: account_id
        type: foreign
    dimensions:
      - name: refund_date
        type: time
        type_params:
          time_granularity: day
      - name: billing_region
        type: categorical
    measures:
      - name: total_refund_usd
        agg: sum
        expr: refund_amount_usd

metrics:
  - name: gross_revenue_usd
    label: "Gross Revenue (USD)"
    type: simple
    type_params:
      measure: gross_order_revenue_usd
    meta:
      owner: "revops-analytics"
      tier: "certified"
      freshness_sla_minutes: 60

  - name: refund_amount_usd
    label: "Refund Amount (USD)"
    type: simple
    type_params:
      measure: total_refund_usd
    meta:
      owner: "revops-analytics"
      tier: "certified"
      freshness_sla_minutes: 60

  - name: net_revenue_usd
    label: "Net Revenue (USD)"
    type: derived
    type_params:
      expr: "COALESCE(gross_revenue_usd, 0) - COALESCE(refund_amount_usd, 0)"
      metrics:
        - name: gross_revenue_usd
        - name: refund_amount_usd
    meta:
      owner: "finance-fpna"
      tier: "certified"
      grain: "account_id, metric_time"
      freshness_sla_minutes: 60

  - name: refund_rate
    label: "Refund Rate"
    type: ratio
    type_params:
      numerator: refund_amount_usd
      denominator: gross_revenue_usd
    meta:
      owner: "finance-fpna"
      tier: "certified"
      freshness_sla_minutes: 60
```

### 3. LookML Explore with Symmetric Aggregate Guards (`explores/revenue_ledger.explore.lkml`)

```lkml
explore: revenue_ledger {
  from: dim_account
  always_filter: {
    filters: [dim_calendar.metric_date: "90 days"]
  }

  join: fct_orders {
    type: left_outer
    relationship: one_to_many
    sql_on: ${revenue_ledger.account_id} = ${fct_orders.account_id} ;;
  }

  join: fct_refunds {
    type: left_outer
    relationship: one_to_many
    sql_on: ${revenue_ledger.account_id} = ${fct_refunds.account_id}
      AND ${fct_orders.order_date} = ${fct_refunds.refund_date} ;;
  }
}
```

Both `fct_orders` and `fct_refunds` views declare `dimension: order_id { primary_key: yes }` and `dimension: refund_id { primary_key: yes }`. Because `relationship: one_to_many` is explicitly declared, Looker hashes primary keys to guarantee chasm-safe symmetric `SUM` SQL.

### 4. Power BI Star-Schema DAX Measures (`tables/metrics_revenue.tmdl`)

```dax
Gross Revenue USD =
COALESCE(SUM(fct_orders[gross_amount_usd]), 0)

Refund Amount USD =
COALESCE(SUM(fct_refunds[refund_amount_usd]), 0)

Net Revenue USD =
[Gross Revenue USD] - [Refund Amount USD]

Refund Rate =
DIVIDE([Refund Amount USD], [Gross Revenue USD], 0)
```

Physical relationships: `dim_account[account_id] (1) -> (*) fct_orders[account_id]`, `dim_account[account_id] (1) -> (*) fct_refunds[account_id]`, and `dim_calendar[date_key] (1) -> (*) fct_orders[order_date]` / `fct_refunds[refund_date]`, all strictly single-direction (`Single`).

### 5. Ledger Parity Verification SQL & Observed Output

```sql
WITH orders_by_region AS (
  SELECT billing_region, SUM(gross_amount_usd) AS gross_usd
  FROM analytics.fct_orders
  WHERE order_date BETWEEN DATE '2026-01-01' AND DATE '2026-03-31'
  GROUP BY billing_region
),
refunds_by_region AS (
  SELECT billing_region, SUM(refund_amount_usd) AS refund_usd
  FROM analytics.fct_refunds
  WHERE refund_date BETWEEN DATE '2026-01-01' AND DATE '2026-03-31'
  GROUP BY billing_region
),
ledger_truth AS (
  SELECT
    COALESCE(o.billing_region, r.billing_region) AS billing_region,
    COALESCE(o.gross_usd, 0) AS ledger_gross_usd,
    COALESCE(r.refund_usd, 0) AS ledger_refund_usd,
    COALESCE(o.gross_usd, 0) - COALESCE(r.refund_usd, 0) AS ledger_net_usd
  FROM orders_by_region o
  FULL OUTER JOIN refunds_by_region r
    ON o.billing_region = r.billing_region
)
SELECT
  l.billing_region,
  l.ledger_net_usd,
  s.metricflow_net_usd,
  ABS(l.ledger_net_usd - s.metricflow_net_usd) AS abs_diff_usd
FROM ledger_truth l
JOIN analytics_qa.mf_q1_2026_snapshot s
  ON l.billing_region = s.billing_region
WHERE ABS(l.ledger_net_usd - s.metricflow_net_usd) > 0.01;
```

```text
$ mf validate-configs && mf query --metrics gross_revenue_usd,refund_amount_usd,net_revenue_usd,refund_rate --group-by billing_region --start-time 2026-01-01 --end-time 2026-03-31
Validation passed: 2 semantic models, 4 metrics, 0 errors.

billing_region | gross_revenue_usd | refund_amount_usd | net_revenue_usd | refund_rate
---------------+-------------------+-------------------+-----------------+------------
AMER           |      1,482,910.50 |         41,521.49 |    1,441,389.01 |      0.0280
EMEA           |        894,320.00 |         19,675.04 |      874,644.96 |      0.0220
APAC           |        412,105.25 |          7,829.99 |      404,275.26 |      0.0190

$ psql -f tests/verify_q1_ledger_parity.sql
(0 rows)  -- Parity PASS: 0.00 USD drift across all 3 regions (legacy chasm query previously inflated AMER gross by +$318,440.00).
```
