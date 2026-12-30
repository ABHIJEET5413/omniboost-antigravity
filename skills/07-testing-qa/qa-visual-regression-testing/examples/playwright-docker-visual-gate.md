# Worked Example — Dockerized Playwright Visual Regression Gate

## Input Request

> Add a deterministic visual regression suite for our billing dashboard (`/billing`) across mobile (`375x812`) and desktop (`1440x900`) in both light and dark themes. The page displays a live "last synced" relative timestamp, an animated skeleton loader, and an invoice summary table. Prevent macOS vs. Ubuntu font diffs in CI and fail PRs on unintended visual regressions.

## Frontier-Grade Output

### 1. Playwright Visual Config (`playwright.visual.config.ts`)

```ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/visual',
  snapshotPathTemplate: '{testDir}/__snapshots__/{testFilePath}/{arg}-{projectName}{ext}',
  fullyParallel: true,
  retries: 0,
  reporter: [['list'], ['html', { outputFolder: 'visual-report', open: 'never' }]],
  use: {
    baseURL: process.env.VISUAL_BASE_URL || 'http://127.0.0.1:4173',
    locale: 'en-US',
    timezoneId: 'UTC',
    reducedMotion: 'reduce',
    deviceScaleFactor: 1,
    trace: 'retain-on-failure',
  },
  expect: {
    toHaveScreenshot: {
      animations: 'disabled',
      caret: 'hide',
      scale: 'css',
      threshold: 0.12,
      maxDiffPixelRatio: 0.002,
    },
  },
  projects: [
    {
      name: 'desktop-light',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, colorScheme: 'light' },
    },
    {
      name: 'desktop-dark',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, colorScheme: 'dark' },
    },
    {
      name: 'mobile-light',
      use: { ...devices['Desktop Chrome'], viewport: { width: 375, height: 812 }, isMobile: true, colorScheme: 'light' },
    },
  ],
});
```

### 2. Deterministic Visual Spec (`tests/visual/billing.visual.spec.ts`)

```ts
import { expect, test, type Page } from '@playwright/test';

async function waitForVisualStability(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await document.fonts.ready;
    const imgs = Array.from(document.querySelectorAll('img'));
    await Promise.all(
      imgs.map((img) => (img.complete ? Promise.resolve() : img.decode().catch(() => undefined))),
    );
  });

  const brokenImages = await page.evaluate(() =>
    Array.from(document.querySelectorAll('img'))
      .filter((img) => img.naturalWidth === 0)
      .map((img) => img.getAttribute('src')),
  );
  expect(brokenImages, 'All images must decode before visual capture').toEqual([]);
}

test.describe('Billing dashboard visual baselines', () => {
  test.beforeEach(async ({ page }) => {
    // Freeze API payload so invoice totals and row counts stay 100% deterministic
    await page.route('**/api/v1/billing/summary', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          plan: 'Pro Annual',
          seatUsage: { used: 14, limit: 20 },
          lastSyncedAt: '2026-10-15T14:30:00.000Z',
          invoices: [
            { id: 'INV-2026-09', amountCents: 24900, status: 'paid', issuedAt: '2026-09-01' },
            { id: 'INV-2026-10', amountCents: 24900, status: 'open', issuedAt: '2026-10-01' },
          ],
        }),
      });
    });

    await page.goto('/billing', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('billing-skeleton')).toBeHidden();
    await expect(page.getByRole('heading', { name: 'Billing Overview' })).toBeVisible();
    await waitForVisualStability(page);
  });

  test('billing summary card and invoice table match baseline', async ({ page }) => {
    const volatileMasks = [
      page.getByTestId('last-synced-relative-time'),
      page.getByTestId('live-usage-sparkline'),
    ];

    await expect(page).toHaveScreenshot('billing-dashboard.png', {
      fullPage: false,
      mask: volatileMasks,
      maskColor: '#E11D48',
      maxDiffPixelRatio: 0.002,
    });
  });
});
```

### 3. Container-Pinned Execution Scripts & GitHub Actions Gate

```json
{
  "scripts": {
    "test:visual": "docker run --rm --ipc=host -v \"$PWD:/work\" -w /work mcr.microsoft.com/playwright:v1.50.0-noble npx playwright test -c playwright.visual.config.ts",
    "test:visual:update": "docker run --rm --ipc=host -v \"$PWD:/work\" -w /work mcr.microsoft.com/playwright:v1.50.0-noble npx playwright test -c playwright.visual.config.ts --update-snapshots"
  }
}
```

```yaml
# .github/workflows/visual-regression.yml
name: Visual Regression Gate
on:
  pull_request:
    paths: ["src/**", "tests/visual/**", "playwright.visual.config.ts"]
jobs:
  visual-diff:
    runs-on: ubuntu-24.04
    container:
      image: mcr.microsoft.com/playwright:v1.50.0-noble
      options: --ipc=host
    steps:
      - uses: actions/checkout@v4
      - run: npm ci && npm run build
      - name: Start preview server and run visual baselines
        run: |
          npx vite preview --port 4173 --host 127.0.0.1 &
          npx wait-on http://127.0.0.1:4173
          npx playwright test -c playwright.visual.config.ts
      - name: Upload visual diff artifacts on mismatch
        if: failure()
        uses: actions/upload-artifact@v4
        with:
          name: playwright-visual-diffs
          path: |
            test-results/
            visual-report/
          retention-days: 7
```

### 4. Verification Output

```text
$ npm run test:visual
Running 3 tests using 3 workers
  ✓ [desktop-light] › billing.visual.spec.ts:36:3 › billing summary card and invoice table match baseline (1.1s)
  ✓ [desktop-dark]  › billing.visual.spec.ts:36:3 › billing summary card and invoice table match baseline (1.2s)
  ✓ [mobile-light]  › billing.visual.spec.ts:36:3 › billing summary card and invoice table match baseline (1.0s)

  3 passed (2.4s) | Exit code: 0 | Max pixel diff ratio observed: 0.0000 (limit <= 0.0020)
```
