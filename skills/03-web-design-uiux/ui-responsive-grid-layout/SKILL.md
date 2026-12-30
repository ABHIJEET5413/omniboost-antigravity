---
name: ui-responsive-grid-layout
category: 03-web-design-uiux
tags: [css-grid, flexbox, container-queries, fluid-layout, viewport-safety]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Architects mobile-first fluid CSS Grid and Flexbox layouts powered by container queries,
  subgrid alignment, clamp() gutters, safe-area insets, and zero horizontal overflow across
  320px to 1920px viewports.
  Use when designing responsive 12-column CSS Grid or Flexbox page shells, authoring @container
  inline-size queries (cqi/cqw), implementing CSS Subgrid card row alignment, configuring clamp()
  fluid gutters, preventing horizontal scrollbar overflow at 320px, or applying dvh/svh viewport
  and env(safe-area-inset-*) notch spacing.
  Do not use when building 3-tier W3C DTCG token schemas (use ui-design-system-tokens), organizing
  SaaS dashboard KPI hierarchy or dense tables (use ui-dashboard-info-arch), crafting conversion
  hero copy and pricing grids (use ui-landing-page-conversion), structuring Tailwind utility layers
  (use ui-css-tailwind-architecture), or calibrating fluid typography scales (use ui-typography-hierarchy).
---

# UI Responsive Grid Layout

## Pre-Flight Inspection Gate

Before modifying structural CSS or page shells, gather exact layout telemetry from the codebase:

1. **Inspect Viewport Meta & Global Reset**: Confirm `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">` is present and verify `box-sizing: border-box` plus `img, svg, video { max-inline-size: 100%; block-size: auto; }` are active globally.
2. **Audit Existing Breakpoints & Containers**: Check existing `@media` thresholds, Tailwind breakpoint overrides, or fixed `width` declarations (`width: 1200px`, `min-width: 420px`) that trigger horizontal overflow on narrow phones.
3. **Classify Intrinsic vs. Viewport Components**: Separate macro page geometry (governed by `@media` viewport breakpoints) from reusable cards, toolbars, and widgets (governed by `@container` size queries so they adapt cleanly inside sidebars, split panes, or full-bleed rows).
4. **Identify Mobile Chrome & Notch Surfaces**: Locate fixed bottom bars, sticky headers, and full-height drawers that require `100dvh`/`100svh` and `env(safe-area-inset-*)` clearance.

## Deterministic Execution Protocol

Build structural layouts from the smallest viewport (`320px`) upward using intrinsic CSS mechanics before adding breakpoint overrides:

1. **Establish Mobile-First Flow & Logical Properties**:
   - Write single-column stacked styles as the unprefixed baseline; enhance progressively via `min-width` media queries (`48rem` / `768px`, `64rem` / `1024px`, `80rem` / `1280px`) or range syntax (`@media (width >= 48rem)`).
   - Use CSS Logical Properties (`inline-size`, `block-size`, `padding-inline`, `margin-block`, `inset-inline-start`) to keep RTL layouts structurally sound without duplicate overrides.
2. **Implement Intrinsic Fluid Grids & Subgrid Alignment**:
   - For repeating card grids without rigid column counts, use `grid-template-columns: repeat(auto-fit, minmax(min(100%, 17.5rem), 1fr))` — the `min(100%, ...)` guard guarantees zero overflow when the container shrinks below `280px`.
   - For multi-row cards requiring aligned headers, bodies, and footers across adjacent columns, declare `grid-template-rows: subgrid; grid-row: span 3;` on cards with a graceful stacked fallback.
   - Drive fluid gutters and outer page margins via `clamp(1rem, 2.5vw, 2rem)` rather than jerky stepped padding jumps.
3. **Scope Reusable Components with `@container`**:
   - Declare `container-type: inline-size; container-name: <slot>;` on wrapper regions (never on the flex/grid child whose intrinsic width determines track sizing).
   - Switch card orientations (stacked portrait -> horizontal split) via `@container card (inline-size >= 28rem)` so the exact same component adapts identically in a 320px drawer or 1200px hero.
4. **Harden Grid/Flex Overflow & Viewport Heights**:
   - Set `min-inline-size: 0` on Grid/Flex children holding long URLs, code blocks, or `overflow-x: auto` tables so intrinsic `min-content` never blows out a `1fr` track.
   - Replace `100vh` with `100svh` (static safe fold height) or `100dvh` (dynamic mobile address bar height) with a `100vh` fallback line immediately above it.
   - Pad fixed edge bars with `max(var(--ds-space-4), env(safe-area-inset-bottom))`.

## Quantitative & Structural Guardrails

| Constraint | Mandatory Threshold | Audit Check |
| --- | --- | --- |
| Horizontal Overflow | `document.documentElement.scrollWidth <= window.innerWidth` across `320px`, `375px`, `768px`, `1024px`, `1440px`, `1920px` | Automated Playwright viewport sweep exits `0` |
| Minimum Track Floor | `minmax(min(100%, <minCol>), 1fr)` on every `auto-fit`/`auto-fill` grid | Zero unprotected `minmax(320px, 1fr)` tracks |
| Flex/Grid Shrink Safety | Every scrolling or truncating child in `1fr` or `flex: 1` declares `min-inline-size: 0` | Static CSS review confirms no track blowout on 60-char unbroken strings |
| Fluid Gutters | Container inline gutters scale smoothly via `clamp(1rem, 2vw + 0.5rem, 2.5rem)` | Zero abrupt > 24px layout jumps at breakpoints |
| Max Content Line Container | Primary content canvas caps at `<= 90rem` (`1440px`) on ultra-wide `1920px+` displays (except full-bleed canvases) | Computed `max-inline-size` check at `1920px` |
| Safe-Area Clearance | Every `position: fixed` top/bottom/side bar applies `env(safe-area-inset-*)` padding | Visual check on notched mobile simulator (`viewport-fit=cover`) |

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Unclamped `minmax(340px, 1fr)` Tracks**: Omitting `min(100%, 340px)` forces a 20px horizontal scrollbar on `320px` devices and fails WCAG 1.4.10 Reflow.
- **Global `overflow-x: hidden` Band-Aids on `body`/`html`**: Masking root overflow breaks `position: sticky` descendants and silently clips off-screen controls; fix the offending track with `min-inline-size: 0` or `overflow-x: clip` only on decorative art wrappers.
- **Raw `100vh` Full-Screen Shells**: On iOS Safari and Android Chrome, `100vh` extends underneath dynamic browser toolbars, hiding bottom submit buttons; always pair `100vh` fallback with `100dvh` or `100svh`.
- **Desktop-First `max-width` Cascading Overrides**: Writing complex desktop 4-column grids first and undoing them with nested `max-width` overrides inflates stylesheet specificity and leaves fragile intermediate tablet gaps.
- **Viewport Media Queries Inside Reusable Widgets**: Coupling a card's horizontal/vertical flip to `@media (min-width: 1024px)` breaks the card whenever it renders inside a 320px desktop sidebar; use `@container`.
- **12-Column Grid Overuse for 1D Toolbars**: Forcing Flexbox-suited intrinsic wrapping rows (breadcrumbs, tag pills, button bars) into rigid CSS Grid columns causes clipped labels and awkward empty slots.

## Progressive References & Worked Example

- Read [references/fluid-grid-container-query-matrix.md](references/fluid-grid-container-query-matrix.md) for the Grid vs. Flexbox decision matrix, `@container` syntax rules, CSS Subgrid alignment patterns, and Playwright 320px-1920px overflow verification matrix.
- Read [examples/responsive-app-shell-subgrid-catalog.md](examples/responsive-app-shell-subgrid-catalog.md) for a complete mobile-first app shell with `@container` product cards, CSS Subgrid footer alignment, `env(safe-area-inset-*)` sticky actions, and an automated Playwright reflow test.
