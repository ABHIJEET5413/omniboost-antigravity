# Four-State Async UI & Zero-CLS Skeleton Reference

Architectural decision guide for loading geometry parity, empty-state classification, scoped error recovery, optimistic rollbacks, and assistive live regions.

## 1. Complete Async State Matrix

| State | Visual Representation | Interactive Controls | Accessibility Semantics |
| --- | --- | --- | --- |
| Initial Loading (`> 150 ms`) | Geometry-matched skeleton rows (`aria-hidden="true"`) | Disable dependent sort/bulk triggers | Container `aria-busy="true"`; persistent polite region announces `"Loading invoices..."` |
| Background Refetch (has stale data) | Keep existing items visible; show `2px` top progress bar | Keep items readable; debounce redundant refetch | `aria-busy="true"` without unmounting focused rows |
| Empty — First-Time Zero | Compact illustration (`aria-hidden="true"`), value headline, 1-line guide | 1 primary creation CTA (`"Create invoice"`) | Polite announcement `"No invoices yet"` |
| Empty — Filtered Zero | Restate active query/filter count | 1 primary `"Reset filters"` button + optional query edit | Polite announcement `"0 invoices match your filters"` |
| Error — Scoped Failure | Inline tinted alert panel inside widget bounds | `"Retry"` button with cooldown + error correlation ID | `role="alert"` / `aria-live="assertive"` announcing failure |
| Optimistic Pending | Subtle opacity `0.75` or inline sync badge on mutated row only | Prevent conflicting mutation on same row | Polite status `"Archiving INV-1042..."` |
| Optimistic Rollback | Restore exact pre-mutation row order and values | Actionable `"Retry archive"` button inside error banner | Assertive announcement `"Could not archive INV-1042; restored to list."` |

## 2. Zero-CLS Skeleton Geometry Rules

To hold Cumulative Layout Shift at `0.00`:

1. **Lock Row Height Explicitly**: If a populated list row has `padding-block: 14px`, a `20px` title line (`line-height: 1.25`), `4px` gap, and `16px` subtitle (`line-height: 1.333`), total content height is `68px`. Give each skeleton row identical `padding-block: 14px`, a `20px` bone, `4px` gap, and `16px` bone.
2. **Use Fixed `aspect-ratio` for Media**: Every thumbnail, chart card, or avatar placeholder declares `aspect-ratio: 16 / 9` or `width: 40px; height: 40px; border-radius: 9999px; flex-shrink: 0`.
3. **Preserve Container Chrome**: Render static table `<thead>`, toolbar height (`min-height: 48px`), and pagination bar frame immediately so only the dynamic rows transition from skeleton to content.
4. **Match Realistic Line Width Variance**: Vary skeleton bar widths (`62%`, `48%`, `74%`) across rows so loading layouts approximate organic text density rather than rigid identical bricks.

### GPU-Safe Shimmer Keyframes (With Reduced-Motion Fallback)

```css
.skeleton-bone {
  position: relative;
  overflow: hidden;
  border-radius: 0.375rem;
  background-color: var(--skeleton-base, oklch(0.91 0.004 260));
}

.skeleton-bone::after {
  content: '';
  position: absolute;
  inset: 0;
  transform: translateX(-100%);
  background: linear-gradient(
    90deg,
    transparent 0%,
    var(--skeleton-highlight, oklch(0.97 0.002 260 / 0.75)) 50%,
    transparent 100%
  );
  animation: skeleton-sweep 1.4s ease-in-out infinite;
}

@keyframes skeleton-sweep {
  100% {
    transform: translateX(100%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .skeleton-bone::after {
    animation: none;
    display: none;
  }
}
```

## 3. Anti-Flash Latency Timing Budget

| Network Response Time | Optimal UI Transition | Rationale |
| --- | --- | --- |
| `0 – 150 ms` | Render nothing new -> paint real data directly | Avoids jarring single-frame skeleton flicker on warm cache hits |
| `150 – 1,500 ms` | Display geometry-matched skeleton (hold `>= 250 ms` once shown) | Feels instantaneous and cohesive without strobe jitter |
| `1,500 – 8,000 ms` | Keep skeleton + surface polite status `"Still loading..."` after `3,000 ms` | Reassures user the request is alive |
| `> 8,000 ms` / Timeout | Abort via `AbortController`, transition cleanly to Error state with `"Retry"` | Never trap users in an infinite shimmer loop |

## 4. Optimistic Mutation Rollback Checklist

1. **Cancel Overlapping Reads**: Abort any in-flight list refetch (`AbortController`) before applying an optimistic patch so a stale response cannot overwrite the optimistic state.
2. **Capture Deep Snapshot**: Store previous array (`const snapshot = items`) and per-row pending IDs (`Set<string>`) before mutating UI state.
3. **Scope Pending Lock Per Item**: Disable duplicate clicks on item `id` only—never freeze unrelated rows in the list.
4. **Restore Exact Position on Error**: On rejection, restore `snapshot` (preserving original scroll offset and sort index), surface the server reason in the persistent `aria-live="assertive"` banner, and expose a direct Retry action.
