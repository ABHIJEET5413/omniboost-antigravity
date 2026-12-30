# OWASP Top 10 (2021) & ASVS v4.0.3 Audit Matrix

Use this reference playbook during codebase inspections to map every observed control gap to standardized OWASP categories, ASVS verification requirements, mandatory HTTP response headers, and CVSS v3.1 remediation SLAs.

## 1. OWASP Top 10 to ASVS v4.0.3 Verification Mapping

| OWASP ID | Category | Key ASVS Controls | Primary Codebase Audit Checks |
| --- | --- | --- | --- |
| **A01** | Broken Access Control | V4.1.1, V4.2.1, V4.3.2 | Server-side object ownership predicate (`tenant_id`), deny-by-default route guards, CORS origin allowlist, no JWT/session trust on client role flags |
| **A02** | Cryptographic Failures | V6.2.1, V6.2.5, V9.1.2 | TLS 1.2+/1.3 enforcement, AEAD (`AES-256-GCM`), Argon2id/scrypt password hashing, `Secure` + `HttpOnly` cookies, no plaintext secrets in DB/logs |
| **A03** | Injection | V5.2.1, V5.3.4, V5.3.8 | Parameterized SQL/ORM queries, static allowlists for dynamic `ORDER BY`/identifiers, no shell interpolation, context-aware output encoding |
| **A04** | Insecure Design | V1.1.4, V11.1.1, V11.1.4 | Atomic state-machine transitions (`SELECT ... FOR UPDATE`), server-computed totals/quotas, idempotency keys on financial mutations, rate limits on expensive ops |
| **A05** | Security Misconfiguration | V14.2.1, V14.3.3, V14.4.1 | Security headers active on all routes, disabled debug/introspection in prod, sanitized 5xx error bodies, least-privilege default accounts |
| **A06** | Vulnerable & Outdated Components | V14.2.1, V14.2.3 | Lockfile pinned, zero unpatched Critical/High CVEs in reachable runtime paths, active dependency update cadence |
| **A07** | Identification & Auth Failures | V2.1.1, V2.2.1, V3.2.1 | Credential-stuffing rate limiting, lockout/backoff, session ID regeneration on privilege change, MFA on admin routes, server-side logout invalidation |
| **A08** | Software & Data Integrity Failures | V1.10.1, V5.5.3, V14.2.4 | Signed CI/CD artifacts, webhook HMAC verification with constant-time compare, banned unsafe deserializers (`pickle`, unguarded YAML, `eval`) |
| **A09** | Security Logging & Monitoring | V7.1.1, V7.2.1, V7.4.1 | Structured JSON audit trail for login fail/success, role changes, exports, and refunds; redaction of tokens/passwords/PANs; tamper-resistant sink |
| **A10** | Server-Side Request Forgery | V12.6.1, V13.2.5 | Strict URL scheme/host allowlist, post-DNS private/link-local CIDR blocking, disabled HTTP redirects or re-validated redirect hops |

## 2. Route-by-Route Access-Control Matrix Template

Record every route before issuing a pass/fail verdict:

| Method & Route | AuthN Required | Allowed Roles | Object Ownership Check (BOLA/IDOR) | Write Allowlist (Mass Assignment) | Status |
| --- | --- | --- | --- | --- | --- |
| `GET /api/v1/invoices/:id` | Session / Bearer | `member`, `billing_admin` | `invoice.org_id === req.auth.orgId` | Read-only | PASS / FAIL |
| `POST /api/v1/invoices/:id/refund` | Session / Bearer | `billing_admin` | `invoice.org_id === req.auth.orgId` + status `PAID` | `{ reason, amountCents }` only | PASS / FAIL |
| `PATCH /api/v1/users/:id` | Session / Bearer | `self`, `org_admin` | `target.id === req.auth.userId` (unless admin) | `{ displayName, locale }` (excludes `role`) | PASS / FAIL |

## 3. Mandatory HTTP Security Header Baseline

Verify response headers on both HTML routes and JSON API endpoints (including 4xx/5xx responses):

| Header | Required Production Value | Purpose & ASVS Ref |
| --- | --- | --- |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` (add `; preload` once verified) | Prevents SSL stripping & protocol downgrade (V14.4.5) |
| `X-Content-Type-Options` | `nosniff` | Blocks MIME-sniffing script execution on uploads/JSON (V14.4.4) |
| `Content-Security-Policy` | HTML: `default-src 'self'; script-src 'nonce-<rand>' 'strict-dynamic'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'` / JSON API: `default-src 'none'; frame-ancestors 'none'` | Mitigates XSS, clickjacking, and data injection (V14.4.3) |
| `Referrer-Policy` | `strict-origin-when-cross-origin` (or `no-referrer` on token URLs) | Stops sensitive URL path/query leakage (V14.4.6) |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=()` | Disables unused browser sensor/API surfaces |
| `Cache-Control` (authenticated API) | `no-store` | Prevents shared proxy/browser disk caching of PII (V8.2.1) |

## 4. CVSS v3.1 Severity & Remediation SLA Matrix

| Severity Band | CVSS v3.1 Base Score | Release Gate Action | Target Fix SLA | Required Verification Artifact |
| --- | --- | --- | --- | --- |
| **Critical** | `9.0 – 10.0` | Hard release blocker (immediate halt) | `<= 24 hours` | Patch + failing-before/passing-after exploit test |
| **High** | `7.0 – 8.9` | Release blocker unless VP/CISO time-boxed waiver | `<= 7 days` | Patch + automated access-control/header regression test |
| **Medium** | `4.0 – 6.9` | Tracked in sprint backlog; no waiver needed for staging | `<= 30 days` | Hardening patch + unit/config check |
| **Low** | `0.1 – 3.9` | Defense-in-depth backlog item | `<= 90 days` | Config assertion or static lint rule |

## 5. High-Yield Audit Commands (Zero-Destructive Local Checks)

```bash
# Inspect live HTTP security headers on both 200 and 404 responses
curl -sSI https://staging.example.internal/api/v1/health | grep -iE 'strict-transport|content-security|x-content-type|referrer-policy|cache-control|access-control'

# Verify CORS rejects untrusted origins with credentials
curl -sSI -H "Origin: https://evil.example" https://staging.example.internal/api/v1/invoices | grep -i 'access-control'

# Audit Express/Fastify route definitions without auth middleware in TypeScript repos
rg -n "(router|app)\.(get|post|put|patch|delete)\(" src/routes/
```
