---
name: data-idempotent-sql-etl
category: 09-data-engineering
tags: [sql, etl, idempotency, partitioning, data-warehouse]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces idempotent, partition-safe SQL/ETL loaders with transactional partition
  replaces, deterministic MERGE deduplication, explicit schema contracts, and
  blocking null/uniqueness assertions before promoting warehouse tables.
  Use when building SQL batch ETL loaders, warehouse partition backfills, staging-to-mart
  transforms, or deduplicated upsert jobs. Do not use when structuring dbt YAML
  models (use data-dbt-modeling-tests), writing Airflow/Dagster DAG schedules
  (use data-airflow-dagster-pipelines), auditing OWASP security checklists
  (use sec-owasp-top10-audit), or authoring STRIDE threat models (use sec-stride-threat-modeling).
---

# Domain Pack — Data Engineering, SQL/ETL & Application Security

Guarantee that analytics pipelines are idempotent, partition-safe, and quality-gated—and that every new endpoint, data boundary, or privilege grant passes OWASP Top 10 and STRIDE scrutiny before shipping.

## Pre-Flight Inspection Gate

Before authoring SQL/ETL jobs, analytics schemas, security policies, or threat models:

1. **Inspect Warehouse & Pipeline Manifests**: Check existing SQL migrations, dbt `schema.yml`/models, Airflow/Dagster DAGs, Spark jobs, IAM policies, and CORS/security middleware.
2. **Identify Grain, Partition Key & Late-Data Window**: Lock the exact primary grain (unique key per row), partition column (e.g., `event_date UTC`), and backfill re-run window before writing a single `INSERT` or `MERGE`.
3. **Map Attack Surface & Data Classification**: Classify every table and payload field as Public, Internal, Confidential/PII, or Secret/Credential before designing transformations or API exposures.

## Deterministic Execution Protocol

Follow these steps during every data or AppSec milestone (consult [references/idempotent-etl-sql-playbook.md](references/idempotent-etl-sql-playbook.md) and [references/owasp-stride-appsec-checklist.md](references/owasp-stride-appsec-checklist.md)):

1. **Design Idempotent, Partition-Safe ETL Pipelines**:
   - Ensure re-running any pipeline slice or historical backfill for partition `P` produces the **exact same row set**—never double-counting rows! Use atomic `MERGE` / `UPSERT`, partition-replace (`DELETE WHERE partition_date = $1` + `INSERT` in one transaction), or blue/green staging swap.
   - Guard against schema drift explicitly: declare explicit column lists (zero `SELECT *` into target tables) and validate expected column names and types before load.
2. **Attach Automated Data Quality Assertions**:
   - Every staging -> mart transformation MUST run blocking assertions before promoting data:
     - **Uniqueness**: 0 duplicate primary keys at the declared table grain.
     - **Not-Null**: 0 unexpected `NULL`s in keys, foreign keys, timestamps, or financial amounts.
     - **Referential & Range Integrity**: valid foreign keys, non-negative quantities, and expected row-count variance bounds (preventing silent 0-row loads).
3. **Eliminate Injection & Enforce Parameterized Queries Everywhere**:
   - Bind 100% of external values through parameterized SQL placeholders (`$1`, `?`, `:param`)—never concatenate or template-interpolate variables into SQL, shell commands, or LDAP/NoSQL queries.
   - Where dynamic identifiers (sort column, table partition) are unavoidable, map strictly against a hardcoded static allowlist (`Map` / `Set`).
4. **Author a Lightweight STRIDE Threat Model Before Exposing Attack Surfaces**:
   - Before exposing new endpoints, webhooks, file uploads, or IAM roles, write a compact 6-row **STRIDE** table (*Spoofing, Tampering, Repudiation, Information Disclosure, Denial of Service, Elevation of Privilege*) linking each threat to a concrete control and test.
5. **Enforce Least-Privilege IAM, CORS & Secret Hygiene**:
   - Restrict CORS to explicit origin allowlists (never `*` with credentials), scope IAM policies to specific resource ARNs and minimum actions (zero `Action: "*"` / `Resource: "*"`), and run `node scripts/check-stubs.mjs` to catch any leaked credentials.

## Quantitative & Structural Guardrails

- **100% Re-Run Idempotency**: Running an ETL partition job 2x or 5x consecutively MUST yield identical row counts and aggregates (0 duplicate inflation).
- **Zero `SELECT *` Production Loads**: All production SQL/ETL inserts enumerate explicit column schemas and run null + duplicate + schema assertions before table swap/commit.
- **Zero String-Interpolated Queries**: 100% parameterized bindings; any dynamic sort/column key validated against a fixed static allowlist.
- **Zero Wildcard Privileges**: Zero `IAM *:*` policies, zero `CORS *` + `credentials: true`, and zero hardcoded API keys/private keys.
- **Mandatory STRIDE Coverage**: All 6 STRIDE threat categories explicitly addressed whenever introducing a new trust boundary or public attack surface.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Writing append-only `INSERT INTO fact_table` ETL jobs that duplicate data when retried or backfilled.
- **Strictly Forbidden**: Building SQL queries via string concatenation or f-strings/template literals containing user input.
- **Strictly Forbidden**: Granting wildcard IAM permissions (`s3:*`, `Resource: "*"`) or setting `Access-Control-Allow-Origin: *` alongside `Access-Control-Allow-Credentials: true`.
- **Strictly Forbidden**: Promoting raw staging data into analytics/billing marts without automated uniqueness, null, and schema-evolution checks.
- **Strictly Forbidden**: Logging plaintext PII, session tokens, private keys, or database connection strings containing credentials.

## Progressive References & Worked Example

- Idempotent SQL/ETL pipelines & data quality assertions: [references/idempotent-etl-sql-playbook.md](references/idempotent-etl-sql-playbook.md)
- OWASP Top 10 & lightweight STRIDE threat modeling checklist: [references/owasp-stride-appsec-checklist.md](references/owasp-stride-appsec-checklist.md)
- Complete worked example: [examples/etl-pipeline-and-stride-example.md](examples/etl-pipeline-and-stride-example.md)
