---
name: ui-css-tailwind-architecture
category: 03-web-design-uiux
tags: [css-layers, tailwind-v4, cva, specificity, css-architecture]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Establishes predictable CSS cascade layers, Tailwind v4/v3 styling governance, type-safe cva variant composition, and dead-CSS elimination without specificity escalation.
  Use when structuring CSS @layer cascade hierarchies, authoring Tailwind CSS v4 @theme/@utility directives or v3 configurations, composing class-variance-authority (cva) variant APIs, eliminating @apply bloat and !important specificity wars, isolating container-scoped rules, or auditing unused CSS bundles.
  Do not use when inventing brand color/typography token palettes (use ui-design-system-tokens), designing responsive viewport page grids (use ui-responsive-grid-layout), implementing FOUC-free dark/light theme toggles (use ui-dark-light-theming), translating Figma Dev Mode artboards (use ui-figma-to-code), or running usability heuristic critiques (use ui-visual-design-critique).
---

# UI CSS & Tailwind Architecture

Maintain flat, predictable, zero-bloat stylesheets across vanilla CSS, Tailwind CSS v4 (`@import "tailwindcss"; @theme`), and Tailwind v3 by enforcing explicit `@layer` cascade ordering, composable `cva` variant APIs, scoped styles, and automated dead-CSS budgets.

## Pre-Flight Inspection Gate

Inspect the styling pipeline before introducing CSS files, utilities, or component wrappers:

1. **Detect Tailwind Version & Build Pipeline**: Check `package.json` for `tailwindcss` v4 (`@tailwindcss/vite` / `@tailwindcss/postcss`, CSS-first `@theme`) versus v3 (`tailwind.config.{js,ts}`, `@tailwind base/components/utilities`), plus `clsx`, `tailwind-merge`, or `class-variance-authority`.
2. **Audit Cascade Layer Order & `!important` Hotspots**: Search `*.css` for existing `@layer` declarations, `!important` overrides, ID selectors (`#header ...`), and deeply nested Sass/CSS chains (`> 3` combinators).
3. **Measure Compiled CSS Payload**: Inspect production build output (`dist/assets/*.css` or `.next/static/css/*.css`) to baseline gzipped CSS bytes and spot duplicated `@apply` expansions or unpurged third-party stylesheets.
4. **Verify Component Styling Boundaries**: Check whether third-party widgets (Radix, Headless UI, date pickers, Prose/Markdown) inject unlayered CSS that can silently override `@layer utilities`.

## Deterministic Execution Protocol

Execute these six architectural stages in order:

1. **Declare Explicit CSS Cascade Layer Hierarchy**:
   - Place a single top-of-entry `@layer reset, base, third-party, components, utilities;` statement before any imports so layer priority—not fragile source order or high specificity—resolves conflicts deterministically.
   - Wrap legacy or vendor stylesheets inside `@import url("vendor.css") layer(third-party);` so application `@layer utilities` cleanly override vendor defaults without `!important`.
2. **Author Tailwind v4 CSS-First Tokens (or v3 Config Parity)**:
   - In Tailwind v4, declare theme tokens via `@theme { --color-brand: ...; --radius-card: ...; }` and custom reusable utilities via `@utility ... { ... }` so every utility participates in variant modifiers (`hover:`, `focus-visible:`, `@md:`) and dead-code pruning automatically.
   - Keep `tailwind.config.*` strictly for v3 repos; never mix v3 `theme.extend` files blindly with v4 `@import "tailwindcss"` without `@config`.
3. **Compose Component Variants via `cva` + Conflict-Free `cn()`**:
   - Encapsulate reusable UI primitives (`Button`, `Badge`, `Input`, `Callout`) with `class-variance-authority` (`cva`) defining orthogonal axes (`intent`, `size`, `density`) and `compoundVariants`.
   - Merge caller-supplied `className` overrides through a single `cn(...inputs)` helper (`twMerge(clsx(inputs))`) configured with any custom Tailwind font/color scale groups so overriding `px-4` with `px-6` never leaves conflicting rules battling in CSS order.
4. **Eliminate `@apply` Bloat & Dynamic Class String Interpolation**:
   - Replace repetitive `@apply` class bundles in `.css` files with reusable component primitives (`cva` / partial templates), restricting `@apply` solely to styling third-party DOM you cannot edit (e.g., CMS `.prose` HTML).
   - Write complete static class literals (`bg-emerald-600`, `bg-rose-600`) inside lookup maps rather than template-interpolated strings (`` `bg-${color}-600` ``) that Tailwind's static scanner silently prunes.
5. **Scope Local Rules & Container Behavior**:
   - Isolate component-specific complex CSS (keyframes, clip paths, custom scrollbar or CSS Grid subgrid rules) via CSS Modules, `@scope (.widget) to (.widget-slot)`, or scoped SFC `<style>` rather than global descendant selectors.
6. **Prune Dead CSS & Enforce CI Size Budgets**:
   - Audit build output with Lighthouse Coverage / PurgeCSS / Tailwind v4 `@source` directives, confirming zero unused `@layer components` orphans and enforcing a compressed CSS bundle ceiling.

## Quantitative & Structural Guardrails

- **Flat Specificity Cap**: Selector specificity stays `<= (0, 2, 0)` (at most 2 class/pseudo-class selectors; `0` ID selectors `#foo` for styling; `<= 3` nesting depth).
- **Near-Zero `!important` Budget**: `0` `!important` declarations in component styles (permitted strictly on deliberate single-purpose utility overrides like `.sr-only` or `@media (prefers-reduced-motion: reduce)` kill switches).
- **CSS Bundle Ceiling**: Production initial CSS payload `<= 25 KB` gzipped for standard SaaS apps (`<= 45 KB` hard ceiling for content-heavy portals); Tailwind scanner extracts `0` unreferenced arbitrary utility bloat.
- **`@apply` Density Limit**: `<= 3` `@apply` rules per stylesheet file outside CMS/Markdown `.prose` wrappers; extract JSX/HTML components instead of multiplying compiled CSS bytes.
- **Static Scanner Safety**: `0` dynamically concatenated Tailwind utility names (`` `text-${size}` ``, `` `grid-cols-${n}` ``); 100% of conditional classes resolve through static constant maps.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Escalating selector specificity (`.app .main > div.card ul li a.active`) or slapping `!important` onto broken cascade conflicts instead of fixing `@layer` order.
- **Strictly Forbidden**: Recreating Bootstrap-style `.btn-primary-lg-rounded` monoliths with 15-utility `@apply` blocks across dozens of CSS modules, which duplicates generated CSS and breaks tree-shaking.
- **Strictly Forbidden**: Dynamically assembling Tailwind class names via runtime string interpolation (`` `p-${spacing}` ``), causing styles to work only by accident in dev and vanish in production builds.
- **Strictly Forbidden**: Importing unlayered third-party CSS *after* Tailwind utilities, causing low-specificity vendor styles to beat `@layer utilities` because unlayered CSS outranks every `@layer`.
- **Strictly Forbidden**: Mixing raw `style={{ ... }}` inline overrides with competing utility classes for static states (`hover`, responsive breakpoints), breaking dark-mode tokens and cacheability.

## Progressive References & Worked Example

- CSS `@layer` cascade rules, Tailwind v4 vs. v3 migration table, `cva` patterns & dead-CSS pruning guide: [references/cascade-layers-tailwind-governance.md](references/cascade-layers-tailwind-governance.md)
- Complete Tailwind v4 `@layer`/`@theme` stylesheet + `cva` + `tailwind-merge` button architecture & bundle check: [examples/tailwind-v4-cva-button-system.md](examples/tailwind-v4-cva-button-system.md)
