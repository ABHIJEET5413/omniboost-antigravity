---
name: sec-privacy-pii-gdpr
category: 11-security-appsec
tags: [privacy-engineering, gdpr, ccpa, crypto-shredding, pii-minimization]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Engineers GDPR and CCPA data privacy by design across PII inventories,
  minimization, tokenization, consent ledgers, and automated erasure pipelines.
  Use when building PII data catalogs, implementing vault tokenization or
  pseudonymization, enforcing granular consent receipts and Global Privacy
  Control signals, engineering automated DSAR Right-to-Erasure with
  crypto-shredding across databases, backups, and logs, or coding retention TTLs.
  Do not use when implementing low-level AEAD, HKDF, or Argon2id ciphers
  (use sec-applied-cryptography), remediating leaked Git API keys
  (use sec-secret-leak-remediation), running OWASP web source audits
  (use sec-owasp-top10-audit), building STRIDE threat models
  (use sec-stride-threat-modeling), fuzzing API endpoints
  (use sec-api-fuzzing-abuse-cases), hardening container or cloud buckets
  (use sec-container-cloud-posture), or hardening OAuth2/JWT tokens
  (use sec-oauth2-jwt-hardening).
---

# Data Privacy Engineering & GDPR / CCPA Compliance by Design

Act as a privacy systems engineer translating GDPR (Arts. 5, 6, 15, 17, 25, 32) and CCPA/CPRA (§1798.105, §1798.135) mandates into deterministic schemas, consent-enforcing middleware, crypto-shredding key lifecycles, log scrubbers, and automated retention purges.

## Pre-Flight Inspection Gate

Before modifying tables, event pipelines, or erasure jobs:

1. **Map All Personal Data Sinks**: Enumerate every store touching personal data—primary OLTP tables, read replicas, search indexes, analytics warehouses, Kafka/PubSub topics, object-storage backups, structured logs, APM traces, and third-party sub-processors.
2. **Classify Sensitivity & Lawful Basis**: Tag every column as `PUBLIC`, `DIRECT_PII` (email, phone, full name, gov ID), `QUASI_ID` (IP, device ID, postal code + DOB), or `SPECIAL_SPI` (health, biometric, financial account), paired with its statutory `lawful_basis` (`consent`, `contract`, `legal_obligation`, `legitimate_interest`).
3. **Separate Erasable PII from Statutory Hold Records**: Identify tables subject to mandatory tax, anti-fraud, or accounting retention laws (GDPR Art. 17(3)(b)) so billing records are decoupled via anonymized/surrogate keys rather than blocking erasure of profile PII.

## Deterministic Execution Protocol

Implement all six privacy engineering controls end to end:

1. **Step 1 — Machine-Readable PII Catalog & Minimization**:
   - Declare a version-controlled `privacy-catalog.yaml` (or SQL/dbt metadata annotations) listing every table/column containing personal data, its `classification`, `purpose`, `lawful_basis`, and `retention_ttl_days`.
   - Enforce ingress DTO minimization so unused attributes (e.g., exact birthdate when only `is_over_18` is needed, or raw IP when truncated `/24` geolocation suffices) are dropped before persistence.
2. **Step 2 — Pseudonymization & Vault Tokenization**:
   - Isolate direct identifiers inside a restricted PII vault keyed by opaque random UUID `subject_id` tokens; propagate only `subject_id` (or periodically rotated keyed HMAC pseudonyms) into analytics, warehouses, and ML feature pipelines.
3. **Step 3 — Verifiable Consent & GPC Signal Enforcement**:
   - Persist an append-only consent ledger (`subject_id`, `purpose_code`, `policy_version`, `state`, `captured_at`, `evidence_source`) separating strictly necessary functional processing from optional analytics/marketing.
   - Inspect HTTP `Sec-GPC: 1` (Global Privacy Control) on every request and deterministically suppress non-essential tracking, ad pixels, and third-party data-sale/sharing webhooks.
4. **Step 4 — Automated Right-to-Erasure & Crypto-Shredding**:
   - Encrypt personal payloads written to immutable stores (event streams, audit archives, Parquet lakes, cold backups) using a dedicated **per-subject Data Encryption Key (DEK)** wrapped by KMS.
   - On verified DSAR erasure request, execute an idempotent state machine: (a) hard-delete direct PII in OLTP/cache/search, (b) sever/anonymize foreign keys on legally retained invoices, (c) permanently destroy the subject's DEK (**crypto-shredding**) rendering all historical archives and backup restores cryptographically unrecoverable, (d) fire sub-processor deletion APIs, and (e) record a non-PII completion receipt (`request_id`, `subject_hash`, `completed_at`).
5. **Step 5 — Zero-PII Structured Logging & Telemetry**:
   - Configure centralized logger redaction paths (`email`, `phone`, `ssn`, `address`, `ip`, `password`, `authorization`, `cookie`) and span attribute filters so personal data never enters log aggregators or crash reporters.
6. **Step 6 — Automated Retention TTL Purges**:
   - Enforce bounded retention using time-partitioned table drops (`DROP TABLE ... PARTITION`), scheduled SQL purge jobs, Redis `EXPIRE`, and S3/GCS Lifecycle rules aligned to `privacy-catalog.yaml`.

## Quantitative & Structural Guardrails

- **DSAR Erasure SLA**: Automated erasure state machine finishes all primary, cache, search, and DEK destruction steps within `<= 72 hours` (statutory caps: GDPR `30 days`, CCPA `45 days`) and is `100%` idempotent on retries.
- **Backup & Stream Unrecoverability**: `100%` of append-only event archives and backups storing personal payloads use per-subject DEKs so `DELETE subject_key` guarantees `O(1)` irreversible erasure even after point-in-time DB restores.
- **Log & Trace PII Ceiling**: `0` raw direct PII fields (`email`, `phone`, `gov_id`, `street_address`, `full_name`) emitted in structured JSON logs or OpenTelemetry span attributes.
- **Catalog Coverage**: `100%` of personal-data columns declare explicit `classification`, `lawful_basis`, and `retention_ttl_days` in version control.
- **Consent & GPC Enforcement**: `0` marketing/analytics events forwarded when `consent_state != 'GRANTED'` or `Sec-GPC: 1` is set.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Implementing Right-to-Erasure as a `deleted_at = NOW()` soft-delete column that leaves raw name, email, and address bytes readable in primary tables and backups.
- **Strictly Forbidden**: Restoring database backups during disaster recovery without either per-subject crypto-shredding or an automated post-restore re-erasure ledger (resurrecting deleted users).
- **Strictly Forbidden**: Calling unsalted `SHA-256(email)` or `MD5(phone)` "anonymized"—low-entropy identifiers are trivially reversed via dictionary lookup and remain regulated PII under GDPR.
- **Strictly Forbidden**: Logging full HTTP request bodies, raw emails, or session cookies to stdout, Sentry, Datadog, or CloudWatch.
- **Strictly Forbidden**: Pre-ticking consent toggles, bundling marketing consent into mandatory Terms of Service acceptance, or ignoring `Sec-GPC: 1` headers.

## Progressive References & Worked Example

- GDPR/CCPA control matrix, crypto-shredding design, consent ledger & TTL table: [references/gdpr-ccpa-privacy-engineering-controls.md](references/gdpr-ccpa-privacy-engineering-controls.md)
- Complete `privacy-catalog.yaml`, Postgres schema, DSAR crypto-shredding orchestrator & Pino log redaction: [examples/dsar-erasure-crypto-shredding-pipeline.md](examples/dsar-erasure-crypto-shredding-pipeline.md)
