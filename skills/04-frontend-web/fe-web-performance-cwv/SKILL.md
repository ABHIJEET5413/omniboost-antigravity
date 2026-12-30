---
name: fe-web-performance-cwv
category: 04-frontend-web
tags: [core-web-vitals, lcp, inp, cls, lighthouse-ci]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Engineers measurable Core Web Vitals remediation for LCP, INP, and CLS using
  priority hints, main-thread yielding, layout stability reservations, and
  automated Lighthouse CI performance budgets. Use when diagnosing or improving
  Largest Contentful Paint (LCP), Interaction to Next Paint (INP), Cumulative
  Layout Shift (CLS), hero media fetchpriority preloads, main-thread long-task
  yielding, DOM list virtualization, font metric overrides, or Lighthouse CI
  thresholds. Do not use when tuning Vite or Rollup chunk splitting and
  tree-shaking configs (use fe-bundler-vite-tuning), configuring Workbox
  Service Worker offline caches (use fe-pwa-offline-storage), refactoring React
  component boundaries (use fe-react-architecture), configuring Next.js App
  Router RSC caching directives (use fe-nextjs-app-router), or rendering
  high-density Canvas2D/WebGL charts (use fe-data-viz-canvas).
---

# Frontend Web Performance & Core Web Vitals

Optimize real-user and lab Core Web Vitals (`LCP <= 2.5s`, `INP <= 200ms`, `CLS <= 0.10`) through telemetry-driven bottleneck attribution rather than speculative micro-tweaks.

## Pre-Flight Inspection Gate

Collect empirical baseline telemetry before touching templates, CSS, or event handlers:

1. **Separate Field vs. Lab Signals**: Inspect CrUX p75 metrics (or RUM `web-vitals` attribution logs) alongside a throttled 4x CPU / Slow 4G Lighthouse trace. Record exact p75 and lab values for TTFB, LCP (broken into TTFB, resource load delay, resource load duration, render delay), INP (input delay, processing duration, presentation delay), and CLS cluster shifts.
2. **Locate the Exact LCP Candidate**: Query `PerformanceObserver({ type: 'largest-contentful-paint', buffered: true })` or DevTools Performance Insights to identify the exact DOM element, its initiator chain, and whether it is hidden behind client-side hydration or CSS `background-image`.
3. **Profile Main-Thread Long Tasks (> 50ms)**: Inspect LoAF (`long-animation-frame`) entries during click, keydown, and pointerup interactions to isolate blocking scripts, forced synchronous layouts, or oversized DOM reconciliations.
4. **Capture Layout Shift Sources**: Read `layout-shift` entries (`hadRecentInput === false`) to pinpoint un-dimensioned media, late-injected banners, or uncompensated web-font swaps.

## Deterministic Execution Protocol

Remediate the dominant metric bottleneck in strict phase order, consulting [cwv-optimization-matrix.md](references/cwv-optimization-matrix.md) for exact API thresholds:

1. **Collapse the LCP Critical Path**:
   - Render the LCP element in initial SSR HTML; never gate hero images or headline text behind client-only `useEffect` fetches.
   - Annotate the single hero `<img>` with `fetchpriority="high"`, `loading="eager"`, `decoding="async"`, explicit `width`/`height`, and responsive `srcset`/`sizes` serving AVIF/WebP.
   - Add `<link rel="preload" as="image" imagesrcset="..." imagesizes="..." fetchpriority="high">` only when the LCP image URL is discovered late (e.g., CSS or JS-driven hero).
   - Inline critical above-the-fold CSS (`<= 14 KB` compressed) and defer non-critical third-party scripts with `defer` or `async`.
2. **Eliminate INP Main-Thread Stalls**:
   - Break work exceeding `50ms` inside event handlers by yielding via `scheduler.yield()` (falling back to `setTimeout(fn, 0)` when unavailable) so the browser paints immediate visual feedback first.
   - Wrap non-urgent state updates (filter re-sorts, analytics, heavy tab re-renders) in React `startTransition` or framework equivalents while keeping controlled input updates synchronous.
   - Virtualize any list or table exceeding `100` rendered rows (e.g., `@tanstack/react-virtual`) and apply `content-visibility: auto; contain-intrinsic-size: auto 480px;` to off-screen sections.
   - Batch DOM reads before DOM writes to eliminate forced reflows (`offsetHeight`, `getBoundingClientRect` interleaved with style mutations).
3. **Lock Visual Stability (CLS)**:
   - Declare explicit `width` and `height` attributes (or CSS `aspect-ratio`) on every `<img>`, `<video>`, `<iframe>`, and ad/embed container.
   - Reserve deterministic skeleton geometry matching final content heights for async slots; never push down existing above-the-fold content after load.
   - Pair `font-display: swap` (or `optional` for body text) with calibrated fallback `@font-face` metric overrides (`ascent-override`, `descent-override`, `line-gap-override`, `size-adjust`) to suppress FOUT reflow.
   - Animate only compositor-promoted properties (`transform`, `opacity`) instead of `top`, `left`, `height`, or `margin`.
4. **Enforce CI Regression Budgets**:
   - Commit a `lighthouserc.json` asserting p75/median score floors and numeric millisecond budgets so pull requests fail before regressions reach production.
   - Re-run throttled Lighthouse (`--throttling-method=simulate`) and `web-vitals` RUM smoke checks; verify before/after deltas numerically.

## Quantitative & Structural Guardrails

- **LCP Target**: `<= 2,500ms` (p75 mobile), TTFB `<= 800ms`, LCP resource load delay `< 200ms`, hero image transfer `<= 150 KB` compressed.
- **INP Target**: `<= 200ms` (p75 mobile), zero event handler tasks exceeding `50ms` without yielding, presentation delay `< 40ms`.
- **CLS Target**: `<= 0.10` (aim `<= 0.05`), 100% of above-the-fold media and async ad slots with reserved `aspect-ratio` or intrinsic dimensions.
- **DOM Budget**: Total DOM nodes `< 1,400`, maximum tree depth `< 32`, maximum children per parent `< 60` (virtualize beyond 100 items).
- **Preload Discipline**: Maximum `2` `<link rel="preload">` hints per document (1 hero LCP asset + 1 primary WOFF2 font); over-preloading starves bandwidth.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Placing `loading="lazy"` on the above-the-fold LCP hero image or logo.
- **Strictly Forbidden**: Attaching `fetchpriority="high"` to more than one above-the-fold image, defeating browser priority scheduling.
- **Strictly Forbidden**: Triggering layout thrashing by reading `offsetTop`/`getBoundingClientRect()` inside a tight mutation loop.
- **Strictly Forbidden**: Shipping un-throttled desktop Lighthouse 100 scores as proof of mobile Core Web Vitals compliance.
- **Strictly Forbidden**: Blocking `click` or `input` handlers with synchronous `JSON.parse` / `Array.prototype.sort` loops exceeding `50ms` without yielding or offloading to a Web Worker.

## Progressive References & Worked Example

- Metric thresholds, sub-part attribution & Lighthouse CI config matrix: [references/cwv-optimization-matrix.md](references/cwv-optimization-matrix.md)
- Full PDP remediation walkthrough (LCP/INP/CLS + Lighthouse CI assertions): [examples/ecommerce-pdp-cwv-remediation.md](examples/ecommerce-pdp-cwv-remediation.md)
