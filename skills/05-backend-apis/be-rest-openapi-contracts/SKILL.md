---
name: be-rest-openapi-contracts
category: 05-backend-apis
tags: [openapi-3-1, rest-api, rfc-9457, cursor-pagination, contract-diff]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces schema-first OpenAPI 3.1 REST API contracts with RFC 9457 Problem Details error
  envelopes, opaque cursor pagination, explicit lifecycle versioning, and automated breaking-change
  diff gates. Use when authoring OpenAPI 3.1 YAML specifications, designing RFC 9457 Problem
  Details JSON error responses, implementing opaque cursor pagination, choosing URI or media-type
  versioning, mapping HTTP status semantics, or enforcing contract-diff checks in CI. Do not use
  when building GraphQL schemas and DataLoaders (use be-graphql-schema-resolvers), designing
  Protobuf gRPC or tRPC procedures (use be-rpc-trpc-grpc), enforcing RBAC/ABAC route ownership
  middleware (use be-auth-rbac-abac), signing or delivering HTTP webhooks (use be-webhooks-idempotency),
  configuring Redis traffic throttling (use be-rate-limiting-abuse), or tuning Express/Fastify/FastAPI
  framework internals (use be-node-express-fastify or be-python-fastapi-django).
---

# OpenAPI 3.1 Schema-First REST Contract Engineering

Treat the OpenAPI 3.1 document as the single source of truth that drives server validators, typed client SDKs, and CI compatibility gates before route controllers are written.

## Pre-Flight Inspection Gate

Inspect the repository before drafting or altering any HTTP endpoint contract:

1. **Locate Existing Specs & Tooling**: Check for `openapi.yaml`, `openapi.json`, `redocly.yaml`, `spectral.yaml`, `oasdiff` configs, or codegen scripts (`openapi-typescript`, `orval`, `oapi-codegen`) in manifests.
2. **Verify Existing URL & Media Conventions**: Audit live paths (`/v1/...`, plural nouns, `application/problem+json` support) and confirm whether consumers pin URI versions or `Accept` vendor headers.
3. **Inspect Pagination & Identifier Formats**: Confirm whether primary keys are UUIDv7, ULID, or monotonic 64-bit integers so cursor tokens encode a deterministic total order `(sort_key, tie_breaker_id)`.
4. **Baseline Compatibility Snapshot**: Identify the last released OpenAPI artifact (`git show origin/main:api/openapi.yaml` or registry tag) against which `oasdiff breaking` must run.

## Deterministic Execution Protocol

Follow this exact sequence (see [references/openapi-rfc9457-pagination-guide.md](references/openapi-rfc9457-pagination-guide.md) for status matrices and lint rules):

1. **Author OpenAPI 3.1 Spec First**:
   - Declare `openapi: 3.1.0`, JSON Schema Draft 2020-12 types (`type: ["string", "null"]` instead of legacy `nullable: true`), `additionalProperties: false` on request objects, and explicit `minLength`/`maxLength`/`minimum`/`maximum`/`maxItems` constraints on every input field.
   - Assign a unique lowerCamelCase `operationId` and explicit `tags` to every path operation.
2. **Standardize RFC 9457 Problem Details Error Envelopes**:
   - Define a reusable `#/components/schemas/ProblemDetails` served with `Content-Type: application/problem+json` containing `type` (URI reference), `title`, `status` (integer matching HTTP response code), `detail`, `instance`, and optional structured `errors[]` (`pointer`, `code`, `message`) for `400`/`422` field failures.
3. **Mandate Opaque Cursor Pagination for Collections**:
   - Replace `offset`/`page` on mutable collections with opaque base64url-encoded cursors (`cursor`, `limit` bounded `1..100`, default `25`) returning `{ data: [...], page: { nextCursor, prevCursor, hasMore, limit } }`.
   - HMAC-sign or strictly schema-validate decoded cursors; reject malformed tokens with `400` Problem Details (`invalid-cursor`).
4. **Lock HTTP Method, Status & Conditional Semantics**:
   - `POST` creation returns `201 Created` with `Location` header (or `202 Accepted` + status polling URI for async work); `DELETE` returns `204 No Content` with empty body; `PATCH` uses RFC 7396 Merge Patch (`application/merge-patch+json`) or RFC 6902 JSON Patch.
   - Expose weak/strong `ETag` on mutable representations and honor `If-Match` (`412 Precondition Failed` on stale updates) and `If-None-Match` (`304 Not Modified`).
5. **Enforce Versioning & Additive Evolution**:
   - Keep major versions coarse (`/v1/...`) and evolve non-breaking fields additively (new optional request fields, new response properties, new enum values documented as extensible).
   - Emit `Deprecation: true`, `Sunset: <HTTP-date>`, and `Link: <docs>; rel="sunset"` headers at least 90 days before removing deprecated operations.
6. **Gate Every Change with Lint + Breaking Diff**:
   - Run `redocly lint` / `spectral lint`, `oasdiff breaking base.yaml head.yaml --fail-on ERR`, and regenerate server/client schema types so handler signatures cannot drift from the spec.

## Quantitative & Structural Guardrails

- **100% Bounded Inputs**: Zero unbounded `string` or `array` properties in request bodies or query schemas; collection `limit` strictly clamped to `1 <= limit <= 100`.
- **Zero Legacy Error Shapes**: 100% of `4xx` and `5xx` responses declare `application/problem+json` referencing `ProblemDetails`; zero plain-text or ad-hoc `{ error: "msg" }` responses.
- **Zero Breaking Spec Regressions**: `oasdiff breaking` reports `0` `ERR`-level changes within an existing major version (`/v1`).
- **Deterministic Sort Tie-Breaker**: Every cursor-paginated query orders by `(primary_sort_col, unique_id)` and fetches `limit + 1` rows to compute `hasMore` without running `SELECT COUNT(*)`.
- **Strict Content Negotiation**: Endpoints reject unexpected `Content-Type` headers with `415 Unsupported Media Type` and unknown request body keys with `400` (`additionalProperties: false`).

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Returning HTTP `200 OK` with `{ "ok": false, "error": "..." }` instead of proper `4xx`/`5xx` status codes and `application/problem+json`.
- **Strictly Forbidden**: Exposing SQL `OFFSET` pagination on high-write feeds where concurrent inserts cause duplicate or skipped records and O(N) table scans.
- **Strictly Forbidden**: Mutating server state inside `GET`, `HEAD`, or `OPTIONS` handlers, or inventing RPC verbs in URLs like `POST /v1/deleteOrderById`.
- **Strictly Forbidden**: Changing a field's JSON type, narrowing a response enum, deleting a field, or marking an optional request parameter `required: true` without bumping the major API version.
- **Strictly Forbidden**: Leaking raw database exception strings, stack frames, or internal SQL column names inside Problem Details `detail` fields.

## Progressive References & Worked Example

- Status semantics, RFC 9457 catalog, cursor wire format & `oasdiff` CI rules: [references/openapi-rfc9457-pagination-guide.md](references/openapi-rfc9457-pagination-guide.md)
- Complete OpenAPI 3.1 + RFC 9457 + cursor pagination walkthrough: [examples/orders-openapi-contract-walkthrough.md](examples/orders-openapi-contract-walkthrough.md)
