---
name: data-dbt-modeling-tests
category: 09-data-engineering
tags: [dbt, analytics-engineering, incremental-models, schema-tests, slim-ci]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces layered dbt analytics modeling across staging, intermediate, and mart tiers
  with safe incremental materializations, blocking schema tests, source freshness SLAs,
  and state-deferred Slim CI builds.
  Use when authoring dbt SQL/Jinja models, configuring incremental merge or insert_overwrite
  lookback windows, writing schema.yml generic or singular data tests, defining sources.yml
  freshness checks, or wiring dbt Slim CI deferral against a production manifest.json.
  Do not use when writing standalone non-dbt SQL ETL merge scripts (use data-idempotent-sql-etl),
  scheduling Airflow DAGs or Dagster assets (use data-airflow-dagster-pipelines), scaling
  PySpark or Polars dataframes (use data-spark-polars-scale), enforcing producer-side
  Great Expectations or Soda data contracts (use data-quality-contracts), or designing BI
  semantic metric definitions (use data-bi-metrics-layer).
---

# dbt Layered Modeling, Incremental Safety & Slim CI

Build deterministic, auditable dbt DAGs where every model occupies one clear architectural tier, incremental runs survive late-arriving updates without double-counting, and CI catches contract regressions on modified subgraphs before merging to production.

## Pre-Flight Inspection Gate

Before creating or refactoring any dbt model, macro, or YAML test file:

1. **Inspect Project & Adapter Configuration**: Read `dbt_project.yml`, `packages.yml`, and `profiles.yml` (sanitized) to verify dbt version (`>= 1.6`), target warehouse adapter (BigQuery, Snowflake, Postgres, Databricks, DuckDB), default materialization per directory, and installed test packages (`dbt_utils`, `dbt_expectations`).
2. **Verify Source Freshness & Upstream Grain**: Locate the relevant `sources.yml` definition, confirm the `loaded_at_field` timestamp column and UTC timezone semantics, and verify the exact primary key grain of every raw table before referencing `{{ source(...) }}`.
3. **Audit Downstream Exposure & Contracts**: Check `exposures.yml` and model-level `contract: { enforced: true }` declarations so column renames, type changes, or grain shifts do not silently break BI dashboards or downstream consumers.

## Deterministic Execution Protocol

Execute these five phases in order (consult [references/dbt-layers-incremental-ci-playbook.md](references/dbt-layers-incremental-ci-playbook.md) for adapter-specific incremental matrices and selector syntax):

1. **Enforce Strict 3-Tier DAG Topology (`staging` -> `intermediate` -> `marts`)**:
   - **`staging` (`stg_<source>__<entity>.sql`)**: Materialize as `view` (or `ephemeral` if tiny). Perform 1:1 source ingestion only: rename to `snake_case`, cast explicit types, normalize timestamps to UTC, deduplicate rawCDC rows if needed, and declare zero cross-source joins.
   - **`intermediate` (`int_<entity>_<verb>.sql`)**: Materialize as `ephemeral` or `table` in a private schema. Encapsulate reusable business joins, fan-out protection, and surrogate key generation via `dbt_utils.generate_surrogate_key([...])`.
   - **`marts` (`fct_<process>.sql`, `dim_<entity>.sql`)**: Materialize as `table` or `incremental` with explicit `contract: { enforced: true }` and `on_schema_change='fail'` or `'append_new_columns'` (never silently drop columns).
2. **Author Replay-Safe Incremental Models with Lookback Windows**:
   - Choose the adapter-native `incremental_strategy`: `merge` (Snowflake/Databricks/Postgres 15+) with explicit `unique_key`, or `insert_overwrite` (BigQuery/Spark/Databricks) with `partition_by` aligned to the exact filter column.
   - Inside `{% if is_incremental() %}`, subtract an explicit late-arrival lookback interval (e.g., `interval '3' day` or `var('lookback_days', 3)`) from `select max(updated_at) from {{ this }}`, or compute `max` once in a pre-filter CTE to prevent full-table scans on clustered/partitioned tables.
   - Verify `--full-refresh` and 2x consecutive incremental `dbt run` executions produce identical row counts and aggregate totals.
3. **Attach Blocking Generic, Singular & Unit Tests in `schema.yml`**:
   - Every `stg_*`, `int_*`, and `fct_*/dim_*` model MUST declare `unique` + `not_null` on its primary/surrogate key (or `dbt_utils.unique_combination_of_columns` for composite keys), `accepted_values` on status/enum columns, and `relationships` on foreign keys pointing to dimension tables.
   - Write singular SQL tests under `tests/assert_<invariant>.sql` returning failing rows (0 rows = pass) for financial conservation, non-negative balances, and monotonic event timestamps.
   - Attach `severity: error` on primary keys, grain checks, and monetary invariants; reserve `severity: warn` only for non-blocking upstream anomalies with `warn_if` / `error_if` thresholds.
4. **Configure Source Freshness SLAs**:
   - Declare `freshness: { warn_after: { count: N, period: hour }, error_after: { count: M, period: hour } }` in `sources.yml` and run `dbt source freshness` before scheduled production builds so stale ingestion pipelines halt cleanly instead of publishing silent partial marts.
5. **Run State-Deferred Slim CI on Pull Requests**:
   - Fetch the latest production `manifest.json` artifact into `./prod_state/` and run `dbt build --select state:modified+ --defer --state ./prod_state --favor-state --target ci` so PR checks validate only modified models and their downstream dependents against production upstream tables.

## Quantitative & Structural Guardrails

- **Zero Raw Table References**: 100% of upstream tables MUST use `{{ source('src', 'tbl') }}` in `staging` and `{{ ref('model') }}` everywhere downstream—0 hardcoded `database.schema.table` strings.
- **Staging Boundary Purity**: Every `stg_*` model references strictly 1 `{{ source(...) }}` relation and 0 `{{ ref(...) }}` models.
- **100% Primary-Key Test Coverage**: Every materialized mart (`fct_*`, `dim_*`) declares both `unique` and `not_null` tests plus `on_schema_change` explicitly set on every `incremental` model.
- **Bounded Incremental Scan Cost**: Every `is_incremental()` predicate filters on the table's partition or cluster key and includes a deterministic lookback window (`>= 1` day or documented SLA bound) to absorb late-arriving records.
- **Zero-Drift Slim CI Gate**: PR checks MUST execute `dbt build --select state:modified+ --defer --state <prod-manifest-dir>` and exit `0` with `0` error-severity test failures before merge.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Using `SELECT *` in mart models (`fct_*`, `dim_*`) or referencing `{{ source(...) }}` directly from intermediate/mart SQL files.
- **Strictly Forbidden**: Writing `incremental` models using `strategy='append'` without a deduplicating `unique_key` or `insert_overwrite` partition boundary, causing duplicate inflation on retries.
- **Strictly Forbidden**: Computing `where event_ts > current_timestamp - interval '1' day` without anchoring to `{{ this }}` or an explicit partition variable, breaking historical backfills.
- **Strictly Forbidden**: Downgrading primary-key `unique` or `not_null` tests to `severity: warn` or deleting failing tests to turn CI green.
- **Strictly Forbidden**: Running full `dbt build` across hundreds of untouched production models on every pull request instead of `--select state:modified+ --defer --state`.

## Progressive References & Worked Example

- Adapter incremental matrix, test thresholds & Slim CI reference: [references/dbt-layers-incremental-ci-playbook.md](references/dbt-layers-incremental-ci-playbook.md)
- Complete worked example (3-tier orders mart, incremental merge, tests & Slim CI): [examples/dbt-orders-mart-incremental-slim-ci.md](examples/dbt-orders-mart-incremental-slim-ci.md)
