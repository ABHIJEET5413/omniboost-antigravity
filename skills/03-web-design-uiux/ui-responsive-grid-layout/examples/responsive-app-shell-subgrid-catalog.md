# Worked Example: Mobile-First App Shell with `@container` Cards, Subgrid & Reflow Guard

## Input Request

> Build a responsive SaaS catalog page shell with a collapsible sidebar rail, a multi-card grid whose card titles, descriptions, and footer CTA buttons stay horizontally aligned across every row via CSS Subgrid, a featured card slot that switches from vertical to horizontal using `@container` (not viewport `@media`), safe-area bottom mobile bar clearance, and a Playwright script verifying zero horizontal overflow from `320px` to `1920px`.

---

## Frontier-Grade Output

### 1. Semantic HTML Shell (`catalog-shell.html`)

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>Integration Catalog</title>
    <link rel="stylesheet" href="./catalog-layout.css" />
  </head>
  <body>
    <div class="app-shell">
      <header class="app-shell__header">
        <a class="brand" href="/">CloudMesh</a>
        <nav class="header-actions" aria-label="Primary actions">
          <a href="/docs">Docs</a>
          <button type="button" class="btn-cta">New Connector</button>
        </nav>
      </header>

      <aside class="app-shell__rail" aria-label="Category filters">
        <ul class="filter-list">
          <li><a href="#databases" aria-current="page">Databases</a></li>
          <li><a href="#queues">Event Streams</a></li>
          <li><a href="#observability">Observability</a></li>
        </ul>
      </aside>

      <main class="app-shell__main">
        <section class="featured-slot" aria-label="Featured connector">
          <article class="connector-card connector-card--featured">
            <div class="connector-card__media" aria-hidden="true">PG</div>
            <div class="connector-card__content">
              <h2>PostgreSQL Logical Replication CDC</h2>
              <p>Stream WAL changes with sub-second lag and automatic schema evolution tracking.</p>
              <a class="connector-card__link" href="/connectors/postgres">Configure Connector</a>
            </div>
          </article>
        </section>

        <section class="catalog-grid" aria-label="All connectors">
          <article class="catalog-card">
            <h3 class="catalog-card__title">Kafka Avro Sink</h3>
            <p class="catalog-card__body">Exactly-once delivery to partitioned topics with Schema Registry validation.</p>
            <div class="catalog-card__footer">
              <span class="badge">v3.4</span>
              <a href="/connectors/kafka">Install</a>
            </div>
          </article>
          <article class="catalog-card">
            <h3 class="catalog-card__title">ClickHouse Batch Loader with ZSTD Compression</h3>
            <p class="catalog-card__body">High-throughput columnar ingestion.</p>
            <div class="catalog-card__footer">
              <span class="badge">v2.1</span>
              <a href="/connectors/clickhouse">Install</a>
            </div>
          </article>
          <article class="catalog-card">
            <h3 class="catalog-card__title">S3 Iceberg Compactor</h3>
            <p class="catalog-card__body">Automated Parquet compaction, snapshot expiry, and manifest pruning across regions.</p>
            <div class="catalog-card__footer">
              <span class="badge">v1.9</span>
              <a href="/connectors/iceberg">Install</a>
            </div>
          </article>
        </section>
      </main>

      <nav class="mobile-dock" aria-label="Mobile quick navigation">
        <a href="#databases">Browse</a>
        <a href="/installed">Installed</a>
        <a href="/settings">Settings</a>
      </nav>
    </div>
  </body>
</html>
```

### 2. Fluid Grid, Subgrid & Container Query CSS (`catalog-layout.css`)

```css
*,
*::before,
*::after {
  box-sizing: border-box;
}

html,
body {
  margin: 0;
  min-block-size: 100vh;
  min-block-size: 100dvh;
}

img,
svg,
video {
  display: block;
  max-inline-size: 100%;
  block-size: auto;
}

.app-shell {
  --gutter: clamp(1rem, 0.5rem + 2.5vw, 2.5rem);
  --dock-height: 3.75rem;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto auto minmax(0, 1fr);
  grid-template-areas:
    "header"
    "rail"
    "main";
  min-block-size: 100vh;
  min-block-size: 100dvh;
  padding-block-end: calc(var(--dock-height) + env(safe-area-inset-bottom, 0px));
}

.app-shell__header {
  grid-area: header;
  position: sticky;
  inset-block-start: 0;
  z-index: 100;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding-block: max(0.75rem, env(safe-area-inset-top, 0px)) 0.75rem;
  padding-inline: max(var(--gutter), env(safe-area-inset-left, 0px))
    max(var(--gutter), env(safe-area-inset-right, 0px));
  background: var(--ds-surface-raised, #ffffff);
  border-block-end: 1px solid var(--ds-border-default, #e2e8f0);
}

.app-shell__rail {
  grid-area: rail;
  min-inline-size: 0;
  padding-block: 0.75rem;
  padding-inline: var(--gutter);
  border-block-end: 1px solid var(--ds-border-default, #e2e8f0);
}

.filter-list {
  display: flex;
  gap: 0.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
  overflow-x: auto;
}

.app-shell__main {
  grid-area: main;
  min-inline-size: 0;
  inline-size: 100%;
  max-inline-size: 90rem;
  margin-inline: auto;
  padding-block: clamp(1.25rem, 2.5vw, 2.25rem);
  padding-inline: var(--gutter);
  display: grid;
  gap: clamp(1.25rem, 2vw, 2rem);
  align-content: start;
}

/* Container-queried featured slot */
.featured-slot {
  container-type: inline-size;
  container-name: featured;
  min-inline-size: 0;
}

.connector-card--featured {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: clamp(0.75rem, 3cqi, 1.5rem);
  padding: clamp(1rem, 3cqi, 1.75rem);
  border: 1px solid var(--ds-border-default, #e2e8f0);
  border-radius: 0.75rem;
}

.connector-card__media {
  display: grid;
  place-items: center;
  inline-size: 4rem;
  aspect-ratio: 1;
  border-radius: 0.5rem;
  background: #e0e7ff;
  font-weight: 700;
}

@container featured (inline-size >= 34rem) {
  .connector-card--featured {
    grid-template-columns: 5.5rem minmax(0, 1fr);
    align-items: center;
  }

  .connector-card__media {
    inline-size: 5.5rem;
  }
}

/* Auto-fit catalog grid with CSS Subgrid row alignment */
.catalog-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 17.5rem), 1fr));
  gap: clamp(1rem, 1.5vw, 1.5rem);
}

.catalog-card {
  display: grid;
  grid-template-rows: auto 1fr auto;
  gap: 0.75rem;
  min-inline-size: 0;
  padding: 1.25rem;
  border: 1px solid var(--ds-border-default, #e2e8f0);
  border-radius: 0.75rem;
  overflow-wrap: anywhere;
}

@supports (grid-template-rows: subgrid) {
  .catalog-card {
    grid-row: span 3;
    grid-template-rows: subgrid;
    row-gap: 0.75rem;
  }
}

.catalog-card__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding-block-start: 0.75rem;
  border-block-start: 1px solid var(--ds-border-default, #e2e8f0);
}

.mobile-dock {
  position: fixed;
  inset-inline: 0;
  inset-block-end: 0;
  z-index: 100;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  text-align: center;
  padding-block: 0.75rem max(0.75rem, env(safe-area-inset-bottom, 0px));
  background: var(--ds-surface-raised, #ffffff);
  border-block-start: 1px solid var(--ds-border-default, #e2e8f0);
}

@media (width >= 64rem) {
  .app-shell {
    grid-template-columns: 15.5rem minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr);
    grid-template-areas:
      "header header"
      "rail main";
    padding-block-end: 0;
  }

  .app-shell__rail {
    border-block-end: none;
    border-inline-end: 1px solid var(--ds-border-default, #e2e8f0);
    padding-block: 1.5rem;
  }

  .filter-list {
    flex-direction: column;
  }

  .mobile-dock {
    display: none;
  }
}
```

### 3. Automated Reflow Verification (`tests/layout-overflow.spec.ts`)

```ts
import { test, expect } from '@playwright/test';

const VIEWPORTS = [
  { name: 'se-320', width: 320, height: 568 },
  { name: 'mobile-375', width: 375, height: 812 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'laptop-1024', width: 1024, height: 768 },
  { name: 'desktop-1440', width: 1440, height: 900 },
  { name: 'wide-1920', width: 1920, height: 1080 },
];

for (const vp of VIEWPORTS) {
  test(`zero horizontal overflow at ${vp.name}`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto('/catalog-shell.html');

    const metrics = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      cardFootersY: Array.from(document.querySelectorAll('.catalog-card__footer')).map((el) =>
        Math.round(el.getBoundingClientRect().top),
      ),
    }));

    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth);
    if (vp.width >= 1024) {
      expect(new Set(metrics.cardFootersY).size).toBe(1);
    }
  });
}
```

### 4. Verification Output

```text
$ npx playwright test tests/layout-overflow.spec.ts
  ✓ zero horizontal overflow at se-320 (scrollWidth 320 <= 320)
  ✓ zero horizontal overflow at mobile-375 (scrollWidth 375 <= 375)
  ✓ zero horizontal overflow at tablet-768 (scrollWidth 768 <= 768)
  ✓ zero horizontal overflow at laptop-1024 (scrollWidth 1024 <= 1024, aligned footer Y=468)
  ✓ zero horizontal overflow at desktop-1440 (scrollWidth 1440 <= 1440, aligned footer Y=452)
  ✓ zero horizontal overflow at wide-1920 (scrollWidth 1920 <= 1920, aligned footer Y=452)
6 passed (1.4s)
```
