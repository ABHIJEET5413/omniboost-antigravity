---
name: ui-accessibility-wcag
category: 03-web-design-uiux
tags: [wcag-aa, aria-patterns, keyboard-navigation, focus-management, contrast]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces WCAG 2.1/2.2 Level AA engineering compliance through semantic HTML landmarks, WAI-ARIA
  Authoring Practices widget contracts, roving tabindex, modal focus trapping and restoration,
  skip links, and verified color contrast ratios.
  Use when remediating WCAG 2.1 or 2.2 AA violations, implementing WAI-ARIA Authoring Practices
  dialogs, tabs, comboboxes, or menus, wiring roving tabindex keyboard navigation, trapping and
  restoring focus, adding skip-to-content links, or verifying 4.5:1 text and 3:1 UI contrast.
  Do not use when designing multi-step form validation UX flows (use ui-forms-validation-ux),
  implementing dark/light color-scheme toggles (use ui-dark-light-theming), engineering compositor
  animation curves (use ui-motion-microinteractions), tuning webfont scales and WOFF2 loading
  (use ui-typography-hierarchy), or running subjective aesthetic critiques (use ui-visual-design-critique).
---

# UI Accessibility WCAG

## Pre-Flight Inspection Gate

Before editing markup, ARIA attributes, or focus handlers, capture an objective accessibility baseline:

1. **Map Document Landmarks & Heading Outline**: Inspect `<header>`, `<nav>`, `<main>`, `<aside>`, `<footer>`, and `<h1>`–`<h6>` hierarchy. Verify every page exposes exactly one `<main>` landmark, one `<h1>`, and zero skipped heading levels.
2. **Audit Interactive Semantics**: Flag every `<div onClick>`, `<span role="button">`, or anchor lacking `href` that duplicates native `<button>`, `<a href>`, `<input>`, or `<dialog>` behavior.
3. **Evaluate Contrast & Target Geometries**: Measure foreground/background luminance ratios on default, hover, focus, and disabled controls, plus interactive hit-box dimensions against WCAG 2.2 SC 2.5.8 (`>= 24x24 CSS px`).
4. **Trace Keyboard Tab Sequence**: Walk the page exclusively with `Tab`, `Shift+Tab`, `Enter`, `Space`, `Escape`, and arrow keys to uncover invisible focus rings, keyboard traps, or unreachable popovers.

## Deterministic Execution Protocol

Apply native HTML semantics first and WAI-ARIA Authoring Practices Guide (APG) state machines second:

1. **Landmarks, Skip Links & Accessible Names**:
   - Insert `<a class="skip-link" href="#main-content">Skip to main content</a>` as the first focusable DOM node; visually conceal off-screen until `:focus-visible`, then bring cleanly into viewport with `>= 4.5:1` contrast.
   - Give duplicate landmarks distinct names (`<nav aria-label="Primary">`, `<nav aria-label="Breadcrumbs">`).
   - Require every icon-only control to expose an accessible name via `aria-label` or `.sr-only` text, and mark decorative `<svg>` elements `aria-hidden="true" focusable="false"`.
2. **APG Composite Widget Keyboard Contracts**:
   - **Modal Dialogs**: Prefer native `<dialog>` opened with `.showModal()` (automatic inert backdrop + Escape close). For custom dialogs, apply `role="dialog" aria-modal="true" aria-labelledby`, set `inert` on background siblings, trap `Tab`/`Shift+Tab` inside focusable nodes, and restore focus to `previouslyFocusedElement` on close.
   - **Tabs (`tablist` / `tab` / `tabpanel`)**: Implement roving `tabindex` (`0` on active tab, `-1` on inactive tabs), horizontal `ArrowLeft`/`ArrowRight` (or `ArrowUp`/`ArrowDown` for vertical tabs), `Home`, and `End` movement, syncing `aria-selected` and `aria-controls`.
   - **Combobox / Autocomplete**: Bind `role="combobox"`, `aria-expanded`, `aria-controls`, `aria-autocomplete="list"`, and track highlighted option via `aria-activedescendant` while keeping DOM focus on the text input.
3. **Focus Visibility & Live Announcements**:
   - Never strip outlines with `outline: none` without a replacement `:focus-visible` indicator meeting WCAG 2.2 SC 2.4.11/2.4.13 (`>= 2px` perimeter, `>= 3:1` contrast against adjacent colors, zero occlusion behind sticky headers via `scroll-margin-top`).
   - Route non-blocking status feedback (saved toast, filter count change) to a pre-mounted `role="status" aria-live="polite" aria-atomic="true"` node; reserve `role="alert"` exclusively for urgent blocking faults.
4. **Automated & Manual Verification**:
   - Run `@axe-core/playwright` (or `axe-core`) with `['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']` tags and verify `0` critical/serious violations plus scripted keyboard tab/escape assertions.

## Quantitative & Structural Guardrails

| WCAG 2.1/2.2 Criterion | Numeric Requirement | Mechanical Check |
| --- | --- | --- |
| SC 1.4.3 Contrast (Normal Text) | `>= 4.5:1` luminance ratio (`< 18pt` / `< 24px`, or `< 14pt` bold) | Relative luminance formula check on computed colors |
| SC 1.4.3 Contrast (Large Text) | `>= 3.0:1` luminance ratio (`>= 24px` regular or `>= 18.66px` bold) | Automated contrast audit across themes |
| SC 1.4.11 Non-Text Contrast | `>= 3.0:1` for input borders, focus rings, icons, active toggles, chart bars | Computed border/outline vs adjacent surface check |
| SC 2.4.11 / 2.4.13 Focus Appearance | `>= 2px` visible `:focus-visible` ring, `0%` obscured by sticky bars | `scroll-margin-block-start` >= sticky header height |
| SC 2.5.8 Target Size (Minimum) | `>= 24x24 CSS px` interactive hit box (target `44x44px` on touch controls) | Bounding box assertion in Playwright |
| SC 1.4.4 / 1.4.12 Resize & Spacing | Readable at `200%` zoom + `1.5x` line-height, `0.12em` letter-spacing without clipping | Zero `overflow: hidden` fixed-height text wrappers |

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Clickable `<div>` or `<span>` Controls**: Attaching `onClick` to non-interactive elements strips Enter/Space activation, Tab reachability, and screen-reader role announcements; always render `<button type="button">` or `<a href>`.
- **Blanket `outline: none` / `outline: 0` Resets**: Erasing browser focus indicators breaks sighted keyboard navigation; customize `:focus-visible` with high-contrast `outline` + `outline-offset`.
- **Positive `tabindex` Values (`tabindex="1"`, `"5"`)**: Hardcoding positive tab indices hijacks natural DOM order and creates disorienting jumps; use only `tabindex="0"` (natural order) or `tabindex="-1"` (programmatic/roving focus).
- **Redundant or Conflicting ARIA Over Native HTML**: Writing `<button role="button" tabindex="0">` or `<a role="button" href="/x">` duplicates or contradicts implicit semantics; follow the First Rule of ARIA.
- **Unrestored Focus After Modal Dismissal**: Leaving focus stranded on `document.body` after closing a modal or drawer forces keyboard users to tab through the entire header again.
- **Color-Only State Signaling**: Communicating error, success, or selected states exclusively through red/green hue shifts fails colorblind users (SC 1.4.1); always pair hue with an icon, text label, or pattern.

## Progressive References & Worked Example

- Read [references/wcag-apg-keyboard-contrast-checklist.md](references/wcag-apg-keyboard-contrast-checklist.md) for the WAI-ARIA APG keyboard matrix (Dialog, Tabs, Combobox, Menu, Disclosure), relative luminance math, and WCAG 2.2 AA audit checklist.
- Read [examples/accessible-command-dialog-and-tabs.md](examples/accessible-command-dialog-and-tabs.md) for a complete accessible modal dialog with focus trapping/restoration, roving-tabindex tabs, skip link, and a passing `@axe-core/playwright` verification suite.
