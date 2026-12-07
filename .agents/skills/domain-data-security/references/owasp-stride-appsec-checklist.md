# OWASP Top 10 & Lightweight STRIDE Threat Modeling Checklist

## 1. Practical OWASP Top 10 Verification Controls

Audit every service, pipeline, and API surface against these enforceable checks:

| OWASP Category | Concrete Control Required | Verification Test |
| --- | --- | --- |
| **A01 Broken Access Control** | Default-deny RBAC middleware; object-level tenant scoping (`WHERE id = $1 AND tenant_id = $2`); explicit CORS origin allowlist | Cross-tenant IDOR & low-privilege role tests return `403` |
| **A02 Cryptographic Failures** | TLS 1.2+/1.3 in transit; Argon2id/bcrypt for passwords; AES-256-GCM / KMS for secrets at rest; `timingSafeEqual` for HMAC comparison | Verify no MD5/SHA1 password hashes or plaintext secrets |
| **A03 Injection** | 100% parameterized SQL bindings; static allowlist for dynamic sort/column keys; no shell `exec(userInput)` | Fuzz test SQL meta-chars (`' OR 1=1 --`) & assert literal handling |
| **A04 Insecure Design** | Rate limits, bounded pagination, idempotency keys, server-computed pricing, and STRIDE review before coding | Load/replay & price-tampering integration tests |
| **A05 Security Misconfiguration** | Disable stack traces in prod; set security headers (`HSTS`, `X-Content-Type-Options: nosniff`, `CSP`); non-root containers; least-privilege IAM | Assert prod error handler strips stack traces & IAM has no `*:*` |
| **A06 Vulnerable Components** | Lockfiles pinned (`npm ci`, `uv.lock`); automated dependency audit in CI | `npm audit` / lockfile freshness check |
| **A07 Identification & Auth Failures** | Short-lived access tokens + rotating HttpOnly/Secure/SameSite cookies; brute-force lockout/rate limiting | Expired/forged/alg-none JWT tests return `401` |
| **A08 Software & Data Integrity** | Verify webhook HMAC signatures + replay timestamp window; verify CI artifact checksums | Tampered webhook body & stale timestamp tests fail closed |
| **A09 Logging & Monitoring** | Structured audit logs for auth, RBAC denials, secret rotations, and admin edits—redacting secrets/tokens/PII | Log spy asserts zero plaintext bearer tokens or passwords |
| **A10 SSRF** | Validate user-supplied URLs (`https://` only), resolve DNS first, block RFC1918/loopback/`169.254.169.254`/IPv6 ULA, disable redirects | Unit/integration test blocks `http://169.254.169.254/` & `http://127.0.0.1` |

## 2. Lightweight STRIDE Threat Model Template (5-Minute Pre-Build Gate)

Complete this compact table before exposing any new endpoint, ingestion pipeline, or integration:

| STRIDE Threat | Specific Attack Scenario on This Feature | Concrete Mitigation Control | Automated Test |
| --- | --- | --- | --- |
| **S — Spoofing** | Forged JWT or unsigned webhook pretending to be payment provider | Verify JWKS signature + `aud`/`iss` + HMAC-SHA256 with replay window | Forged token -> `401`; bad HMAC -> `401` |
| **T — Tampering** | Client alters `amountCents` or `role` in JSON body | Strict Zod schema rejects unknown fields; server computes totals from DB | Tampered payload -> `400` / ignored |
| **R — Repudiation** | Admin deletes billing records and denies action | Immutable append-only `audit_logs` capturing `actor_id`, `request_id`, `ts`, `diff` | Audit row written inside same DB tx |
| **I — Information Disclosure** | Cross-tenant SQL query or verbose stack trace leaks another org's PII | Tenant-scoped SQL predicate + log redactor + generic prod 500 body | Cross-tenant read -> `403`/`404` |
| **D — Denial of Service** | `limit=1000000` query or slowloris webhook target exhausts worker pool | Strict `limit <= 100`, edge rate limit, 5s outbound `AbortSignal.timeout` | Oversized query -> `400`; slow target aborted |
| **E — Elevation of Privilege** | Regular `MEMBER` invokes `OWNER` endpoint or IAM role uses `s3:*` | Explicit RBAC role allowlist + scoped IAM ARN policy | `MEMBER` call -> `403` |

## 3. Secret-Hygiene & IAM Least-Privilege Rules
- Run `node scripts/check-stubs.mjs` on every PR to detect hardcoded AWS (`AKIA...`), OpenAI (`sk-...`), GitHub (`ghp_...`), Google (`AIza...`), or PEM private key literals.
- Never mount production IAM roles with wildcard `Action: "*"` or `Resource: "*"`. Scope every policy to exact bucket prefixes, table ARNs, and required verbs (`s3:GetObject`, `s3:PutObject` on `arn:aws:s3:::my-bucket/exports/*`).
