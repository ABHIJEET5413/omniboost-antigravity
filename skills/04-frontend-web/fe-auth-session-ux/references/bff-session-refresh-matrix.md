# BFF Cookie Session, Single-Flight Refresh & CSRF Defense Matrix

## 1. Browser Session Storage Tradeoff Matrix

| Pattern | XSS Exfiltration Risk | CSRF Surface | Multi-Tab Sync | Verdict |
| --- | --- | --- | --- | --- |
| **HttpOnly BFF Cookies** (`SameSite=Lax; Secure; HttpOnly`) | Tokens unreadable by JS; attacker limited to active-session actions | Mitigated via `SameSite=Lax` + CSRF header + `Origin` check | Shared cookie jar + `BroadcastChannel` for UI state | **Recommended Default** |
| **Memory-only access token + HttpOnly refresh cookie** | Access token dies on reload; refresh cookie unreadable by JS | Refresh endpoint requires CSRF header + `SameSite` | Requires silent refresh on new tab open | Acceptable for cross-domain APIs |
| **`sessionStorage` JWT** | Fully exfiltrable via any XSS script in tab | None (Bearer header) | Broken across tabs (forces re-login per tab) | Avoid |
| **`localStorage` JWT / refresh token** | Fully exfiltrable across all tabs & persists indefinitely | None (Bearer header) | Shared via `storage` event | **Strictly Forbidden** |

## 2. Single-Flight 401 Refresh Deduplication Sequence

```mermaid
sequenceDiagram
    participant R1 as Request A (GET /orders)
    participant R2 as Request B (GET /profile)
    participant Coord as Single-Flight Coordinator
    participant BFF as BFF (/api/auth/refresh)
    R1->>BFF: GET /orders (expired access cookie)
    R2->>BFF: GET /profile (expired access cookie)
    BFF-->>R1: 401 Unauthorized
    BFF-->>R2: 401 Unauthorized
    R1->>Coord: ensureFreshSession() [creates promise]
    R2->>Coord: ensureFreshSession() [joins same promise]
    Coord->>BFF: POST /api/auth/refresh (+ X-CSRF-Token)
    alt Refresh succeeds (200 OK, Set-Cookie new access + rotated refresh)
        BFF-->>Coord: 200 OK
        Coord-->>R1: resolved(true) -> replay ONCE (hasRetriedAuth=true)
        Coord-->>R2: resolved(true) -> replay ONCE (hasRetriedAuth=true)
    else Refresh fails (401/403 revoked or expired)
        BFF-->>Coord: 401 Unauthorized
        Coord->>Coord: Clear caches & broadcast LOGOUT via BroadcastChannel
        Coord-->>R1: resolved(false) -> navigate /login?returnTo=...
        Coord-->>R2: resolved(false) -> abort cleanly
    end
```

## 3. Cookie Attribute Hardening Specification

| Cookie | Prefix | Attributes | Lifetime |
| --- | --- | --- | --- |
| Access Session | `__Host-sid` | `HttpOnly; Secure; SameSite=Lax; Path=/` (no `Domain` attribute) | `10–15 minutes` |
| Refresh Token | `__Host-rt` | `HttpOnly; Secure; SameSite=Strict; Path=/api/auth/refresh` | `7–14 days` (rotating, reuse-detected) |
| CSRF Token (Double-Submit) | `__Host-csrf` | `Secure; SameSite=Lax; Path=/` (JS-readable, bound to session HMAC) | Rotated per login/refresh |

## 4. `returnTo` Open-Redirect Sanitization Test Vectors

| Input Query Param (`returnTo`) | Safe? | Resolved Redirect Target | Reason |
| --- | --- | --- | --- |
| `/settings/billing?tab=invoices` | Yes | `/settings/billing?tab=invoices` | Valid single-slash relative path |
| `//attacker.example/phish` | **No** | `/dashboard` | Protocol-relative external redirect |
| `/\attacker.example` | **No** | `/dashboard` | Backslash normalized to `//` by browsers |
| `https://attacker.example` | **No** | `/dashboard` | Absolute cross-origin URL |
| `javascript:alert(1)` | **No** | `/dashboard` | Executable URI scheme |
| `/login?returnTo=/login` | **No** | `/dashboard` | Prevents self-referential redirect loop |

## 5. Status Code UX Separation Rules

| HTTP Status | Auth Meaning | Required Frontend UX Behavior |
| --- | --- | --- |
| `401 Unauthorized` (non-auth route) | Missing or expired session | Run single-flight refresh once; on failure clear state + redirect `/login` |
| `401 Unauthorized` (`/api/auth/refresh`) | Refresh token expired/revoked | Do NOT retry; purge user state, broadcast `LOGOUT`, show "Session expired" toast |
| `403 Forbidden` | Authenticated user lacks RBAC role | Keep session active; render inline 403 permission error or upgrade CTA |
| `419` / `403` (`CSRF_INVALID`) | Stale CSRF double-submit token | Fetch fresh CSRF cookie once via `GET /api/auth/csrf`, then replay mutation once |
| `429 Too Many Requests` (login) | Brute-force lockout / rate limit | Honor `Retry-After` seconds; disable submit button with accessible countdown |
