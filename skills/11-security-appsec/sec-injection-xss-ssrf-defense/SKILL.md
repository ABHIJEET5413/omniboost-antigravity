---
name: sec-injection-xss-ssrf-defense
category: 11-security-appsec
tags: [injection, xss, ssrf, csrf, path-traversal]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Delivers tactical, sink-level defense and remediation against SQL/NoSQL/OS command
  injection, DOM and stored XSS, CSRF, path traversal, and SSRF via parameterized queries,
  context-aware output encoding with strict nonce CSP, post-DNS IP blocklisting, and
  canonicalized filesystem containment.
  Use when hardening or fixing untrusted-input sinks for SQL injection, NoSQL operator
  injection, OS command injection, stored/DOM XSS, CSRF tokens, directory traversal (../ or
  symlink escapes), or SSRF egress filters (blocking 127.0.0.0/8, 10.0.0.0/8, 169.254.169.254,
  and DNS rebinding). Do not use when conducting a full A01-A10 OWASP/ASVS multi-route
  compliance report (use sec-owasp-top10-audit), designing pre-code STRIDE threat models
  (use sec-stride-threat-modeling), auditing SBOMs or Cosign artifacts
  (use sec-supply-chain-sbom-audit), implementing OAuth 2.1 PKCE or JWT rotation
  (use sec-oauth2-jwt-hardening), fuzzing API business logic (use sec-api-fuzzing-abuse-cases),
  selecting encryption ciphers or KDFs (use sec-applied-cryptography), or mapping GDPR PII
  retention rules (use sec-privacy-pii-gdpr).
---

# Tactical Injection, XSS, CSRF, Path Traversal & SSRF Defense

Neutralize untrusted data at every execution boundary—database driver, shell process, HTML DOM, browser cookie state, filesystem resolver, and outbound HTTP socket—using structural separation rather than brittle blacklist regexes.

## Pre-Flight Inspection Gate

Trace every untrusted data flow from ingress source to dangerous sink before writing remediation code:

1. **Map Untrusted Sources**: Identify all attacker-controllable inputs—query params, JSON bodies, HTTP headers (`Host`, `Referer`, `X-Forwarded-*`), uploaded filenames, webhook URLs, and persisted database columns rendered back to browsers.
2. **Locate Dangerous Sinks**: Grep for raw SQL/ORM interpolations (`$queryRawUnsafe`, `raw()`, template literals in `.query()`), MongoDB unvalidated query objects, shell invocations (`exec`, `spawn` with `shell: true`, `subprocess(..., shell=True)`), HTML sinks (`dangerouslySetInnerHTML`, `innerHTML`, `v-html`, unescaped Jinja/EJS), `fs.*` joins, and outbound HTTP clients (`fetch`, `axios`, `requests.get`).
3. **Inspect Context Boundaries**: Verify whether a value enters an HTML body, HTML attribute, `<script>` block, CSS value, URL `href`, SQL identifier (`ORDER BY`), or filesystem path—each context demands a distinct encoding or allowlist mechanism.
4. **Check Network Egress & Redirect Behavior**: Inspect outbound HTTP helpers to see whether HTTP `301`/`302`/`307` redirects are auto-followed and whether IP filtering runs before DNS resolution (vulnerable to DNS rebinding).

## Deterministic Execution Protocol

Apply the exact sink-hardening controls from [sink-defense-patterns.md](references/sink-defense-patterns.md):

1. **Eliminate SQL, NoSQL & OS Command Injection**:
   - Bind every SQL value via driver placeholders (`$1`, `?`); for dynamic identifiers (`ORDER BY` column, sort direction), look up against a frozen `Map`/`Set` static allowlist.
   - For NoSQL/MongoDB, validate payloads with strict primitive schemas (`z.string()`, `z.number()`) so attacker JSON objects containing `$ne`, `$gt`, `$where`, or `$regex` operators never reach query filters.
   - Replace shell string execution with argv-array APIs (`execFile` with `shell: false`, Python `subprocess.run([...], shell=False)`), passing `--` before untrusted positional arguments.
2. **Defend Stored/DOM XSS & CSRF Structurally**:
   - Prefer auto-escaping template bindings (`textContent` over `innerHTML`). When rendering rich user HTML is mandatory, sanitize with an audited HTML parser (`DOMPurify` / `bleach` with explicit tag allowlist) and validate URLs to allow only `https:`/`http:`/`mailto:` (blocking `javascript:` and `data:`).
   - Emit a per-request 128-bit cryptographic CSP nonce (`script-src 'nonce-<b64>' 'strict-dynamic'; object-src 'none'; base-uri 'none'`) with zero `unsafe-inline` or `unsafe-eval`.
   - For cookie-authenticated mutations, enforce `SameSite=Lax` (or `Strict`), verify `Origin`/`Sec-Fetch-Site` headers, and validate a cryptographically bound CSRF token.
3. **Neutralize SSRF & DNS Rebinding at the Socket Layer**:
   - Restrict schemes to `https:` (or `http:` only if explicitly required) and ports to `443`/`80`.
   - Perform IP validation **inside a custom post-DNS `lookup` / dialer hook** that pins the validated IP for the actual TCP socket connection (closing TOCTOU DNS rebinding).
   - Reject all IPv4/IPv6 loopback, RFC 1918 private, link-local cloud metadata (`169.254.169.254`, `169.254.0.0/16`), CGNAT (`100.64.0.0/10`), multicast, and IPv4-mapped IPv6 (`::ffff:127.0.0.1`) addresses. Disable automatic redirects or re-validate every redirect hop (`<= 3` hops max).
4. **Enforce Canonicalized Filesystem Containment**:
   - Reject null bytes (`\0`) and strip directory components (`path.basename`) when only filenames are expected.
   - Resolve both base directory and candidate path with `path.resolve()`, verify `resolved.startsWith(baseDir + path.sep)`, and confirm via `fs.realpath()` that no symlink escapes the jail before opening.
5. **Prove Remediation with Exploit-Payload Regression Tests**:
   - Write unit tests firing real injection, XSS (`javascript:` / `<img onerror=...>`), SSRF (`169.254.169.254`, `::ffff:127.0.0.1`, `302` to `127.0.0.1`), and traversal (`../../etc/passwd`, symlink escape) vectors and verify each fails closed.

## Quantitative & Structural Guardrails

- **Zero String-Concatenated Queries or Shells**: `0` SQL queries using template/string interpolation for values or identifiers, and `0` OS subprocess calls with `shell: true` handling untrusted input.
- **CSP Nonce Entropy**: Every HTML response nonce must use `>= 128 bits` (`16` CSPRNG bytes) regenerated uniquely per HTTP response (never reused across requests or cached by CDNs).
- **Complete SSRF CIDR Denylist**: Egress validator must block `127.0.0.0/8`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `169.254.0.0/16`, `100.64.0.0/10`, `0.0.0.0/8`, `::1/128`, `fc00::/7`, `fe80::/10`, and all `::ffff:0:0/96` IPv4-mapped encodings.
- **Redirect & Timeout Bounds**: Outbound user-triggered fetches must cap redirects at `0` (default) or `<= 3` re-validated hops, connect timeout `<= 3s`, total timeout `<= 8s`, and response body `<= 5 MiB`.
- **Canonical Prefix Separator Check**: Path containment checks must always compare against `baseRealPath + path.sep` (never bare `startsWith(baseRealPath)`, which permits `/srv/uploads-secret` prefix bypass).

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Defending SQLi, XSS, or path traversal with ad-hoc regex strip lists (`.replace('../', '')`, `.replace(/<script>/gi, '')`), which are trivially bypassed via nested payloads (`....//`, `<svg/onload=...>`) or alternate encodings.
- **Strictly Forbidden**: Validating SSRF hostnames via `url.hostname !== 'localhost'` or pre-DNS lookup alone without pinning the resolved IP at socket connect time (bypassed by `2130706433`, `0x7f000001`, `[::ffff:169.254.169.254]`, or 0-TTL DNS rebinding).
- **Strictly Forbidden**: Using `startsWith(baseDir)` without a trailing `path.sep` or skipping `fs.realpath()` when user uploads or symlinks exist inside the storage directory.
- **Strictly Forbidden**: Disabling CSRF checks on cookie-authenticated `POST`/`PUT`/`DELETE` routes solely because `Content-Type: application/json` is expected (bypassable via CORS misconfiguration or `text/plain` simple requests).
- **Strictly Forbidden**: Putting untrusted data directly into `dangerouslySetInnerHTML`, `eval`, `new Function`, or `child_process.exec`.

## Progressive References & Worked Example

- Context-by-context sink defenses, full IPv4/IPv6 SSRF CIDR table & CSP rules: [references/sink-defense-patterns.md](references/sink-defense-patterns.md)
- Complete remediation of 4 live injection, XSS, SSRF & traversal sinks with exploit tests: [examples/hardened-sinks-remediation.md](examples/hardened-sinks-remediation.md)
