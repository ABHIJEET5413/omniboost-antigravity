# Technical SEO & Metadata Verification Reference

## 1. Indexability & Crawl Budget Audit Matrix
| Surface | Verification Command / Check | Pass Condition | Common Production Defect |
| --- | --- | --- | --- |
| `robots.txt` | `curl -s https://site/robots.txt` | `200 OK`, allows static assets, lists absolute `Sitemap:` | Staging `Disallow: /` leaked to prod |
| `X-Robots-Tag` | `curl -sI https://site/` | Absent (or `index, follow`) on prod; `noindex` on preview | Vercel/Netlify preview header misapplied to prod |
| Canonical Tag | Inspect initial SSR HTML `<head>` | Single absolute self-referencing `https://` URL | Relative URL `/blog` or missing query-param strip |
| XML Sitemap | Parse `<loc>` URLs and sample HTTP status | `100%` return `200 OK`, `<= 50k` URLs, valid ISO `<lastmod>` | Contains `301` redirects, `404`s, or `noindex` pages |
| Redirect Chains | `curl -sIL http://site.com/old` | `<= 1` hop using `301` or `308` to canonical HTTPS | `http -> https -> www -> trailing-slash` (3 hops) |
| Hreflang (i18n) | Audit `<link rel="alternate" hreflang>` | Bidirectional pairs + `x-default` on every locale page | Missing return tag from `/es/` back to `/en/` |

## 2. Metadata & Open Graph Character/Asset Budgets
| Tag | Recommended Spec | Failure Mode If Violated |
| --- | --- | --- |
| `<title>` | `30–60` chars (`Primary Keyword — Brand`) | Pixel truncation in SERP (`> 580px`) or generic `"Home"` |
| `meta[name=description]` | `110–155` chars, unique per URL | Search engine rewrites with random nav/footer text |
| `og:image` | `1200 x 630 px` (`1.91:1`), `< 300 KB`, absolute HTTPS | Broken blank card on Slack, X, LinkedIn, Discord |
| `og:title` / `og:url` | Matches canonical URL and crisp social headline | Wrong preview URL or UTM parameters cached forever |
| `twitter:card` | `summary_large_image` + `twitter:image:alt` | Tiny square thumbnail killing social CTR |

## 3. High-Value Schema.org JSON-LD Types
Match structured data strictly to visible page content:
- **Homepage / Brand**: `Organization` (`name`, `url`, `logo`, `sameAs`) + `WebSite`.
- **SaaS / DevTool Product Page**: `SoftwareApplication` (`name`, `applicationCategory`, `operatingSystem`, `offers.price`, `offers.priceCurrency`).
- **Blog / Technical Guide**: `TechArticle` or `BlogPosting` (`headline`, `datePublished`, `dateModified`, `author.name`, `image`).
- **Documentation & Deep Pages**: `BreadcrumbList` (`position`, `name`, `item`) mirroring visible UI breadcrumbs.
- **Pricing / Docs Q&A**: `FAQPage` strictly matching visible Q&A accordion items on the page.

## 4. Parameter & Faceted URL Hygiene Rules
- Strip tracking query parameters (`utm_*`, `fbclid`, `gclid`, `ref`) from `<link rel="canonical">` and `og:url`.
- For filter/sort URLs (`/catalog?sort=price_asc&tag=sql`): point `<link rel="canonical">` to the clean category base `/catalog` OR emit `<meta name="robots" content="noindex, follow">` on combinatoric filter states.
- Pagination: use clean self-referencing canonicals on `/blog?page=2` (do NOT point page 2's canonical to page 1, or page 2 articles become uncrawled!).

## 5. Pre-Deploy Automated SEO Smoke Test Checklist
- [ ] Run SSR HTML curl check verifying `<title>`, `meta description`, `canonical`, `<h1>`, and JSON-LD parse cleanly without running JS.
- [ ] Confirm `JSON.parse()` succeeds on every `<script type="application/ld+json">` block (zero unescaped `</script>` or trailing commas).
- [ ] Confirm every `sitemap.xml` entry returns `200 OK` and matches its own `<link rel="canonical">`.
- [ ] Verify staging/preview hostnames emit `X-Robots-Tag: noindex, nofollow` so Google never indexes `staging.example.com`.
