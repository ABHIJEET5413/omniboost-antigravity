# Sink-Level Injection, XSS, CSRF, Path Traversal & SSRF Reference

Use this technical reference to apply exact, bypass-resistant defenses at every untrusted-input sink without relying on fragile string-strip regexes.

## 1. Injection Sink Defense Matrix

| Sink Class | Vulnerable Pattern | Hardened Structural Defense |
| --- | --- | --- |
| **SQL Values** | ``db.query(`SELECT * FROM users WHERE email = '${email}'`)`` | Parameterized placeholders: `db.query('SELECT * FROM users WHERE email = $1', [email])` |
| **SQL Identifiers** (`ORDER BY`, table/col) | ``ORDER BY ${req.query.sort}`` | Frozen static allowlist map: `const SORT_COLS = new Map([['created', 'created_at'], ['amount', 'total_cents']])` |
| **NoSQL / MongoDB** | `db.users.findOne({ email: req.body.email })` (accepts `{ "$ne": null }`) | Parse with strict scalar validator (`z.string().email()`) before constructing filter; never pass raw `req.body` |
| **OS Command** | ``exec(`wkhtmltopdf ${url} ${out}`)`` | Argv array with `shell: false`: `execFile('/usr/bin/pdftoppm', ['-png', '--', safeIn, safeOut], { shell: false, timeout: 10_000 })` |
| **LDAP / XPath / GraphQL** | Raw string interpolation into filter syntax | Escape RFC 4515 special chars (`\`, `*`, `(`, `)`, `\0`) or use native parameterized filter builders |

## 2. Context-Aware XSS, CSP & CSRF Matrix

| Output / Request Context | Mandatory Control | Common Bypass Blocked |
| --- | --- | --- |
| **HTML Text Body** | Auto-escaping framework binding (`textContent`, JSX `{val}`) | `<img src=x onerror=...>` |
| **HTML Rich Markup** | `DOMPurify.sanitize(html, { ALLOWED_TAGS: ['p','b','i','ul','li','a'], ALLOWED_ATTR: ['href'] })` | `<svg><animate onbegin=...>` |
| **URL Attribute (`href`/`src`)** | Parse with `new URL(val, 'https://base.invalid')` and allow only `protocol === 'https:' \|\| protocol === 'http:'` | `javascript:alert(1)`, `data:text/html,...`, `\tjavascript:` |
| **Script Execution Policy** | Per-request 128-bit nonce: `Content-Security-Policy: default-src 'self'; script-src 'nonce-<rand>' 'strict-dynamic'; object-src 'none'; base-uri 'none'` | Injected inline `<script>` & `<base href>` hijacking |
| **Cookie-Authenticated Mutations** | `Set-Cookie: __Host-sid=...; HttpOnly; Secure; SameSite=Lax; Path=/` + check `Sec-Fetch-Site: same-origin` + Synchronizer/Double-Submit CSRF token | Cross-site form POST & `text/plain` simple request CSRF |

## 3. Complete Post-DNS SSRF Reserved IPv4 & IPv6 CIDR Denylist

Always parse resolved IP addresses cleanly (normalizing octal/hex/decimal integer notations and unwrapping IPv4-mapped IPv6 `::ffff:a.b.c.d` before checking) inside the socket `lookup` hook:

| IP Family | Blocked CIDR Range | Scope / Cloud Target |
| --- | --- | --- |
| **IPv4** | `0.0.0.0/8` | "This host" unspecified network (routes to localhost on Linux) |
| **IPv4** | `10.0.0.0/8` | RFC 1918 private internal networks |
| **IPv4** | `100.64.0.0/10` | RFC 6598 Carrier-Grade NAT / Tailscale / internal cloud meshes |
| **IPv4** | `127.0.0.0/8` | Loopback interface (`localhost`, `127.0.0.1`–`127.255.255.254`) |
| **IPv4** | `169.254.0.0/16` | Link-local & AWS/GCP/Azure IMDS (`169.254.169.254`, `169.254.170.2`) |
| **IPv4** | `172.16.0.0/12` | RFC 1918 private VPC & Docker default bridge subnets |
| **IPv4** | `192.0.0.0/24`, `192.0.2.0/24`, `192.168.0.0/16` | IETF protocol assignments, TEST-NET, RFC 1918 LAN |
| **IPv4** | `198.18.0.0/15`, `224.0.0.0/4`, `240.0.0.0/4` | Benchmark ranges, Multicast, Reserved/Broadcast |
| **IPv6** | `::/128`, `::1/128` | Unspecified and IPv6 loopback |
| **IPv6** | `::ffff:0:0/96`, `64:ff9b::/96` | IPv4-mapped & NAT64 addresses (must unwrap and test against IPv4 denylist!) |
| **IPv6** | `fc00::/7` | Unique Local Addresses (ULA private VPCs) |
| **IPv6** | `fe80::/10` | Link-local & IPv6 cloud metadata (`fd00:ec2::254` covered under `fc00::/7`) |
| **IPv6** | `ff00::/8` | Multicast |

### DNS-Rebinding-Proof Egress Pattern
1. Parse URL with strict `https:` scheme and port `443` check (reject credentials `user:pass@host`).
2. Resolve DNS via `dns.lookup(hostname, { all: true })` inside a custom HTTP/Undici `lookup` callback.
3. Verify **every** returned IP against the IPv4/IPv6 CIDR denylist; fail closed if any address is blocked.
4. Pass the **single verified IP address** directly to the underlying TCP socket connect call while preserving TLS `servername` (SNI) as the original hostname so the attacker cannot swap DNS records between check and connect.
5. Set `redirect: 'manual'` and re-run steps 1–4 for every `3xx` `Location` header (max `<= 3` hops).

## 4. Canonicalized Path Containment Checklist

1. Reject inputs containing `\0` (null byte) or control characters (`[\x00-\x1f]`).
2. Compute `const baseReal = await fs.realpath(baseDir)`.
3. Compute `const candidate = path.resolve(baseReal, relativeUserPath)`.
4. Assert `candidate.startsWith(baseReal + path.sep)` (trailing separator prevents `/var/data` matching `/var/data-private`).
5. Before reading an existing file, compute `const targetReal = await fs.realpath(candidate)` and assert `targetReal.startsWith(baseReal + path.sep)` to defeat symlinks pointing outside the jail.
