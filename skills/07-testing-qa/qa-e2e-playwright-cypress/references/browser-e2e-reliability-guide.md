# Browser E2E Reliability & CI Sharding Reference Guide

## 1. Locator Resilience Hierarchy (Playwright & Cypress)

Always pick the highest tier applicable to the interactive control. Moving down tiers requires explicit justification.

| Priority | Locator Strategy | Playwright API | Cypress (`@testing-library/cypress`) | Resilience Rating |
| --- | --- | --- | --- | --- |
| **Tier 1 (Preferred)** | ARIA Role + Accessible Name | `page.getByRole('button', { name: 'Place order' })` | `cy.findByRole('button', { name: /place order/i })` | Survives CSS, DOM restructuring & framework upgrades |
| **Tier 2** | Form Label / Placeholder | `page.getByLabel('Shipping postal code')` | `cy.findByLabelText('Shipping postal code')` | Validates `<label for>` accessibility wiring simultaneously |
| **Tier 3** | Semantic Visible Copy / Alt | `page.getByText('Order #ORD-994 confirmed')` | `cy.findByText(/Order #ORD-994 confirmed/)` | Good for read-only banners, status badges, and images |
| **Tier 4 (Fallback)** | Dedicated Contract Test ID | `page.getByTestId('line-item-row-sku-42')` | `cy.get('[data-testid="line-item-row-sku-42"]')` | Use only for dynamic canvas/chart/table rows lacking unique roles |
| **Tier 5 (Banned)** | CSS Classes / Tree Paths / XPath | `.btn-indigo > span:nth-child(2)` | `cy.get('div.card > ul > li:eq(1)')` | **Prohibited** — breaks on routine styling or layout edits |

## 2. Synchronizing Async UI Transitions Without Sleeps

| Async Scenario | Fragile Anti-Pattern | Deterministic Web-First Replacement |
| --- | --- | --- |
| Form submit persists record and navigates | `click(); await waitForTimeout(1500);` | Start `const res = page.waitForResponse(r => r.url().endsWith('/orders') && r.request().method() === 'POST')` **before** clicking; await both `res` (`status() === 201`) and `expect(page).toHaveURL(/\/orders\/[\w-]+/)` |
| Debounced search table updates | `fill('macbook'); sleep(600); expect(rows)` | Assert the spinner disappears (`expect(spinner).toBeHidden()`) and the expected row appears (`expect(page.getByRole('row', { name: /MacBook/ })).toBeVisible()`) |
| Optimistic UI toggle settles | `click(); expect(await btn.isChecked()).toBe(true)` | `await expect(btn).toBeChecked()` (auto-retries until DOM stabilizes) |
| Hydration race on SSR page load | Immediate click before JS listeners attach | Assert interactive readiness (e.g., button enabled + network hydration complete or hydrated attribute) and rely on Playwright actionability checks |
| File download triggers async report | `click(); fs.existsSync(...)` | `const [download] = await Promise.all([page.waitForEvent('download'), btn.click()])` |

## 3. First-Party Fidelity vs Third-Party Boundary Stubbing

- **Never mock your own backend APIs** in E2E tests—doing so hides serialization mismatches, CORS headers, auth cookie flags (`SameSite`, `HttpOnly`), and database migration breaks.
- **Stub only external boundaries outside your deployment**:
  - Payment processor tokenization iframes / webhooks (`https://js.payments-vendor.example/**`).
  - Third-party OAuth identity providers when testing non-login flows.
  - External analytics beacons (`abort()` them to keep network logs clean and prevent timeout drag).
- Register a fixture-level listener asserting `0` uncaught `pageerror` events and `0` unexpected `>= 500` responses on `baseURL` origin during every test.

## 4. Playwright vs Cypress Architectural Decision Checkpoints

| Capability | Playwright Recommendation | Cypress Recommendation |
| --- | --- | --- |
| **Auth Session Caching** | `setup` project writing `storageState: '.auth/buyer.json'` | `cy.session([email, role], () => cy.request('POST', '/api/login', ...))` |
| **Multi-Tab / Multi-Origin / Multi-Role** | Native multi-`BrowserContext` (`browser.newContext({ storageState })`) in one test | `cy.origin()` for cross-origin redirects; avoid dual-user realtime chat tests |
| **Failure Forensics** | `trace: 'on-first-retry'` + `playwright show-trace trace.zip` | `screenshotOnRunFailure: true` + `video: true` (compress/upload only on failure) |
| **Parallel CI Execution** | Native `--shard=k/N` + `--reporter=blob` + `npx playwright merge-reports` | Matrix split via spec list or orchestrator (`cypress-split`) |
| **Deterministic Clock** | `await page.clock.install({ time: new Date('2026-04-15T12:00:00Z') })` | `cy.clock(Date.UTC(2026, 3, 15, 12, 0, 0), ['Date'])` |

## 5. Sharded CI Pipeline Checklist

1. Cache browser binaries keyed on exact `@playwright/test` version in `package-lock.json` (`npx playwright install --with-deps chromium`).
2. Start the production-built app (`npm run build && npm run start`), not a hot-reloading dev server (`vite dev` / `next dev`), to avoid on-demand compilation stalls causing timeouts.
3. Allocate workers cleanly (`workers: process.env.CI ? 2 : undefined`) so CPU contention never starves headless Chromium frames.
4. Upload `playwright-report/` and `test-results/**/trace.zip` with `if: always()` and a 7-day retention window so engineers debug failures without re-running locally.
5. Merge shard reports in a final fan-in job using `npx playwright merge-reports --reporter=html ./all-blob-reports` so PR reviewers inspect one unified report instead of 4 separate zip archives.

## 6. Fast Triage Matrix for Common E2E Failure Modes

| Failure Symptom | Likely Root Cause | Deterministic Fix |
| --- | --- | --- |
| `locator resolved to 2 elements` (Strict Mode error) | Ambiguous button/heading repeated across modals or rows | Narrow via `.getByRole('dialog')` or `.filter({ hasText: orderId })` |
| Click succeeds in trace, yet nothing happens | SSR hydration race — DOM rendered before click handler bound | Assert hydrated control readiness or await client API/ready marker before click |
| Works locally, times out in CI under `--shard` | Dev server compiling routes lazily or CPU oversubscription (`workers > vCPU`) | Serve pre-built production bundle and cap CI `workers: 2` |
| Intermittent `401` mid-suite | Shared session cookie revoked by another test clicking "Log out" | Isolate destructive logout tests in their own dedicated `test.use({ storageState: ... })` user |
| Action fails with `element is outside of the viewport` or animating | CSS transition shifting hit-target coordinates during click | Disable or reduce motion via `reducedMotion: 'reduce'` in Playwright `use` config |
