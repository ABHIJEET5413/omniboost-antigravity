---
name: qa-a11y-automated-audits
category: 07-testing-qa
tags: [accessibility, axe-core, wcag-aa, pa11y]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Establishes automated WCAG 2.1 AA accessibility CI gates using axe-core,
  @axe-core/playwright, Pa11y, and Lighthouse a11y alongside keyboard navigation
  assertions, ARIA live-region verification, and mandatory manual screen-reader audits.
  Use when wiring automated WCAG 2.1 AA accessibility gates in CI with axe-core,
  @axe-core/playwright, Pa11y, or Lighthouse a11y, asserting zero critical or serious
  axe violations across interactive DOM states, verifying keyboard tab-order and focus
  traps, testing aria-live announcements, or pairing CI scans with manual screen-reader
  verification checklists.
  Do not use when designing accessible component markup and ARIA patterns during initial
  UI authoring (use ui-accessibility-wcag), diffing rendered pixel screenshots across
  viewports (use qa-visual-regression-testing), scripting general functional browser
  journeys (use qa-e2e-playwright-cypress), diagnosing nondeterministic CI flakes
  (use qa-flaky-test-forensics), or performing pre-release adversarial security audits
  (use core-05-adversarial-qa).
---

# QA — Automated Accessibility Audits

Ship zero regressions in keyboard operability, contrast, semantics, and assistive announcements by embedding deterministic WCAG 2.1 AA checks directly into CI. Because static and DOM scanners detect only ~30–40% of real accessibility barriers, pair every automated `axe-core` gate with interactive state scans, scripted keyboard focus specs, and a structured manual screen-reader checklist.

## Pre-Flight Inspection Gate

Before configuring accessibility scanners or thresholds:

1. **Map Critical User Flows & DOM States**: List core routes (auth, checkout, search, settings, tables) AND every interactive overlay state—expanded dropdowns, open modals/drawers, inline form validation errors, toast alerts, and dark-theme variants.
2. **Choose Scanner Stack**: Match the pipeline stage to [references/wcag-ci-gating-playbook.md](references/wcag-ci-gating-playbook.md) (`@axe-core/playwright` for authenticated interactive states, `pa11y-ci` for sitemap crawls, Lighthouse CI for aggregate release scorecards).
3. **Establish Legal & Conformance Target**: Lock target standard tags explicitly (`['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']`, adding `'wcag22aa'` for focus-not-obscured and target-size checks where required).

## Deterministic Execution Protocol

1. **Step 1 — Audit Initial AND Interactive DOM States**:
   - Run `AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()` on initial page load AND after triggering modals, accordions, validation error states, and dynamic search results.
   - Scope `.exclude()` strictly to vetted third-party iframes accompanied by a tracked remediation ticket—never exclude first-party application containers.
2. **Step 2 — Gate on Severity with Actionable Diff Output**:
   - Fail CI unconditionally on any violation whose `impact` is `critical` or `serious` (`count === 0`).
   - Print violation ID, WCAG criterion tag, target CSS selector, failure summary, and help URL directly in test output and attach JSON/SARIF artifacts for PR triage.
3. **Step 3 — Automate Keyboard Operability & Focus Management**:
   - Drive real `Tab`, `Shift+Tab`, `Enter`, `Space`, `Escape`, and arrow keys across navigation menus, dialogs, and comboboxes.
   - Assert visible focus indicators, modal focus trapping (`document.activeElement` remains inside dialog), and exact focus restoration to the invoking trigger button upon modal close.
4. **Step 4 — Verify ARIA Live Regions & Error Announcements**:
   - Assert toast notifications, async loading transitions, and form validation summaries mount inside an already-present `role="status"` (`aria-live="polite"`) or `role="alert"` (`aria-live="assertive"`) region so screen readers actually announce updates.
5. **Step 5 — Pair CI Gates with Manual Screen-Reader Sign-Off**:
   - Attach a concise release verification checklist covering the 60–70% of criteria automation cannot prove (meaningful `alt` prose, logical reading order under NVDA/VoiceOver, 200% zoom reflow without horizontal scroll, and captions/transcripts).

## Quantitative & Structural Guardrails

- **Zero High-Severity Violations**: Every gated route and interactive state MUST assert `0` `critical` and `0` `serious` `axe-core` violations across WCAG 2.1 AA tags.
- **Color Contrast Ratios**: Normal body text MUST verify `>= 4.5:1` contrast; large text (`>= 18pt` or `>= 14pt` bold) and UI boundaries/focus rings MUST verify `>= 3.0:1` across both light and dark themes.
- **Keyboard Focus Invariants**: Every interactive control MUST be reachable via `Tab` with `0` keyboard traps outside active modals; closing any dialog MUST restore focus to its trigger within `1` tick.
- **Explicit Coverage Disclosure**: Every automated accessibility report MUST state that automated checks cover ~30–40% of WCAG 2.1 AA criteria and reference the companion manual screen-reader matrix.
- **Time-Boxed Rule Waivers**: Any temporary `disableRules()` waiver for legacy debt MUST include an issue ID and expiration date `<= 14` days; global `color-contrast` or `label` rule disables are disallowed.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Claiming "100% WCAG 2.1 AA compliant" solely from a green `axe-core` or Lighthouse `100` score without manual screen-reader and keyboard-flow verification.
- **Strictly Forbidden**: Disabling core axe rules (`color-contrast`, `button-name`, `label`, `aria-valid-attr-value`) globally to force a passing CI pipeline.
- **Strictly Forbidden**: Scanning only the unauthenticated landing page while skipping modals, form error states, tables, and authenticated account workflows.
- **Strictly Forbidden**: Injecting `aria-live` container elements dynamically at the same moment as their text content (many screen readers drop announcements unless the live region already existed in the DOM).
- **Strictly Forbidden**: Simulating clicks on invisible elements (`force: true`) in keyboard specs instead of navigating via real `page.keyboard.press('Tab')` and `Enter`.

## Progressive References & Worked Example

- WCAG 2.1 AA scanner matrix, automation gap table & waiver rules: [references/wcag-ci-gating-playbook.md](references/wcag-ci-gating-playbook.md)
- Complete worked example (`@axe-core/playwright` multi-state gate, keyboard focus-trap spec & NVDA/VoiceOver sign-off): [examples/axe-playwright-keyboard-ci-gate.md](examples/axe-playwright-keyboard-ci-gate.md)
