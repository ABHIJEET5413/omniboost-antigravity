# Core Web Vitals Optimization & Attribution Reference

## 1. Metric Thresholds & Sub-Part Decomposition

| Vital | Good (p75) | Needs Improvement | Poor | Sub-Parts to Measure |
| --- | --- | --- | --- | --- |
| **LCP** | `<= 2.5s` | `2.5s – 4.0s` | `> 4.0s` | TTFB (~40%), Resource Load Delay (<10%), Resource Load Duration (~40%), Element Render Delay (<10%) |
| **INP** | `<= 200ms` | `200ms – 500ms` | `> 500ms` | Input Delay (queued main thread), Processing Duration (event callbacks), Presentation Delay (layout + paint) |
| **CLS** | `<= 0.10` | `0.10 – 0.25` | `> 0.25` | `impact_fraction * distance_fraction` summed across 1s gap / 5s max session windows |
| **TTFB** | `<= 800ms` | `800ms – 1800ms` | `> 1800ms` | Redirects, DNS, TLS, CDN cache hit ratio, origin SSR compute |

## 2. Resource Priority & Preload Decision Matrix

| Asset Type | Above the Fold? | Recommended HTML Attributes | Priority Impact |
| --- | --- | --- | --- |
| Primary LCP `<img>` | Yes | `fetchpriority="high" loading="eager" decoding="async" width="..." height="..."` | Boosts Chromium priority from Low/Medium to VeryHigh immediately |
| Secondary carousel/card images | No | `loading="lazy" decoding="async" fetchpriority="low"` | Prevents contention with LCP hero bytes |
| Primary display WOFF2 font | Yes | `<link rel="preload" as="font" type="font/woff2" href="..." crossorigin>` | Eliminates 1-RTT CSSOM font discovery delay (must include `crossorigin`) |
| Third-party chat/analytics | No | `<script defer>` or load on `requestIdleCallback` / first interaction | Keeps pre-LCP main thread clear of long tasks |
| Critical API JSON for SSR | N/A | Embed in SSR payload; avoid client-side waterfall fetches | Cuts Element Render Delay to `< 100ms` |

## 3. Main-Thread Yielding & INP Mitigation Patterns

| Bottleneck Cause | Diagnostic Signal (LoAF / Trace) | Engineering Fix |
| --- | --- | --- |
| Long synchronous event loop (`> 50ms`) | Single script frame blocking `pointerup` -> paint | Yield after updating urgent visual state with `await yieldToMain()` (`scheduler.yield()` fallback to `setTimeout(r, 0)`) |
| Massive React/DOM re-render on keystroke | `Processing Duration > 120ms` during `input` event | Separate urgent controlled value from `startTransition(() => setFiltered(items))` + memoize rows |
| Large unvirtualized table (`> 500` rows) | `Presentation Delay > 80ms` (`Recalculate Style` + `Layout`) | Virtualize viewport with `@tanstack/react-virtual` (overscan `5–8` rows) |
| Forced synchronous layout (thrashing) | Purple "Forced reflow" warning in DevTools flamechart | Read all geometric props first, then mutate classes/styles inside `requestAnimationFrame` |
| Heavy JSON parsing / crypto / CSV export | Script evaluation `> 150ms` on main thread | Move CPU-bound transforms into a dedicated `new Worker(new URL(...), { type: 'module' })` |

### Safe Main-Thread Yield Helper

```ts
export function yieldToMain(): Promise<void> {
  if ('scheduler' in globalThis && typeof (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler?.yield === 'function') {
    return (globalThis as { scheduler: { yield: () => Promise<void> } }).scheduler.yield();
  }
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}
```

## 4. Font Metric Override Calibration (Zero-CLS Swaps)

Compute fallback metric descriptors from the target font's OpenType `hhea`/`OS/2` tables (e.g., via `@capsizecss/metrics` or `next/font`):

```css
@font-face {
  font-family: "Inter-Fallback";
  src: local("Arial");
  ascent-override: 90.2%;
  descent-override: 22.48%;
  line-gap-override: 0%;
  size-adjust: 107.4%;
}

body {
  font-family: "Inter", "Inter-Fallback", system-ui, sans-serif;
}
```

## 5. Lighthouse CI Assertion Baseline (`lighthouserc.json`)

```json
{
  "ci": {
    "collect": {
      "numberOfRuns": 3,
      "settings": { "preset": "mobile", "throttlingMethod": "simulate" }
    },
    "assert": {
      "assertions": {
        "largest-contentful-paint": ["error", { "maxNumericValue": 2500 }],
        "interaction-to-next-paint": ["error", { "maxNumericValue": 200 }],
        "cumulative-layout-shift": ["error", { "maxNumericValue": 0.1 }],
        "total-blocking-time": ["error", { "maxNumericValue": 200 }],
        "dom-size": ["warn", { "maxNumericValue": 1400 }],
        "uses-responsive-images": "error",
        "unsized-images": "error"
      }
    }
  }
}
```

## 6. Real-User Telemetry Attribution Checklist

- Install `web-vitals` (`onLCP`, `onINP`, `onCLS`, `onTTFB`) using the `/attribution` entrypoint so every beacon logs `largestShiftTarget`, `interactionTarget`, `loadState`, and `lcpResourceEntry`.
- Dispatch RUM beacons on `visibilitychange` (`hidden`) via `navigator.sendBeacon()` to prevent dropped last-page INP records.
- Segment p75 dashboards by `effectiveType` (`4g`, `3g`), device memory (`<= 4GB` vs `> 4GB`), and route template—never average mobile and desktop traffic together.
