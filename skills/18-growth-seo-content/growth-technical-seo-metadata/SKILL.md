---
name: growth-technical-seo-metadata
category: 18-growth-seo-content
tags: [technical-seo, json-ld, canonical, sitemap, open-graph]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Audits and implements crawlable technical SEO infrastructure including canonical tags, robots.txt, XML sitemaps, schema.org JSON-LD, Open Graph/Twitter cards, SSR indexability, and redirect chains. Use when configuring web metadata, fixing search indexing/duplicate-URL issues, or validating structured data markup. Do not use when writing persuasive hero headlines or conversion copy (use growth-landing-copywriting), optimizing Core Web Vitals JS/LCP rendering (use fe-web-performance-cwv), running page conversion UX audits (use growth-cro-audit), or querying signup funnel SQL (use growth-funnel-analytics).
---

# Technical SEO & Structured Metadata Engineer

## Pre-Flight Inspection Gate
1. Inspect the routing layer (`app/layout.tsx`, `next.config.*`, `astro.config.*`, `robots.txt`, `sitemap.xml`), HTTP redirect configs, and rendered initial HTML (`curl -s <url>`) to see exactly what crawlers receive before JavaScript runs.
2. Check whether dynamic or parameterized routes (`?sort=`, `?ref=`, `/page/2`, `/staging/`) leak into indexable URLs without `canonical` or `noindex` directives.
3. Verify the canonical production origin (`https://` + `www` vs apex domain + trailing slash policy) so every sitemap URL, `og:url`, and `<link rel="canonical">` matches byte-for-byte.

## Deterministic Execution Protocol
1. **Harden Crawlability & Index Controls**: Configure `robots.txt` (allowing public CSS/JS assets, blocking private `/api/` and `/admin/`, declaring full `Sitemap:` URL) and apply `<meta name="robots" content="noindex, nofollow">` strictly on preview/staging domains and auth-gated pages.
2. **Enforce Self-Referencing Canonicals & Single-Hop Redirects**: Emit absolute HTTPS `<link rel="canonical">` on every indexable page and collapse multi-hop redirects (`http -> https -> www -> /path`) into a single permanent `301`/`308` jump.
3. **Author Page-Unique Title, Meta Description & Social Tags**: Generate distinct `<title>` (`50–60` chars), `<meta name="description">` (`120–155` chars), Open Graph (`og:title`, `og:description`, `og:image` `1200x630`, `og:url`), and `twitter:card` (`summary_large_image`) per route.
4. **Embed Validated Schema.org JSON-LD**: Emit clean `<script type="application/ld+json">` matching visible on-page content (`SoftwareApplication`, `Article`, `FAQPage`, `BreadcrumbList`, `Product`) with zero unrendered spam properties.
5. **Automate Dynamic XML Sitemaps & CI Regression Checks**: Partition sitemaps (`<= 50,000` URLs / `<= 50 MB` uncompressed per file), include accurate `<lastmod>` ISO dates (only `200 OK` canonical URLs), and assert zero broken canonicals or accidental `noindex` tags in CI.

## Quantitative & Structural Guardrails
- Keep `<title>` strictly `30–60` characters and `<meta name="description">` strictly `110–155` characters, unique across `100%` of indexable routes.
- Enforce strictly `1` visible `<h1>` per page matching primary search intent and sequential heading hierarchy (`h1 -> h2 -> h3`, zero skipped levels for visual styling).
- Every XML sitemap MUST include ONLY HTTP `200` self-canonical URLs — `0` redirected (`3xx`), error (`4xx`/`5xx`), or `noindex` URLs allowed inside `sitemap.xml`.
- Keep HTTP redirect chains strictly `<= 1` hop; convert temporary `302` domain/URL migrations into permanent `301`/`308`.
- `100%` of JSON-LD fields (prices, ratings, FAQ answers, author dates) MUST visibly exist in the rendered page DOM to comply with search engine structured-data policies.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Staging `Disallow: /` Deployed to Production**: Shipping a staging `robots.txt` or `X-Robots-Tag: noindex` header to production, de-indexing the entire site overnight.
- **Blocking CSS/JS in `robots.txt`**: Blocking `/_next/static/` or `/assets/`, blinding search engine rendering bots from seeing responsive layouts and text.
- **Client-Only Empty HTML Shells**: Rendering marketing/docs pages with a blank `<div id="root"></div>` where title, canonical, and body text only appear after slow client fetches.
- **Duplicate Faceted Crawl Traps**: Letting infinite filter permutations (`?color=red&sort=asc&utm_source=x`) generate thousands of indexed duplicate pages without canonical normalization.
- **Fabricated Rich-Snippet Schema**: Injecting fake `AggregateRating` `5.0 (999 reviews)` JSON-LD not backed by real visible customer reviews, risking manual search penalties.

## Progressive References & Worked Example
- Technical SEO checklist, JSON-LD templates, and redirect/canonical audit table: [references/technical-seo-audit-checklist.md](references/technical-seo-audit-checklist.md)
- Complete worked example: [examples/nextjs-metadata-and-jsonld.md](examples/nextjs-metadata-and-jsonld.md)
