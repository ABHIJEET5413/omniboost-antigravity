---
name: data-quality-contracts
category: 09-data-engineering
tags: [data-contracts, great-expectations, soda, pandera, schema-evolution]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces producer-consumer dataset contracts and automated validation gates using
  Pandera, SodaCL, Great Expectations, and JSON Schema/Avro with quarantine routing and
  breaking-change versioning.
  Use when authoring producer-consumer data contract specifications (ODCS/JSON Schema/Avro),
  implementing blocking Pandera, Soda, or Great Expectations validation suites, splitting
  malformed records into quarantine/DLQ tables, configuring freshness and volume anomaly
  bounds, or gating breaking column evolution in CI.
  Do not use when writing warehouse SQL model tests inside dbt schema.yml (use
  data-dbt-modeling-tests), configuring Kafka Schema Registry wire compatibility or
  streaming watermarks (use data-streaming-kafka-events), scheduling Airflow/Dagster DAGs
  (use data-airflow-dagster-pipelines), building standalone SQL MERGE ETL scripts (use
  data-idempotent-sql-etl), or running product experiment hypothesis tests (use
  data-ab-testing-statistics).
---

# Data Quality Contracts, Quarantine Routing & Schema Evolution Gates

Convert implicit tribal assumptions between upstream service owners and downstream analytics/ML consumers into versioned, machine-enforced contracts that block silent corruption while isolating bad rows without stalling healthy traffic.

## Pre-Flight Inspection Gate

Before drafting a data contract or attaching a validation suite to an ingestion boundary:

1. **Identify Ownership, Consumers & Blast Radius**: Record the exact **producer team** (source microservice/vendor), **consumer tier** (billing, ML feature store, executive BI), and **SLA classification** (Tier-0 blocking vs. Tier-1 quarantine vs. Tier-2 alert-only).
2. **Inventory Contract Surface**: Extract current field names, physical types, nullability, enum domains, primary grain, PII classifications, expected delivery cadence (freshness SLA), and trailing 30-day daily row-count distributions (`mean`, `stddev`, `p05`, `p99`).
3. **Inspect Existing CI & Registry Tooling**: Check whether the repository uses **Pandera** (Python/Polars/Spark frames), **SodaCL** (SQL warehouse scans), **Great Expectations** (checkpoint suites), or **Open Data Contract Standard (ODCS) / JSON Schema / Avro** specs in Git so contract diffs run automatically on producer pull requests.

## Deterministic Execution Protocol

Apply these five contractual gates across every producer-consumer dataset boundary (consult [references/data-contracts-quarantine-gates.md](references/data-contracts-quarantine-gates.md) for compatibility matrices, quarantine DDL, and anomaly formulas):

1. **Author a Versioned Machine-Readable Contract Spec (`contracts/<domain>/<dataset>.v<major>.yaml`)**:
   - Declare explicit `version` (SemVer `MAJOR.MINOR.PATCH`), `owner`, `schema` (field name, logical + physical type, `required`, `unique`, regex/range bounds, `pii_classification`), `quality_rules`, and `sla` (`freshness_max_age_minutes`, `min_rows_per_batch`, `max_null_rate_pct`).
   - Require every column to carry explicit `nullable: false|true` and physical precision (e.g., `DECIMAL(18,2)` or `INT64` cents—never vague `number` or untyped `string` for money/timestamps).
2. **Classify Failure Severity into Hard-Fail Circuit Breakers vs. Row-Level Quarantine**:
   - **Hard-Fail (Abort Batch, Exit Non-Zero)**: Missing required columns, incompatible type narrowing (`int64 -> string`), primary-key uniqueness breach on batch output, `0`-row empty drop, freshness breach beyond critical SLA, or malformed-row ratio exceeding the quarantine circuit-breaker ceiling (e.g., `> 2.0%` of batch rows).
   - **Row-Level Quarantine (Split Valid vs. Invalid)**: Individual records failing enum checks, regex patterns, negative quantities, or nullable constraint violations below the circuit-breaker ceiling route into `<dataset>_quarantine` with `raw_payload`, `contract_version`, `failed_rules[]`, `batch_id`, and `quarantined_at_utc`.
3. **Implement Executable Validation Gates (Pandera / SodaCL / Great Expectations)**:
   - Execute schema + statistical assertions **before** swapping staging data into production consumer tables (Write-Audit-Publish / WAP pattern).
   - Use `lazy=True` validation in Pandera so **all** failing rows and columns are collected in one pass—enabling complete quarantine splitting instead of stopping on the first bad cell.
4. **Enforce Freshness, Volume & Distribution Anomaly Bounds**:
   - Define explicit quantitative bounds rather than static guesses:
     - **Freshness**: `max(event_ts_utc) >= now_utc - sla_window`.
     - **Volume**: row count within `[max(min_floor, rolling_28d_dow_median * 0.65), rolling_28d_dow_median * 1.60]` (day-of-week adjusted to avoid weekend false positives).
     - **Null / Cardinality Drift**: per-column null rate delta `<= +2.0%` vs. 14-day baseline; enum domain set `subset_of(contract.allowed_values)`.
5. **Gate Schema Evolution via Automated SemVer Diff Checks in CI**:
   - Additive nullable column or widened enum -> `MINOR` bump (non-breaking; passes CI).
   - Column rename, deletion, type narrowing, `nullable: true -> false`, or stricter regex -> `MAJOR` breaking change: **fail CI** unless published as a new versioned contract (`v2`) with a documented dual-write deprecation window (`>= 30 days`).

## Quantitative & Structural Guardrails

- **Zero Unversioned Contracts**: 100% of producer-consumer contracts carry explicit SemVer (`v1.2.0`), named producer owner, and explicit column types + nullability.
- **Quarantine Circuit Breaker**: Row-level quarantine MUST hard-abort the entire load whenever `quarantined_rows / total_rows > 0.02` (or domain-specific threshold, `<= 0.001` for financial ledgers) so systemic upstream bugs never silently drain 80% of data into DLQ.
- **Zero Silent Coercion**: Validation schemas MUST enforce `strict=True` (reject undeclared columns or explicitly route unexpected fields to audit metadata) and `coerce=False` on critical identifiers/financial amounts unless explicitly typed in the contract.
- **Write-Audit-Publish Atomicity**: Consumer-facing tables MUST NEVER expose unvalidated batches; all Pandera/Soda/GE checkpoints execute against staging branches/tables prior to promotion.
- **Breaking-Change CI Exit Code**: Schema diff checker MUST exit non-zero (`exit 1`) on any dropped, renamed, or type-narrowed column lacking a major version increment.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Alerting Slack with a warning after already overwriting the production mart with corrupt or empty data instead of blocking promotion (WAP).
- **Strictly Forbidden**: Dropping malformed records silently (`dropna()`, `errors="ignore"`) without persisting them to an inspectable quarantine table and emitting `quarantine_rate` metrics.
- **Strictly Forbidden**: Using static naive row-count thresholds (e.g., `rows > 10000`) without day-of-week seasonality or upper-bound spike guards, causing constant false alerts or missed 10x duplication bugs.
- **Strictly Forbidden**: Letting upstream teams rename or retype contract columns in place without a `MAJOR` version bump and consumer migration window.
- **Strictly Forbidden**: Validating only a 1% sample for primary-key uniqueness or financial amount non-negativity when full-batch SQL/columnar checks run in seconds.

## Progressive References & Worked Example

- Schema evolution compatibility matrix, quarantine DDL & SodaCL/GE/Pandera patterns: [references/data-contracts-quarantine-gates.md](references/data-contracts-quarantine-gates.md)
- Complete worked example (ODCS YAML contract, Pandera lazy quarantine router, SodaCL anomaly gate & CI breaking-change checker): [examples/pandera-soda-contract-quarantine-gate.md](examples/pandera-soda-contract-quarantine-gate.md)
