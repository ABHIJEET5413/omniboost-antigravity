---
name: ui-figma-to-code
category: 03-web-design-uiux
tags: [figma, design-handoff, auto-layout, visual-parity, mockup]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Translates Figma frames, Auto Layout constraints, variables, and static mockups into resilient semantic HTML/CSS without pixel-brittle positioning.
  Use when translating Figma frames, Auto Layout constraints, component variants, or static UI mockups into faithful HTML/CSS, mapping Figma variables to semantic tokens, resolving dynamic copy truncation/overflow, extrapolating responsive breakpoints, or executing pixel-diff parity checks.
  Do not use when authoring responsive grid systems from scratch without a mockup (use ui-responsive-grid-layout), defining greenfield brand token taxonomies (use ui-design-system-tokens), scoring usability heuristics on shipped UI (use ui-visual-design-critique), refactoring Tailwind CSS cascade layers (use ui-css-tailwind-architecture), or building SVG icon sprites (use ui-svg-icon-systems).
---

# UI Figma-to-Code Fidelity

Convert Figma files, Dev Mode exports, and design mockups into production-ready, fluid semantic markup that matches design intent across real data lengths, locales, and viewports instead of brittle fixed-pixel clones.

## Pre-Flight Inspection Gate

Inspect both the design handoff artifact and target repository before writing markup:

1. **Inventory Existing Tokens & Components**: Inspect CSS custom properties, `tailwind.config.*` / `@theme`, and component primitives (`Button`, `Badge`, `Card`) so Figma variables map to existing semantic tokens rather than raw hex/px literals.
2. **Audit Figma Layout Modes**: Distinguish true Auto Layout frames (`Horizontal`, `Vertical`, `Wrap`) from static absolute-positioned frames, and identify resizing rules (`Hug contents`, `Fill container`, `Fixed`).
3. **Verify Typography Metrics**: Check font family availability, loaded weights, `font-feature-settings` (such as `tabular-nums` for financial rows), and convert Figma percentage/px line-heights into unitless ratios (`24px / 16px = 1.5`).
4. **Probe Unspecified Dynamic Edge Cases**: List strings, counts, badges, and imagery that a static mockup freezes at ideal lengths (e.g., 52-character user names, `€1,420,990.00`, missing avatars, or zero-item lists).

## Deterministic Execution Protocol

Translate every mockup section through these six disciplined phases:

1. **Map Figma Auto Layout to Intrinsic Flexbox/Grid**:
   - Follow [figma-autolayout-translation-matrix.md](references/figma-autolayout-translation-matrix.md): translate `Hug` -> `width: fit-content` / `auto`, `Fill container` -> `flex: 1 1 0%; min-width: 0`, `Space between` -> `justify-content: space-between`, and `Wrap` -> `flex-wrap: wrap` or CSS Grid `repeat(auto-fit, minmax(..., 1fr))`.
   - Convert Figma `Absolute position` layers strictly for deliberate overlays (corner badges, close triggers, floating backdrops)—never for primary document flow.
2. **Bind Figma Variables to Semantic Tokens**:
   - Replace Dev Mode raw values (`#2563EB`, `16px`, `rgba(15,23,42,0.08)`) with semantic tokens (`--color-action-primary`, `--space-4`, `--shadow-elev-1`).
   - Snap near-miss handoff dimensions (`15px`, `17px`, `23px`) to the project's canonical spacing scale (`16px`, `24px`) after confirming they are rounding artifacts rather than optical nudges.
3. **Replace Fixed Dimensions with Fluid Content Constraints**:
   - Swap Figma fixed `height: 214px` text cards for `min-height` + padding so translated German/French copy (+35% length) or 200% browser text zoom never clips vertically.
   - Apply `min-width: 0` on flex children and choose deliberate overflow rules: single-line `text-overflow: ellipsis`, multi-line `-webkit-line-clamp: 2`, or clean wrapping (`overflow-wrap: anywhere`) for long emails/URLs.
4. **Extrapolate Missing Responsive Breakpoints**:
   - When a designer provides only `1440px` desktop and `390px` mobile frames, derive intermediate `640px–1024px` transitions cleanly using container queries (`@container`) or fluid grid tracks (`minmax(18rem, 1fr)`) so tablets avoid awkward dead margins or crushed columns.
5. **Reconstruct Interactive & Focus States**:
   - If the Figma canvas omits `:hover`, `:focus-visible`, `:active`, or `:disabled` frames, derive them from the design system's state ramp rather than shipping dead static elements.
6. **Execute Visual Diff Parity Verification**:
   - Capture side-by-side overlay screenshots at the exact Figma artboard widths (`390px`, `1440px`) plus stress tests (2x copy length, 200% zoom, missing image), verifying `<= 2px` structural alignment variance on static reference data.

## Quantitative & Structural Guardrails

- **Zero Absolute-Flow Clones**: `0` primary content sections positioned via `position: absolute; top: Xpx; left: Ypx;` copied verbatim from Figma inspect panels.
- **Token Mapping Coverage**: `>= 95%` of colors, radii, elevation shadows, and spacing values resolve to named CSS variables or design-system utilities; raw hex/px magic values require an inline rationale comment.
- **Overflow Stress Survival**: Every translated component passes a `1.4x` text-expansion stress test (pseudo-localization) and `320px` minimum viewport width with `0px` unintended horizontal overflow (`scrollWidth <= clientWidth`).
- **Visual Parity Tolerance**: At the reference Figma viewport with identical mock copy and loaded webfonts, outer padding, gap rhythm, and baseline alignment match within `<= 2px` (`< 1.5%` pixel diff excluding anti-aliasing).
- **Semantic HTML Preservation**: Replace nested Figma `Frame 412 > Group 19` hierarchies with native landmarks and controls (`<article>`, `<section>`, `<dl>`, `<button>`, `<a href>`), keeping DOM depth `<= 6` levels per card/widget.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Copy-pasting Figma Dev Mode `position: absolute; width: 342px; height: 68px; left: 24px; top: 184px;` declarations into production stylesheets.
- **Strictly Forbidden**: Hardcoding fixed pixel heights on containers holding dynamic text, causing clipped descenders or overlapping lines when copy wraps to two lines.
- **Strictly Forbidden**: Exporting live UI text, buttons, or tabular charts as flat `.png` or outlined `.svg` images instead of selectable, responsive HTML/CSS.
- **Strictly Forbidden**: Mirroring Figma's redundant `Frame / Group / AutoLayout` nesting verbatim as 12-deep meaningless `<div>` wrappers.
- **Strictly Forbidden**: Ignoring missing hover, focus-visible, truncation, or tablet-width states simply because the mockup only drew the happy-path desktop frame.

## Progressive References & Worked Example

- Figma Auto Layout -> CSS Flexbox/Grid translation matrix, token mapping & parity checklist: [references/figma-autolayout-translation-matrix.md](references/figma-autolayout-translation-matrix.md)
- Full Figma billing plan card Dev Mode spec -> fluid React/CSS component with overflow stress verification: [examples/figma-billing-card-to-code.md](examples/figma-billing-card-to-code.md)
