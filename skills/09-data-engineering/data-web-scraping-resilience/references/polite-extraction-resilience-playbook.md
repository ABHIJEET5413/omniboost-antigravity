# Polite Web Extraction & Scraper Resilience Playbook

Operational checklist for RFC-compliant crawling, bandwidth-efficient conditional caching, low-fragility structured parsing, and automated DOM drift detection.

## 1. Extraction Source Priority Ladder

| Priority | Source Mechanism | Breakage Risk | Parsing Strategy |
| --- | --- | --- | --- |
| **Tier 1** | Official REST/JSON API, Atom/RSS, XML Sitemap | Very Low | Native HTTP JSON/XML deserialization with pagination cursor (`next`, `Link: rel="next"`) |
| **Tier 2** | Embedded `<script type="application/ld+json">` (`schema.org`), `<script id="__NEXT_DATA__">` | Low | Extract script text, `json.loads`, handle both single dict and `@graph` array wrappers |
| **Tier 3** | Semantic HTML (`itemprop`, `meta[property^="og:"]`, `time[datetime]`, `data-testid`) | Medium | Attribute-anchored CSS queries independent of visual layout classes |
| **Tier 4** | Structural CSS / XPath fallback | High | Anchor to landmark roles (`main`, `article`, `h1`) and text-normalized headings; never use hashed Tailwind/Emotion classes or deep `nth-child` chains |

## 2. RFC 9309 `robots.txt` & Politeness Budget Rules

- **Cache Policy**: Fetch `https://<host>/robots.txt` once per host per 24 hours (or honor its HTTP `Cache-Control` max-age, capped between `1h` and `24h`).
- **Error Semantics (RFC 9309 Section 2.3.1)**:
  - `4xx` (except `429`): treat as full allow while keeping default conservative rate budget.
  - `5xx` or `429` fetching `robots.txt`: treat temporarily as **disallow** and retry with exponential backoff; do not crawl blindly while origin is degraded.
- **Per-Host Rate Budget**:
  - Default ceiling: `<= 1.0 req/sec` and `<= 2` concurrent connections per eTLD+1 unless `Crawl-delay` specifies a slower cadence (e.g., `Crawl-delay: 5` -> `<= 0.2 req/sec`).
  - Add `+/- 15%` random jitter between requests to prevent synchronized thundering herds across scheduled cron workers.
- **Adaptive Backoff on `429` / `503`**:
  - Parse `Retry-After` header first (integer seconds OR `email.utils.parsedate_to_datetime` HTTP-date).
  - If absent, compute full-jitter backoff: `sleep = uniform(0, min(max_delay, base_delay * 2^attempt))` with `base_delay = 2s`, `max_delay = 120s`, `max_attempts = 4`.
  - Trip host circuit breaker on `>= 5` consecutive `403`, `429`, or `5xx` statuses and log an operational incident rather than looping indefinitely.

## 3. RFC 9110 Conditional Caching State Machine

Maintain a lightweight metadata table keyed by normalized canonical URL (strip tracking parameters like `utm_*`, `fbclid`, fragment `#...`):

| Stored Cache Fields | Request Headers Sent | Origin Response | Action |
| --- | --- | --- | --- |
| None (cold miss) | Standard `User-Agent`, `Accept-Encoding: gzip, br` | `200 OK` | Parse body, compute `sha256(body)`, store `etag`, `last_modified`, `body_sha256`, `fetched_at` |
| `etag` and/or `last_modified` | `If-None-Match: <etag>` and/or `If-Modified-Since: <http-date>` | `304 Not Modified` | Update `last_checked_at`, skip parsing and downstream upsert (0 bandwidth wasted) |
| `etag` / `last_modified` | Same conditional headers | `200 OK` | Compare `sha256(body)` vs stored hash; re-parse and emit update only if hash changed |
| Any | Any | `301` / `308` | Persist canonical redirect target (cap hops `<= 5`), update URL mapping |
| Any | Any | `404` / `410` | Mark record `tombstoned_at` (`410` immediately; `404` after 2 consecutive runs) |

## 4. Schema Validation & Drift Telemetry Rules

1. **Typed Normalization**:
   - Parse prices into `(amount_decimal, iso_4217_currency)` using `Decimal` (never binary `float`); reject strings lacking currency symbols or valid numeric digits.
   - Normalize stock availability enums to canonical values (`InStock`, `OutOfStock`, `PreOrder`, `Discontinued`).
   - Normalize relative links via `urllib.parse.urljoin(final_response_url, href)`.
2. **Required vs Optional Field Partitioning**:
   - Missing required fields (`canonical_url`, `sku`, `title`, `price_decimal`) reject the entire record into dead-letter storage with `(url, fetched_at, html_sha256, error_json)`.
   - Missing optional fields (`rating_value`, `brand`) increment a per-field null-rate gauge so silent template removals alert when null rate jumps `> 20%` vs 7-day baseline.
3. **Frozen HTML Snapshot Regression Protocol**:
   - Every extractor ships with versioned `.html` fixtures (stripped of session cookies and user PII) paired with expected `.expected.json` golden outputs.
   - Whenever production drift triggers a dead-letter alert, capture the failing sanitized HTML as a **new permanent regression fixture** before patching the selector/JSON-LD parser.
