---
name: data-bi-metrics-layer
category: 09-data-engineering
tags: [semantic-layer, metricflow, lookml, powerbi-dax, bi-governance]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Governs canonical BI semantic layers across MetricFlow, Cube, LookML, and Power BI DAX to eliminate metric drift, fan-out inflation, and chasm traps.
  Use when defining governed KPI specs in MetricFlow, Cube, LookML, or Power BI DAX, resolving fan-out or chasm-trap join double-counting across multi-fact explores, aligning metric grains and conformed dimensions, or certifying dashboard metric lineage.
  Do not use when writing batch warehouse SQL MERGE loaders (use data-idempotent-sql-etl), authoring dbt staging/mart SQL models and schema tests (use data-dbt-modeling-tests), orchestrating Airflow or Dagster DAG schedules (use data-airflow-dagster-pipelines), evaluating randomized A/B experiment statistics (use data-ab-testing-statistics), or automating raw CSV/Excel file conversions (use data-spreadsheet-csv-automation).
---

# Semantic BI & Metrics Layer Governance

Guarantee that every executive KPI, self-serve explore, and embedded chart resolves to a single version-controlled definition with provable join cardinality, aligned aggregation grain, and auditable table-to-tile lineage.

## Pre-Flight Inspection Gate

Before authoring or revising semantic models, explores, or DAX measures:

1. **Inventory Target Semantic Engine & Dialect**: Inspect repository definitions (`semantic_models/*.yml` for dbt MetricFlow, `model/cubes/*.yml` or `.js` for Cube, `*.model.lkml`/`*.view.lkml` for LookML, or `*.tmdl`/`model.bim` for Power BI) alongside the underlying warehouse SQL dialect.
2. **Audit Physical Table Grain & Primary Keys**: Confirm the exact composite or surrogate uniqueness key of every referenced fact and dimension table; never declare a semantic entity without verifying 0 duplicate keys at that grain.
3. **Trace Cardinality & Join Topology**: Diagram whether queried facts share a `1:N` chain (fan-trap risk) or two independent `1:N` branches off a common dimension (chasm-trap risk) before writing any cross-table metric.
4. **Classify Metric Additivity**: Label each KPI as *fully additive* (revenue, units), *semi-additive* (account balance, inventory on hand across time), or *non-additive* (distinct buyers, conversion ratio, ARPU) so aggregation rules cannot silently sum snapshots or average ratios.

## Deterministic Execution Protocol

Follow this sequence for every semantic layer change (consult [references/semantic-metrics-governance-playbook.md](references/semantic-metrics-governance-playbook.md)):

1. **Declare Conformed Dimensions & Time Spines Once**:
   - Bind all facts to shared conformed dimensions (`dim_calendar`, `dim_account`, `dim_product`, `dim_geography`) and a single explicit `metric_time` spine (`UTC` or documented fiscal calendar) so cross-domain filters never diverge on timezone boundaries or fiscal week offsets.
2. **Isolate Multi-Fact Joins to Prevent Fan-Out & Chasm Traps**:
   - Never join two `1:N` fact tables directly in a single SQL `FROM` clause. Aggregate each fact independently to the shared conformed-dimension grain via CTEs / MetricFlow multi-hop joins / Cube pre-aggregations, then stitch results on the shared grain keys.
   - In LookML, set explicit `primary_key: yes` on every view and declare exact `relationship: many_to_one | one_to_many | many_to_many` on every explore join so symmetric aggregates activate automatically.
   - In Power BI tabular models, enforce unidirectional star-schema relationships (`dim -> fact`); reject bidirectional fact-to-fact filters unless isolated inside a scoped `CROSSFILTER` measure.
3. **Encode Ratio, Semi-Additive & Cumulative Formulas Explicitly**:
   - Define ratios as ratio-of-aggregates (`SUM(num) / NULLIF(SUM(den), 0)`, MetricFlow `type: ratio`, or DAX `DIVIDE([Numerator], [Denominator])`) rather than averages of row-level ratios.
   - Guard semi-additive balances using explicit period-end selectors (`LASTNONBLANK` / `CLOSINGBALANCEMONTH` in DAX, `agg_time_dimension` + `non_additive_dimension: {window_choice: max}` in MetricFlow).
4. **Attach Governance Metadata, Versioning & Parity Tests**:
   - Require `owner`, `tier` (`certified | provisional | deprecated`), `grain`, `freshness_sla_minutes`, and `upstream_models` metadata on every certified metric.
   - Validate semantic query outputs against independent raw-warehouse ledger queries across >= 3 time slices and >= 2 dimensional drill-downs before promoting to `certified`.

## Quantitative & Structural Guardrails

- **0.00% Fan-Out Variance**: Multi-fact KPI totals queried through the semantic layer MUST reconcile within `<= 0.01` currency units (0% integer count drift) against single-table ground-truth ledger SQL.
- **100% Explicit Primary Keys & Relationships**: Every semantic entity, LookML view, Cube join, and Power BI relationship specifies an explicit unique key and exact cardinality; zero implicit `many_to_many` defaults.
- **Zero Row-Level Averaged Ratios**: 100% of rate, margin, and ARPU KPIs compute numerator and denominator aggregations before division, guarded with `NULLIF(..., 0)` or `DIVIDE(..., 0)`.
- **100% Certified Lineage Coverage**: Every executive dashboard tile references a version-controlled semantic metric ID with declared owner, grain, and freshness SLA—zero inline custom SQL overrides in BI workbooks.
- **Sub-5s Interactive SLA**: Certified dashboard queries MUST resolve in `<= 5000 ms` p95 via pre-aggregations, aggregate awareness tables, or partitioned warehouse clustering.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Joining two sibling fact tables (`orders` and `refunds`, or `ad_spend` and `conversions`) directly on `account_id` or `date` without pre-aggregating to the shared grain, silently multiplying row counts.
- **Strictly Forbidden**: Summing semi-additive point-in-time snapshots (daily active seats, MRR balance, warehouse inventory) across dates instead of selecting opening/closing/latest period values.
- **Strictly Forbidden**: Authoring unversioned ad-hoc SQL or duplicated calculated fields inside Looker Studio, Tableau, or Power BI report pages that diverge from the governed semantic repository.
- **Strictly Forbidden**: Enabling global bidirectional cross-filtering (`Both`) across multi-fact Power BI star schemas, introducing ambiguous filter paths and hidden performance degradation.
- **Strictly Forbidden**: Computing `AVG(order_margin_pct)` or `SUM(a) / SUM(b)` without zero-denominator protection, producing Simpson's paradox distortion or runtime division-by-zero crashes.

## Progressive References & Worked Example

- Cross-engine semantic modeling rules, join-trap matrix & certification checklist: [references/semantic-metrics-governance-playbook.md](references/semantic-metrics-governance-playbook.md)
- Worked chasm-trap remediation in MetricFlow, LookML & Power BI DAX with ledger parity checks: [examples/metricflow-dax-chasm-trap-remediation.md](examples/metricflow-dax-chasm-trap-remediation.md)
