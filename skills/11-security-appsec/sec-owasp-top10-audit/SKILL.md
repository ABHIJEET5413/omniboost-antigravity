---
name: sec-owasp-top10-audit
category: 11-security-appsec
tags: [owasp, asvs, cvss, access-control, security-headers]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Conducts a systematic OWASP Top 10 (A01-A10) and OWASP ASVS code and architecture
  compliance audit with route-by-route access-control matrices, HTTP security header
  verification, insecure design flaw analysis, and CVSS v3.1 prioritized remediation plans.
  Use when auditing a repository against OWASP Top 10 (A01-A10) or ASVS L1/L2/L3 controls,
  building an endpoint-by-endpoint authorization matrix, verifying CSP/HSTS/X-Content-Type-Options
  response headers, identifying insecure design gaps, or compiling a CVSS-scored pre-release
  security remediation report. Do not use when building pre-implementation STRIDE data-flow
  threat models (use sec-stride-threat-modeling), generating CycloneDX/SPDX SBOMs or Cosign
  provenance attestations (use sec-supply-chain-sbom-audit), hardening OAuth 2.1 PKCE or JWT
  rotation internals (use sec-oauth2-jwt-hardening), patching targeted SQL/XSS/SSRF sink code
  (use sec-injection-xss-ssrf-defense), fuzzing API business logic (use sec-api-fuzzing-abuse-cases),
  revoking leaked secrets (use sec-secret-leak-remediation), auditing cloud/container CIS
  posture (use sec-container-cloud-posture), or designing greenfield RBAC middleware (use be-auth-rbac-abac).
---

# OWASP Top 10 & ASVS Application Audit

Execute an evidence-backed security assessment across OWASP Top 10 (2021 A01–A10) and OWASP ASVS v4.0.3 verification tiers, converting codebase findings into CVSS v3.1-ranked remediation patches and automated regression checks.

## Pre-Flight Inspection Gate

Before scoring any control or reporting vulnerabilities, gather ground-truth evidence from the workspace:

1. **Enumerate Attack Surface & Entry Points**: Locate every HTTP router, GraphQL resolver, RPC controller, webhook receiver, background consumer, and static asset handler to construct a complete route inventory.
2. **Determine Target ASVS Assurance Level**: Confirm whether the service requires ASVS Level 1 (opportunistic baseline), Level 2 (standard SaaS/B2B handling sensitive data), or Level 3 (high-value financial, medical, or critical infrastructure).
3. **Inspect Middleware Pipeline Order**: Read the bootstrap entry point (`server.ts`, `main.py`, `app.go`) to verify exact execution order of TLS termination, CORS, helmet/security headers, authentication, rate limiting, and error handlers.
4. **Check Existing Security Artifacts**: Review prior audit logs, OpenAPI specifications, `SECURITY.md`, and CI static-analysis configs so findings deduplicate accepted risks with documented expiration dates.

## Deterministic Execution Protocol

Run all six audit stages sequentially and output a structured remediation report using [owasp-asvs-audit-matrix.md](references/owasp-asvs-audit-matrix.md):

1. **Construct the Route-by-Route Access-Control Matrix (A01)**:
   - List every route (`METHOD /path`), required authentication state, permitted roles, object-level tenant/owner predicate (BOLA/IDOR check), and field-level write allowlist (mass-assignment check).
   - Flag any mutating route missing explicit server-side ownership enforcement (`WHERE id = $1 AND tenant_id = $2`).
2. **Audit Cryptographic & Configuration Posture (A02, A05, A07)**:
   - Inspect TLS settings, cookie flags (`HttpOnly`, `Secure`, `SameSite`), password KDF work factors, debug/stack-trace leakage in 4xx/5xx responses, and wildcard CORS (`Access-Control-Allow-Origin: *` paired with credentials).
   - Verify all mandatory HTTP response headers (`Strict-Transport-Security`, `Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options` / `frame-ancestors`).
3. **Evaluate Insecure Design & State Transitions (A04)**:
   - Inspect multi-step workflows (checkout, refund, invitation, password reset, quota checks) for missing server-side state machines, race-prone non-atomic balance decrements, or client-trusted prices/totals.
4. **Sweep High-Risk Sinks, Deserialization & Logging (A03, A06, A08, A09, A10)**:
   - Catalog unparameterized queries, dynamic template renders, unsafe deserialization (`pickle`, `yaml.load`, `node-serialize`), unverified outbound URL fetches, outdated packages with known CVEs, and missing structured audit logs for auth/privilege mutations.
   - Delegate deep sink remediation patches to `sec-injection-xss-ssrf-defense` or SBOM provenance verification to `sec-supply-chain-sbom-audit` when systemic defects emerge.
5. **Score Every Finding with CVSS v3.1 & SLA Priority**:
   - Assign each finding an ID (`AUD-001`), OWASP category (`A01`–`A10`), ASVS control ID (e.g., `V4.2.1`), exact `file:line` citation, full CVSS v3.1 vector string, numeric base score (`0.0`–`10.0`), exploit proof-of-concept request, and remediation SLA.
6. **Verify Remediation with Executable Regression Tests**:
   - For every Critical (`9.0–10.0`) and High (`7.0–8.9`) finding, deliver a minimal code patch and an automated test proving the attack now fails with `401`/`403`/`400` while authorized callers succeed.

## Quantitative & Structural Guardrails

- **100% Route Coverage**: Every discovered HTTP/RPC endpoint must appear in the access-control matrix; unmapped routes fail the audit gate automatically.
- **Exact Evidence Citations**: Zero speculative findings—every reported vulnerability must cite exact `path/to/file:line`, an observed vulnerable symbol, and a concrete reproduction request.
- **Mandatory Header Baseline**: Production HTML/API responses must enforce `X-Content-Type-Options: nosniff`, `Strict-Transport-Security: max-age=31536000; includeSubDomains`, `Referrer-Policy: strict-origin-when-cross-origin`, and a non-empty `Content-Security-Policy` without `unsafe-eval`.
- **CVSS Remediation SLAs**: Critical (`>= 9.0`) blocks merge/release immediately (`<= 24h`); High (`7.0–8.9`) requires patch within `7 days`; Medium (`4.0–6.9`) within `30 days`; Low (`0.1–3.9`) within `90 days`.
- **Error Leakage Ceiling**: Production 5xx responses must expose `0` stack frames, SQL fragments, or internal hostnames, returning only a correlation ID and generic error code.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Issuing generic checklist summaries ("A01 looks okay") without enumerating concrete routes, middleware order, and `file:line` evidence.
- **Strictly Forbidden**: Assigning subjective severity labels ("High-ish") without an explicit CVSS v3.1 vector (`CVSS:3.1/AV:.../AC:.../PR:.../UI:.../S:.../C:.../I:.../A:...`) and numeric score.
- **Strictly Forbidden**: Accepting client-supplied `userId`, `tenantId`, `role`, or `priceCents` from request bodies as authoritative authorization or billing inputs.
- **Strictly Forbidden**: Treating `200 OK` with an empty array or silent fallback as sufficient BOLA/IDOR verification when cross-tenant writes or metadata probes remain accessible.
- **Strictly Forbidden**: Embedding live credentials, customer PII, or unredacted production tokens inside audit reports or PoC transcripts.

## Progressive References & Worked Example

- Full A01–A10 / ASVS matrix, header baselines & CVSS SLA rubric: [references/owasp-asvs-audit-matrix.md](references/owasp-asvs-audit-matrix.md)
- Complete SaaS billing API audit walkthrough with CVSS scores & regression tests: [examples/saas-billing-owasp-audit.md](examples/saas-billing-owasp-audit.md)
