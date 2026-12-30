---
name: data-web-scraping-resilience
category: 09-data-engineering
tags: [web-scraping, robots-txt, json-ld, http-caching, extraction]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Builds polite, resilient HTTP web collectors and structured extractors with RFC 9309 robots.txt compliance, conditional ETag/Last-Modified caching, JSON-LD/API-first discovery, and frozen HTML snapshot tests.
  Use when designing polite crawlers honoring robots.txt and per-host politeness budgets, implementing ETag or If-Modified-Since HTTP response caches, parsing JSON-LD or embedded page JSON before DOM selectors, or writing frozen HTML snapshot parser regression tests.
  Do not use when transforming local CSV, Excel XLSX, or Parquet batch files (use data-spreadsheet-csv-automation), consuming Kafka streaming topics (use data-streaming-kafka-events), running distributed Spark or Polars jobs (use data-spark-polars-scale), orchestrating Airflow or Dagster DAGs (use data-airflow-dagster-pipelines), or loading SQL warehouse MERGE tables (use data-idempotent-sql-etl).
---

# Polite, Resilient Web Scraping & Structured Extraction

Collect public web data ethically and durably by obeying origin crawl policy, minimizing redundant bandwidth with conditional HTTP caching, extracting machine-readable payloads before brittle DOM paths, and catching markup drift via frozen HTML fixtures.

## Pre-Flight Inspection Gate

Before issuing HTTP requests or writing parser code against any external website:

1. **Check Official Feeds, Public APIs & Sitemaps First**: Inspect `/sitemap.xml`, RSS/Atom feeds, OpenAPI docs, and public read-only JSON endpoints; avoid HTML scraping altogether whenever an official feed supplies identical fields.
2. **Fetch & Parse Origin `robots.txt` (RFC 9309)**: Verify `Allow`, `Disallow`, and `Crawl-delay` directives for an honest, identifying `User-Agent` string containing a contact URL or email—and check site Terms of Service and authentication boundaries.
3. **Inspect Embedded Structured Data**: Capture one representative response and inspect `<script type="application/ld+json">`, `<script id="__NEXT_DATA__">`, OpenGraph `<meta>` tags, and microdata before authoring any CSS or XPath expression.
4. **Define Target Record Contract & Staleness Budget**: Specify required vs optional output fields, strict types (e.g., decimal prices, ISO-8601 timestamps, canonical URLs), and acceptable cache TTL (`ETag` / `Last-Modified`) per URL pattern.

## Deterministic Execution Protocol

Execute this workflow on every scraping collector (consult [references/polite-extraction-resilience-playbook.md](references/polite-extraction-resilience-playbook.md)):

1. **Enforce Per-Host Politeness & Honest Identity**:
   - Send a descriptive `User-Agent` (e.g., `CatalogPriceBot/1.2 (+https://example.org/bot-policy)`) on every request; never spoof residential browser fingerprints to evade explicit blocks.
   - Maintain a per-host token bucket respecting `max(robots_crawl_delay, configured_min_interval_sec)` with bounded concurrency (`<= 2` in-flight requests per host by default).
   - Honor HTTP `429 Too Many Requests` and `503 Service Unavailable` `Retry-After` headers (both delta-seconds and RFC 9110 HTTP-date formats) plus full-jitter exponential backoff and a hard retry ceiling (`<= 4` attempts).
2. **Implement Conditional HTTP Caching (`304 Not Modified`)**:
   - Persist `url`, `etag`, `last_modified`, `fetched_at`, and compressed response body/hash in a local cache store (SQLite, Redis, or object store).
   - Attach `If-None-Match` and `If-Modified-Since` on re-fetches; short-circuit parsing cleanly on `304 Not Modified` to save origin compute and bandwidth.
3. **Follow the Structured-First Extraction Ladder**:
   - Tier 1: Public REST/GraphQL/RSS/Sitemap endpoints.
   - Tier 2: Embedded JSON-LD (`schema.org` `Product`, `Offer`, `Article`, `JobPosting`) or hydrated state scripts (`__NEXT_DATA__`, `application/json`).
   - Tier 3: Semantic HTML attributes (`itemprop`, `data-testid`, `aria-label`, `<time datetime>`).
   - Tier 4: Minimal structural CSS/XPath selectors strictly avoiding generated utility classes (e.g., `.css-1a2b3c`, `.sc-dkzDqf`).
4. **Validate Output Schemas & Quarantine Parse Drift**:
   - Validate every extracted record through a strict Pydantic/Zod schema; route failed records with raw HTML hash, URL, and validation errors to a dead-letter quarantine table and alert when failure ratio exceeds `5%`.
5. **Lock Parsers with Offline Frozen HTML Snapshot Tests**:
   - Save anonymized real HTML fixtures under `tests/fixtures/<site>/<page>.html` and assert exact extracted JSON output offline in CI—zero live network calls inside unit tests.

## Quantitative & Structural Guardrails

- **100% RFC 9309 Compliance**: Every target URL checks cached origin `robots.txt` prior to fetch; disallowed paths return exit/skip cleanly without sending GET requests.
- **Explicit Timeouts & Bounded Retries**: Every HTTP client specifies separate `connect <= 5s` and `read <= 15s` timeouts, `<= 2` concurrent connections per host, `<= 4` retry attempts, and `<= 5 MB` max response body cap.
- **Zero Headless Browser Waste**: Never spin up Playwright/Puppeteer/Selenium when static HTTP (`httpx`/`curl_cffi`/native `fetch`) retrieves JSON-LD or server-rendered HTML; reserve headless browsers strictly for verified JS-only views with blocked image/font assets.
- **Drift Circuit Breaker**: Halt crawl jobs automatically if consecutive `403`/`429` responses hit `>= 5` on a host or schema validation failures exceed `5%` over a 50-page rolling window.
- **100% Offline Parser Test Coverage**: Every site adapter ships with `>= 2` frozen HTML snapshot fixtures (nominal page + missing optional field / out-of-stock edge case) running in `< 500 ms` with zero outbound sockets.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Bypassing CAPTCHAs, anti-bot proof-of-work challenges, authentication walls, or `robots.txt Disallow` rules via residential proxy rotation or spoofed headers.
- **Strictly Forbidden**: Firing unbounded `asyncio.gather` or multi-threaded loops against a single origin without per-host rate limiting, `Retry-After` handling, or socket timeouts.
- **Strictly Forbidden**: Binding extractors to fragile nth-child positional chains (`div > div:nth-child(4) > span:nth-child(2)`) or hashed CSS-in-JS class names when JSON-LD or semantic attributes exist.
- **Strictly Forbidden**: Silently emitting `None` or empty strings when a selector breaks instead of triggering strict schema validation errors and dead-letter alerts.
- **Strictly Forbidden**: Running unit tests against live third-party production websites, causing flaky CI builds and needless load on external origins.

## Progressive References & Worked Example

- RFC 9309 politeness budgets, RFC 9110 conditional caching & extraction ladder: [references/polite-extraction-resilience-playbook.md](references/polite-extraction-resilience-playbook.md)
- Polite Python JSON-LD catalog collector with SQLite ETag cache & frozen HTML pytest suite: [examples/polite-jsonld-scraper-snapshot-tests.md](examples/polite-jsonld-scraper-snapshot-tests.md)
