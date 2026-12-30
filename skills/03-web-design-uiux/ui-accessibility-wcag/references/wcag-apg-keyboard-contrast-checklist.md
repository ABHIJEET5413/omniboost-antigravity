# WCAG 2.1/2.2 AA & WAI-ARIA APG Keyboard Contract Reference

## 1. WAI-ARIA Authoring Practices (APG) Widget Matrix

| Widget | Required Roles & Attributes | Mandatory Key Bindings | Focus Management Rule |
| --- | --- | --- | --- |
| **Modal Dialog** | `<dialog>` or `role="dialog" aria-modal="true" aria-labelledby` | `Tab`/`Shift+Tab` cycle inside; `Escape` closes | Focus initial interactive element (or heading `tabindex="-1"`); restore exact opener button on close |
| **Tabs** | `role="tablist"`, `role="tab"` (`aria-selected`, `aria-controls`), `role="tabpanel"` (`aria-labelledby`) | `ArrowLeft`/`ArrowRight` (or Up/Down), `Home`, `End`; `Tab` exits tablist to panel | Roving `tabindex`: active tab `0`, inactive tabs `-1` |
| **Combobox** | `role="combobox"` (`aria-expanded`, `aria-controls`, `aria-activedescendant`), `role="listbox"`, `role="option"` | `ArrowDown`/`ArrowUp` highlight option; `Enter` selects; `Escape` collapses | DOM focus stays on `<input>`; active option announced via `aria-activedescendant` |
| **Action Menu** | Trigger `aria-haspopup="menu" aria-expanded aria-controls`; list `role="menu"`, items `role="menuitem"` | `ArrowDown`/`ArrowUp`, `Home`, `End`, `Enter`/`Space` invoke, `Escape` closes | Move focus into menu on open; return focus to trigger button on dismiss |
| **Disclosure / Accordion** | Native `<details>/<summary>` or `<button aria-expanded aria-controls>` | `Enter` or `Space` toggles target region | Keep focus on toggle button; never auto-jump focus away |
| **Live Status Region** | `role="status" aria-live="polite" aria-atomic="true"` (or `role="alert"` for critical errors) | None (non-interactive) | Mount empty container on initial page load BEFORE injecting text so AT registers mutations |

---

## 2. Relative Luminance & WCAG Contrast Verification Math

Per WCAG 2.1 SC 1.4.3 & 1.4.11, compute relative luminance $L$ from normalized sRGB channels $R_{sRGB}, G_{sRGB}, B_{sRGB} \in [0, 1]$:

1. Linearize each channel $C \in \{R, G, B\}$:
   - If $C_{sRGB} \le 0.04045$: $C_{lin} = C_{sRGB} / 12.92$
   - Else: $C_{lin} = ((C_{sRGB} + 0.055) / 1.055)^{2.4}$
2. Luminance: $L = 0.2126 R_{lin} + 0.7152 G_{lin} + 0.0722 B_{lin}$
3. Contrast Ratio: $CR = (L_{lighter} + 0.05) / (L_{darker} + 0.05)$

| Surface / Control Category | WCAG AA Minimum | WCAG AAA Target | Common Failure Case |
| --- | --- | --- | --- |
| Body & Label Copy (`< 24px`) | `4.5 : 1` | `7.0 : 1` | Muted `#94a3b8` placeholder/helper text on `#ffffff` (`2.56:1` FAIL) |
| Large Display Copy (`>= 24px` or `>= 18.66px` bold) | `3.0 : 1` | `4.5 : 1` | Light accent headline over tinted hero gradient |
| Input Borders, Switch Tracks, Focus Rings, Active Icons | `3.0 : 1` | `4.5 : 1` | `#e2e8f0` 1px input borders on `#ffffff` (`1.24:1` FAIL — use `>= #767676` or `#64748b` border) |
| Disabled Controls (`disabled` / `aria-disabled`) | Exempt per SC 1.4.3 | Recommend `>= 2.5:1` | Never disable form submit without explaining why via `aria-describedby` |

---

## 3. WCAG 2.2 New Success Criteria Engineering Checklist

- [ ] **SC 2.4.11 Focus Not Obscured (Minimum — AA)**: Ensure focused elements scrolled into view are never hidden underneath sticky headers or floating cookie bars by setting `html { scroll-padding-block-start: calc(var(--header-height) + 1rem); }`.
- [ ] **SC 2.5.7 Dragging Movements (AA)**: Every drag-and-drop reorder list, slider, or kanban card MUST expose a single-pointer + keyboard alternative (e.g., Move Up / Move Down buttons or numeric input).
- [ ] **SC 2.5.8 Target Size Minimum (AA)**: Interactive controls measure at least `24x24 CSS px` (or have sufficient spacing so a `24px`-diameter circle centered on the target does not intersect another target); prefer `44x44px` on touch surfaces.
- [ ] **SC 3.2.6 Consistent Help (A)**: Help links, chat launchers, or contact channels appear in the same relative order across templates.
- [ ] **SC 3.3.7 Redundant Entry (A)**: Auto-populate previously entered user data within the same session workflow instead of forcing re-entry.
- [ ] **SC 3.3.8 Accessible Authentication (Minimum — AA)**: Never block password managers (`autocomplete="current-password"` enabled, paste events permitted) and avoid cognitive-puzzle CAPTCHAs without WebAuthn/passkey or email-link alternatives.

---

## 4. Screen-Reader Only Utility & Forced-Colors Hardening

```css
/* Visually hidden while preserving accessibility tree exposure */
.sr-only {
  position: absolute;
  inline-size: 1px;
  block-size: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
}

/* Windows High Contrast Mode (forced-colors) focus and border preservation */
@media (forced-colors: active) {
  button,
  a,
  input {
    border: 1px solid CanvasText;
  }

  :focus-visible {
    outline: 3px solid Highlight;
    outline-offset: 2px;
  }
}
```

---

## 5. Pre-Merge Accessibility Gate Commands

| Check Layer | Tool / Command | Blocking Threshold |
| --- | --- | --- |
| Static JSX / HTML Lint | `eslint-plugin-jsx-a11y` (`recommended` + `strict`) | `0` errors |
| DOM Runtime Rules | `@axe-core/playwright` (`wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa`) | `0` violations across light & dark modes |
| Keyboard Journey Test | Playwright `page.keyboard.press('Tab' \| 'ArrowRight' \| 'Escape')` | `100%` of dialogs/tabs reachable & restorable |
| Text Zoom Reflow | Playwright `page.evaluate(() => document.documentElement.style.fontSize = '200%')` | `0` clipped text boxes or horizontal overflow |
