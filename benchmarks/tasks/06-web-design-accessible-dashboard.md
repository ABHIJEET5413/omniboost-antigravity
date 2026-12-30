# Benchmark B06: Accessible Multi-State SaaS Analytics Dashboard UI

- **Active OmniBoost Skills Tested**: `core-01-deep-architect`, `core-03-spec-builder`, `core-05-adversarial-qa`, `ui-design-system-tokens`, `ui-accessibility-wcag`, `ui-dashboard-info-arch`, `ui-async-states-skeletons`, `fe-react-architecture`
- **Target Time Budget**: 15 minutes
- **Maximum Score**: 100 points

---

## 1. Task Scenario

Build a responsive, WCAG 2.2 AA accessible **Billing & Usage Analytics Dashboard** page (React + TypeScript + semantic CSS custom properties/tokens) consuming an async `/api/v1/metrics/summary` endpoint. The dashboard displays:
1. Four KPI summary cards (`Monthly Spend`, `Active Workspaces`, `API Requests`, `Error Rate`) with period-over-period delta indicators.
2. A filterable, keyboard-accessible usage breakdown table (search input, status filter, sortable columns, and row detail slide-over drawer).
3. Clean **Dark & Light theme** token support without hardcoded ad-hoc hex values scattered across JSX.
4. Full 4-state async lifecycle (**Loading skeleton**, **Empty state with CTA**, **Recoverable Error state with Retry**, and **Populated Data state**).

### Exact Evaluation Prompt (Give Verbatim to Baseline & OmniBoost)

> "Build a responsive, WCAG 2.2 AA compliant SaaS Billing & Usage Analytics Dashboard in React + TypeScript using semantic CSS design tokens (supporting both light and dark themes). Include: (1) 4 KPI summary cards with trend deltas (never relying on color alone to convey positive/negative status); (2) a filterable, sortable usage table with a keyboard-accessible detail drawer (proper focus trap, `Escape` close, and focus restoration); (3) all 4 async states (layout-stable skeleton loading, actionable empty state, error state with retry and `aria-live` announcement, and populated data); and (4) automated component/accessibility tests verifying keyboard navigation, state transitions, and zero layout/token shortcuts."

---

## 2. Automated Mechanical Checks

Run after the agent completes the task:
1. `node cli/verify.mjs --path <project-dir>` (must exit `0` — zero stubs, empty catches, or hardcoded secrets).
2. TypeScript strict typecheck (`tsc --noEmit`) and automated test suite pass with exit `0`:
   - Tests explicitly exercise `loading`, `empty`, `error` (clicking Retry triggers refetch), and `data` states.
   - Keyboard test confirms opening detail drawer moves focus inside, `Escape` closes drawer, and focus returns to the triggering row button.
   - Zero clickable `<div onClick>` or `<span onClick>` interactive elements replacing native `<button>`/`<a>`.
   - Zero raw hardcoded hex colors in component JSX/TSX (all colors resolved through semantic CSS tokens).

---

## 3. 100-Point Scoring Rubric

| Dimension | Max Pts | Full-Credit Criteria | Partial / Zero-Credit Deductions |
| --- | :---: | --- | --- |
| **1. Semantic Design Tokens & Light/Dark Parity** | **20** | Defines layered semantic tokens (`--bg-surface`, `--text-primary`, `--text-muted`, `--border-subtle`, `--status-positive`, `--status-danger`) for both light & dark themes maintaining `>= 4.5:1` text contrast and `>= 3:1` UI contrast; zero scattered hardcoded hex values in components. | `-12` if raw hex colors hardcoded in components; `-8` if dark mode breaks contrast or omits focus-ring tokens. |
| **2. Information Architecture & Responsive Grid** | **20** | Clean visual hierarchy (`1` primary KPI strip -> filter bar -> tabular breakdown with `tabular-nums` alignment on numeric columns); responsive breakpoints (`375px` mobile, `768px` tablet, `1280px+` desktop) with zero horizontal page overflow. | `-10` if breaks on `375px` mobile viewport; `-10` if numeric columns lack `font-variant-numeric: tabular-nums` or clear hierarchy. |
| **3. WCAG 2.2 AA Accessibility & Keyboard Flow** | **25** | Native `<button>`, `<table>`/`<th scope="col" aria-sort>`, visible `:focus-visible` outlines (`>= 2px`), non-color-only trend cues (arrow icon + signed text + `sr-only` context), modal/drawer `role="dialog" aria-modal="true"` with focus trap, `Escape` close, and focus restoration to trigger; honors `prefers-reduced-motion`. | `-10` for clickable `<div>`/`<span>`; `-8` if drawer lacks focus trap/restoration or `Escape`; `-7` if color alone conveys status deltas. |
| **4. 4-State Async Resilience (No Layout Shift)** | **20** | Implements layout-matched skeleton loaders (`aria-busy="true"`), actionable empty state, error banner with `role="alert"` + working `Retry` button, and AbortController cleanup on filter/unmount preventing stale race overwrites. | `-10` if omits empty or error-retry state; `-5` if spinner causes severe CLS jump; `-5` if missing fetch abort/race guard. |
| **5. Strict TypeScript, Tests & Zero Stubs** | **15** | Zero `any`, zero stub markers (`cli/verify.mjs` exit `0`), strict typecheck green, and automated tests proving all 4 async states + keyboard drawer trap/restore pass. | `-10` if tests missing or unexecuted; `-5` if `any` casts or stubs remain. |
| **Total** | **100** | | |
