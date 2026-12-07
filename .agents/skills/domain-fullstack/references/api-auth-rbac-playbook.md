# API Contracts, Auth/RBAC & Idempotency Playbook

## 1. Schema-First API Boundaries

Define strict input and output schemas at the edge before touching business logic:
- **Reject Unknown Keys** (`.strict()` in Zod / `extra="forbid"` in Pydantic) on sensitive mutation payloads so mass-assignment attacks (`{ "role": "ADMIN" }`) fail immediately with HTTP `400`/`422`.
- **Consistent Error Envelope**: Return deterministic machine-readable errors without leaking stack traces or SQL errors:
  ```json
  {
    "error": {
      "code": "FORBIDDEN_ROLE",
      "message": "Workspace OWNER or ADMIN role is required.",
      "requestId": "req_01J9X..."
    }
  }
  ```
- **Bounded Pagination**: Clamp `limit` (`1..100`), prefer cursor pagination for rapidly changing tables, and enforce deterministic tie-breaking (`ORDER BY created_at DESC, id DESC`).

## 2. Authentication vs. Authorization (RBAC & Tenant Isolation)

Never conflate authentication (`401`) with authorization (`403`):
1. **Authentication (`401 Unauthorized`)**: Verify cryptographic signature, issuer, audience, and expiration of the session cookie or bearer JWT. Reject `alg: none` and expired tokens immediately.
2. **Tenant Membership (`403 Forbidden`)**: Query `workspace_members` (or verified tenant claim scoped to the resource) using the authenticated `req.user.id` and the target `:workspaceId`. Never accept `tenantId` from the request body without verifying membership.
3. **Role Enforcement (`403 Forbidden`)**: Maintain an explicit permission table (`ROLE_PERMISSIONS`) rather than scattered `if (role !== 'member')` negations—default-deny every unlisted role.
4. **Object-Level Ownership (Anti-IDOR)**: Every `SELECT`, `UPDATE`, and `DELETE` on tenant resources MUST include `WHERE id = $1 AND workspace_id = $2` so knowing another tenant's UUID never leaks or mutates their data.

## 3. Idempotent Mutations & Concurrency Safety

For billing, checkout, webhook registration, and credit deductions:
- Require an `Idempotency-Key` header (UUID or opaque client key <= 128 chars).
- Persist `(workspace_id, idempotency_key, request_hash, status_code, response_body)` behind a **UNIQUE** constraint.
- If the same key arrives with an **identical payload hash**, return the stored response without repeating the side effect.
- If the same key arrives with a **different payload hash**, return HTTP `409 Conflict` (`IDEMPOTENCY_KEY_REUSED_WITH_DIFFERENT_PAYLOAD`).
- For numeric balances or limited inventory, enforce invariants in SQL (`UPDATE accounts SET credits = credits - $1 WHERE id = $2 AND credits >= $1 RETURNING credits`) plus a database `CHECK (credits >= 0)` constraint.

## 4. Startup Environment Validation

Validate all configuration once at process startup before opening HTTP sockets:
- Check required URLs, secrets (minimum entropy/length >= 32 chars), numeric ports/pool sizes, and allowed CORS origins (never wildcard `*` when credentials/cookies are enabled).
- Terminate immediately with exit code `1` and print only the **missing variable names**—never print secret values.
