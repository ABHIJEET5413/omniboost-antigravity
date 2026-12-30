# Fluid Grid, Container Query & Viewport Safety Reference Matrix

## 1. CSS Grid vs. Flexbox vs. Subgrid Decision Matrix

| Layout Requirement | Primary Primitive | Exact CSS Pattern | Why Alternatives Fail |
| --- | --- | --- | --- |
| Macro App Shell (Header + Rail + Main) | CSS Grid (`grid-template-areas`) | `grid-template-columns: minmax(0, 16rem) minmax(0, 1fr)` | Nested Flexboxes fight vertical height inheritance and sticky scrolling |
| Equal-Height Multi-Column Cards | CSS Grid + Subgrid | Parent `auto-fit`; Child `grid-template-rows: subgrid; grid-row: span 3` | Flexbox cannot align sibling card headings/footers across separate columns |
| Intrinsic Tag List / Action Toolbar | Flexbox (`flex-wrap: wrap`) | `display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center` | Grid forces rigid track widths and clips variable-length pill labels |
| 12-Column Editorial Asymmetry (8/4 Split) | CSS Grid | `grid-template-columns: repeat(12, minmax(0, 1fr))` | Percentage flex widths drift on fractional subpixels and complicate gutters |
| Context-Agnostic Card Orientation Flip | CSS Container Queries | `container-type: inline-size` + `@container (inline-size >= 26rem)` | `@media` viewport queries misfire when the card mounts inside narrow sidebars |

---

## 2. Container Query Architecture & Gotchas

### Declaring Containment Safely
```css
/* Wrapper defines the containment boundary — never the grid/flex item directly if intrinsic sizing is needed */
.widget-slot {
  container-type: inline-size;
  container-name: widget;
  min-inline-size: 0;
}

@container widget (inline-size >= 28rem) {
  .product-card {
    grid-template-columns: 11rem minmax(0, 1fr);
    align-items: start;
  }
}
```

### Container Query Units Reference
| Unit | Meaning | Safe Application |
| --- | --- | --- |
| `1cqi` | 1% of query container's inline size (RTL-aware) | Fluid internal card padding `clamp(0.75rem, 3cqi, 1.5rem)` |
| `1cqb` | 1% of query container's block size (requires `size` containment) | Rare; avoid `container-type: size` unless height is explicitly bounded |
| `1cqmin` | Smaller of `1cqi` or `1cqb` | Aspect-ratio constrained visual frames |

**Critical Pitfall**: Never apply `container-type: size` to a flowing text container — full size containment collapses block height to `0px` unless an explicit `block-size` or `aspect-ratio` is supplied. Always default to `container-type: inline-size`.

---

## 3. Breakpoint & Fluid `clamp()` Calculation Reference

### Standard Mobile-First Breakpoint Ladder
| Tier | Media Query (Range Syntax) | Pixel Equivalent | Typical Grid Columns | Outer Inline Gutter |
| --- | --- | --- | --- | --- |
| Base (Phone) | Unprefixed | `320px–639px` | `4` (or `1` stacked) | `1rem` (`16px`) |
| `sm` (Large Phone) | `@media (width >= 40rem)` | `>= 640px` | `6` / `2` cards | `1.25rem` (`20px`) |
| `md` (Tablet) | `@media (width >= 48rem)` | `>= 768px` | `8` / `2–3` cards | `1.5rem` (`24px`) |
| `lg` (Laptop) | `@media (width >= 64rem)` | `>= 1024px` | `12` + sidebar | `2rem` (`32px`) |
| `xl` (Desktop) | `@media (width >= 80rem)` | `>= 1280px` | `12` (`max-inline-size: 90rem`) | `2.5rem` (`40px`) |

### Linear `clamp()` Gutter Formula
To interpolate smoothly from `y1` at viewport `x1` to `y2` at viewport `x2`:
- `slope = (y2 - y1) / (x2 - x1)`
- `intercept = y1 - slope * x1`
- `clamp(y1, intercept + (slope * 100)vw, y2)`
- Example (`16px` at `320px` -> `40px` at `1280px`): `slope = 24 / 960 = 0.025`, `intercept = 16 - 8 = 8px (0.5rem)` -> `clamp(1rem, 0.5rem + 2.5vw, 2.5rem)`.

---

## 4. Viewport Units & Safe-Area Inset Safeguards

| Scenario | Broken Pattern | Resilient Pattern |
| --- | --- | --- |
| Full-height mobile drawer | `height: 100vh;` | `block-size: 100vh; block-size: 100dvh;` |
| Above-the-fold hero banner (prevent jump on scroll) | `min-height: 100vh;` | `min-block-size: 100vh; min-block-size: 100svh;` |
| Sticky iOS bottom action bar | `padding-bottom: 16px;` | `padding-block-end: max(1rem, env(safe-area-inset-bottom));` |
| Landscape iPhone side margins | `padding-inline: 16px;` | `padding-inline: max(1rem, env(safe-area-inset-left)) max(1rem, env(safe-area-inset-right));` |
| Root overflow prevention without killing `sticky` | `html, body { overflow-x: hidden; }` | Fix tracks via `minmax(0, 1fr)` + `min-inline-size: 0`; use `overflow-x: clip` only on decorative bleeds |

---

## 5. Reflow Verification Viewport Matrix (WCAG 1.4.10 Ready)

Test every layout change across all 6 mandatory widths and assert `scrollWidth <= innerWidth`:
1. `320 x 568` (WCAG 1.4.10 Reflow floor / iPhone SE portrait)
2. `375 x 812` (Modern compact mobile portrait with notch insets)
3. `768 x 1024` (Tablet portrait — check sidebar collapse & card reflow)
4. `1024 x 768` (Small laptop / tablet landscape — verify 12-col rail transition)
5. `1440 x 900` (Standard desktop — verify max-width centering)
6. `1920 x 1080` (Wide desktop — confirm content does not stretch into unreadable full-width lines)
