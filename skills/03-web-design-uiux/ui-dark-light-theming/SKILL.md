---
name: ui-dark-light-theming
category: 03-web-design-uiux
tags: [theming, dark-mode, oklch, fouc, color-scheme]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Engineers FOUC-free dark, light, and system theme architectures with perceptually balanced OKLCH luminance ladders and persisted user overrides.
  Use when implementing dark/light/system theme toggles, inline pre-paint anti-FOUC bootstrap scripts, color-scheme browser chrome negotiation, dark-mode surface elevation luminance ladders, OKLCH polarity contrast parity, or localStorage/cookie theme persistence.
  Do not use when authoring multi-brand token taxonomies (use ui-design-system-tokens), running full WCAG screen-reader/keyboard audits (use ui-accessibility-wcag), organizing CSS @layer or Tailwind v4 utility cascades (use ui-css-tailwind-architecture), translating Figma mockups into markup (use ui-figma-to-code), or scoring UI heuristics (use ui-visual-design-critique).
---

# UI Dark & Light Theming

Deliver zero-flicker, perceptually balanced light, dark, and OS-synchronized themes using synchronous pre-paint resolution, native `color-scheme` negotiation, OKLCH contrast parity, and non-pure-black dark elevation surfaces.

## Pre-Flight Inspection Gate

Before modifying document heads, stylesheets, or theme controllers, inspect the target repository:

1. **Locate Root HTML Entry**: Identify `<head>` rendering files (`app/layout.tsx`, `index.html`, `_document.tsx`, `app.html`) and verify whether SSR hydration warnings (`suppressHydrationWarning`) or CSP nonces apply to inline `<script>` tags.
2. **Audit Hardcoded Hex/RGB Colors**: Scan CSS/TSX files for raw `#000000`, `#ffffff`, `bg-white`, `text-black`, or Tailwind `dark:` utilities to determine whether class-based (`.dark`) or attribute-based (`data-theme="dark"`) activation is already wired.
3. **Check Browser Chrome & Scrollbars**: Inspect `:root` for `color-scheme` declarations and verify `<meta name="theme-color" media="...">` entries so native inputs, scrollbars, and mobile status bars match active polarity.
4. **Inspect Storage & Privacy Constraints**: Confirm whether SSR pages need a `theme` cookie (to eliminate hydration drift on first byte) or if client-only `localStorage` with a synchronous `<head>` boot script suffices.

## Deterministic Execution Protocol

Execute these six stages sequentially without skipping pre-paint or elevation checks:

1. **Define Tri-State Theme Contract**:
   - Model user preference strictly as `'light' | 'dark' | 'system'` while separating resolved polarity as `'light' | 'dark'`.
   - Store only the user preference (`theme-preference`) and apply the resolved polarity on `<html>` via `data-theme="dark|light"` plus `style.colorScheme`.
2. **Inject Synchronous Pre-Paint Bootstrap Script**:
   - Place a minified, render-blocking inline `<script>` as the first executable node inside `<head>` before any external stylesheet loads.
   - Read storage inside `try/catch` (assigning `'system'` on SecurityError in sandboxed iframes), evaluate `window.matchMedia('(prefers-color-scheme: dark)').matches`, and synchronously set `document.documentElement.dataset.theme` and `colorScheme`.
3. **Build Non-Halation Dark Elevation Ladder**:
   - Replace pure `#000000` canvas backgrounds with dark charcoal (`oklch(0.145 0.008 260)` / `#0b0d12` range) to eliminate OLED smear and white-on-black text halation for astigmatic readers.
   - Express surface elevation in dark mode by stepping lightness (`L`) upward (`+0.03` to `+0.05` OKLCH `L` per tier) plus crisp `1px` translucent borders (`oklch(1 0 0 / 0.09)`), rather than relying on invisible black drop shadows.
4. **Enforce OKLCH Polarity Contrast Parity**:
   - Map light and dark semantic surface, text, border, and status tokens using the calibration tables in [dark-light-theme-architecture.md](references/dark-light-theme-architecture.md).
   - Reduce chroma (`C`) by 15%–25% on dark-mode saturated accents and status fills so badges and charts remain legible without neon vibration.
5. **Wire Live OS Sync & Cross-Tab Reactivity**:
   - Attach a `MediaQueryList` `'change'` listener when preference equals `'system'` and listen to `window.addEventListener('storage', ...)` so multi-tab sessions flip simultaneously without page reload.
   - Disable CSS color transitions briefly during programmatic theme flips (or apply transitions strictly to interactive controls, never `*`) to prevent 300 ms muddy cross-fade lag across nested containers.
6. **Verify Both Polarities + Forced Colors**:
   - Inspect initial hard reload under throttled 3G/CPU 4x to confirm `0` white-flash frames.
   - Verify contrast ratios across light, dark, and `@media (forced-colors: active)` high-contrast modes.

## Quantitative & Structural Guardrails

- **Zero FOUC Budget**: First-paint polarity must match stored preference or `prefers-color-scheme` within `0 ms` of first paint; pre-paint inline boot script must remain `<= 650 bytes` unminified.
- **Halation Luminance Floor**: Primary dark canvas lightness must sit between `oklch(0.13 ...)` and `oklch(0.18 ...)` (relative luminance `0.008–0.018`), never `#000000` for reading surfaces; primary dark text sits between `oklch(0.92 ...)` and `oklch(0.96 ...)` rather than `#ffffff` glare.
- **Contrast Parity Floor**: Body copy achieves `>= 4.5:1` WCAG AA (`>= 7:1` preferred for long-form dark reading), large headings `>= 3.0:1`, and interactive boundaries/focus rings `>= 3.0:1` in BOTH light and dark themes.
- **Elevation Step Separation**: Adjacent dark surface tiers (canvas -> card -> popover -> tooltip) must differ by `>= 0.03` OKLCH `L` or include a `>= 1px` border meeting `1.35:1` minimum surface separation.
- **Native Chrome Sync**: `:root` declares `color-scheme: light dark`, and `[data-theme="light"]` / `[data-theme="dark"]` explicitly override `color-scheme` so `<select>`, `<input type="date">`, and scrollbars never render inverted.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Resolving dark mode inside React `useEffect`, Vue `onMounted`, or deferred `<script defer>` tags, causing a bright white flash (FOUC) on every dark-mode page load.
- **Strictly Forbidden**: Using `filter: invert(1) hue-rotate(180deg)` as a global dark-mode hack, which corrupts photography, brand colors, shadows, and hardware compositing cost.
- **Strictly Forbidden**: Painting pure `#ffffff` body text onto `#000000` backgrounds or reusing light-mode dark box-shadows unchanged as the sole elevation cue on dark canvases.
- **Strictly Forbidden**: Attaching `transition: background-color 250ms, color 250ms` to the universal `*` selector, causing sluggish desynchronized theme switching and elevated repaint cost.
- **Strictly Forbidden**: Locking users permanently to OS preference without a persisted manual override (`light` / `dark` / `system`) or crashing when `localStorage` throws `QuotaExceededError` / `SecurityError`.

## Progressive References & Worked Example

- OKLCH luminance ladders, CSP-safe pre-paint patterns & native chrome checklist: [references/dark-light-theme-architecture.md](references/dark-light-theme-architecture.md)
- Complete zero-FOUC theme engine (HTML boot script, OKLCH CSS tokens, React controller & tests): [examples/fouc-free-oklch-theme-engine.md](examples/fouc-free-oklch-theme-engine.md)
