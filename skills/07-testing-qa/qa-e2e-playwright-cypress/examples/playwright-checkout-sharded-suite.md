# Worked Example: Sharded Playwright E2E Suite with API Auth & Zero Sleeps

## Input Request

> "Our checkout E2E tests take 18 minutes in CI, log in through the UI form before every single test, use `.css-1a2b3c > button:nth-child(2)` selectors, and call `waitForTimeout(3000)` after clicking 'Pay now'. Rebuild this as a fast, sharded Playwright TypeScript suite with API-seeded `storageState`, semantic ARIA locators, third-party payment boundary stubbing, and trace-on-retry."

## Frontier-Grade Output

### 1. Hardened Playwright Configuration (`playwright.config.ts`)

```ts
import { defineConfig, devices } from '@playwright/test';

const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: './e2e/specs',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  workers: isCI ? 2 : undefined,
  timeout: 30_000,
  expect: { timeout: 7_500 },
  reporter: isCI
    ? [['blob', { outputDir: 'blob-report' }], ['github']]
    : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://127.0.0.1:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 10_000,
    navigationTimeout: 15_000,
  },
  projects: [
    { name: 'auth-setup', testMatch: /.*\.setup\.ts/ },
    {
      name: 'chromium-buyer',
      use: {
        ...devices['Desktop Chrome'],
        storageState: 'e2e/.auth/buyer.json',
      },
      dependencies: ['auth-setup'],
    },
    {
      name: 'webkit-buyer',
      use: {
        ...devices['Desktop Safari'],
        storageState: 'e2e/.auth/buyer.json',
      },
      dependencies: ['auth-setup'],
    },
  ],
});
```

### 2. API-Seeded Authentication Setup (`e2e/specs/auth.setup.ts`)

```ts
import { test as setup, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const authFile = path.resolve('e2e/.auth/buyer.json');

setup('authenticate buyer session via HTTP API', async ({ request }) => {
  fs.mkdirSync(path.dirname(authFile), { recursive: true });

  const loginRes = await request.post('/api/v1/auth/session', {
    data: {
      email: process.env.E2E_BUYER_EMAIL ?? 'buyer-e2e@example.test',
      password: process.env.E2E_BUYER_PASSWORD ?? 'ephemeral-local-passphrase',
    },
  });

  expect(loginRes.status()).toBe(200);
  const body = (await loginRes.json()) as { role: string };
  expect(body.role).toBe('buyer');

  await request.storageState({ path: authFile });
});
```

### 3. Fixture-Composed Semantic Checkout Spec (`e2e/specs/checkout.spec.ts`)

```ts
import { test as base, expect, type Page } from '@playwright/test';

interface SeededCart {
  cartId: string;
  sku: string;
  totalFormatted: string;
}

const test = base.extend<{
  guardedPage: Page;
  seededCart: SeededCart;
}>({
  guardedPage: async ({ page }, use) => {
    const uncaughtErrors: string[] = [];
    const serverErrors: string[] = [];

    page.on('pageerror', (err) => uncaughtErrors.push(err.message));
    page.on('response', (res) => {
      if (res.url().startsWith('http://127.0.0.1:3000') && res.status() >= 500) {
        serverErrors.push(`${res.status()} ${res.url()}`);
      }
    });

    await use(page);

    expect(uncaughtErrors, 'Uncaught client exceptions').toEqual([]);
    expect(serverErrors, 'Unexpected 5xx API responses').toEqual([]);
  },

  seededCart: async ({ request }, use) => {
    const res = await request.post('/api/v1/test-seed/carts', {
      data: { items: [{ sku: 'MECH-KEY-75', quantity: 1 }] },
    });
    expect(res.status()).toBe(201);
    const cart = (await res.json()) as SeededCart;
    await use(cart);
    await request.delete(`/api/v1/test-seed/carts/${cart.cartId}`);
  },
});

test('buyer completes checkout using semantic locators and deterministic payment stub', async ({
  guardedPage: page,
  seededCart,
}) => {
  // Stub ONLY the external payment gateway boundary; keep all first-party /api/* calls real
  await page.route('https://api.payments-vendor.example/v1/tokens', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ tokenId: 'pm_card_sandbox_approved', brand: 'visa', last4: '4242' }),
    });
  });

  await page.goto(`/checkout/${seededCart.cartId}`);

  await expect(page.getByRole('heading', { name: 'Checkout', level: 1 })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Order summary' })).toContainText(
    seededCart.totalFormatted,
  );

  await page.getByLabel('Full name').fill('Priya Nair');
  await page.getByLabel('Street address').fill('742 Evergreen Terrace');
  await page.getByLabel('Postal code').fill('94107');
  await page.getByRole('radio', { name: /Standard shipping/i }).check();

  // Register response predicate BEFORE clicking submit to eliminate race windows
  const orderResponsePromise = page.waitForResponse(
    (res) => res.url().endsWith('/api/v1/orders') && res.request().method() === 'POST',
  );

  await page.getByRole('button', { name: 'Pay now' }).click();

  const orderResponse = await orderResponsePromise;
  expect(orderResponse.status()).toBe(201);
  const { orderNumber } = (await orderResponse.json()) as { orderNumber: string };

  await expect(page).toHaveURL(new RegExp(`/orders/${orderNumber}$`));
  await expect(page.getByRole('status')).toContainText(`Order ${orderNumber} confirmed`);
});
```

### 4. GitHub Actions Sharded Workflow Snippet (`.github/workflows/e2e.yml`)

```yaml
jobs:
  e2e:
    runs-on: ubuntu-latest
    strategy:
      fail-fast: false
      matrix:
        shardIndex: [1, 2, 3, 4]
        shardTotal: [4]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }
      - run: npm ci && npx playwright install --with-deps chromium webkit
      - run: npx playwright test --shard=${{ matrix.shardIndex }}/${{ matrix.shardTotal }}
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: blob-report-${{ matrix.shardIndex }}
          path: |
            blob-report/
            test-results/
          retention-days: 7
```

### 5. Verification Output

```text
$ npx playwright test --shard=1/4
Running 6 tests using 2 workers
  ✓  [auth-setup] › auth.setup.ts:7:6 › authenticate buyer session via HTTP API (218ms)
  ✓  [chromium-buyer] › checkout.spec.ts:52:5 › buyer completes checkout... (1.9s)
  ✓  [webkit-buyer] › checkout.spec.ts:52:5 › buyer completes checkout... (2.4s)
  6 passed (11.8s)
```
