---
name: ui-svg-icon-systems
category: 03-web-design-uiux
tags: [svg, icons, svgo, sprites, vector-accessibility]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Establishes razor-sharp, accessible, and bundle-lean SVG icon architectures across sprite sheets, inline vector primitives, and SVGO build pipelines.
  Use when authoring custom SVG icon libraries, standardizing 24x24 viewBox geometry and stroke widths, configuring SVGO optimization pipelines, building external SVG symbol sprites vs inline React/HTML vector components, or wiring aria-hidden and SVG title semantics.
  Do not use when designing full design-token palettes (use ui-design-system-tokens), auditing entire WCAG page flows (use ui-accessibility-wcag), choreographing CSS/JS UI animations (use ui-motion-microinteractions), translating Figma page layouts into HTML (use ui-figma-to-code), or structuring Tailwind CSS layers (use ui-css-tailwind-architecture).
---

# UI SVG & Icon Systems

Build pixel-crisp, accessible, zero-bloat vector icon pipelines using normalized `24x24` coordinate grids, `currentColor` inheritance, deterministic SVGO optimization, and strict decorative vs. informative accessibility semantics.

## Pre-Flight Inspection Gate

Before generating, optimizing, or refactoring SVG icons, audit the workspace:

1. **Inspect Existing Icon Inventory**: Locate raw `.svg` assets, sprite sheets (`public/icons.svg`), or icon libraries (`lucide-react`, `@heroicons/react`, custom TSX components) to avoid mixing conflicting stroke weights or icon aesthetics.
2. **Check Bundler & CSP Policies**: Verify whether Vite, Webpack, Next.js, or raw HTML serves static assets, and confirm if `img-src`/`default-src` CSP permits external `<use href="/sprite.svg#id">` or requires inline DOM injection.
3. **Measure Current Icon Footprint**: Check JS bundle contribution of icon imports (`dist/` chunks) and inspect raw `.svg` files for Figma/Illustrator metadata, hardcoded `fill="#111827"`, or missing `viewBox`.
4. **Verify Icon Size Scale**: Check existing icon heights (`16px`, `20px`, `24px`) and confirm whether optical weight variants (e.g., `16px` mini solid vs. `24px` outline) are required.

## Deterministic Execution Protocol

Follow these six steps to engineer a maintainable SVG icon pipeline:

1. **Normalize Canonical Canvas & Optical Grid**:
   - Standardize all primary UI icons on `viewBox="0 0 24 24"` with a `2px` safe inset (`20x20` live optical area) so square, circular, and diagonal glyphs share identical perceived weight.
   - Lock stroke geometry uniformly across the set (`stroke="currentColor"`, `stroke-width="1.75"` or `"2"`, `stroke-linecap="round"`, `stroke-linejoin="round"`, `fill="none"`), reserving `vector-effect="non-scaling-stroke"` only when scaling outside `16px–32px`.
2. **Choose Delivery Strategy by Bundle Budget**:
   - Apply the decision matrix in [svg-sprite-svgo-playbook.md](references/svg-sprite-svgo-playbook.md): use an external cached `<symbol>` sprite sheet for catalogs with `>= 40` icons or multi-page apps, and tree-shaken inline components when dynamic per-path styling or SSR zero-request critical hero icons are mandatory.
3. **Configure Deterministic SVGO Optimization**:
   - Run SVGO with `preset-default` while explicitly **disabling `removeViewBox`** and enabling `removeDimensions`, `cleanupIds` (scoped with unique prefixes per icon), and `convertColors: { currentColor: true }` for monochrome icons.
   - Strip editor bloat (`xmlns:xlink`, `<metadata>`, Illustrator comments, empty `<g>` wrappers, floating-point noise beyond `floatPrecision: 2`).
4. **Enforce `currentColor` & Layout Stability**:
   - Bind stroke/fill to `currentColor` so icon color tracks parent text state (`:hover`, `:disabled`, dark mode, Windows High Contrast) automatically without duplicate dark/light SVG files.
   - Apply explicit `width` and `height` attributes (or `1em` / token-sized classes) plus `flex-shrink: 0` so icons never collapse inside tight flex containers or flash full-viewport width before CSS loads.
5. **Apply Strict Decorative vs. Informative Accessibility**:
   - **Decorative icons** (paired with visible button/link text): set `aria-hidden="true"` and `focusable="false"` on `<svg>` so screen readers never announce redundant graphics.
   - **Standalone informative icons** (status indicators without visible text): set `role="img"` and `<title id="icon-title-...">Meaningful label</title>` linked via `aria-labelledby` (or apply `aria-label` on the enclosing `<button>` while keeping the inner `<svg aria-hidden="true">`).
6. **Run Automated Sprite & Geometry Checks**:
   - Verify every icon contains `viewBox`, zero hardcoded hex fills (unless explicitly marked `multicolor`), unique `<symbol id>` values, and `< 1.2 KB` gzipped overhead per icon.

## Quantitative & Structural Guardrails

- **Coordinate Consistency**: 100% of standard UI icons share `viewBox="0 0 24 24"` (or explicit `16x16` micro-set); zero icons omit `viewBox`.
- **Precision & Byte Cap**: SVGO `floatPrecision: 2`; average monochrome icon payload `<= 450 bytes` uncompressed and `<= 1.2 KB` hard ceiling for complex UI glyphs.
- **Unique DOM IDs**: Zero unprefixed internal IDs (`id="a"`, `id="clip0"`) inside inline SVGs, preventing cross-icon `<clipPath>` / `<linearGradient>` collisions on the same page.
- **Touch Target Decoupling**: Visual icon stays `16px–24px` while clickable icon-only `<button>` wrappers maintain `>= 44x44px` (`2.75rem`) hit area (minimum `24x24px` WCAG 2.2 Target Size AA with spacing).
- **Zero Raster/Font Fallback**: Never ship icon fonts (`.woff2` ligatures/PUA codepoints) for UI icons—they fail under custom user fonts, cause FOUT boxes, and distort subpixel alignment.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Embedding unoptimized Figma/Illustrator SVG exports containing `<defs>` collisions (`id="paint0_linear"`), `data-name`, `width="24px"` without `viewBox`, or 6-decimal path coordinates.
- **Strictly Forbidden**: Enabling SVGO's `removeViewBox` plugin, which breaks responsive scaling and crops icons when resized via CSS.
- **Strictly Forbidden**: Shipping icon-only `<button><svg>...</svg></button>` elements lacking an accessible name (`aria-label` or `sr-only` text), leaving screen-reader users with unlabeled "button" announcements.
- **Strictly Forbidden**: Hardcoding `fill="#000000"` or `stroke="#374151"` inside monochrome UI icons, breaking dark mode, disabled states, and forced-colors mode.
- **Strictly Forbidden**: Importing an entire 1,500-icon barrel file (`import * as Icons from 'icon-lib'`) into client bundles instead of sprite references or tree-shaken direct imports.

## Progressive References & Worked Example

- Sprite vs. inline matrix, SVGO config rules & a11y patterns: [references/svg-sprite-svgo-playbook.md](references/svg-sprite-svgo-playbook.md)
- End-to-end SVGO sprite build script, React `<Icon>` primitive & audit verification: [examples/accessible-svg-sprite-pipeline.md](examples/accessible-svg-sprite-pipeline.md)
