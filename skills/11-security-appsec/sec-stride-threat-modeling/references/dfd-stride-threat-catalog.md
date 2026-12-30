# DFD & STRIDE Threat Modeling Catalog

Use this playbook to construct unambiguous Data Flow Diagrams (DFDs), apply STRIDE systematically per DFD element type, score risk consistently, and bind every mitigation to a CI-enforced security test.

## 1. DFD Element-to-STRIDE Applicability Matrix

Evaluate every applicable cell (`X`) for each component or trust-boundary crossing in the DFD:

| DFD Element Type | Example Components | S (Spoofing) | T (Tampering) | R (Repudiation) | I (Info Disclosure) | D (Denial of Service) | E (Elevation of Privilege) |
| --- | --- | :---: | :---: | :---: | :---: | :---: | :---: |
| **External Entity** | Browser user, third-party webhook sender, mobile client | **X** | — | **X** | — | — | — |
| **Process** | API gateway, webhook verifier, background worker, PDF renderer | **X** | **X** | **X** | **X** | **X** | **X** |
| **Data Flow** | HTTPS ingress, internal gRPC, SQS/Kafka topic, S3 signed fetch | — | **X** | — | **X** | **X** | — |
| **Data Store** | PostgreSQL, Redis, S3 bucket, audit log stream, secrets vault | — | **X** | **X** (logs) | **X** | **X** | — |

## 2. Trust Boundary Taxonomy

Always separate zones explicitly using Mermaid `subgraph` blocks:

1. **TB-1 — Public Internet to Edge Ingress**: Untrusted TLS clients, arbitrary headers, hostile payloads, spoofed source IPs, volumetric bursts.
2. **TB-2 — Edge Proxy / API Gateway to Application Compute**: Header smuggling (`X-Forwarded-For`, `X-Tenant-Id`), JWT claim propagation, request size enforcement.
3. **TB-3 — Synchronous API to Async Worker / Queue**: Poison-pill messages, delayed replay attacks, missing tenant context on background jobs, unbounded retry amplification.
4. **TB-4 — Application Compute to Data Stores & Object Storage**: Cross-tenant SQL leaks, unencrypted backups, cache key collisions across tenants, over-privileged IAM roles.
5. **TB-5 — Application Compute to External Third-Party APIs / Webhooks**: Outbound SSRF, TLS certificate validation bypass, unauthenticated callback ingestion, timeout exhaustion.

## 3. Likelihood x Impact Scoring & Disposition Policy

| Score (`L x I`) | Band | Required Action | Sign-Off Requirement |
| --- | --- | --- | --- |
| `9` (`3 x 3`) | **Critical** | Must **Eliminate** or **Mitigate** before code enters staging/production | Security Lead + Engineering Owner |
| `6` (`3 x 2` or `2 x 3`) | **High** | Must **Mitigate** prior to GA release with automated CI regression test | Engineering Owner |
| `4` (`2 x 2`) | **Medium** | **Mitigate** within launch milestone or file compensating control | Tech Lead |
| `1 – 3` | **Low** | Document defense-in-depth hardening or explicitly **Accept** with review date | Feature Author |

## 4. STRIDE Control-to-Automated-Test Mapping Patterns

| STRIDE Class | Typical Concrete Mitigation | Automated CI Security Test Pattern |
| --- | --- | --- |
| **Spoofing (S)** | HMAC-SHA256 / Ed25519 signature over `timestamp + "." + rawBody` using constant-time comparison; mTLS between internal services | Unit/integration test submits forged signature, stripped signature, and expired timestamp (`> 300s`); asserts HTTP `401` and `0` side effects |
| **Tampering (T)** | Schema allowlist validation (`zod`/`pydantic`), immutable append-only ledger rows, signed object URLs with `content-sha256` lock | Integration test mutates payload byte after signing or modifies `tenantId` in queue envelope; asserts rejection and checksum mismatch error |
| **Repudiation (R)** | Structured WORM audit events capturing `{ eventId, actorId, tenantId, action, resourceId, ipHash, ts }` before returning `2xx` | Integration test triggers sensitive action and asserts matching audit record written to append-only sink with non-empty correlation ID |
| **Information Disclosure (I)** | Tenant-scoped SQL queries, field projection DTOs, envelope encryption, redaction middleware on logs & error responses | Test injects invalid payload to force `400`/`500` and inspects response + captured stdout logs to assert zero stack traces, secrets, or cross-tenant rows |
| **Denial of Service (D)** | Per-tenant token-bucket rate limits, strict body size cap (`<= 1 MiB`), upstream connect/read timeouts (`<= 3s`), bounded worker concurrency & DLQ | Load/unit test posts oversized body (`> 1 MiB`) asserting `413`, bursts past tenant quota asserting `429` + `Retry-After`, and simulates slow upstream timeout |
| **Elevation of Privilege (E)** | Explicit role & scope enforcement middleware, least-privilege DB/IAM roles, isolated sandbox for untrusted document parsing | Authorization matrix test calls privileged endpoint using read-only/member token and cross-tenant token; asserts `403` and unmodified DB state |

## 5. Residual Risk Register Required Columns

Every accepted or deferred threat must record: `Threat ID | Risk Score | Disposition | Compensating Control | Owner | Expiration Date (YYYY-MM-DD)`. Waivers without a calendar expiration date (`<= 90 days`) are invalid.

| Threat ID | Risk (`L x I`) | Disposition | Compensating Control | Approving Owner | Expiration (`<= 90d`) |
| --- | :-: | --- | --- | --- | --- |
| `TM-07` | `4` (`2 x 2`) | `Accept` (Time-Boxed) | WAF IP rate cap (`60 req/min`) + SIEM paging alert while per-tenant quota service ships | Principal Security Engineer | `2026-06-30` |
| `TM-08` | `2` (`1 x 2`) | `Transfer` | Delegate cardholder vaulting to PCI-DSS Level 1 PSP tokenized checkout iframe | VP Engineering | `2026-09-01` |

## 6. Threat Model Review & Change-Trigger Triggers

Re-open and re-validate `docs/THREAT_MODEL.md` whenever any of the following architecture deltas occur:

1. **New Ingress Surface**: Exposing a public webhook endpoint, GraphQL subscription, WebSocket channel, or anonymous file upload route.
2. **Identity or Tenancy Boundary Change**: Switching from single-tenant to multi-tenant storage, introducing federated SSO/SCIM, or adding delegated API keys.
3. **New Third-Party Egress or Parser**: Adding outbound user-supplied URL fetchers, headless browser renderers, archive extractors (`zip`/`tar`), or LLM tool execution sinks.
4. **Data Classification Upgrade**: Introducing PCI PANs, HIPAA PHI, government IDs, or cryptographic signing keys into an existing service tier.
5. **Post-Incident Delta**: After any SEV-1/SEV-2 security incident or external penetration test finding that revealed an unmodeled attack path.

