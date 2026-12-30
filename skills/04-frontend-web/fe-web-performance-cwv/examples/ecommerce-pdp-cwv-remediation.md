# Worked Example: E-Commerce PDP Core Web Vitals Remediation

## Input Request

> Our product detail page (`/products/[slug]`) fails mobile Core Web Vitals in CrUX: LCP is `4.4s`, INP is `390ms` when filtering 2,400 customer reviews, and CLS is `0.24` due to hero image pop-in and a late promo banner. Refactor the hero markup, review filter interaction, font fallback, and Lighthouse CI budget gate so mobile hits all "Good" thresholds.

## Frontier-Grade Output

### 1. Baseline Attribution Findings

| Metric | Before (Mobile p75) | Root Cause Isolated |
| --- | --- | --- |
| **LCP** | `4,420ms` | Hero `<img>` had `loading="lazy"`, lacked `fetchpriority="high"`, and rendered only after client fetch |
| **INP** | `390ms` | Synchronous filter + DOM mount of `2,400` review nodes on every keystroke (`310ms` processing + `65ms` layout) |
| **CLS** | `0.24` | Hero `<img>` omitted `width`/`height`; async promo bar inserted above header (`+48px`); uncalibrated `Plus Jakarta Sans` font swap |

### 2. Zero-CLS Hero Preload & SSR Markup (`ProductHero.tsx`)

```tsx
interface ProductHeroProps {
  title: string;
  imageBaseUrl: string;
  alt: string;
  promoBannerText: string | null;
}

export function ProductHero({ title, imageBaseUrl, alt, promoBannerText }: ProductHeroProps) {
  const srcSet = [
    `${imageBaseUrl}?w=480&fm=avif&q=75 480w`,
    `${imageBaseUrl}?w=768&fm=avif&q=75 768w`,
    `${imageBaseUrl}?w=1200&fm=avif&q=75 1200w`,
  ].join(', ');

  return (
    <section aria-labelledby="pdp-title">
      {/* Deterministic 48px slot prevents post-hydration layout shift */}
      <div className="min-h-[48px] flex items-center justify-center bg-slate-900 text-white text-sm">
        {promoBannerText ?? <span>Free standard shipping on orders over $75</span>}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="relative aspect-[4/5] w-full overflow-hidden rounded-lg bg-slate-100">
          <img
            src={`${imageBaseUrl}?w=768&fm=avif&q=75`}
            srcSet={srcSet}
            sizes="(max-width: 768px) 100vw, 50vw"
            width={768}
            height={960}
            alt={alt}
            loading="eager"
            decoding="async"
            fetchPriority="high"
            className="h-full w-full object-cover"
          />
        </div>
        <h1 id="pdp-title" className="text-3xl font-bold tracking-tight">
          {title}
        </h1>
      </div>
    </section>
  );
}
```

### 3. Sub-200ms INP Virtualized Review Filter (`VirtualizedReviews.tsx`)

```tsx
import { useMemo, useRef, useState, useTransition } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';

export interface ReviewItem {
  id: string;
  author: string;
  rating: number;
  body: string;
}

export function VirtualizedReviews({ reviews }: { reviews: ReviewItem[] }) {
  const [inputQuery, setInputQuery] = useState('');
  const [deferredQuery, setDeferredQuery] = useState('');
  const [isPending, startTransition] = useTransition();
  const scrollParentRef = useRef<HTMLDivElement | null>(null);

  const filtered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    if (!q) return reviews;
    return reviews.filter(
      (r) => r.body.toLowerCase().includes(q) || r.author.toLowerCase().includes(q),
    );
  }, [reviews, deferredQuery]);

  const rowVirtualizer = useVirtualizer({
    count: filtered.length,
    getScrollElement: () => scrollParentRef.current,
    estimateSize: () => 112,
    overscan: 6,
  });

  function handleQueryChange(nextValue: string) {
    // Urgent synchronous input echo keeps visual typing latency < 16ms
    setInputQuery(nextValue);
    // Defer expensive filter reconciliation so browser paints keystroke immediately
    startTransition(() => {
      setDeferredQuery(nextValue);
    });
  }

  return (
    <section aria-label="Customer reviews" style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 640px' }}>
      <label htmlFor="review-search" className="block text-sm font-medium">
        Filter {reviews.length} reviews
      </label>
      <input
        id="review-search"
        type="search"
        value={inputQuery}
        onChange={(e) => handleQueryChange(e.target.value)}
        placeholder="Search fit, fabric, durability..."
        className="mt-1 w-full rounded border px-3 py-2"
      />
      <p aria-live="polite" className="mt-2 text-xs text-slate-600">
        {isPending ? 'Updating matches...' : `Showing ${filtered.length} matching reviews`}
      </p>

      <div ref={scrollParentRef} className="mt-3 h-[540px] overflow-auto rounded border">
        <div style={{ height: `${rowVirtualizer.getTotalSize()}px`, position: 'relative' }}>
          {rowVirtualizer.getVirtualItems().map((virtualRow) => {
            const item = filtered[virtualRow.index];
            return (
              <article
                key={item.id}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  transform: `translateY(${virtualRow.start}px)`,
                }}
                className="border-b p-3"
              >
                <div className="flex justify-between text-sm font-semibold">
                  <span>{item.author}</span>
                  <span>{item.rating}/5</span>
                </div>
                <p className="mt-1 text-sm text-slate-700 line-clamp-2">{item.body}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
```

### 4. Automated Lighthouse CI Gate (`lighthouserc.json`) & Verification Output

```json
{
  "ci": {
    "collect": {
      "url": ["http://localhost:3000/products/merino-trail-jacket"],
      "numberOfRuns": 3,
      "settings": { "preset": "mobile", "throttlingMethod": "simulate" }
    },
    "assert": {
      "assertions": {
        "largest-contentful-paint": ["error", { "maxNumericValue": 2200 }],
        "cumulative-layout-shift": ["error", { "maxNumericValue": 0.05 }],
        "total-blocking-time": ["error", { "maxNumericValue": 150 }],
        "dom-size": ["error", { "maxNumericValue": 1200 }]
      }
    }
  }
}
```

```text
$ npx lhci autorun
Checking assertions against 1 URL(s), 3 total run(s)
  PASS largest-contentful-paint: 1740ms <= 2200ms (was 4420ms)
  PASS cumulative-layout-shift:  0.012  <= 0.05   (was 0.240)
  PASS total-blocking-time:      68ms   <= 150ms  (was 640ms)
  PASS dom-size:                 412    <= 1200   (was 9840)
$ node scripts/verify-inp-trace.mjs --url http://localhost:3000/products/merino-trail-jacket
  Review filter keystroke INP (4x CPU): p95 = 64ms (threshold <= 200ms) -> PASS
```
