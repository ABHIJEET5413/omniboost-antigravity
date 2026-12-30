# GPU-Composited Motion & Choreography Specification

## 1. Browser Rendering Pipeline Cost Table

Every CSS property enters the browser frame pipeline at a specific stage. Keep interactive UI motion strictly in the **Composite Only** column.

| Pipeline Stage Triggered | CSS Properties | 60Hz / 120Hz Cost | Permitted in UI Transitions? |
| --- | --- | --- | --- |
| **Composite Only (GPU)** | `transform`, `opacity`, `clip-path` (basic shapes), `translate`/`scale`/`rotate` | `< 0.5ms` GPU matrix update | **YES — Primary target** |
| **Paint + Composite** | `color`, `background-color`, `border-color`, `fill`, `stroke` | `1–3ms` small surface repaint | **YES — Only for micro hover/focus color shifts (`<= 150ms`)** |
| **Heavy Paint (Avoid)** | `box-shadow`, `filter: blur()`, `backdrop-filter`, `background-position` | `6–20ms` rasterization spike | **NO — Pre-render on `::after` and animate `opacity`** |
| **Layout + Paint + Composite** | `width`, `height`, `top`, `left`, `margin`, `padding`, `font-size`, `border-width` | `12–40ms` full subtree reflow | **FORBIDDEN — Replace with `transform` or FLIP** |

---

## 2. Duration & Easing Calibration Table

| Motion Archetype | Enter Duration | Exit Duration | Recommended Easing Curve | Rationale |
| --- | --- | --- | --- | --- |
| Tactile press / toggle thumb | `120ms` | `100ms` | `cubic-bezier(0.2, 0, 0, 1)` | Instantaneous response matches physical detent |
| Tooltip / popover / menu | `160ms` | `120ms` | Enter: `cubic-bezier(0.16, 1, 0.3, 1)` / Exit: `cubic-bezier(0.4, 0, 1, 1)` | Crisp emergence, rapid dismissal out of user's way |
| Modal dialog scale+fade | `200ms` | `150ms` | `cubic-bezier(0.16, 1, 0.3, 1)` (`scale(0.96 -> 1)`) | Subtle 4% scale preserves optical stability |
| Slide-over drawer / sheet | `260ms` | `200ms` | `cubic-bezier(0.22, 1, 0.36, 1)` | Larger travel distance needs extra deceleration tail |
| Shared-element FLIP pill | `220ms` | `220ms` | CSS `linear(...)` spring approx or `cubic-bezier(0.22, 1, 0.36, 1)` | Tracks spatial shift cleanly between siblings |

### Spring Physics Damping Ratio Reference
For a damped harmonic oscillator with stiffness $k$, damping $c$, and mass $m$:
$$\zeta = \frac{c}{2\sqrt{k \cdot m}}$$
- **Critically damped ($\zeta = 1.0$)**: Zero overshoot — ideal for enterprise drawers, tooltips, and form validation reveals (e.g., $k=400, m=1 \implies c=40$).
- **Lightly underdamped ($\zeta = 0.80–0.88$)**: Micro-tactile bounce (`< 3%` overshoot) — ideal for segmented control pills and toggle switches (e.g., $k=450, m=1 \implies c=34–37$).
- **Over-bouncy ($\zeta < 0.65$)**: Distracting oscillation — forbidden in productivity/SaaS interfaces.

---

## 3. Four-Step FLIP Algorithm (Zero Layout Thrashing)

Use FLIP whenever an element changes DOM container, flex order, or size (such as a sliding active tab indicator or reordered card):

1. **First**: Measure the origin geometry via `const first = el.getBoundingClientRect()`.
2. **Last**: Mutate the DOM / class state to its final resting layout and immediately measure `const last = el.getBoundingClientRect()`.
3. **Invert**: Compute deltas (`dx = first.left - last.left`, `dy = first.top - last.top`, `sx = first.width / last.width`, `sy = first.height / last.height`).
4. **Play**: Run a single compositor-thread Web Animation from `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})` to `none` using `transformOrigin: 'top left'`.

---

## 4. `prefers-reduced-motion: reduce` Implementation Rules

| Interactive Pattern | Default Motion | Reduced-Motion Replacement |
| --- | --- | --- |
| Slide-over drawer (`translateX(100%) -> 0`) | `260ms` transform slide + backdrop fade | `120ms` opacity cross-fade in place (zero translation) |
| Modal entrance (`scale(0.96) translateY(8px)`) | `200ms` scale + translate + opacity | `120ms` opacity fade only |
| Segmented pill FLIP slider | `220ms` sliding highlight pill | `0ms` instant state transfer (or `100ms` opacity cross-fade) |
| JS `transitionend` / `animationend` listeners | Waits for `200ms` transition | Set `transition-duration: 0.01ms` (NOT `0s`) OR branch cleanly in JS via `window.matchMedia('(prefers-reduced-motion: reduce)').matches` so state machines never deadlock |

---

## 5. Compositor Audit Checklist

- [ ] Zero `@keyframes` or `transition` rules target `top`, `left`, `right`, `bottom`, `width`, `height`, `margin`, or `padding`.
- [ ] Every `transition` explicitly enumerates property names (zero `transition: all`).
- [ ] Every JS-driven `element.animate()` stores its `Animation` handle and calls `activeAnim?.cancel()` on re-entry to guarantee interruptibility.
- [ ] `will-change: transform` is scoped exclusively to active moving indicators or removed on `finish`/`cancel`.
- [ ] Shadow transitions fade a pseudo-element's `opacity` rather than recalculating `box-shadow` spread/blur per frame.
- [ ] `prefers-reduced-motion: reduce` is tested in headless Chromium with `page.emulateMedia({ reducedMotion: 'reduce' })`.
