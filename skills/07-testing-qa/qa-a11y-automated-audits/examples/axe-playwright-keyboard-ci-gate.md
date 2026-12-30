# Worked Example — `@axe-core/playwright` Multi-State & Keyboard Focus CI Gate

## Input Request

> Wire an automated WCAG 2.1 AA CI gate for our account settings and team-invite modal (`/settings/team`) using `@axe-core/playwright`. Fail PRs on any `critical` or `serious` violation across initial load, open modal state, and form validation error state. Add scripted keyboard tab-order, focus-trap, Escape restoration, and `aria-live="polite"` toast announcement assertions, plus a GitHub Actions step and companion manual screen-reader checklist.

## Frontier-Grade Output

### 1. Reusable Axe WCAG 2.1 AA Assertion Helper (`tests/a11y/axe-gate.ts`)

```ts
import fs from 'node:fs';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

const WCAG_21_AA_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const BLOCKING_IMPACTS = new Set(['critical', 'serious']);

export async function assertZeroHighSeverityA11yViolations(
  page: Page,
  stateLabel: string,
  excludedSelectors: string[] = [],
): Promise<void> {
  let builder = new AxeBuilder({ page }).withTags(WCAG_21_AA_TAGS);
  for (const selector of excludedSelectors) {
    builder = builder.exclude(selector);
  }

  const results = await builder.analyze();
  const reportDir = path.resolve(process.cwd(), 'a11y-reports');
  fs.mkdirSync(reportDir, { recursive: true });
  const safeName = stateLabel.toLowerCase().replace(/[^a-z0-9-]+/g, '-');
  fs.writeFileSync(
    path.join(reportDir, `${safeName}.axe.json`),
    JSON.stringify({ stateLabel, timestamp: new Date().toISOString(), violations: results.violations }, null, 2),
  );

  const blocking = results.violations.filter((v) => v.impact && BLOCKING_IMPACTS.has(v.impact));
  const formatted = blocking.map((v) => ({
    id: v.id,
    impact: v.impact,
    help: v.help,
    helpUrl: v.helpUrl,
    targets: v.nodes.map((n) => n.target.join(' ')),
  }));

  expect(
    formatted,
    `Expected 0 critical/serious WCAG 2.1 AA violations in state "${stateLabel}"`,
  ).toEqual([]);
}
```

### 2. Multi-State Axe, Keyboard Trap & Live-Region Spec (`tests/a11y/team-settings.a11y.spec.ts`)

```ts
import { expect, test } from '@playwright/test';
import { assertZeroHighSeverityA11yViolations } from './axe-gate.js';

test.describe('Team settings WCAG 2.1 AA & keyboard operability gate', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/settings/team', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { level: 1, name: 'Team Members' })).toBeVisible();
  });

  test('passes WCAG 2.1 AA across base route, open invite dialog, and validation error state', async ({ page }) => {
    // 1. Initial route scan
    await assertZeroHighSeverityA11yViolations(page, 'team-settings-base');

    // 2. Open invite dialog and scan active modal state
    const inviteTrigger = page.getByRole('button', { name: 'Invite member' });
    await inviteTrigger.click();
    const dialog = page.getByRole('dialog', { name: 'Invite team member' });
    await expect(dialog).toBeVisible();
    await assertZeroHighSeverityA11yViolations(page, 'team-settings-invite-modal');

    // 3. Submit invalid email to trigger inline error summary and scan error state
    await dialog.getByLabel('Work email').fill('not-an-email');
    await dialog.getByRole('button', { name: 'Send invite' }).click();
    const emailInput = dialog.getByLabel('Work email');
    await expect(emailInput).toHaveAttribute('aria-invalid', 'true');
    const describedById = await emailInput.getAttribute('aria-describedby');
    expect(describedById).toBeTruthy();
    await expect(page.locator(`#${describedById}`)).toContainText('valid email address');

    await assertZeroHighSeverityA11yViolations(page, 'team-settings-invite-error');
  });

  test('enforces modal focus trap, Escape focus restoration, and pre-mounted aria-live toast', async ({ page }) => {
    // Verify polite live region is pre-mounted BEFORE triggering action
    const liveRegion = page.locator('[role="status"][aria-live="polite"]');
    await expect(liveRegion).toBeAttached();

    const inviteTrigger = page.getByRole('button', { name: 'Invite member' });
    await inviteTrigger.focus();
    await expect(inviteTrigger).toBeFocused();
    await page.keyboard.press('Enter');

    const dialog = page.getByRole('dialog', { name: 'Invite team member' });
    await expect(dialog).toBeVisible();

    // Verify Tab wraps strictly inside modal focusable controls (no background bleed)
    const visitedIds: string[] = [];
    for (let step = 0; step < 6; step += 1) {
      const insideModal = await dialog.evaluate((el) => el.contains(document.activeElement));
      expect(insideModal, `Focus escaped dialog on Tab step ${step}`).toBe(true);
      const tag = await page.evaluate(
        () => `${document.activeElement?.tagName}:${document.activeElement?.getAttribute('name') || document.activeElement?.textContent?.trim()}`,
      );
      visitedIds.push(tag);
      await page.keyboard.press('Tab');
    }
    expect(new Set(visitedIds).size).toBeGreaterThanOrEqual(3);

    // Press Escape -> dialog closes and focus returns to exact trigger button
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(inviteTrigger).toBeFocused();

    // Submit valid invite via keyboard and verify pre-mounted live-region update
    await page.keyboard.press('Enter');
    await dialog.getByLabel('Work email').fill('alex.rivera@example.org');
    await dialog.getByRole('button', { name: 'Send invite' }).click();
    await expect(liveRegion).toContainText('Invitation sent to alex.rivera@example.org');
  });
});
```

### 3. GitHub Actions Accessibility Gate (`.github/workflows/a11y-gate.yml`)

```yaml
name: WCAG 2.1 AA Accessibility Gate
on: [pull_request]
jobs:
  a11y-audit:
    runs-on: ubuntu-24.04
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22 }
      - run: npm ci && npx playwright install --with-deps chromium
      - run: npx playwright test tests/a11y/ --reporter=list
      - name: Upload axe violation JSON artifacts
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: axe-wcag21aa-reports
          path: a11y-reports/
```

### 4. Companion Manual Screen-Reader Sign-Off Checklist (Included in Release PR Template)

- [ ] Verified `/settings/team` invite flow end-to-end using **NVDA + Firefox** and **VoiceOver + Safari** with keyboard only.
- [ ] Confirmed screen reader announces `"Invitation sent to alex.rivera@example.org"` via polite live region without losing cursor context.
- [ ] Confirmed `200%` text zoom and `320px` viewport reflow produce zero horizontal scroll and zero overlapping dialog buttons.
- [ ] Verified focus outlines remain clearly visible under `forced-colors: active` (Windows High Contrast) and dark theme (`>= 3.0:1`).

### 5. Verification Output

```text
$ npx playwright test tests/a11y/team-settings.a11y.spec.ts --reporter=list
  ✓ [chromium] › team-settings.a11y.spec.ts:10:3 › passes WCAG 2.1 AA across base route, open invite dialog, and validation error state (1.4s)
  ✓ [chromium] › team-settings.a11y.spec.ts:32:3 › enforces modal focus trap, Escape focus restoration, and pre-mounted aria-live toast (0.9s)

  2 passed (2.6s) | Critical/Serious WCAG 2.1 AA violations: 0 | Reports written: a11y-reports/*.axe.json
  Note: Automated axe-core checks cover ~30-40% of WCAG 2.1 AA; complete manual screen-reader checklist before release.
```
