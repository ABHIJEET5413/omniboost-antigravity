---
name: ui-typography-hierarchy
category: 03-web-design-uiux
tags: [typography, modular-scale, webfont-loading, tabular-nums, readability]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Engineers web typography systems with fluid clamp() modular scales, 45-75ch optimal reading
  measures, optical display and body line-height ratios, OpenType tabular numerals, metric-matched
  font-display swap fallbacks, and subsetted WOFF2 delivery.
  Use when establishing fluid clamp() modular type scales, constraining 45-75ch prose reading
  measure, calibrating display vs body line-height ratios, applying OpenType tabular-nums or
  text-wrap balance, configuring font-display swap with size-adjust fallback metrics, or subsetting
  WOFF2 webfont payloads.
  Do not use when architecting 3-tier color/spacing DTCG token pipelines (use ui-design-system-tokens),
  implementing WCAG ARIA keyboard widgets or focus traps (use ui-accessibility-wcag), managing
  light/dark color-scheme switching (use ui-dark-light-theming), engineering CSS Grid/Subgrid page
  shells (use ui-responsive-grid-layout), or structuring KPI/table dashboard layouts (use
  ui-dashboard-info-arch).
---

# UI Typography Hierarchy

## Pre-Flight Inspection Gate

Before selecting font families, declaring `@font-face` rules, or sizing headings, audit the typography footprint:

1. **Inspect Active Webfont Payloads**: Check `public/fonts/`, `<link rel="preload">`, Google Fonts stylesheets, or `next/font` configs. Record total transferred font bytes, file formats (`.woff2` vs legacy `.ttf`/`.otf`), and exact weight/italic count.
2. **Audit Cumulative Layout Shift (CLS) & FOIT Risk**: Verify whether `@font-face` declarations set `font-display: swap` (or `optional`) and define metric-override fallbacks (`size-adjust`, `ascent-override`, `descent-override`, `line-gap-override`) so fallback swaps do not shift paragraphs.
3. **Measure Line Length & Scale Consistency**: Inspect computed `font-size`, `line-height`, and `max-inline-size` across headings, prose articles, captions, and numeric badges. Flag arbitrary ad-hoc sizes (`15px`, `17px`, `23px`, `34px`) and edge-to-edge `120ch` paragraphs.
4. **Confirm Script & Glyph Coverage**: Determine required Unicode scripts (Latin basic, Latin-ext, Cyrillic, math/currency symbols) so `unicode-range` subsetting trims dead glyphs without dropping user languages.

## Deterministic Execution Protocol

Build typographic hierarchy mathematically from root `1rem` (`16px`) upward — never via uncoordinated pixel overrides:

1. **Lock Fluid Modular Type Scale via `clamp()`**:
   - Select a compact scale ratio matching product density: **Minor Third (`1.200`)** for dense SaaS apps/dashboards or **Major Third (`1.250`) / Perfect Fourth (`1.333`)** for editorial & marketing sites.
   - Express every ramp step (`--text-xs` through `--text-display`) in `rem` with `clamp(minRem, interceptRem + slopeVw, maxRem)` — always include a `rem` component alongside `vw` so `200%` browser text zoom scales cleanly per WCAG 1.4.4.
   - Limit active type families to `<= 2` (1 primary Sans/Serif + 1 Monospace for code/IDs) and `<= 4` font weight files (or `1` variable WOFF2 font covering `400–700`).
2. **Calibrate Optical Line-Height, Tracking & Measure**:
   - **Display / H1–H2 (`>= 2rem`)**: `line-height: 1.10–1.22`, tight negative tracking `-0.025em` to `-0.015em`, `text-wrap: balance` to eliminate orphan single-word headline lines.
   - **Subheadings / H3–H4 (`1.25–1.75rem`)**: `line-height: 1.25–1.35`, tracking `-0.01em` to `0`.
   - **Body Prose (`1rem–1.125rem`)**: `line-height: 1.50–1.65`, optimal measure `max-inline-size: 65ch` (strictly inside `45–75ch`), `text-wrap: pretty` to minimize widows.
   - **Eyebrows / Uppercase Labels (`0.75rem`)**: `line-height: 1.35`, positive tracking `+0.06em` to `+0.08em`.
3. **Apply OpenType Numeric & Code Features**:
   - Enable `font-variant-numeric: tabular-nums lining-nums` on every price, KPI figure, countdown timer, table column, and pagination counter so digits maintain identical advance width during live updates.
   - Apply `font-variant-numeric: slashed-zero` on monospace API keys, trace IDs, and license codes to distinguish `0` from `O`.
4. **Optimize WOFF2 Subsetting & Zero-CLS Fallback Metrics**:
   - Serve strictly WOFF2 (Brotli-compressed) subsetted by `unicode-range` (Latin subset first, preloaded only for the primary above-the-fold face).
   - Declare a metric-matched `@font-face` fallback (`size-adjust`, `ascent-override`, `descent-override`) paired with `font-display: swap` so webfont hydration causes `< 0.01` CLS.

## Quantitative & Structural Guardrails

| Typographic Dimension | Hard Engineering Bound | Verification Signal |
| --- | --- | --- |
| Body Measure (Line Width) | `45ch` to `75ch` (`max-inline-size: 65ch` default for prose) | Computed paragraph character count at `1440px` |
| Display / Body Line-Height | Display (`>= 32px`): `1.10–1.25`; Body (`16–18px`): `1.50–1.65` | Computed `lineHeight / fontSize` unitless ratio check |
| Minimum Legible Font Size | Body `>= 1rem` (`16px`); micro-captions/footnotes `>= 0.75rem` (`12px`) | Zero `< 12px` text nodes anywhere in DOM |
| Fluid `clamp()` Zoom Safety | Every fluid `clamp()` preferred term combines `rem` + `vw` (`>= 1rem` base) | Text scales `>= 180%` at `200%` browser text-only zoom |
| Webfont Payload Budget | `<= 100 KB` total initial WOFF2 above-the-fold (`<= 2` preloaded files) | Network tab WOFF2 transfer audit |
| Font-Swap Layout Shift | `CLS <= 0.02` during cold-cache webfont swap | Lighthouse throttled Fast-3G CLS trace |

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Pure-Viewport `font-size: 4vw` Declarations**: Sizing text purely in `vw` ignores user browser zoom preferences and shrinks text to unreadable `11px` on `320px` screens; always clamp with `rem` anchors.
- **Unbounded Full-Width Paragraphs (`110–140ch`)**: Letting article or documentation prose span an entire `1440px` container destroys eye return-sweep accuracy; cap prose wrappers at `65ch`.
- **Unitless-Omitted Pixel `line-height` (`line-height: 24px`)**: Hardcoding pixel line heights causes lines to collide vertically whenever font size scales up or user zoom increases; always declare unitless ratios (`1.55`).
- **FOIT-Blocking `font-display: block` or Unsubsetted Multi-MB `.ttf` Files**: Shipping raw 600KB TTF fonts or hiding text until download completes leaves blank screens on mobile networks; serve `unicode-range` subsetted WOFF2 with `font-display: swap`.
- **Proportional Numerals in Live Counters & Data Tables**: Allowing variable-width digits (`1` narrower than `8`) makes live dashboards jitter horizontally every second; mandate `tabular-nums`.
- **Tight Negative Tracking on Small Body or Uppercase Text**: Applying `-0.03em` letter spacing to `12px–16px` copy blurs glyphs together; restrict negative tracking strictly to display headings `>= 28px`.

## Progressive References & Worked Example

- Read [references/fluid-type-scale-and-webfont-budget.md](references/fluid-type-scale-and-webfont-budget.md) for the fluid `clamp()` modular scale table, OpenType feature cheatsheet, WOFF2 `pyftsubset` commands, and zero-CLS `@font-face` override formulas.
- Read [examples/editorial-and-data-typography-system.md](examples/editorial-and-data-typography-system.md) for a complete production typography stylesheet with metric-matched WOFF2 fallback overrides, fluid modular ramp, `65ch` prose container, `tabular-nums` pricing/telemetry styles, and a CLS + zoom Playwright check.
