# Redis Lua Rate Limiting, Quota Headers & Abuse Defense Reference

## 1. Rate-Limiting Algorithm Comparison

| Algorithm | Memory per Key | Boundary Burst Behavior | Best Production Use Case |
| --- | --- | --- | --- |
| Fixed Window Counter | `O(1)` (1 integer) | **Up to 2x burst** across window boundary | Coarse daily billing caps only |
| Sliding Window Counter | `O(1)` (2 integers) | Smooth weighted interpolation (`~1%` approximation error) | Per-minute / per-hour SaaS API plan quotas |
| Token Bucket | `O(1)` (2 floats: `tokens`, `ts_ms`) | Explicit controlled burst (`capacity`) + steady refill | Interactive APIs, weighted cost endpoints (`cost=1..20`) |
| Leaky Bucket / GCRA | `O(1)` (1 timestamp: `tat_ms`) | Strictly smooth inter-arrival emission (zero burst unless `tau > 0`) | Downstream payment/SMS gateway shaping |
| Sliding Window Log (`ZSET`) | `O(N)` per window | Exact timestamp precision | Low-volume strict security gates (`<= 20 req/min`, e.g., OTP) |

## 2. Fail-Open vs. Fail-Closed Decision Matrix

| Endpoint Category | Redis Outage Policy | Local Pod Fallback | Alerting Severity |
| --- | --- | --- | --- |
| Public `GET` catalog / docs | **Fail-Open** | In-memory LRU token bucket (`2x` quota / podCount) | P2 Warning |
| Authenticated SaaS CRUD | **Fail-Open** | In-memory emergency cap protecting DB pool | P2 Warning |
| Expensive LLM / PDF / Export | **Fail-Closed** (`503`) or strict local cap (`2 rpm/pod`) | Strict local concurrency semaphore | P1 High |
| `/auth/login`, `/auth/otp`, `/auth/reset` | **Fail-Closed** (or strict local `/24` & `/64` cap `5 req/min`) | Local pod IP + account bucket | P1 High |
| Signup / Free-trial provisioning | **Fail-Closed** (`503`) | Zero unthrottled account creation | P1 High |

## 3. IETF Draft `RateLimit` Structured Headers

Standardized fields replacing fragmented `X-RateLimit-*` conventions (you may emit legacy headers only if existing SDKs depend on them):

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/problem+json
Retry-After: 12
RateLimit-Policy: "pro-api";q=600;w=60
RateLimit: "pro-api";r=0;t=12
```

- `q` (quota): Maximum request units granted per policy window.
- `w` (window): Policy window length in integer seconds.
- `r` (remaining): Non-negative integer remaining units after the current request.
- `t` (reset): Integer seconds until the bucket reaches full capacity or next token becomes available.
- `Retry-After`: Mandatory on `429` responses; integer seconds `>= 1` until the caller can retry with non-zero probability of success.

## 4. Client Identity & IP Normalization Rules

1. **Reverse Proxy Depth**: If traffic passes through `Cloudflare -> ALB -> App`, read `X-Forwarded-For` from right to left skipping the exact count of trusted internal hops (`hops = 2`), or consume the provider's signed edge header (`CF-Connecting-IP`) **only** when network security groups guarantee origin accepts connections solely from the CDN CIDR.
2. **IPv6 `/64` Masking**: Zero out the lower 64 interface-identifier bits of every IPv6 address (`2001:db8:abcd:0012:xxxx:xxxx:xxxx:xxxx` -> `2001:db8:abcd:12::/64`) before keying IP buckets.
3. **Never Key on Unverified User-Agent or API Key Prefix Alone**: Hash API keys with SHA-256 or key by authenticated `tenant_id` resolved after token lookup so Redis keys never contain raw bearer secrets.

## 5. Credential-Stuffing Multi-Bucket Guardrail

Apply three independent Redis keys simultaneously on `POST /v1/auth/login`:

| Bucket Key | Scope | Limit | Purpose |
| --- | --- | --- | --- |
| `rl:auth:ip:{ipNorm}` | Per IPv4 / IPv6 `/64` | `20` attempts / `5 min` | Stops single-origin password spraying |
| `rl:auth:acct:{sha256(lower(email))}` | Per target email | `8` failed attempts / `15 min` | Stops distributed botnet stuffing one account |
| `rl:auth:subnet:{ipv4_24}` | Per `/24` subnet | `120` failed attempts / `5 min` | Catches residential proxy clusters while sparing shared offices |

- Only increment the `acct` failure counter on **failed** authentication; reset it upon successful login + MFA verification so legitimate users are never penalized.
- Always compute password hashing (`argon2id` / `scrypt`) or dummy-hash comparison on unknown emails before returning `401` so response latency cannot enumerate valid accounts.
