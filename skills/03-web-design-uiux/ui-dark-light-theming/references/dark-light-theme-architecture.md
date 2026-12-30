# Dark & Light Theme Architecture Playbook

Reference specification for FOUC-free polarity resolution, OKLCH dark-mode luminance ladders, native browser chrome synchronization, and SSR/CSP safety.

## 1. Tri-State Polarity Model & Storage Contract

Never collapse user preference and resolved theme into a boolean (`isDark: boolean`). Maintain two distinct layers:

| Layer | Type | Allowed Values | Persistence | Responsibility |
| --- | --- | --- | --- | --- |
| Preference | `ThemePreference` | `'light' \| 'dark' \| 'system'` | `localStorage` key + optional `SameSite=Lax` cookie | Captures explicit user intent or OS delegation |
| Resolved | `ResolvedTheme` | `'light' \| 'dark'` | DOM attribute `data-theme` on `<html>` (ephemeral) | Drives CSS custom properties & `color-scheme` |

### Pre-Paint Resolution Priority Order
1. Explicit stored user preference (`'light'` or `'dark'`) from `localStorage` or SSR cookie.
2. Live media query evaluation (`window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'`) when stored value is `'system'`, absent, or unreadable.
3. Safe fallback to `'light'` when `matchMedia` is unavailable in legacy/headless environments.

## 2. OKLCH Surface Elevation Luminance Ladder

In light mode, elevation communicates height via diffuse downward drop shadows over a light canvas. In dark mode, dark drop shadows vanish into dark canvases; elevation MUST be expressed by stepping surface lightness (`L`) upward toward the viewer while adding subtle top/perimeter hairline borders.

| Elevation Tier | Semantic Role | Light Mode OKLCH (`L C H`) | Dark Mode OKLCH (`L C H`) | Dark Border Hairline |
| --- | --- | --- | --- | --- |
| Tier 0 — Recessed | App sidebar well, code block well | `oklch(0.955 0.004 255)` | `oklch(0.125 0.008 260)` | `oklch(1 0 0 / 0.06)` |
| Tier 1 — Base Canvas | Page background (`<body>`) | `oklch(0.985 0.002 255)` | `oklch(0.155 0.009 260)` | `oklch(1 0 0 / 0.08)` |
| Tier 2 — Raised Surface | Cards, panels, table containers | `oklch(1.000 0.000 0)` | `oklch(0.195 0.010 260)` | `oklch(1 0 0 / 0.11)` |
| Tier 3 — Floating Overlay | Dropdowns, popovers, dialogs | `oklch(1.000 0.000 0)` | `oklch(0.240 0.011 260)` | `oklch(1 0 0 / 0.15)` |
| Tier 4 — High Emphasis | Tooltips, active command bars | `oklch(0.210 0.012 260)` | `oklch(0.295 0.012 260)` | `oklch(1 0 0 / 0.20)` |

### Why OKLCH Replaces HSL/RGB for Polarity Parity
- **Uniform Perceived Lightness**: Two hues with `L = 0.72` in OKLCH exhibit nearly identical visual brightness, whereas `hsl(60, 90%, 50%)` (yellow) and `hsl(240, 90%, 50%)` (blue) differ dramatically in relative luminance.
- **Chroma Desaturation Rule**: Saturated light-mode accents (`C = 0.18–0.22`) vibrate painfully against dark backgrounds. Multiply chroma by `0.78–0.85` and raise lightness `L` by `+0.12` to `+0.18` for dark-mode interactive accents and status text.

## 3. Text & Semantic Status Contrast Parity Matrix

| Token | Light Mode Value | Dark Mode Value | Target Contrast vs Tier 1/2 |
| --- | --- | --- | --- |
| `--fg-primary` | `oklch(0.185 0.012 260)` | `oklch(0.935 0.006 260)` | `>= 12.0:1` (avoids `#000`/`#fff` glare) |
| `--fg-secondary` | `oklch(0.415 0.014 260)` | `oklch(0.745 0.010 260)` | `>= 6.2:1` |
| `--fg-muted` | `oklch(0.510 0.012 260)` | `oklch(0.640 0.010 260)` | `>= 4.6:1` (never drop below `4.5:1`) |
| `--accent-fg` | `oklch(0.460 0.175 255)` | `oklch(0.740 0.140 255)` | `>= 5.5:1` |
| `--danger-fg` | `oklch(0.480 0.195 25)` | `oklch(0.735 0.155 25)` | `>= 5.2:1` |
| `--success-fg` | `oklch(0.430 0.145 152)` | `oklch(0.750 0.130 152)` | `>= 5.4:1` |
| `--focus-ring` | `oklch(0.520 0.190 255)` | `oklch(0.760 0.155 255)` | `>= 3.5:1` against adjacent surface |

## 4. Native Browser Chrome, Media & `light-dark()` Support

1. **CSS `color-scheme` Propagation**:
   - Declare `:root { color-scheme: light dark; }`, `[data-theme="light"] { color-scheme: light; }`, `[data-theme="dark"] { color-scheme: dark; }`.
   - Native scrollbars, `<select>` popups, `<input type="date">`, checkboxes, and selection highlights automatically adopt active polarity.
2. **Modern CSS `light-dark()` Function**:
   - When targeting Baseline 2024+ browsers (`Chrome >= 123`, `Firefox >= 120`, `Safari >= 17.5`), tokens can use `color: light-dark(oklch(0.185 0.012 260), oklch(0.935 0.006 260))` once `color-scheme` is explicitly toggled on `:root`.
   - For broader browser compatibility, mirror tokens inside `[data-theme="dark"]` and `@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { ... } }`.
3. **Raster Media & Illustration Dimming**:
   - Bright white-background product screenshots in dark mode cause sudden luminance shock. Apply `[data-theme="dark"] img[data-dim-dark="true"] { filter: brightness(0.88) contrast(1.04); }` selectively (never globally on logos or color-calibrated photos).
4. **CSP & SSR Hydration Discipline**:
   - Under strict `Content-Security-Policy: script-src 'self' 'nonce-...'`, attach the request nonce or SHA-256 hash to the pre-paint `<script>` tag instead of enabling `'unsafe-inline'`.
   - In Next.js / React SSR apps, place `suppressHydrationWarning` strictly on `<html>` (never on `<body>` or leaf components) when `data-theme` is mutated pre-hydration.
   - To make SSR HTML match user preference on byte 1, mirror the choice into a non-HttpOnly `theme` cookie (`Max-Age=31536000; Path=/; SameSite=Lax`) read on the server to emit `<html data-theme="...">`.

## 5. Forced Colors & Print Media Safeguards

- Under `@media (forced-colors: active)`, remove custom surface gradients and preserve explicit `1px solid CanvasText` or `ButtonBorder` outlines so Windows High Contrast users retain crisp card and button boundaries.
- Under `@media print`, force `[data-theme="dark"]` back to light ink on white paper (`background: #ffffff; color: #111111; color-scheme: light`) so printed invoices and docs do not waste toner.
