---
name: sec-stride-threat-modeling
category: 11-security-appsec
tags: [stride, threat-modeling, dfd, trust-boundaries, security-tests]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Performs pre-implementation Data Flow Diagram (DFD) and STRIDE threat modeling whenever
  introducing new trust boundaries, enumerating assets, actors, entry points, and all six
  STRIDE threat classes linked directly to automated security test cases.
  Use when designing a new trust boundary, authoring a DFD threat model before writing code,
  cataloging system assets, external actors, and ingress points, running STRIDE analysis
  (Spoofing, Tampering, Repudiation, Information Disclosure, Denial of Service, Elevation of
  Privilege), or mapping mitigations to executable CI security tests. Do not use when auditing
  finished code against OWASP Top 10 or ASVS headers (use sec-owasp-top10-audit), auditing
  CycloneDX/SPDX SBOMs or Cosign build provenance (use sec-supply-chain-sbom-audit), tuning
  OAuth 2.1 PKCE or JWT signing logic (use sec-oauth2-jwt-hardening), patching SQLi/XSS/SSRF
  sink bugs (use sec-injection-xss-ssrf-defense), running live API fuzzing campaigns
  (use sec-api-fuzzing-abuse-cases), assessing GDPR PII lawful-basis compliance (use sec-privacy-pii-gdpr),
  or drafting non-security architectural specs and ERDs (use core-01-deep-architect or core-02-schematics-logical).
---

# STRIDE & Data-Flow Threat Modeling

Model adversarial abuse systematically before implementation by decomposing every new trust boundary into a validated Data Flow Diagram (DFD), enumerating all six STRIDE classes per boundary crossing, and binding every required mitigation to a concrete automated verification test.

## Pre-Flight Inspection Gate

Gather exact architectural context before drawing trust boundaries or scoring threats:

1. **Read Design & Interface Artifacts**: Inspect `docs/SPEC.md`, `docs/SCHEMATICS.md`, OpenAPI/Protobuf schemas, or RFC proposals to capture exact network hops, protocols, and data stores.
2. **Inventory High-Value Assets**: Enumerate every confidentiality, integrity, and availability target (signing keys, tenant PII, payment ledgers, webhook secrets, compute quotas) with explicit classification tiers (`Public`, `Internal`, `Confidential`, `Restricted`).
3. **Catalog Actors & Adversary Profiles**: Separate legitimate principals (end users, tenant admins, CI bots, partner webhooks) from assumed attacker capabilities (unauthenticated internet caller, compromised tenant member, malicious partner payload, rogue internal queue consumer).
4. **Pin Scope & Boundary Delta**: Define which components lie inside the threat-model scope and which upstream/downstream systems are treated as external trust assumptions.

## Deterministic Execution Protocol

Execute these six steps sequentially and write the artifact to `docs/THREAT_MODEL.md` following [dfd-stride-threat-catalog.md](references/dfd-stride-threat-catalog.md):

1. **Build the Trust-Boundary Data Flow Diagram (DFD)**:
   - Author a valid Mermaid `flowchart LR` grouping every component into explicit `subgraph` trust zones (e.g., Untrusted Internet, Edge DMZ, Private Compute VPC, Restricted Data Tier).
   - Label every numbered data flow (`DF-01`, `DF-02`, ...) with protocol, authentication mechanism, and payload sensitivity.
2. **Tabulate Assets, Actors & Entry Points**:
   - Map every ingress endpoint (`EP-01`, `EP-02`, ...) to its exposed trust boundary, authentication expectation, and downstream asset reachability.
3. **Apply STRIDE Per Element & Boundary Crossing**:
   - Walk every trust-boundary crossing and element using the DFD-to-STRIDE applicability table so all six classes (**S**poofing, **T**ampering, **R**epudiation, **I**nformation Disclosure, **D**enial of Service, **E**levation of Privilege) are systematically evaluated.
   - Record concrete attack preconditions and blast radius rather than abstract labels.
4. **Score Likelihood & Impact Deterministically**:
   - Rate each threat `TM-001..TM-NNN` on `Likelihood (1-3) x Impact (1-3) = Risk Score (1-9)` and map to disposition (`Mitigate`, `Eliminate`, `Transfer`, or time-boxed `Accept` with owner sign-off).
5. **Bind Mitigations to Automated Security Tests**:
   - Every `Mitigate` or `Eliminate` entry with Risk Score `>= 4` must reference an exact implementation control AND an automated negative test case (`testId`, assertion, expected HTTP/error outcome) runnable in CI.
6. **Validate Diagram & Residual Risk Gate**:
   - Verify Mermaid DFD syntax (`node scripts/validate-diagrams.mjs`) and confirm `0` unmitigated High/Critical threats (`Risk >= 6`) lack signed risk-acceptance waivers before clearing implementation.

## Quantitative & Structural Guardrails

- **Six-Class Completeness**: Every threat model must analyze all 6 STRIDE classes (`S`, `T`, `R`, `I`, `D`, `E`); omitting any class without written justification fails review.
- **Boundary-Crossing Coverage**: `100%` of numbered data flows (`DF-*`) that cross a `subgraph` trust boundary must map to at least `2` evaluated threat entries.
- **Mandatory Test Traceability**: `100%` of threats with Risk Score `>= 4` must specify a concrete automated test ID and falsifiable pass assertion (status code, latency cap, signature rejection, or log record assertion).
- **Zero Orphan Assets**: Every `Confidential` or `Restricted` asset listed in the asset register must appear in at least one `Information Disclosure` or `Tampering` scenario.
- **Diagram Integrity**: Every Mermaid DFD must pass `scripts/validate-diagrams.mjs` with `0` unclosed `subgraph` blocks and double-quoted labels for any text containing parentheses or brackets.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Producing a DFD with no explicit trust boundaries, collapsing internet callers and internal databases into one flat trust zone.
- **Strictly Forbidden**: Writing vague mitigations ("add authentication", "monitor traffic") instead of concrete technical mechanisms ("verify Ed25519 signature over `timestamp.rawBody` with `<= 300s` replay window").
- **Strictly Forbidden**: Treating threat modeling as a paper-only compliance checkbox with zero linked CI test assertions or code verification hooks.
- **Strictly Forbidden**: Ignoring `Repudiation` or `Denial of Service` classes because "the cloud provider handles it" without verifying per-tenant quotas, timeouts, and immutable audit trails.
- **Strictly Forbidden**: Leaving Critical (`Risk = 9`) threats in `Accept` status without an executive owner, compensating control, and concrete sunset date.

## Progressive References & Worked Example

- DFD element-to-STRIDE matrix, risk rubric & CI test traceability guide: [references/dfd-stride-threat-catalog.md](references/dfd-stride-threat-catalog.md)
- Complete Partner Webhook & Export Gateway DFD + STRIDE walkthrough: [examples/webhook-ingestion-stride-model.md](examples/webhook-ingestion-stride-model.md)
