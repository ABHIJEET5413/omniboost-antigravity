# WCAG 2.1 AA Automated CI Gating & Manual Coverage Playbook

## 1. Automated Accessibility Tool Comparison Matrix

| Tool | Underlying Engine | Best Pipeline Fit | Interactive State Support | Primary Limitation |
| --- | --- | --- | --- | --- |
| **`@axe-core/playwright`** | Deque `axe-core` | PR CI gate across authenticated journeys, modals, tabs, error states | Native (runs after arbitrary Playwright clicks/typing/keyboard events) | Runs per-spec; requires explicit state setup |
| **`pa11y-ci`** | HTML_CodeSniffer + optional `axe` runner | Nightly crawl across 20–200 public/staging sitemap URLs | Basic action scripting (`click`, `wait for`) | Brittle for complex SPA auth or multi-step workflows |
| **Lighthouse CI (`@lhci/cli`)** | Subset of `axe-core` | Release scorecard & trend tracking alongside performance | Single-load URL audit (user flows require scripted config) | Aggregate 0–100 score can mask individual serious violations unless asserted at `error` level |
| **`vitest-axe` / `jest-axe`** | `axe-core` on JSDOM | Fast `< 1s` component unit feedback on ARIA & labels | Component state transitions | Cannot compute CSS layout contrast or real focus visibility (JSDOM lacks layout engine) |

## 2. Automated vs. Manual WCAG 2.1 AA Detection Gap

Automated DOM scanners reliably catch ~30–40% of WCAG 2.1 AA defects. Use this split so teams never confuse a clean CI run with full compliance:

| WCAG 2.1 Criterion | Automated Catch Rate | What CI Can Verify | Mandatory Manual / Screen-Reader Check |
| --- | --- | --- | --- |
| **1.1.1 Non-text Content** | Partial | Presence of `alt` attribute on `<img>` and accessible name on SVG buttons | Whether `alt` prose meaningfully describes the image or correctly uses `alt=""` for decorative graphics |
| **1.4.3 Contrast (Minimum)** | High | Computed text vs. solid background (`>= 4.5:1` normal, `>= 3.0:1` large) | Text overlaid on photographs, CSS gradients, canvas charts, and focus-ring states |
| **1.4.10 Reflow (320px / 400%)** | Low | Horizontal overflow check via Playwright at `320px` viewport | Content truncation, overlapping sticky headers, or lost controls at `200%` text zoom |
| **2.1.1 / 2.1.2 Keyboard & No Trap** | Scripted E2E | `Tab` / `Shift+Tab` traversal, modal focus loop, `Escape` focus return | Custom drag-and-drop, canvas widgets, and screen-reader browse vs. focus mode switching |
| **2.4.3 Focus Order** | Scripted E2E | Deterministic tab sequence matching DOM order | Visual reading order vs. CSS flexbox/grid `order` mismatch |
| **3.3.1 / 3.3.3 Error Identification** | Partial | `aria-invalid="true"` + `aria-describedby` linkage | Clarity of recovery guidance and real NVDA/VoiceOver announcement cadence |
| **4.1.3 Status Messages** | Scripted E2E | Pre-mounted `role="status"` / `aria-live` container updates text | Confirming assistive tech does not interrupt or double-announce rapid updates |

## 3. CI Severity Gating & Temporary Waiver Policy

- **Blocking Violations (`exit 1`)**: Any `axe-core` rule with `impact: 'critical'` or `impact: 'serious'` under tags `['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']`.
- **Advisory Violations (Tracked Warning)**: `moderate` and `minor` violations fail on *new* routes/components and emit PR annotations on legacy pages.
- **Strict Waiver Format**: Temporary exclusions require a dedicated `a11y-waivers.json` entry reviewed by accessibility/frontend owners:
  ```json
  {
    "route": "/legacy-reports",
    "ruleId": "landmark-one-main",
    "ticket": "A11Y-418",
    "owner": "@frontend-platform",
    "expiresOn": "2026-11-15"
  }
  ```
- **Automated Expiration Check**: CI fails if `new Date() > new Date(waiver.expiresOn)` so waivers never silently rot into permanent blind spots.

## 4. Mandatory Companion Manual Screen-Reader Sign-Off (Per Release)

1. **NVDA + Firefox (Windows) & VoiceOver + Safari (macOS)**: Complete top 3 critical journeys using keyboard only (monitor dimmed or eyes off layout).
2. **Heading & Landmark Rotor**: Verify single `<h1>`, no skipped heading levels (`h1 -> h2 -> h3`), and distinct labels on duplicate `<nav>` landmarks (`aria-label`).
3. **200% Text Zoom & `320px` Reflow**: Confirm zero horizontal page scrollbar and zero overlapping buttons or clipped labels.
4. **Reduced Motion & Forced Colors**: Toggle `prefers-reduced-motion: reduce` and Windows High Contrast (`forced-colors: active`) and confirm focus rings and icons stay legible.
