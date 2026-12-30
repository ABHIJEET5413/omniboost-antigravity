---
name: fe-data-viz-canvas
category: 04-frontend-web
tags: [data-visualization, canvas2d, svg, d3, accessibility]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Engineers crisp, accessible browser charts and high-density plots across SVG,
  D3, Chart.js, Canvas2D, and WebGL with HiDPI scaling, Okabe-Ito palettes, and
  keyboard/screen-reader fallbacks. Use when choosing SVG (< 1,000 nodes) vs
  Canvas2D/WebGL (> 5,000 points), configuring devicePixelRatio scaling,
  observing container resizes via ResizeObserver, applying colorblind-safe
  categorical/sequential palettes, or building keyboard-navigable tooltips and
  visually hidden data-table fallbacks. Do not use when remediating page-wide
  LCP/INP/CLS Lighthouse budgets (use fe-web-performance-cwv), streaming live
  WebSocket or SSE feeds (use fe-realtime-ws-sse), refactoring React/Vue/Svelte
  component hierarchies (use fe-react-architecture, fe-vue-nuxt,
  fe-svelte-sveltekit), or translating locale currencies and RTL layouts (use
  fe-i18n-rtl-localization).
---

# Interactive Web Data Visualization (SVG, Canvas2D & WebGL)

Pair the right browser rendering surface with data cardinality while preserving retina sharpness, responsive geometry, perceptual color accessibility, and full assistive-technology parity.

## Pre-Flight Inspection Gate

Evaluate series cardinality, interaction depth, and accessibility obligations before instantiating a chart library or canvas context:

1. **Count Rendered Marks & Nodes**: Compute peak marks per viewport (`seriesCount * pointsPerSeries + ticks + annotations`). Choose SVG for `< 1,000` interactive marks, Canvas2D (or hybrid Canvas marks + SVG axes) for `1,000–100,000` points, and WebGL/instanced buffers beyond `100,000` points.
2. **Audit Viewport & DPI Context**: Inspect container CSS layout (flex/grid shrink behavior) and verify whether the plot must re-scale dynamically across split panes, mobile orientation flips, and `devicePixelRatio` values up to `3`.
3. **Define Perceptual Encoding**: Classify each channel (categorical, sequential, diverging) so color never acts as the sole differentiator—plan line dash patterns, marker shapes, or direct labels alongside hues.
4. **Specify Assistive Output**: Determine what summary trend text, keyboard traversal order (series -> point), and sr-only `<table>` export screen-reader users require.

## Deterministic Execution Protocol

Construct interactive visualizations following [rendering-a11y-palette-guide.md](references/rendering-a11y-palette-guide.md):

1. **Select Rendering Architecture & Downsampling**:
   - Use semantic SVG (`<svg role="img">`) when marks remain `< 1,000` and crisp DOM hit-testing or CSS hover styling simplifies interaction.
   - Switch to Canvas2D for dense scatter/time-series (`> 5,000` points). Pre-downsample line charts exceeding `2x` canvas pixel width using Largest-Triangle-Three-Buckets (LTTB) so visual peaks survive without redundant overdraw.
   - Keep axes, focus rings, and interactive legend controls in DOM/SVG overlays when using Canvas2D so screen readers and tab order stay native.
2. **Configure HiDPI Canvas & ResizeObserver**:
   - Observe the chart wrapper via `ResizeObserver` (reading `contentBoxSize` or `contentRect`) instead of global `window.resize`, debouncing heavy layout recalculations onto `requestAnimationFrame`.
   - Set backing-store dimensions to `Math.round(cssWidth * dpr)` and `Math.round(cssHeight * dpr)` (clamping `dpr = Math.min(window.devicePixelRatio || 1, 3)`), assign CSS `style.width`/`style.height` in CSS pixels, and call `ctx.setTransform(dpr, 0, 0, dpr, 0, 0)` before each paint pass.
   - Align 1px hairlines on half-pixel coordinates (`Math.floor(x) + 0.5`) to prevent subpixel blur on `dpr === 1` screens.
3. **Apply Colorblind-Safe Palettes & Dual Encoding**:
   - Use Okabe-Ito categorical hex values (up to 7 series) or perceptually uniform Viridis/Cividis ramps for continuous heatmaps.
   - Guarantee graphical non-text contrast `>= 3:1` against plot background (WCAG 1.4.11) and `>= 4.5:1` for axis/tooltip typography.
   - Pair colors with distinct dash arrays (`solid`, `[6, 4]`, `[2, 3]`) or marker glyphs (`circle`, `square`, `triangle`, `diamond`) for deuteranopia/protanopia clarity.
4. **Wire Spatial Hit-Testing, Keyboard Focus & Data-Table Fallbacks**:
   - Index Canvas points using a sorted binary search (time-series) or 2D quadtree (`d3-quadtree`) so hover/focus hit-tests execute in `O(log N)` rather than `O(N)` scans on every `pointermove`.
   - Support `ArrowLeft`/`ArrowRight` point traversal and `ArrowUp`/`ArrowDown` series switching on a focusable canvas container (`tabIndex={0}`), announcing active values through a polite `aria-live="polite"` region.
   - Render a toggleable or visually hidden semantic `<table>` (`<caption>`, `<th scope="col">`) summarizing the plotted dataset (or aggregated buckets when raw rows exceed `500`).

## Quantitative & Structural Guardrails

- **Rendering Thresholds**: SVG strictly `< 1,000` marks; Canvas2D for `1,000–100,000` marks; WebGL above `100,000` marks.
- **Frame Budget**: Pan, zoom, and crosshair redraws must finish within `<= 16.6ms` (`60fps`) on throttled mid-tier hardware.
- **HiDPI Clamping**: Clamp `dpr` to `[1, 3]` and cap backing canvas dimensions below browser maximums (`<= 4,096px` per axis) to avoid silent blank canvas allocation failures on mobile Safari.
- **Contrast Floors**: `>= 3:1` contrast ratio for lines, bars, and focus outlines; `>= 4.5:1` for axis ticks, legends, and tooltip text.
- **Lifecycle Hygiene**: Disconnect `ResizeObserver`, cancel queued `requestAnimationFrame` draws, and release WebGL contexts/buffers on unmount.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Mounting `> 2,500` `<circle>` or `<rect>` SVG DOM elements, causing layout/recalculation stalls exceeding hundreds of milliseconds.
- **Strictly Forbidden**: Scaling a `<canvas>` solely via CSS `width: 100%` without syncing backing-store `canvas.width`/`canvas.height` to `devicePixelRatio`, producing blurry distorted plots.
- **Strictly Forbidden**: Relying on red-vs-green (`#ff0000` / `#00ff00`) or rainbow jet colormaps that collapse under red-green color vision deficiency.
- **Strictly Forbidden**: Shipping Canvas-only charts with no `aria-label`, no keyboard traversal, and no accessible data table or summary fallback.
- **Strictly Forbidden**: Executing an `O(N)` linear distance scan over `50,000` points inside an unthrottled `mousemove` listener.

## Progressive References & Worked Example

- Rendering engine decision matrix, Okabe-Ito hex tokens & WCAG chart checklist: [references/rendering-a11y-palette-guide.md](references/rendering-a11y-palette-guide.md)
- Complete HiDPI Canvas2D time-series plot with LTTB downsampling, keyboard nav & sr-only table: [examples/telemetry-canvas2d-accessible-chart.md](examples/telemetry-canvas2d-accessible-chart.md)
