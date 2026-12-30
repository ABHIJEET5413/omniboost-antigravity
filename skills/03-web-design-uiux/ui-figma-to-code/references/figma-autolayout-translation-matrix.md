# Figma Auto Layout to Intrinsic CSS Translation Matrix

Deterministic lookup tables for mapping Figma Dev Mode geometry, typography, variables, and constraints into resilient CSS without brittle fixed coordinates.

## 1. Auto Layout Property Mapping Table

| Figma Auto Layout Setting | Exact CSS Equivalent | Critical Production Caveat |
| --- | --- | --- |
| Direction: Horizontal | `display: flex; flex-direction: row;` | Add `min-width: 0` on children that wrap or truncate |
| Direction: Vertical | `display: flex; flex-direction: column;` | Prefer natural block flow if flex alignment is unused |
| Direction: Wrap | `display: flex; flex-wrap: wrap;` or `display: grid;` | Use CSS Grid `repeat(auto-fit, minmax(16rem, 1fr))` when cards must stay equal width on the last row |
| Gap: Fixed (`16px`) | `gap: var(--space-4);` | Never recreate `gap` with `:not(:last-child) { margin-right }` |
| Gap: Auto (`Space between`) | `justify-content: space-between; gap: var(--space-3);` | Always retain a minimum `gap` so items never touch on narrow screens |
| Resizing: `Hug contents` | `width: fit-content;` or `width: auto;` | Default block/flex sizing usually satisfies Hug without explicit rules |
| Resizing: `Fill container` (main axis) | `flex: 1 1 0%; min-width: 0;` | Using `flex: 1` alone without `min-width: 0` fails to shrink long unbroken text |
| Resizing: `Fill container` (cross axis) | `align-self: stretch;` (or `width: 100%`) | Check `box-sizing: border-box` to avoid padding overflow |
| Resizing: `Fixed (320px)` | `max-width: 20rem; width: 100%;` | Reserve hard `width: 320px` only for icons, avatars, or split-pane sidebars |
| Stroke: `Inside` (`1px`) | `border: 1px solid ...` with `box-sizing: border-box` | Figma `Outside` stroke maps to `outline` or `box-shadow: 0 0 0 1px` so layout size stays unchanged |
| Clip content: Checked | `overflow: hidden;` (or `overflow: clip;`) | Prefer `overflow: clip` when sticky descendants exist inside the container |

## 2. Typography & Box-Model Conversions

| Figma Property | Raw Dev Mode Output | Production CSS Normalization |
| --- | --- | --- |
| Font Size (`14px`) | `font-size: 14px;` | `font-size: 0.875rem;` (respects user root font-size preferences) |
| Line Height (`20px` at `14px`) | `line-height: 20px;` | `line-height: 1.4285;` (unitless ratio scales cleanly when font zooms) |
| Letter Spacing (`-2%`) | `letter-spacing: -0.28px;` | `letter-spacing: -0.02em;` (proportional to glyph size) |
| Paragraph Spacing (`12px`) | Not exported directly | `p + p { margin-top: 0.75rem; }` |
| Tabular Numbers | `font-variant-numeric: lining-nums tabular-nums;` | Mandatory on KPIs, invoice columns, timers, and price tables |
| Stroke-based Divider (`1px`) | `<div class="line" style="height:1px">` | `<hr>` or `border-block-end: 1px solid var(--border-subtle)` |

## 3. Dynamic Copy & Truncation Decision Matrix

| Content Archetype | Overflow Strategy | CSS Pattern |
| --- | --- | --- |
| User email / API slug / Order ID | Mid-word break without layout blowout | `overflow-wrap: anywhere; min-width: 0;` |
| Navigation breadcrumb / table cell title | Single-line ellipsis + tooltip/title | `white-space: nowrap; overflow: hidden; text-overflow: ellipsis;` |
| Card summary paragraph | 2-line clamp with full text accessible on detail view | `display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;` |
| Primary CTA button label | Allow 2-line wrap above `min-height: 44px` | `min-height: 2.75rem; padding: 0.625rem 1rem; text-align: center;` (never truncate buttons!) |
| Currency / numeric KPI | Never wrap mid-number; scale down via container query | `white-space: nowrap; font-variant-numeric: tabular-nums; font-size: clamp(1.25rem, 6cqi, 2rem);` |

## 4. Breakpoint Extrapolation Protocol (Desktop + Mobile Only Handoffs)

When Figma includes only `1440px` and `390px` artboards:
1. **Component-Level Adaptation First**: Wrap standalone cards, toolbars, and split headers in `container-type: inline-size;` and flip horizontal rows to stacked columns at `@container (max-width: 28rem)` rather than guessing viewport breakpoints.
2. **Page-Level Grid Extrapolation**:
   - `320px–639px`: 1 column, `16px` outer gutter, full-width primary CTAs.
   - `640px–1023px` (extrapolated tablet): 2-column grid for 3- or 4-card desktop rows; collapse persistent sidebars into slide-over drawers.
   - `1024px–1439px`: Preserve desktop column ratios with fluid `minmax(0, 1fr)` tracks and clamped outer padding `padding-inline: clamp(1rem, 4vw, 3rem)`.
   - `>= 1440px`: Cap reading/content container `max-width` (`75rem–90rem`) and center with `margin-inline: auto` so ultrawide monitors (`2560px`) do not stretch cards awkwardly.

## 5. Pre-Signoff Visual Parity Checklist

- [ ] Reference fonts loaded (`document.fonts.ready`) and fallback metrics adjusted (`size-adjust` / `ascent-override`) to avoid line-wrap divergence.
- [ ] Every Figma `Drop shadow` and `Inner shadow` checked for exact blur, spread, X/Y offset, and alpha channel.
- [ ] Figma `Stroke: Inside` vs `Outside` verified so `44px` buttons do not become `46px` after adding `1px` borders.
- [ ] Stress tested with 40% longer pseudo-localized strings, `320px` narrow mobile width, and missing/broken image fallbacks (`aspect-ratio` preserved).
- [ ] Visual overlay diff executed at exact Figma frame widths showing `<= 2px` alignment variance on geometry anchors.
