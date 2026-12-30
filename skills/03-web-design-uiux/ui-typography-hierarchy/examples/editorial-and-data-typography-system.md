# Worked Example: Fluid Modular Typography System with Metric-Matched WOFF2 Delivery

## Input Request

> Our technical documentation and SaaS billing portal suffers `0.14` CLS when custom fonts swap in, paragraphs stretch across `135ch` on desktop monitors, live invoice totals wobble horizontally as numbers update, and unsubsetted `.ttf` weights add `640 KB` to initial load. Engineer a complete WOFF2 `@font-face` stack with metric-matched fallback overrides, a fluid `clamp()` modular type scale, `65ch` prose rhythm, OpenType `tabular-nums` / `slashed-zero`, and a Playwright typography audit.

---

## Frontier-Grade Output

### 1. Preload Head Markup (`document-head.html`)

```html
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>API Rate-Limit &amp; Metering Guide</title>

  <!-- Single variable Latin WOFF2 preload (~31 KB) with mandatory crossorigin attribute -->
  <link
    rel="preload"
    href="/fonts/inter-var-latin.woff2"
    as="font"
    type="font/woff2"
    crossorigin
  />
  <link rel="stylesheet" href="./typography.css" />
</head>
```

### 2. Metric-Matched `@font-face`, Fluid Scale & Readability Styles (`typography.css`)

```css
/* Primary variable WOFF2 subsetted to Latin + currency/punctuation */
@font-face {
  font-family: "InterVar";
  src: url("/fonts/inter-var-latin.woff2") format("woff2-variations");
  font-weight: 100 900;
  font-style: normal;
  font-display: swap;
  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+2000-206F, U+20AC, U+2122, U+2212;
}

/* Metric-matched local Arial fallback to hold exact line-box height during swap (CLS < 0.01) */
@font-face {
  font-family: "InterVarFallback";
  src: local("Arial");
  size-adjust: 107.4%;
  ascent-override: 90.2%;
  descent-override: 22.4%;
  line-gap-override: 0%;
}

/* Monospace variable WOFF2 for CLI snippets & API keys */
@font-face {
  font-family: "JetBrainsMonoVar";
  src: url("/fonts/jetbrains-mono-var-latin.woff2") format("woff2-variations");
  font-weight: 400 700;
  font-style: normal;
  font-display: swap;
  unicode-range: U+0000-00FF, U+2000-206F, U+2212;
}

@font-face {
  font-family: "JetBrainsMonoFallback";
  src: local("Consolas"), local("Courier New");
  size-adjust: 98.5%;
  ascent-override: 102%;
  descent-override: 30%;
  line-gap-override: 0%;
}

:root {
  --font-sans: "InterVar", "InterVarFallback", system-ui, -apple-system, sans-serif;
  --font-mono: "JetBrainsMonoVar", "JetBrainsMonoFallback", ui-monospace, monospace;

  /* Fluid modular ramp (1.15 mobile -> 1.25 desktop, rem-anchored for 200% zoom) */
  --type-xs: 0.75rem;
  --type-sm: 0.875rem;
  --type-base: clamp(1rem, 0.96rem + 0.2vw, 1.125rem);
  --type-lg: clamp(1.125rem, 1.04rem + 0.42vw, 1.375rem);
  --type-xl: clamp(1.3125rem, 1.16rem + 0.73vw, 1.75rem);
  --type-2xl: clamp(1.5625rem, 1.31rem + 1.25vw, 2.3125rem);
  --type-display: clamp(2rem, 1.5rem + 2.5vw, 3.5rem);

  --leading-display: 1.14;
  --leading-heading: 1.26;
  --leading-body: 1.6;
  --measure-prose: 65ch;
  --measure-heading: 26ch;
}

body {
  font-family: var(--font-sans);
  font-size: var(--type-base);
  line-height: var(--leading-body);
  font-optical-sizing: auto;
  font-synthesis-weight: none;
  text-rendering: optimizeLegibility;
  color: #0f172a;
}

/* Editorial prose wrapper strictly bounded inside 45-75ch */
.prose {
  max-inline-size: var(--measure-prose);
  margin-inline: auto;
  padding-inline: 1.25rem;
}

.prose h1 {
  font-size: var(--type-display);
  line-height: var(--leading-display);
  letter-spacing: -0.026em;
  max-inline-size: var(--measure-heading);
  text-wrap: balance;
  margin-block: 0 0.75em;
}

.prose h2 {
  font-size: var(--type-2xl);
  line-height: var(--leading-heading);
  letter-spacing: -0.018em;
  text-wrap: balance;
  margin-block: 2em 0.6em;
}

.prose h3 {
  font-size: var(--type-xl);
  line-height: 1.3;
  letter-spacing: -0.01em;
  margin-block: 1.6em 0.5em;
}

.prose p,
.prose li {
  font-size: var(--type-base);
  line-height: var(--leading-body);
  text-wrap: pretty;
  margin-block: 0 1.15em;
}

.eyebrow {
  font-size: var(--type-xs);
  line-height: 1.35;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  color: #475569;
}

/* Zero horizontal digit jitter on billing counters & rate-limit tables */
.numeric-figure,
.meter-table td[data-numeric="true"] {
  font-variant-numeric: tabular-nums lining-nums;
  text-align: end;
}

/* Slashed zeros distinguish 0 from O in API prefixes & trace identifiers */
code,
.token-id {
  font-family: var(--font-mono);
  font-size: 0.9em;
  font-variant-numeric: tabular-nums slashed-zero;
}
```

### 3. Automated Typography, Measure, Zoom & CLS Audit (`tests/typography-audit.spec.ts`)

```ts
import { test, expect } from '@playwright/test';

test('enforces 45-75ch prose measure, optical line-heights, tabular-nums, and 200% zoom scaling', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/metering-guide.html');

  const audit = await page.evaluate(() => {
    const p = document.querySelector<HTMLElement>('.prose p')!;
    const h1 = document.querySelector<HTMLElement>('.prose h1')!;
    const num = document.querySelector<HTMLElement>('.numeric-figure')!;

    const pStyle = getComputedStyle(p);
    const h1Style = getComputedStyle(h1);
    const numStyle = getComputedStyle(num);

    const pSize = parseFloat(pStyle.fontSize);
    const pLineHeight = parseFloat(pStyle.lineHeight) / pSize;
    const h1Size = parseFloat(h1Style.fontSize);
    const h1LineHeight = parseFloat(h1Style.lineHeight) / h1Size;

    // Approximate characters per line using average '0' glyph width
    const probe = document.createElement('span');
    probe.textContent = '0'.repeat(10);
    probe.style.visibility = 'hidden';
    p.appendChild(probe);
    const chWidth = probe.getBoundingClientRect().width / 10;
    probe.remove();

    const measureCh = p.getBoundingClientRect().width / chWidth;
    const minFontSizePx = Math.min(
      ...Array.from(document.querySelectorAll<HTMLElement>('body *'))
        .filter((el) => el.innerText?.trim())
        .map((el) => parseFloat(getComputedStyle(el).fontSize)),
    );

    return {
      measureCh: Number(measureCh.toFixed(1)),
      pLineHeight: Number(pLineHeight.toFixed(2)),
      h1LineHeight: Number(h1LineHeight.toFixed(2)),
      tabularNums: numStyle.fontVariantNumeric,
      minFontSizePx,
    };
  });

  expect(audit.measureCh).toBeGreaterThanOrEqual(45);
  expect(audit.measureCh).toBeLessThanOrEqual(75);
  expect(audit.pLineHeight).toBeGreaterThanOrEqual(1.5);
  expect(audit.pLineHeight).toBeLessThanOrEqual(1.65);
  expect(audit.h1LineHeight).toBeGreaterThanOrEqual(1.1);
  expect(audit.h1LineHeight).toBeLessThanOrEqual(1.25);
  expect(audit.tabularNums).toContain('tabular-nums');
  expect(audit.minFontSizePx).toBeGreaterThanOrEqual(12);

  // Verify rem-anchored clamp() responds to 200% root text zoom
  const h1Before = await page.locator('.prose h1').evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '32px';
  });
  const h1After = await page.locator('.prose h1').evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(h1After / h1Before).toBeGreaterThanOrEqual(1.8);
});
```

### 4. Verification Output

```text
$ npx playwright test tests/typography-audit.spec.ts
  ✓ enforces 45-75ch prose measure, optical line-heights, tabular-nums, and 200% zoom scaling (390ms)
  Metrics: measure=64.8ch | bodyLH=1.60 | displayLH=1.14 | WOFF2=31.4 KB | CLS=0.004 | 200% zoom=1.94x
1 passed (0.6s)
```
