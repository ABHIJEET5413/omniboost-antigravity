# GDPR & CCPA Privacy Engineering Controls Reference

Use this engineering playbook to map statutory privacy obligations into concrete database schemas, crypto-shredding key hierarchies, consent enforcement checks, and automated retention mechanisms.

## 1. Data Classification, Storage Strategy & Retention Matrix

| Tier | Examples | Required Storage Control | Analytics / Warehouse Handling | Default Max Retention |
| --- | --- | --- | --- | --- |
| **Tier 0 — Public / Non-PII** | Product SKUs, aggregate counts (`k >= 10`), feature flags | Standard storage | Unmasked | Business need |
| **Tier 1 — Direct PII** | Full name, email, phone, postal address, account username | Isolated PII vault + per-subject DEK encryption | Never replicated raw; join strictly by opaque `subject_id` | Active account lifetime + `<= 30 days` post-closure |
| **Tier 2 — Quasi-Identifiers** | IP address, user-agent, device fingerprint, coarse GPS, DOB | Truncate at ingress (`IP /24`, birth year only); TTL enforced | Keyed HMAC with rotating salt (`<= 90d` rotation) or k-anonymized buckets | `30–90 days` (security logs `<= 180 days`) |
| **Tier 3 — Special Category (SPI)** | Health/medical, biometrics, government tax ID, payment PAN | Separate encrypted store with KMS-wrapped per-subject DEK + strict RBAC | Prohibited in general analytics/ML unless explicit opt-in & isolated clean room | Strict statutory minimum or immediate post-verification purge |

## 2. Statutory Obligation to Engineering Control Mapping

| Regulation Clause | Legal Requirement | Deterministic Engineering Control |
| --- | --- | --- |
| **GDPR Art. 5(1)(c) & (e)** | Data minimization & storage limitation | Strict API schema allowlists dropping unused fields; automated partition drop / TTL expiration jobs |
| **GDPR Art. 6 & Art. 7** | Lawful basis & demonstrable, revocable consent | Immutable `consent_ledger` table storing `(subject_id, purpose, policy_version, granted, timestamp)`; consent revocation propagates within `<= 60s` |
| **GDPR Art. 15 / CCPA §1798.110** | Right of Access / Data Portability (DSAR Export) | Automated export query assembling JSON/CSV bundle from `privacy-catalog.yaml` tables; signed short-lived download URL (`TTL <= 15m`) |
| **GDPR Art. 17 / CCPA §1798.105** | Right to Erasure ("Right to be Forgotten") | Cascading hard-delete in OLTP/cache/search + anonymization of statutory billing holds + per-subject DEK destruction (crypto-shredding) |
| **GDPR Art. 17(3)(b)** | Legal obligation exception (e.g., tax invoices) | Decouple `invoices` from `user_profiles`; wipe name/email from profile while retaining anonymized `invoice_id`, amount, VAT, country for 7 years |
| **CCPA §1798.135 / CPRA** | Opt-Out of Sale/Sharing & Global Privacy Control | Middleware inspects `Sec-GPC: 1` header; sets `do_not_sell_share = true` without requiring login; blocks ad/retargeting SDK dispatch |

## 3. Erasure Strategy Decision Matrix (Across Heterogeneous Stores)

| Storage System | Erasure Mechanism | Backup / Replay Resurrection Protection |
| --- | --- | --- |
| **Primary OLTP (PostgreSQL / MySQL)** | Transactional `DELETE` for profile/session tables; column nulling (`email = NULL, name = NULL`) for legally retained ledger rows | Per-subject DEK crypto-shredding on encrypted PII columns OR immutable `erasure_suppression_log` replayed automatically during DR restore |
| **Append-Only Event Streams (Kafka / Kinesis / S3 Parquet)** | **Crypto-Shredding**: encrypt PII envelope fields with per-subject DEK (`subject_keys` table / KMS); permanently delete subject DEK on erasure | Replaying compacted topics or reading 3-year-old Parquet snapshots fails AEAD decryption cleanly and yields `null` (irreversible `O(1)` erasure) |
| **Caches & Search Indexes (Redis / Elasticsearch)** | Direct `DEL` / `delete_by_query` keyed by `subject_id` inside erasure orchestrator + hard TTL `<= 24h` on Redis PII entries | Short TTL ensures stale cache snapshots expire automatically |
| **Structured Logs & Traces (Datadog / CloudWatch / OTel)** | **Prevention-first**: field-path redaction middleware strips all Tier 1/3 keys before emission; log retention TTL `<= 30–90 days` | Zero direct PII enters logs; correlation uses opaque `subject_id` / `request_id` only |
| **Third-Party Processors (Stripe, SendGrid, Zendesk)** | Outbound idempotent deletion job invoking vendor GDPR delete endpoints with retry queue and webhook receipt confirmation | Record vendor correlation receipt ID in `dsar_erasure_jobs` |

## 4. Mandatory Log Redaction Paths & Retention TTL Defaults

- **Always Redact in Structured Loggers**: `*.email`, `*.phone`, `*.ssn`, `*.tax_id`, `*.dob`, `*.address`, `*.street`, `*.full_name`, `*.password`, `*.token`, `*.authorization`, `req.headers.cookie`, `req.headers["x-api-key"]`.
- **Standard Automated TTL Policies**:
  - Ephemeral auth OTPs / password reset tokens: `<= 15 minutes` (Redis TTL).
  - Raw web access / WAF logs with client IP: `<= 30 days` (S3 Lifecycle expiration + `/24` IP truncation for analytics).
  - Unverified / abandoned signup accounts: `<= 14 days` (scheduled SQL purge).
  - Closed customer PII vault records: `<= 30 days` grace window (or immediate on Art. 17 request).
  - DSAR completion proof audit table (containing zero PII—only `request_id`, salted-hash proof, timestamp, and step statuses): `3–5 years` for regulator auditability.
