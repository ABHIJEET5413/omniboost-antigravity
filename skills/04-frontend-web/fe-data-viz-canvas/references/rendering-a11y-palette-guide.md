# Data Visualization Rendering, Palette & Accessibility Reference

## 1. Browser Rendering Surface Decision Matrix

| Data Cardinality | Recommended Surface | Hit-Testing Strategy | Typical Frame Cost |
| --- | --- | --- | --- |
| `1 – 1,000` marks | Pure SVG (`d3`, Visx, custom JSX) | Native DOM pointer & focus events | `1–6ms` |
| `1,000 – 15,000` marks | Hybrid: Canvas2D marks + SVG axes/overlays | Binary search (1D sorted X) or `d3-quadtree` | `3–10ms` |
| `15,000 – 100,000` marks | Canvas2D + LTTB downsampling / OffscreenCanvas | Quadtree / spatial grid hash (`O(1)` bucket lookup) | `5–14ms` |
| `> 100,000` marks / 3D | WebGL2 / WebGPU instanced buffers (Deck.gl, Regl) | GPU color-picking framebuffer or BVH | `2–8ms` |

## 2. Okabe-Ito Colorblind-Safe Categorical Palette (Light Surface Verified)

| Series Slot | Color Name | Hex | Contrast on `#FFFFFF` | Recommended Secondary Encoding |
| --- | --- | --- | --- | --- |
| `1` | Blue | `#0072B2` | `5.32:1` (Pass AA) | Solid line / Filled circle |
| `2` | Vermilion | `#D55E00` | `3.85:1` (Pass UI 3:1) | Dashed `[6, 4]` / Square |
| `3` | Bluish Green | `#009E73` | `3.46:1` (Pass UI 3:1) | Dotted `[2, 3]` / Triangle |
| `4` | Reddish Purple | `#CC79A7` | `3.15:1` (Pass UI 3:1) | Dash-dot `[8, 3, 2, 3]` / Diamond |
| `5` | Orange (darkened for light bg) | `#B36B00` | `4.19:1` (Pass UI 3:1) | Solid thick `2.5px` / Cross |
| `6` | Sky Blue (darkened border) | `#1B78B4` | `4.89:1` (Pass AA) | Long dash `[10, 4]` / Hollow circle |
| `7` | Ink Neutral | `#1F2937` | `14.68:1` (Pass AAA) | Reference / baseline series |

*Note*: Raw Okabe-Ito yellow (`#F0E442`) has only `1.3:1` contrast on white; reserve it strictly for dark backgrounds (`#111827`, where contrast reaches `14.4:1`) or pair with `#1F2937` outer stroke.

## 3. HiDPI Canvas Scaling & Crisp Geometry Rules

```ts
export function syncCanvasToContainer(
  canvas: HTMLCanvasElement,
  cssWidth: number,
  cssHeight: number,
): CanvasRenderingContext2D | null {
  const safeWidth = Math.max(1, Math.floor(cssWidth));
  const safeHeight = Math.max(1, Math.floor(cssHeight));
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const backingW = Math.min(4096, Math.round(safeWidth * dpr));
  const backingH = Math.min(4096, Math.round(safeHeight * dpr));

  if (canvas.width !== backingW || canvas.height !== backingH) {
    canvas.width = backingW;
    canvas.height = backingH;
    canvas.style.width = `${safeWidth}px`;
    canvas.style.height = `${safeHeight}px`;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform(backingW / safeWidth, 0, 0, backingH / safeHeight, 0, 0);
  return ctx;
}
```

## 4. Largest-Triangle-Three-Buckets (LTTB) Downsampling Formula

Given sorted points `P[0..N-1]` and target bucket count `threshold` (typically `Math.floor(plotWidthPx * 1.5)`):
1. Always preserve first point `P[0]` and last point `P[N-1]`.
2. Divide interior points into `threshold - 2` uniform buckets.
3. For each bucket `i`, compute the average `(avgX, avgY)` of bucket `i + 1`.
4. Select the point `p` in bucket `i` maximizing triangle area:
   `0.5 * |(prev.x - avgX) * (p.y - prev.y) - (prev.x - p.x) * (avgY - prev.y)|`.
5. Complexity: `O(N)` single pass; preserves visual spikes/outliers that naive stride sampling destroys.

## 5. Chart Accessibility Verification Matrix (WCAG 2.2 AA)

| Requirement | Concrete Implementation |
| --- | --- |
| Programmatic summary | `<figure>` with `<figcaption>` summarizing range, min, max, and trend direction |
| Canvas semantics | `<canvas role="img" aria-label="..." tabIndex={0}>` + live region `<div role="status" aria-live="polite">` |
| Keyboard scrubbing | `ArrowLeft`/`ArrowRight` (step 1 point), `Shift+Arrow` (step 10), `Home`/`End` (first/last) |
| Data table parity | Collapsible "View data table" disclosure or `.sr-only` `<table>` with `<caption>` and scoped `<th>` |
| Reduced motion | Respect `prefers-reduced-motion: reduce`: disable animated transitions and draw final state immediately |
| Zero-baseline integrity | Bar charts MUST start value axis at `0`; truncated baselines are only permissible for line/scatter plots with explicit axis break callouts |
