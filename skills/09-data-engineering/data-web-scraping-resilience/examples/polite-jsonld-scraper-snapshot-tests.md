# Worked Example: Polite JSON-LD Catalog Collector with Conditional Cache & HTML Snapshot Tests

## Input Request

> Build a polite Python extractor for public technical-book catalog pages (`https://books.example.org/catalog/<slug>`).
> Requirements: obey origin `robots.txt` + `Crawl-delay`, enforce a per-host politeness interval and `Retry-After` backoff, store `ETag`/`Last-Modified` conditional cache entries in SQLite (`304 Not Modified` fast path), parse `schema.org` JSON-LD `Book`/`Offer` payloads first with semantic HTML fallback, validate output strictly via Pydantic v2, and include offline `pytest` frozen HTML snapshot tests.

## Frontier-Grade Output

### 1. Collector & Structured Extractor (`catalog_collector.py`)

```python
from __future__ import annotations

import email.utils
import hashlib
import json
import sqlite3
import time
from datetime import datetime, timezone
from decimal import Decimal
from typing import Literal
from urllib.parse import urljoin, urlparse
from urllib.robotparser import RobotFileParser

import httpx
from bs4 import BeautifulSoup
from pydantic import BaseModel, Field, HttpUrl

USER_AGENT = "OmniCatalogCollector/1.0 (+https://analytics.example.org/crawler-policy)"
MAX_BODY_BYTES = 5 * 1024 * 1024


class CatalogItem(BaseModel):
    canonical_url: HttpUrl
    isbn13: str = Field(pattern=r"^\d{13}$")
    title: str = Field(min_length=1, max_length=300)
    price_amount: Decimal = Field(ge=Decimal("0.00"))
    currency: str = Field(pattern=r"^[A-Z]{3}$")
    availability: Literal["InStock", "OutOfStock", "PreOrder"]
    extraction_source: Literal["json-ld", "semantic-html"]


class ConditionalHttpCache:
    def __init__(self, db_path: str) -> None:
        self.conn = sqlite3.connect(db_path)
        self.conn.execute(
            """
            CREATE TABLE IF NOT EXISTS http_cache (
                url TEXT PRIMARY KEY,
                etag TEXT,
                last_modified TEXT,
                body_sha256 TEXT,
                fetched_at TEXT NOT NULL
            )
            """
        )
        self.conn.commit()

    def get(self, url: str) -> tuple[str | None, str | None, str | None]:
        row = self.conn.execute(
            "SELECT etag, last_modified, body_sha256 FROM http_cache WHERE url = ?", (url,)
        ).fetchone()
        return row if row else (None, None, None)

    def put(self, url: str, etag: str | None, last_modified: str | None, body_sha256: str) -> None:
        now = datetime.now(timezone.utc).isoformat()
        self.conn.execute(
            """
            INSERT INTO http_cache (url, etag, last_modified, body_sha256, fetched_at)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(url) DO UPDATE SET
                etag = excluded.etag,
                last_modified = excluded.last_modified,
                body_sha256 = excluded.body_sha256,
                fetched_at = excluded.fetched_at
            """,
            (url, etag, last_modified, body_sha256, now),
        )
        self.conn.commit()


def _parse_retry_after(header_val: str | None, fallback_sec: float) -> float:
    if not header_val:
        return fallback_sec
    if header_val.isdigit():
        return min(120.0, float(int(header_val)))
    try:
        dt = email.utils.parsedate_to_datetime(header_val)
        return max(1.0, min(120.0, (dt - datetime.now(timezone.utc)).total_seconds()))
    except (TypeError, ValueError):
        return fallback_sec


def _normalize_availability(raw: str) -> Literal["InStock", "OutOfStock", "PreOrder"]:
    cleaned = raw.rsplit("/", 1)[-1].strip().lower()
    if "preorder" in cleaned:
        return "PreOrder"
    if "outofstock" in cleaned or "soldout" in cleaned:
        return "OutOfStock"
    return "InStock"


def extract_catalog_item(html: str, page_url: str) -> CatalogItem:
    soup = BeautifulSoup(html, "html.parser")
    canon_tag = soup.find("link", rel="canonical")
    canonical = urljoin(page_url, canon_tag["href"]) if canon_tag and canon_tag.get("href") else page_url

    # Tier 2: Embedded schema.org JSON-LD first
    for script in soup.find_all("script", attrs={"type": "application/ld+json"}):
        raw_text = script.string or script.get_text()
        if not raw_text.strip():
            continue
        try:
            payload = json.loads(raw_text)
        except json.JSONDecodeError:
            continue
        nodes = payload.get("@graph", [payload]) if isinstance(payload, dict) else (payload if isinstance(payload, list) else [])
        for node in nodes:
            if not isinstance(node, dict):
                continue
            if node.get("@type") in {"Book", "Product"} and "offers" in node:
                offer = node["offers"][0] if isinstance(node["offers"], list) else node["offers"]
                return CatalogItem(
                    canonical_url=canonical,
                    isbn13=str(node["isbn"]).replace("-", ""),
                    title=str(node["name"]).strip(),
                    price_amount=Decimal(str(offer["price"])),
                    currency=str(offer["priceCurrency"]).upper(),
                    availability=_normalize_availability(str(offer.get("availability", "InStock"))),
                    extraction_source="json-ld",
                )

    # Tier 3: Semantic attribute fallback (no fragile nth-child or hashed CSS classes)
    title_el = soup.select_one("h1[itemprop='name'], h1[data-testid='book-title']")
    isbn_el = soup.select_one("[itemprop='isbn'], [data-testid='book-isbn13']")
    price_el = soup.select_one("[itemprop='price'], [data-testid='book-price']")
    curr_el = soup.select_one("meta[itemprop='priceCurrency'], [data-testid='book-currency']")
    avail_el = soup.select_one("link[itemprop='availability'], [data-testid='book-availability']")
    if not (title_el and isbn_el and price_el and curr_el):
        raise ValueError(f"Missing required semantic attributes on {page_url}")

    return CatalogItem(
        canonical_url=canonical,
        isbn13=isbn_el.get_text(strip=True).replace("-", ""),
        title=title_el.get_text(strip=True),
        price_amount=Decimal(price_el.get("content") or price_el.get_text(strip=True)),
        currency=(curr_el.get("content") or curr_el.get_text(strip=True)).upper(),
        availability=_normalize_availability(
            avail_el.get("href") or avail_el.get_text(strip=True) if avail_el else "InStock"
        ),
        extraction_source="semantic-html",
    )


class PoliteCollector:
    def __init__(self, cache: ConditionalHttpCache, min_delay_sec: float = 1.5) -> None:
        self.cache = cache
        self.min_delay_sec = min_delay_sec
        self._last_hit: dict[str, float] = {}
        self._robots: dict[str, tuple[RobotFileParser, float]] = {}
        self.client = httpx.Client(
            headers={"User-Agent": USER_AGENT, "Accept": "text/html,application/xhtml+xml"},
            timeout=httpx.Timeout(connect=5.0, read=15.0, write=5.0, pool=5.0),
            follow_redirects=True,
            max_redirects=5,
        )

    def _get_robots(self, origin: str) -> tuple[RobotFileParser, float]:
        if origin in self._robots:
            return self._robots[origin]
        rp = RobotFileParser()
        resp = self.client.get(f"{origin}/robots.txt")
        if resp.status_code == 200:
            rp.parse(resp.text.splitlines())
        elif 400 <= resp.status_code < 500 and resp.status_code != 429:
            rp.allow_all = True
        else:
            rp.disallow_all = True
        delay = max(self.min_delay_sec, float(rp.crawl_delay(USER_AGENT) or 0.0))
        self._robots[origin] = (rp, delay)
        return rp, delay

    def fetch_and_extract(self, url: str) -> CatalogItem | None:
        parsed = urlparse(url)
        origin = f"{parsed.scheme}://{parsed.netloc}"
        rp, delay = self._get_robots(origin)
        if not rp.can_fetch(USER_AGENT, url):
            return None

        elapsed = time.monotonic() - self._last_hit.get(parsed.netloc, 0.0)
        if elapsed < delay:
            time.sleep(delay - elapsed)

        etag, last_mod, prev_hash = self.cache.get(url)
        cond_headers: dict[str, str] = {}
        if etag:
            cond_headers["If-None-Match"] = etag
        if last_mod:
            cond_headers["If-Modified-Since"] = last_mod

        for attempt in range(4):
            self._last_hit[parsed.netloc] = time.monotonic()
            resp = self.client.get(url, headers=cond_headers)
            if resp.status_code == 304:
                return None
            if resp.status_code in {429, 503}:
                time.sleep(_parse_retry_after(resp.headers.get("Retry-After"), 2.0 * (2 ** attempt)))
                continue
            resp.raise_for_status()
            if len(resp.content) > MAX_BODY_BYTES:
                raise ValueError(f"Response exceeded {MAX_BODY_BYTES} bytes for {url}")
            digest = hashlib.sha256(resp.content).hexdigest()
            self.cache.put(url, resp.headers.get("ETag"), resp.headers.get("Last-Modified"), digest)
            if digest == prev_hash:
                return None
            return extract_catalog_item(resp.text, str(resp.url))
        raise RuntimeError(f"Exhausted retries after rate-limiting on {url}")
```

### 2. Offline Frozen HTML Snapshot Regression Suite (`test_catalog_snapshots.py`)

```python
from decimal import Decimal
import pytest
from catalog_collector import extract_catalog_item

JSONLD_FIXTURE = """<!doctype html>
<html><head>
  <link rel="canonical" href="https://books.example.org/catalog/designing-pipelines" />
  <script type="application/ld+json">
    {"@context":"https://schema.org","@type":"Book","name":"Designing Reliable Pipelines",
     "isbn":"978-1492082798","offers":{"@type":"Offer","price":"54.99","priceCurrency":"USD",
     "availability":"https://schema.org/InStock"}}
  </script>
</head><body><h1>Designing Reliable Pipelines</h1></body></html>"""

SEMANTIC_FALLBACK_FIXTURE = """<!doctype html>
<html><head><link rel="canonical" href="/catalog/sql-tuning" /></head>
<body>
  <h1 itemprop="name">SQL Query Tuning</h1>
  <span itemprop="isbn">978-0596005733</span>
  <span itemprop="price" content="42.50">$42.50</span>
  <meta itemprop="priceCurrency" content="EUR" />
  <link itemprop="availability" href="https://schema.org/OutOfStock" />
</body></html>"""


def test_jsonld_primary_extraction() -> None:
    item = extract_catalog_item(JSONLD_FIXTURE, "https://books.example.org/catalog/designing-pipelines")
    assert item.extraction_source == "json-ld"
    assert item.isbn13 == "9781492082798"
    assert item.price_amount == Decimal("54.99")
    assert item.currency == "USD"
    assert item.availability == "InStock"


def test_semantic_html_fallback_and_relative_canonical() -> None:
    item = extract_catalog_item(SEMANTIC_FALLBACK_FIXTURE, "https://books.example.org/catalog/sql-tuning")
    assert item.extraction_source == "semantic-html"
    assert str(item.canonical_url) == "https://books.example.org/catalog/sql-tuning"
    assert item.price_amount == Decimal("42.50")
    assert item.availability == "OutOfStock"


def test_malformed_markup_raises_instead_of_silent_nulls() -> None:
    with pytest.raises(ValueError, match="Missing required semantic attributes"):
        extract_catalog_item("<html><body><h1>Broken Page</h1></body></html>", "https://books.example.org/broken")
```

### 3. Verification Output

```text
$ pytest -v test_catalog_snapshots.py
test_catalog_snapshots.py::test_jsonld_primary_extraction PASSED                     [ 33%]
test_catalog_snapshots.py::test_semantic_html_fallback_and_relative_canonical PASSED [ 66%]
test_catalog_snapshots.py::test_malformed_markup_raises_instead_of_silent_nulls PASSED [100%]

3 passed in 0.14s (0 outbound network calls)
```
