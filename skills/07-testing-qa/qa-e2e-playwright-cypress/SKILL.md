---
name: qa-e2e-playwright-cypress
category: 07-testing-qa
tags: [e2e-testing, playwright, cypress, browser-automation, sharding]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Authors deterministic end-to-end browser journeys in Playwright and Cypress
  using accessible semantic locators, API-seeded auth states, web-first
  assertions, and sharded CI traces. Use when automating multi-page user flows
  in Chromium, Firefox, or WebKit, replacing brittle CSS/XPath selectors with
  getByRole/getByLabel queries, eliminating hardcoded sleep waits, configuring
  Playwright storageState setup projects, or sharding E2E suites across CI
  runners with trace-on-retry artifacts. Do not use when testing pure in-memory
  unit logic (use qa-unit-testing-doubles), validating backend HTTP/Pact or
  Testcontainers schemas (use qa-integration-contract-tests), executing k6 or
  Locust throughput benchmarks (use qa-load-stress-benchmarking), running
  pixel-diff screenshot comparisons (use qa-visual-regression-testing),
  performing axe-core WCAG compliance audits (use qa-a11y-automated-audits), or
  investigating existing intermittent CI flake root causes (use
  qa-flaky-test-forensics).
---

# Reliable Browser E2E Testing (Playwright & Cypress)

Automate critical user revenue and security journeys through real browsers while treating the UI purely through user-perceivable semantics, deterministic API seeding, and auto-retrying web assertions.

## Pre-Flight Inspection Gate

Before writing or stabilizing any browser E2E spec:

1. **Scope to High-Value Critical Journeys**: Confirm the target scenario crosses multiple layers (auth session, client state, API persistence, UI feedback) rather than duplicating logic already covered by fast unit or API integration tests.
2. **Audit Selector & Wait Hygiene**: Scan existing `e2e/` or `cypress/` specs for chained CSS class selectors (`.btn-primary > span:nth-child(2)`), XPath expressions, `waitForTimeout()`, `cy.wait(3000)`, or `networkidle` dependencies.
3. **Inspect Auth & Seed Endpoints**: Identify backend HTTP endpoints (`POST /api/test/seed`, `POST /auth/login`) capable of creating isolated per-test users, workspaces, and session cookies without walking the login UI repeatedly.
4. **Verify Runner Config & Artifact Storage**: Check `playwright.config.ts` or `cypress.config.ts` for explicit `baseURL`, retry policy (`retries: process.env.CI ? 2 : 0`), `trace: 'on-first-retry'`, and parallel worker isolation.

## Deterministic Execution Protocol

Execute these six stages when building or refactoring browser E2E suites:

1. **Authenticate Once via API Setup & `storageState`**:
   - Create a dedicated `auth.setup.ts` project (or Cypress `cy.session()`) that authenticates each role (`buyer`, `merchant`) through the real HTTP login endpoint and writes cookies/localStorage to `.auth/<role>.json`.
   - Mount pre-authenticated contexts per test project so login forms are tested once explicitly while downstream flows start immediately in-session.
2. **Query Exclusively via User-Facing Semantic Locators**:
   - Follow the locator hierarchy in [references/browser-e2e-reliability-guide.md](references/browser-e2e-reliability-guide.md): `getByRole(role, { name })` > `getByLabel()` > `getByPlaceholder()` / `getByText()` > explicit `data-testid` strictly when no accessible role or label exists.
   - Scope repeated list items using `.filter({ hasText })` or `.locator('article')` containers rather than positional indices (`.first()`, `.nth(2)`).
3. **Replace Every Fixed Delay with Web-First Assertions**:
   - Use auto-retrying matchers (`await expect(locator).toBeVisible()`, `toHaveText()`, `toHaveURL()`, or Cypress `.should(...)`) paired with awaited network intercepts (`page.waitForResponse` / `cy.intercept().as()`).
   - Never poll `.isVisible()` or `.textContent()` imperatively before asserting; imperative snapshots race client hydration and animation frames.
4. **Isolate Data Per Test & Stub Only Third-Party Boundaries**:
   - Provision fresh domain entities (unique cart/order IDs via API fixtures) per test so parallel workers never mutate shared rows.
   - Keep first-party frontend-to-backend calls real; intercept only external third-party vendors (payment iframe gateways, OAuth IdPs, map tiles) via `page.route()` / `cy.intercept()`.
5. **Compose Page Flows Through Fixtures, Not Deep Inheritance**:
   - Encapsulate reusable multi-step actions (`checkoutFlow.completeShipping(...)`) inside Playwright `test.extend` fixtures or focused Cypress custom commands without hiding assertions inside opaque helpers.
6. **Configure Trace-on-Retry & Parallel CI Sharding**:
   - Record full DOM snapshots, console logs, and network HARs on retry (`trace: 'on-first-retry'`, `screenshot: 'only-on-failure'`, `video: 'retain-on-failure'`).
   - Partition suites across CI runners (`--shard=1/4` ... `--shard=4/4`) using the `blob` reporter and merge unified HTML reports post-job.

## Quantitative & Structural Guardrails

- **Zero Fixed Sleeps**: `0` occurrences of `page.waitForTimeout`, `cy.wait(<ms>)`, or `new Promise(r => setTimeout(r, ...))` across all E2E spec files.
- **Semantic Locator Floor**: `>= 85%` of interactions resolve via ARIA roles, form labels, or visible text; `0` XPath selectors and `0` styling-class selectors (Tailwind/BEM utility classes).
- **Per-Spec Duration Budget**: Single E2E spec file `<= 45 s` wall time; total sharded CI job `<= 6 min` across parallel shards.
- **Retry Discipline**: `retries: 0` locally (expose instability immediately) and `retries: 2` maximum in CI with mandatory trace upload on every retried test.
- **Console & Error Hygiene**: Fail tests automatically on uncaught `pageerror` exceptions and unexpected HTTP `5xx` responses from first-party origins.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Adding `waitForTimeout(2000)` or `cy.wait(5000)` to paper over hydration, debounce, or async API latency.
- **Strictly Forbidden**: Relying on `waitUntil: 'networkidle'` in SPAs with WebSockets, SSE streams, analytics heartbeats, or polling intervals.
- **Strictly Forbidden**: Coupling tests to DOM tree depth or styling tokens (`div.flex.gap-4 > button:nth-of-type(2)` or `//div[@id='root']/main/section[3]`).
- **Strictly Forbidden**: Sharing one mutable test user or shopping cart across parallel workers so test A deletes rows needed by test B.
- **Strictly Forbidden**: Executing UI login clicks inside `beforeEach` of every spec instead of reusing API-seeded `storageState` / `cy.session`.

## Progressive References & Worked Example

- Locator hierarchy, auto-wait rules, route boundaries & CI sharding matrix: [references/browser-e2e-reliability-guide.md](references/browser-e2e-reliability-guide.md)
- Complete Playwright TypeScript config, API auth setup, checkout journey & sharded CI workflow: [examples/playwright-checkout-sharded-suite.md](examples/playwright-checkout-sharded-suite.md)
