---
name: doc-openapi-sdk-reference
category: 16-docs-architecture
tags: [openapi, swagger, sdk-docs, api-reference, developer-portal]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Authors developer-ready OpenAPI 3.1 reference specifications, SDK method guides, error catalogs, pagination rules, and runnable multi-language snippets verified against live route handlers. Use when documenting public or partner REST APIs, generating client SDK reference pages, or auditing endpoint docs for schema drift. Do not use when designing backend route implementations or validation middleware (use be-rest-openapi-contracts), writing step-by-step narrative walkthroughs (use doc-technical-tutorials), authoring breaking-change upgrade guides (use doc-migration-changelog-guides), or documenting architecture tradeoffs (use doc-rfc-adr-decisions).
---

# OpenAPI & SDK Reference Documentation Author

## Pre-Flight Inspection Gate
1. Locate the source of truth: OpenAPI YAML/JSON spec (`openapi.yaml`), route handler definitions, DTO/Zod/Pydantic schemas, and published SDK entry points (`package.json`, `pyproject.toml`).
2. Diff documented endpoints against actual registered router paths to flag undocumented routes, stale fields, or mismatched HTTP status codes before writing prose.
3. Verify authentication schemes (`Bearer`, API key header, OAuth2 scopes), rate-limit response headers, and pagination cursor formats directly from middleware code.

## Deterministic Execution Protocol
1. **Normalize OpenAPI 3.1 Metadata & Components**: Define canonical `servers`, `securitySchemes`, reusable `$ref` schemas, and standard RFC 9457 `application/problem+json` error components so zero endpoints duplicate inline shapes.
2. **Document Every Endpoint Completely**: For each operation, provide a unique `operationId`, concise verb-first summary, required scopes, parameter constraints (min/max/regex/enum), idempotency header behavior, and explicit examples for `2xx`, `400/422`, `401/403`, `404`, `409`, and `429`.
3. **Pair Wire Requests With Idiomatic SDK Snippets**: Supply copy-pasteable `curl`, TypeScript SDK, and Python SDK snippets that reference exact method signatures, typed options, and error handling classes.
4. **Build an Actionable Error & Rate-Limit Reference**: Map every machine-readable `error.code` to HTTP status, retryability (`yes`/`no` + backoff rule), and exact developer remediation steps.
5. **Validate Spec & Snippet Integrity**: Run OpenAPI schema linting (`spectral` or equivalent) and verify every JSON example validates cleanly against its declared response schema.

## Quantitative & Structural Guardrails
- `100%` of endpoints MUST declare an explicit `operationId` (`camelCase`), `tags`, `security`, and at least one concrete request and response `example` payload.
- Every `POST`/`PUT`/`PATCH` endpoint MUST document whether `Idempotency-Key` is supported, its TTL window (e.g., `24h`), and exact conflict behavior (`409` vs cached replay).
- Every list endpoint MUST document default `limit`, maximum `limit` (e.g., `<= 100`), sort order, and opaque cursor behavior across concurrent writes.
- Every documented field MUST specify type, nullability (`nullable` / `["string", "null"]`), format (`date-time`, `uuid`, `int64`), and enum values; zero untyped `object` blobs without documented keys.
- Use obviously synthetic RFC 2606 / placeholder tokens (`example.com`, `tok_test_placeholder_001`) in all examples; zero real credentials or customer PII.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Happy-Path-Only Docs**: Showing only `200 OK` while omitting `401`, `403`, `409`, `422`, and `429` error envelopes and retry rules.
- **Hand-Waved Types**: Describing a field as "timestamp" or "amount" without specifying ISO-8601 UTC string vs Unix epoch milliseconds, or minor-unit integer cents vs decimal strings.
- **Drifting SDK Examples**: Inventing fluent SDK method names (`client.users.fetchAll()`) that do not exist in the actual typed client library.
- **Offset Pagination Traps**: Documenting `page=500` on high-churn feeds without warning about skipped/duplicated rows or cursor alternatives.
- **Ambiguous Webhook Signatures**: Publishing webhook payload docs without the exact header name, timestamp tolerance window, and raw-body HMAC verification snippet.

## Progressive References & Worked Example
- OpenAPI 3.1 completeness checklist, RFC 9457 error matrix, and SDK parity rules: [references/openapi-sdk-checklist.md](references/openapi-sdk-checklist.md)
- Complete worked example: [examples/invoices-endpoint-reference.md](examples/invoices-endpoint-reference.md)
