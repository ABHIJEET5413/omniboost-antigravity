# OAuth 2.1, OIDC & RFC 8725 JWT Hardening Reference

Use this technical checklist when engineering or reviewing authorization servers, OIDC relying parties (RPs), and JWT resource-server verifiers.

## 1. OAuth 2.1 Mandatory Security Deltas (vs. Legacy RFC 6749)

| Control Area | Legacy RFC 6749 Anti-Pattern | OAuth 2.1 Mandatory Requirement |
| --- | --- | --- |
| **Authorization Code Protection** | PKCE optional; `plain` method allowed | PKCE (`S256` only) mandatory for **all** clients (public and confidential) |
| **Deprecated Grants** | Implicit (`response_type=token`) & ROPC (`grant_type=password`) | Completely removed; use Authorization Code + PKCE or Client Credentials |
| **Redirect URI Matching** | Prefix, glob, or open-redirect matching | Exact byte-for-byte comparison against pre-registered URIs (loopback port exception only for native apps) |
| **Bearer Token in Query** | `?access_token=...` permitted | Strictly forbidden; pass exclusively via `Authorization: Bearer` header or `HttpOnly` BFF cookie |
| **Refresh Tokens (Public Clients)** | Long-lived static refresh tokens | Must be sender-constrained (DPoP / mTLS) OR rotating with server-side reuse detection |

## 2. RFC 8725 JWT Attack Vector & Countermeasure Matrix

| Attack Class | Exploited Flaw | Mandatory Defense |
| --- | --- | --- |
| **`alg: none` Bypass** | Verifier accepts unsigned header `{ "alg": "none" }` | Hardcode asymmetric `algorithms: ['ES256']`; reject empty signature segments |
| **HS256 / RS256 Key Confusion** | Attacker signs JWT with HS256 using server's public RSA PEM as HMAC secret | Never share key buffers across symmetric/asymmetric algs; bind `KeyObject` type strictly to asymmetric `ES256`/`RS256` |
| **`jku` / `x5u` / `jwk` Injection** | Verifier fetches attacker-supplied JWKS URL or trusts inline `jwk` header | Ignore header `jku`/`x5u`/`jwk`; resolve keys exclusively from pinned server-configured `jwksUri` |
| **`kid` Injection** | `kid` interpolated into filesystem path or SQL query (`../../dev/null`) | Match `kid` strictly via `Map.get(kid)` over in-memory cached JWKS keys; allowlist regex `/^[A-Za-z0-9_-]{1,64}$/` |
| **Cross-Service Token Confusion** | Token minted for Service A accepted by Service B (or ID token used as Access token) | Enforce strict `iss`, `aud` (service URI), and `typ` (`at+jwt` per RFC 9068 vs. OIDC ID token) |
| **OIDC `nonce` / `state` Replay** | Attacker replays captured ID token or forces victim into attacker account (login CSRF) | Store SHA-256 of per-request `state` and `nonce` in `HttpOnly; SameSite=Lax` cookie (`TTL <= 300s`); verify constant-time equality once, then delete |

## 3. Refresh Token Family State Machine & Reuse Detection

Each login session creates one `family_id` (UUIDv7) with monotonically increasing `generation` counters:

1. **Initial Login**: Insert row `(token_hash = SHA256(rt_0), family_id, generation = 0, status = 'ACTIVE', expires_at = now + 7d)`.
2. **Valid Refresh (`rt_n`)**: Inside a serializable or row-locked (`SELECT ... FOR UPDATE`) transaction:
   - Look up `token_hash = SHA256(presented_token)`.
   - If not found or `expires_at <= now` or `family.revoked_at IS NOT NULL`: reject `401`.
   - If `row.status === 'USED'` (already rotated): **THEFT DETECTED** -> set `token_families.revoked_at = now`, mark all family tokens `REVOKED`, emit `auth.refresh_token_reuse` security alert, commit, and return `401`.
   - If `row.status === 'ACTIVE'`: update `row.status = 'USED'`, `row.used_at = now`; insert successor `rt_{n+1}` (`generation = n + 1`, `status = 'ACTIVE'`), mint fresh short-lived access JWT (`TTL <= 900s`), commit, and return pair.

## 4. JWKS Resilient Caching Parameters

| Parameter | Recommended Production Setting | Rationale |
| --- | --- | --- |
| `cacheMaxAge` | `600_000 ms` (`10 min`) | Balances key rotation agility against IdP request load |
| `cooldownDuration` | `30_000 ms` (`30 sec`) | Prevents attackers sending random `kid` values from triggering IdP rate-limit DoS |
| `timeoutDuration` | `3_000 ms` (`3 sec`) | Bounds tail latency during IdP network degradation |
| **Key Rotation Overlap** | Publish new key in JWKS `>= 24h` before signing; keep retired public key `>= access_token_ttl + 60m` | Zero false `401` rejections during rolling deploys |
| **Clock Tolerance** | `<= 30 seconds` | Absorbs minor NTP drift without extending stolen token lifetime meaningfully |

## 5. OIDC ID Token vs. RFC 9068 Access Token Verification Differences

| Claim / Property | OIDC ID Token (AuthN for Client/BFF) | Access Token (`typ: at+jwt` for Resource Server) |
| --- | --- | --- |
| **`aud` Claim** | Must match exact `client_id` of the relying party | Must match resource server API URI (e.g., `https://api.acme.example`) |
| **`nonce` Claim** | Mandatory constant-time match against initiating browser session cookie hash | Omitted on access tokens |
| **`azp` Claim** | Mandatory when `aud` is multi-valued; must equal `client_id` | Optional (`client_id` claim preferred per RFC 9068) |
| **`scope` / `scp`** | Never rely on ID token for API authorization scopes | Enforced per route with least-privilege scope checks |
| **Lifetime (`exp - iat`)** | Short verification window at callback (`<= 300s`–`3600s`) | Strictly `<= 900s` (`5–15 minutes`) |

## 6. Browser Session & Cookie Security Attributes (BFF Pattern)

When using a Backend-for-Frontend (BFF) so SPAs never handle raw OAuth tokens in JavaScript:
- Prefix session and OAuth transaction cookies with `__Host-` (mandates `Secure`, `Path=/`, and prohibits `Domain` attribute).
- Set `HttpOnly; Secure; SameSite=Lax` on the PKCE `state`/`nonce` callback binding cookie (`Max-Age=300`) so top-level cross-site OIDC redirects send the cookie while cross-site POST/fetch requests do not.
- Clear the OAuth transaction cookie unconditionally on both callback success and failure paths to prevent replay.
- Propagate logout via OIDC RP-Initiated Logout (`end_session_endpoint` with `id_token_hint`) and revoke the active `family_id` server-side immediately.

