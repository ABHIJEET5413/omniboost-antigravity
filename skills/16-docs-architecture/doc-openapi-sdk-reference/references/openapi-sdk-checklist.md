# OpenAPI 3.1 & SDK Reference Completeness Checklist

## 1. Operation Specification Contract
Every path operation in `openapi.yaml` MUST satisfy these mechanical rules:
| Field | Requirement | Example |
| --- | --- | --- |
| `operationId` | Globally unique `camelCase` verb + resource | `createInvoice`, `listWorkspaceMembers` |
| `summary` | `<= 60` chars, imperative verb, no trailing period | `Create a draft invoice` |
| `security` | Explicit scheme + granular scopes (`[]` if public) | `[{ bearerAuth: ["invoices:write"] }]` |
| `parameters` | Explicit `in`, `required`, `schema` bounds + example | `limit: integer (min: 1, max: 100, default: 25)` |
| `responses` | Concrete schemas + named `examples` for success & error | `201`, `400`, `401`, `403`, `409`, `422`, `429` |

## 2. Canonical Monetary, Time & Pagination Conventions
- **Timestamps**: Always ISO-8601 UTC with millisecond precision (`2026-06-14T09:30:00.000Z`); state timezone normalization explicitly.
- **Money**: Always transmit integer minor units (`amount_cents: 4900`) paired with ISO-4217 uppercase currency (`currency: "USD"`); never floating-point JSON numbers for currency.
- **Pagination Envelope**:
  - Request: `?limit=25&cursor=cur_01J9X...`
  - Response: `{ "data": [...], "page": { "next_cursor": "cur_01J9Y...", "has_more": true } }`
  - State cursor expiration window (e.g., `24 hours`) and behavior when a cursor is malformed (`400 invalid_cursor`).

## 3. RFC 9457 Error Catalog Template
Every public API error response MUST map to a stable machine code:
| HTTP | `code` | Retryable? | Client Remediation |
| --- | --- | --- | --- |
| `400` | `malformed_json` | No | Fix request JSON syntax or `Content-Type: application/json` header |
| `401` | `invalid_credentials` | No | Refresh OAuth token or verify `Authorization: Bearer` header |
| `403` | `insufficient_scope` | No | Request missing scope listed in `required_scopes` array |
| `404` | `resource_not_found` | No | Verify resource ID belongs to the authenticated tenant |
| `409` | `idempotency_conflict` | No | Reuse original payload for same `Idempotency-Key` or generate new key |
| `422` | `validation_failed` | No | Fix field-level errors listed in `invalid_params[]` |
| `429` | `rate_limit_exceeded` | Yes | Sleep `Retry-After` seconds, then apply jittered exponential backoff |
| `503` | `upstream_unavailable` | Yes | Retry with same `Idempotency-Key` (max 3 attempts) |

## 4. SDK Documentation Parity Matrix
Before publishing a reference page, verify all three snippet targets match identically:
1. **cURL**: Uses `-sS`, explicit `-X`, `Content-Type`, `Authorization`, and `Idempotency-Key` headers.
2. **TypeScript SDK**: Shows typed import, client initialization with env var, method call, typed response field access, and `instanceof ApiError` catch handling.
3. **Python SDK**: Shows context-managed client, keyword arguments, typed attribute access, and explicit `except ApiError as exc` block inspecting `exc.code` and `exc.retry_after`.

## 5. Deprecation & Versioning Hygiene
- Mark deprecated operations with `deprecated: true`, `Sunset` HTTP response header date (RFC 8594), and a link to the successor `operationId`.
- Document minimum deprecation notice window (e.g., `180 days` for GA endpoints) at the top of the API reference index.
