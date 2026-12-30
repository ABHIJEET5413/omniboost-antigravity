# dbt Layered Modeling, Incremental & Slim CI Reference Playbook

## 1. Three-Tier Architecture & Naming Contract

| Tier | Folder Pattern | File Prefix | Default Materialization | Allowed Upstream Calls | Permitted Transformations |
| --- | --- | --- | --- | --- | --- |
| **Staging** | `models/staging/<source>/` | `stg_<src>__<tbl>.sql` | `view` | Exactly 1 `source()` | Column renaming, explicit `cast()`, UTC timestamp normalization, status standardization, raw CDC deduplication |
| **Intermediate** | `models/intermediate/<domain>/` | `int_<entity>_<verb>.sql` | `ephemeral` or `table` | `ref('stg_*')`, `ref('int_*')` | Multi-source joins, grain re-aggregation, fan-out guards, window calculations, surrogate keys |
| **Marts** | `models/marts/<domain>/` | `fct_<event>.sql`, `dim_<noun>.sql` | `table` or `incremental` | `ref('stg_*')`, `ref('int_*')`, `ref('dim_*')` | Business-facing facts/dimensions, enforced `contract`, partition/cluster tuning, BI exposures |

### Mandatory CTE Structure (Inside Every Model)
1. **Import CTEs** at top: one CTE per `source()` or `ref()` (zero inline `ref()` inside subqueries or joins).
2. **Logical CTEs** in middle: single-responsibility named steps (`deduplicated`, `enriched`, `aggregated`).
3. **Final CTE** (`final`): explicit column list matching `schema.yml` contract column order, followed by `select * from final`.

---

## 2. Adapter-Specific Incremental Strategy Decision Matrix

| Warehouse Adapter | Preferred Strategy | Required Config Keys | Lookback & Partition Pruning Rule |
| --- | --- | --- | --- |
| **BigQuery** | `insert_overwrite` | `partition_by={"field": "order_date", "data_type": "date", "granularity": "day"}`, `cluster_by=["tenant_id"]`, `incremental_predicates` | Use static/dynamic partition replacement; compute `_dbt_max_partition` or pre-query cutoff date so BigQuery prunes scanned partitions. |
| **Snowflake** | `merge` (or `delete+insert` on clustered tables) | `unique_key`, `cluster_by`, `merge_exclude_columns=['created_at']`, `incremental_predicates=["DBT_INTERNAL_DEST.order_date >= dateadd(day, -3, current_date)"]` | Always add `incremental_predicates` on target table (`DBT_INTERNAL_DEST`) to prevent full micro-partition scans during `MERGE`. |
| **PostgreSQL (>= 15)** | `merge` or `delete+insert` | `unique_key`, post-hook `create index if not exists` on `(unique_key)` and partition date | `delete+insert` avoids lock amplification when replacing bounded daily slices; ensure unique index matches `unique_key`. |
| **Databricks / Spark** | `merge` (Delta) or `insert_overwrite` | `file_format='delta'`, `unique_key`, `partition_by` or `liquid_clustered_by` | Enable `incremental_predicates` on Delta target for Z-order/Liquid pruning; avoid over-partitioning (< 1 GB per partition). |
| **DuckDB** | `delete+insert` or `merge` | `unique_key` | Prefer `delete+insert` for deterministic single-node replay; specify explicit cast types for Parquet exports. |

### `on_schema_change` Modes
- `fail` (default for contracted marts): halts build immediately when upstream adds, drops, or retypes a column.
- `append_new_columns`: permits additive nullable columns without silent data loss; still requires explicit review for downstream contracts.
- `sync_all_columns`: use **only** on non-contracted internal intermediate tables—never on customer-facing or finance marts.
- `ignore`: **never use** in production; causes silent column omission when new fields are added.

---

## 3. Data Test Taxonomy & Severity Policy

| Check Category | Implementation | Required Target | Severity & Thresholds |
| --- | --- | --- | --- |
| **Primary Key Integrity** | `unique`, `not_null`, or `dbt_utils.unique_combination_of_columns` | 100% of `stg_*`, `int_*`, `fct_*`, `dim_*` | `severity: error` (0 failing rows allowed) |
| **Referential Integrity** | `relationships` (`to: ref('dim_*')`, `field: <pk>`) | Every foreign key on `fct_*` | `severity: error` (use `where` filter if late-arriving dimensions have a known grace window) |
| **Domain Enum Guard** | `accepted_values` (`values: [...]`, `quote: true`) | Every status, currency, channel, or event type column | `severity: error` |
| **Model Contract** | `config: { contract: { enforced: true } }` + `data_type` on every column | All public `marts/` models | Enforced at DDL compile/create time by dbt Core `>= 1.5` |
| **Business Conservation** | Singular SQL test in `tests/assert_*.sql` | Revenue totals, ledger debits = credits, non-negative quantities | `severity: error`, `store_failures: true` in audit schema |
| **Source Freshness** | `sources.yml` `freshness:` + `loaded_at_field:` | Every raw ingestion table | `warn_after` at 1.5x expected cadence; `error_after` at 3x cadence |
| **dbt Unit Tests (v1.8+)** | `unit_tests:` YAML blocks with inline mock `rows:` | Complex Jinja macros, CASE pricing logic, SCD Type 2 boundaries | Executed in CI prior to live warehouse `dbt run` |

---

## 4. Slim CI & State Deferral Commands

### Production Artifact Publication (On `main` Push / Scheduled Prod Run)
```bash
dbt deps
dbt source freshness --target prod
dbt build --target prod
# Upload target/manifest.json and target/run_results.json to immutable artifact store (e.g., s3://dbt-artifacts/prod/manifest.json)
```

### Pull Request Slim CI Verification
```bash
# 1. Download latest production manifest.json into ./prod_state/manifest.json
# 2. Verify SQL compilation and YAML contracts before hitting heavy tables
dbt parse --target ci

# 3. Run unit tests + build ONLY modified models and downstream dependents,
#    reading untouched upstream models directly from production schemas (--defer)
dbt build \
  --select state:modified+ \
  --defer \
  --state ./prod_state \
  --favor-state \
  --target ci \
  --fail-fast

# 4. If any incremental model changed, run a second incremental pass to prove idempotency
dbt run --select state:modified,config.materialized:incremental --defer --state ./prod_state --target ci
dbt test --select state:modified+ --defer --state ./prod_state --target ci
```

### CI Selector Pitfalls & Mitigations
- **Schema Cleanup**: Configure PR target schema as `dbt_ci_pr_<PR_NUMBER>` and drop the ephemeral schema in a `workflow_run` / `pull_request: [closed]` cleanup job.
- **False-Positive `state:modified` Triggers**: Exclude environment-specific vars or target schema names from model config hashes; prefer `state:modified.body` or `state:modified.configs` only when narrowing huge refactors, never skip `state:modified+` downstream tests.
- **Macro Edits**: Modifying any macro under `macros/` marks every referencing model as `state:modified`; cap CI warehouse compute with `--threads 4` and a statement timeout (`query_timeout_seconds: 300`).
