---
name: ui-motion-microinteractions
category: 03-web-design-uiux
tags: [css-animation, gpu-compositing, spring-physics, reduced-motion, microinteractions]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Engineers jank-free 60/120fps UI motion and tactile micro-interactions strictly on the GPU
  compositor thread using transform and opacity, calibrated 150-300ms easing curves, spring
  physics, FLIP geometry, and mandatory prefers-reduced-motion fallbacks.
  Use when choreographing interactive transitions, GPU-composited transform or opacity keyframes,
  spring-physics tactile feedback, FLIP layout animations, View Transitions API choreography, or
  authoring prefers-reduced-motion accessibility fallbacks.
  Do not use when designing static loading skeletons or async fetch placeholders (use
  ui-async-states-skeletons), implementing WCAG ARIA focus traps and landmarks (use
  ui-accessibility-wcag), building responsive CSS Grid page shells (use ui-responsive-grid-layout),
  structuring conversion hero sections (use ui-landing-page-conversion), or performing aesthetic
  design critiques (use ui-visual-design-critique).
---

# UI Motion & Microinteractions

## Pre-Flight Inspection Gate

Before introducing keyframes, transitions, or physics hooks into any interface, run this performance and accessibility inspection:

1. **Audit Animated CSS Properties**: Scan existing `@keyframes` and `transition` rules for layout-triggering properties (`top`, `left`, `right`, `bottom`, `width`, `height`, `margin`, `padding`, `font-size`) or paint-heavy properties (`box-shadow`, `background-position`, `filter: blur()` on large layers).
2. **Check Motion Preference Plumbing**: Verify whether `@media (prefers-reduced-motion: reduce)` already governs global duration tokens or animation wrappers, and inspect JS motion libraries (WAAPI, Motion/Framer Motion, CSS View Transitions) for reduced-motion hooks.
3. **Measure Frame Budget & Layer Count**: Identify target refresh rate (`16.67ms` frame budget at 60Hz, `8.33ms` at 120Hz ProMotion) and audit active `will-change` declarations so compositor VRAM stays bounded.
4. **Confirm Interaction Interruptibility**: Verify whether triggers (drawers, tabs, dropdowns, toggles) can be rapidly re-triggered mid-flight; every UI transition must reverse cleanly without snapping or queuing stale callbacks.

## Deterministic Execution Protocol

Design motion purely to clarify spatial causality, confirm input receipt, and maintain visual continuity — never as decorative delay:

1. **Lock to Compositor-Only Properties**:
   - Animate exclusively `transform` (`translate3d`, `scale`, `rotate`), `opacity`, and hardware-composited `clip-path` paths.
   - Replace height/width accordions with CSS Grid `grid-template-rows: 0fr -> 1fr` (short content) or FLIP (`First`, `Last`, `Invert`, `Play`) transform inversions via Web Animations API (`element.animate()`).
   - Replace animated `box-shadow` elevations with a pre-rendered `::after` pseudo-element carrying the target shadow whose `opacity` fades `0 -> 1`.
2. **Calibrate Durations & Asymmetric Easing**:
   - **Micro-tactile feedback** (button press, checkbox tick, switch thumb): `120ms–160ms`, `cubic-bezier(0.2, 0, 0, 1)` or critically damped spring (`stiffness: 500, damping: 32, mass: 1`).
   - **Element enter / reveal** (popover, dropdown, dialog): `180ms–240ms`, ease-out (`cubic-bezier(0.16, 1, 0.3, 1)` — fast initial acceleration, soft landing).
   - **Element exit / dismiss**: `120ms–180ms` (`~70%` of enter duration), ease-in (`cubic-bezier(0.4, 0, 1, 1)` — exits must feel brisk and never hold up user intent).
   - **Large spatial shift** (drawer slide, shared-element FLIP, tab indicator): `240ms–300ms`, `cubic-bezier(0.22, 1, 0.36, 1)` or subtle underdamped spring (`damping ratio ζ = 0.78–0.88`).
3. **Enforce Interruptible State Machines & `will-change` Hygiene**:
   - Cancel active `Animation` instances via `anim.cancel()` or blend from `getComputedStyle` before starting a reverse animation so rapid clicks never stutter.
   - Promote compositor layers transiently (only during active interaction or on the moving indicator element); never sprinkle permanent `will-change: transform` across hundreds of static list rows.
4. **Ship First-Class `prefers-reduced-motion: reduce` Fallbacks**:
   - Reduced motion means *reduced vestibular movement*, not zero state feedback: replace large translations, parallax, bounces, and zooms with crisp `100ms–150ms` opacity cross-fades or instant state swaps (`duration: 0.01ms` when animations must still fire `animationend` / `transitionend` events).

## Quantitative & Structural Guardrails

| Motion Metric | Mandatory Limit | Verification Method |
| --- | --- | --- |
| Main-Thread Layout Reflows During Motion | `0` forced reflows/frame during active animation playback | Chrome DevTools Performance trace shows `0` purple Layout events mid-transition |
| Frame Pacing | `<= 8.3ms` scripting+paint per frame (`>= 60fps`, zero dropped frames > 2) | DevTools Frame Rendering Stats / FPS meter during repeated toggle stress test |
| Micro-Interaction Duration Ceiling | `120ms–300ms` for all UI controls; `<= 400ms` for full-viewport sheets | Static CSS token audit on `--motion-duration-*` |
| Stagger Cap | `<= 25ms–40ms` per item, total cumulative stagger `<= 180ms` | Verify 20-item list does not stall `800ms` waiting for row 20 |
| Active `will-change` Layer Ceiling | `<= 5` simultaneously promoted compositor layers per viewport | Layers panel audit confirms GPU texture memory `< 24 MB` |
| Reduced-Motion Coverage | `100%` of keyframes, WAAPI calls, and CSS transitions respect `prefers-reduced-motion: reduce` | Automated `page.emulateMedia({ reducedMotion: 'reduce' })` Playwright check |

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Animating Geometric Layout Properties**: Transitioning `top`, `left`, `width`, `height`, `margin`, or `padding` forces main-thread Layout + Paint every frame and drops mobile devices below 30fps.
- **Unconditional `transition: all 0.3s ease`**: Implicitly animates accidental properties (`width` during window resize, theme colors, borders) and leaks jank; always enumerate explicit properties (`transition: transform 200ms ..., opacity 160ms ...`).
- **Sluggish Decorative Delays (`>= 500ms` on Menus/Modals)**: Slowing down frequent workflow actions like opening a dropdown or command bar feels broken and inflates perceived latency.
- **Linear Easing on Physical UI Elements**: Applying `linear` timing to drawers, pills, or modals produces robotic motion; reserve `linear` strictly for continuous progress spinners, marquee loops, and scroll-linked scrubbing.
- **Global `will-change: transform` on `*` or List Items**: Forces browser GPU rasterization for every DOM node, exhausting mobile GPU memory and causing blank tiles or tab crashes.
- **Ignoring `prefers-reduced-motion: reduce`**: Playing large slide, parallax, or zoom animations when the OS requests reduced motion causes vestibular nausea and violates WCAG 2.1 SC 2.3.3.

## Progressive References & Worked Example

- Read [references/compositor-motion-choreography-spec.md](references/compositor-motion-choreography-spec.md) for the browser rendering pipeline cost table, cubic-bezier & spring-physics calibration formulas, FLIP algorithm steps, and reduced-motion event safety rules.
- Read [examples/gpu-composited-drawer-and-segmented-pill.md](examples/gpu-composited-drawer-and-segmented-pill.md) for a complete 120fps slide-over drawer + FLIP sliding segmented control using WAAPI, interruptible animations, `prefers-reduced-motion` cross-fades, and a Playwright verification harness.
