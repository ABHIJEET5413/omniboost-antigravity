# Semantic BI & Metrics Layer Governance Playbook

Reference specification for governing canonical metrics across dbt MetricFlow, Cube, LookML, and Power BI Tabular/DAX models without join inflation, grain mismatches, or shadow KPI definitions.

## 1. Join Trap Taxonomy & Remediation Matrix

| Trap Pattern | Topology | Silent Failure Mode | Deterministic Fix |
| --- | --- | --- | --- |
| **Fan Trap** | `dim_account (1) -> fct_orders (N) -> fct_order_items (M)` | Summing `fct_orders.shipping_fee` after joining `fct_order_items` multiplies shipping by item count `M`. | Keep measures at their native grain; aggregate `fct_orders` and `fct_order_items` in separate subqueries keyed by `account_id` + `metric_time`, or enable symmetric aggregates with unique PKs. |
| **Chasm Trap** | `fct_orders (N) <- dim_account (1) -> fct_refunds (M)` | Joining both facts to `dim_account` creates an `N x M` Cartesian product per account-day, inflating both orders and refunds. | Never join fact-to-fact. Pre-aggregate each fact independently to conformed grain `(account_id, metric_date)` and `FULL OUTER JOIN` the aggregated CTEs. |
| **Snowflake Drift** | `fct_orders -> dim_sku -> dim_category` (SCD Type 2) | Unbounded join on natural `sku_id` duplicates rows across historical effective date ranges. | Join strictly on surrogate version key `sku_scd_sk` or filter `order_ts >= valid_from AND order_ts < valid_to`. |
| **Grain Mismatch** | Daily `fct_ad_spend` joined to hourly `fct_sessions` | Repeating daily spend across 24 hourly buckets inflates total spend up to 24x. | Truncate `fct_sessions` to `DATE_TRUNC('day', session_ts)` before stitching or allocate spend explicitly with a verified weight column summing to `1.0`. |

## 2. Metric Additivity Classification Rules

| Additivity Class | Examples | Safe Over Dimensions | Unsafe Operation | Required Implementation |
| --- | --- | --- | --- | --- |
| **Fully Additive** | Gross revenue, units sold, refund amount, page views | All conformed dimensions including time | Summing across fanned joins | Standard `SUM` at verified fact PK grain |
| **Semi-Additive** | Ending MRR, cash balance, active seats, warehouse stock | Entity, region, plan tier | `SUM` across consecutive days/months | MetricFlow `non_additive_dimension: {name: metric_time, window_choice: max}`; DAX `CALCULATE(SUM(...), LASTNONBLANK(dim_date[date], ...))` |
| **Non-Additive** | Distinct buyers (`COUNT(DISTINCT)`), Gross Margin %, ARPU, Churn Rate | None (cannot sum sub-buckets to get grand total) | `AVG(row_ratio)` or `SUM(daily_uniques)` | Recompute ratio-of-aggregates at query grain (`SUM(num) / NULLIF(SUM(den), 0)`); compute `COUNT(DISTINCT)` or HyperLogLog sketch at target grain |

## 3. Cross-Platform Syntax & Configuration Guardrails

### dbt MetricFlow (`semantic_models/*.yml` & `metrics/*.yml`)
- Every semantic model MUST declare exactly one `entities: [{name: ..., type: primary}]` matching a dbt `unique` + `not_null` tested column.
- Time dimensions MUST specify `type_params.time_granularity` (`day`, `hour`, `month`) and point to a configured `metricflow_time_spine` table with zero date gaps.
- Derived and ratio metrics MUST reference governed measures or metrics via `type: ratio` (`numerator` + `denominator`) or `type: derived` (`expr: ...`), never raw table columns.
- Semi-additive measures MUST declare `non_additive_dimension` with explicit `window_choice` (`min` or `max`) and `window_groupings` when evaluated per account/warehouse.

### LookML (`*.view.lkml` & `*.model.lkml`)
- Every view participating in an explore MUST declare `primary_key: yes` on a verified unique dimension (use `CONCAT(${col_a}, '||', ${col_b})` if composite).
- Every `join:` block MUST specify explicit `relationship:` (`many_to_one`, `one_to_one`, `one_to_many`, `many_to_many`); never omit `relationship` (Looker defaults to `many_to_one`, which silently disables symmetric aggregates on `one_to_many` joins!).
- Prefer `type: sum_distinct` with `sql_distinct_key` only when symmetric aggregates cannot model a legacy denormalized table; otherwise remodel into clean star views.
- Enforce `always_filter` on partition columns (`metric_date`) for tables exceeding 50M rows to prevent full-table scans.

### Cube (`model/cubes/*.yml`)
- Declare `primary_key: true` on the unique dimension of every cube so Cube generates `SUM` deduplication keys for joined measures.
- Define `pre_aggregations` with `type: rollup`, explicit `time_dimension`, `granularity`, `partition_granularity: month`, and `refresh_key` aligned to warehouse ETL completion signals.
- Keep `joins` directional from child fact to parent dimension (`many_to_one`) rather than chaining facts together.

### Power BI Tabular & DAX (`*.tmdl`)
- Organize physical tables strictly as a Kimball star schema: dimensions on the `1` side, facts on the `*` side, single-direction filter propagation (`dim -> fact`).
- Use `DIVIDE(Numerator, Denominator, 0)` instead of `/` to avoid `Infinity` and `NaN` propagation in visuals.
- Wrap filter overrides in `KEEPFILTERS(...)` when preserving user slicer intersections inside `CALCULATE(...)`.
- For semi-additive period-end balances, anchor to `dim_calendar[date_key]` marked via **Mark as Date Table** and evaluate `LASTNONBLANKVALUE` or `CLOSINGBALANCEMONTH`.

## 4. Conformed Dimension & Certification Governance Checklist

Before promoting any KPI from `provisional` to `certified`:

1. **Single Owner & Contract**: YAML/TMDL metadata contains `owner_team`, `business_definition`, `grain`, `timezone` (`UTC` or named IANA zone), `freshness_sla_minutes`, and `deprecation_policy`.
2. **Conformed Key Alignment**: `account_id`, `date_key`, `currency_code`, and `region_code` share identical data types, null-sentinel handling (`'UNKNOWN'`), and fiscal boundaries across all facts.
3. **Three-Slice Ledger Reconciliation**: Run automated CI parity queries comparing semantic-layer outputs against direct single-fact SQL across: (a) yesterday, (b) trailing 30 full days, and (c) previous closed fiscal quarter, grouped by two distinct conformed dimensions (`region_code`, `plan_tier`).
4. **Lineage & Impact Trace**: Confirm CI generates a DAG mapping `raw_table -> warehouse_mart -> semantic_metric -> dashboard_tile_id` so upstream schema changes flag downstream executive tiles before merge.
5. **Versioned Breaking Changes**: Changing a certified KPI formula requires either creating `<metric>_v2` with a 30-day parallel comparison window or logging a signed metric-change ADR with historical backfill impact quantified in percent delta.
