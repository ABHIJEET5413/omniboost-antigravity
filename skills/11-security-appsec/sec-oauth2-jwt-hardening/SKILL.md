---
name: sec-oauth2-jwt-hardening
category: 11-security-appsec
tags: [oauth2, oidc, jwt, pkce, jwks]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Engineers hardened OAuth 2.1, OpenID Connect (OIDC), and JWT verification workflows with
  Authorization Code + PKCE (S256), cryptographic state/nonce bindings, explicit asymmetric
  alg allowlists, short-lived access tokens with refresh token rotation and reuse detection,
  and resilient JWKS key caching.
  Use when implementing or hardening OAuth 2.1 / OIDC login callbacks, enforcing PKCE S256
  and state/nonce validation, configuring JWT verification allowlists (blocking alg:none and
  HS256/RS256 key confusion), engineering refresh token family rotation with theft reuse
  detection, or building rate-limited JWKS caches with kid rotation. Do not use when executing
  broad OWASP Top 10 / ASVS header and route compliance reviews (use sec-owasp-top10-audit),
  authoring pre-build STRIDE data-flow threat models (use sec-stride-threat-modeling), auditing
  SBOMs or Cosign supply-chain signatures (use sec-supply-chain-sbom-audit), defending SQL/XSS/SSRF
  sinks (use sec-injection-xss-ssrf-defense), selecting AEAD encryption ciphers or password KDFs
  (use sec-applied-cryptography), or revoking leaked static API keys in git history
  (use sec-secret-leak-remediation).
---

# OAuth 2.1, OIDC & JWT Security Hardening

Eliminate token forgery, authorization-code interception, CSRF login fixation, algorithm-confusion attacks, and silent refresh-token theft by enforcing RFC 8725 (JWT BCP) and OAuth 2.1 invariants end to end.

## Pre-Flight Inspection Gate

Inspect the authentication architecture before editing token issuers, verifiers, or OAuth clients:

1. **Identify OAuth Grant Types & Client Topology**: Determine whether clients are confidential (server-side BFF with secret/mTLS) or public (SPA/native mobile). Flag any Implicit (`response_type=token`) or Resource Owner Password Credentials (`grant_type=password`) flows for immediate deprecation.
2. **Inspect JWT Libraries & Verification Callsites**: Locate every `jwt.verify`, `jwtVerify`, `PyJWT.decode`, or custom base64 decoder. Record currently permitted algorithms, clock-skew tolerance, and whether `iss`, `aud`, `exp`, `nbf`, and `sub` are verified explicitly.
3. **Audit Token Transport & Storage**: Verify whether browsers store tokens in `HttpOnly; Secure; SameSite=Lax` cookies (preferred BFF pattern) versus `localStorage` (exposed to XSS exfiltration).
4. **Inspect Refresh & JWKS Persistence**: Check how refresh tokens are hashed at rest, whether token families are tracked in Postgres/Redis, and how JWKS endpoints handle cache misses or key rotation (`kid`).

## Deterministic Execution Protocol

Apply all six OAuth 2.1 and JWT hardening stages sequentially referencing [oauth21-oidc-jwt-checklist.md](references/oauth21-oidc-jwt-checklist.md):

1. **Enforce Authorization Code + PKCE (`S256`) on Every Client**:
   - Generate a cryptographically random `code_verifier` (`43–128` URL-safe characters, `>= 256` bits entropy) and transmit `code_challenge = BASE64URL(SHA256(code_verifier))` with `code_challenge_method=S256` (ban `plain`).
   - Require exact string match on pre-registered `redirect_uri` values (zero wildcard subdomain or prefix matching).
2. **Bind Cryptographic `state` and OIDC `nonce` to the Initiating Session**:
   - Generate independent `>= 128`-bit random `state` (CSRF protection) and `nonce` (ID token replay protection) tokens, store their SHA-256 digests in an `HttpOnly; Secure; SameSite=Lax` short-lived cookie (`<= 5 min`), and verify exact constant-time match on callback before deleting the binding cookie.
3. **Harden JWT Verification Against RFC 8725 Attacks**:
   - Pass an explicit asymmetric algorithm allowlist (`algorithms: ['ES256']` or `['EdDSA']` / `['RS256']`) derived exclusively from server configuration—never read `header.alg` to choose verification behavior.
   - Reject `alg: none`, ban mixing symmetric (`HS*`) and asymmetric (`RS*`/`ES*`) keys in one verifier, reject untrusted `jku`/`x5u`/`jwk` embedded header parameters, and validate exact `iss`, `aud`, `exp`, `nbf`, and `typ` (`at+jwt` vs. `id+jwt`).
4. **Configure Short-Lived Access Tokens & Refresh Token Rotation with Reuse Detection**:
   - Cap access token TTL at `5–15 minutes`.
   - Issue opaque high-entropy (`>= 256`-bit) refresh tokens stored only as `SHA-256` digests inside a `token_family_id` lineage table.
   - Atomically mark the old refresh token `USED` when minting its successor. If any already-`USED` refresh token is presented again, **revoke the entire `token_family_id` immediately**, log a high-severity theft event, and return `401`.
5. **Implement Resilient Rate-Limited JWKS Caching**:
   - Cache JWKS responses in memory with `5–15 min` TTL and stale-while-revalidate fallback.
   - On unknown `kid`, trigger a coalesced (single-flight) JWKS refresh bounded by a strict cooldown (`>= 30s` between forced refreshes) to block unauthenticated cache-busting DoS attacks.
6. **Prove Defenses with Negative Cryptographic Tests**:
   - Add automated tests asserting rejection (`401`) for `alg: none`, HS256-signed-with-public-key confusion, expired tokens beyond skew, wrong `aud`/`iss`, missing/mismatched `state` or `nonce`, and full family revocation upon refresh token replay.

## Quantitative & Structural Guardrails

- **PKCE & Nonce Entropy**: `code_verifier >= 256 bits` (`43+` base64url chars) using `S256` exclusively; `state` and `nonce >= 128 bits` each with `<= 300s` callback TTL.
- **Access Token Lifetime Cap**: Access token `exp - iat <= 900s` (`15 min`); clock-skew tolerance `<= 30s`.
- **Strict Algorithm Pinning**: Allowed JWT `alg` list must contain `<= 2` asymmetric algorithms (`ES256`, `EdDSA`, or `RS256`) and `0` symmetric or `none` algorithms when verifying JWKS-backed tokens.
- **Refresh Reuse Blast Radius**: Replaying a consumed refresh token must revoke `100%` of active descendants in that `token_family_id` within a single atomic DB transaction (`<= 1` round-trip).
- **JWKS Cooldown Floor**: Unknown-`kid` misses must rate-limit outbound JWKS HTTP fetches to `<= 1` refresh per `30s` with `<= 3s` connect/read timeout.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Using `jwt.decode()` without signature verification, or passing a dynamic `header.alg` into verification options, which enables `alg: none` and HS256/RS256 public-key confusion.
- **Strictly Forbidden**: Implementing OAuth 2.0 Implicit Flow (`#access_token=...` in URL fragments), Resource Owner Password Grant, or `code_challenge_method=plain`.
- **Strictly Forbidden**: Persisting plaintext refresh tokens in SQL/Redis or issuing non-rotating immortal refresh tokens without family reuse detection.
- **Strictly Forbidden**: Fetching remote URLs from untrusted JWT `jku`, `x5u`, or `kid` header fields (causes SSRF, path traversal, or attacker-controlled key injection).
- **Strictly Forbidden**: Storing access or refresh tokens in `localStorage`, URL query strings, or unredacted server access logs.

## Progressive References & Worked Example

- OAuth 2.1 deltas, RFC 8725 JWT attack matrix & refresh-family state machine: [references/oauth21-oidc-jwt-checklist.md](references/oauth21-oidc-jwt-checklist.md)
- Complete TypeScript (`jose`) PKCE, JWT verifier & refresh-reuse detection service: [examples/pkce-jwt-rotation-service.md](examples/pkce-jwt-rotation-service.md)
