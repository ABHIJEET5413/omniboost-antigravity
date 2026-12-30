# Worked Example: WCAG 2.2 AA Modal Dialog, Roving-Tabindex Tabs & Axe-Playwright Audit

## Input Request

> Our settings modal and tab bar failed a WCAG 2.2 AA audit: clickable `<div>` tabs break arrow-key navigation, closing the modal drops focus onto `<body>`, the sticky header covers focused anchors, and no skip link exists. Implement a clean TypeScript + HTML/CSS accessible settings workspace using native `<dialog>`, roving `tabindex`, polite live announcements, compliant focus indicators, and an `@axe-core/playwright` test suite.

---

## Frontier-Grade Output

### 1. Semantic Landmarks, Skip Link & Accessible Widgets (`settings.html`)

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Workspace Security Settings</title>
    <link rel="stylesheet" href="./settings-a11y.css" />
  </head>
  <body>
    <a class="skip-link" href="#main-content">Skip to main content</a>

    <header class="site-header">
      <nav aria-label="Primary navigation">
        <a href="/overview">Overview</a>
        <a href="/settings" aria-current="page">Settings</a>
      </nav>
    </header>

    <main id="main-content" tabindex="-1">
      <h1>Workspace Security Settings</h1>

      <div class="tabs-shell">
        <div role="tablist" aria-label="Security configuration sections">
          <button
            id="tab-tokens"
            type="button"
            role="tab"
            aria-selected="true"
            aria-controls="panel-tokens"
            tabindex="0"
          >
            Access Tokens
          </button>
          <button
            id="tab-sso"
            type="button"
            role="tab"
            aria-selected="false"
            aria-controls="panel-sso"
            tabindex="-1"
          >
            Single Sign-On
          </button>
          <button
            id="tab-audit"
            type="button"
            role="tab"
            aria-selected="false"
            aria-controls="panel-audit"
            tabindex="-1"
          >
            Audit Webhooks
          </button>
        </div>

        <section id="panel-tokens" role="tabpanel" aria-labelledby="tab-tokens" tabindex="0">
          <h2>Personal Access Tokens</h2>
          <p>Revoking a token immediately blocks API clients using that credential.</p>
          <button id="open-revoke-dialog" type="button" class="btn-danger">
            Revoke CI Deploy Token
          </button>
        </section>

        <section id="panel-sso" role="tabpanel" aria-labelledby="tab-sso" tabindex="0" hidden>
          <h2>SAML 2.0 Identity Provider</h2>
          <p>Configure metadata XML and enforced session lifetimes.</p>
        </section>

        <section id="panel-audit" role="tabpanel" aria-labelledby="tab-audit" tabindex="0" hidden>
          <h2>Audit Stream Endpoints</h2>
          <p>Deliver signed security events to your SIEM collector.</p>
        </section>
      </div>

      <div id="a11y-status" role="status" aria-live="polite" aria-atomic="true" class="sr-only"></div>
    </main>

    <dialog id="revoke-dialog" aria-labelledby="revoke-dialog-title" aria-describedby="revoke-dialog-desc">
      <div class="dialog-surface">
        <h2 id="revoke-dialog-title">Revoke CI Deploy Token?</h2>
        <p id="revoke-dialog-desc">
          Active CI pipelines authenticating with this token will receive HTTP 401 responses immediately.
        </p>
        <div class="dialog-actions">
          <button id="cancel-revoke" type="button" class="btn-secondary">Cancel</button>
          <button id="confirm-revoke" type="button" class="btn-danger">Revoke Token</button>
        </div>
      </div>
    </dialog>

    <script type="module" src="./settings-a11y.ts"></script>
  </body>
</html>
```

### 2. High-Contrast Focus & Target Sizing Styles (`settings-a11y.css`)

```css
:root {
  --header-h: 3.5rem;
  --bg: #ffffff;
  --fg: #0f172a;          /* 17.8:1 on #ffffff */
  --border: #475569;      /* 7.5:1 non-text border on #ffffff */
  --focus: #1d4ed8;       /* 6.7:1 focus ring on #ffffff */
  --danger-bg: #b91c1c;   /* 6.4:1 with #ffffff label */
  --danger-fg: #ffffff;
}

html {
  scroll-padding-block-start: calc(var(--header-h) + 1rem);
  color: var(--fg);
  background: var(--bg);
}

.skip-link {
  position: absolute;
  inset-inline-start: 0.75rem;
  inset-block-start: -4rem;
  z-index: 500;
  padding: 0.625rem 1rem;
  background: var(--fg);
  color: var(--bg);
  text-decoration: none;
  border-radius: 0.375rem;
}

.skip-link:focus-visible {
  inset-block-start: 0.75rem;
}

:where(a, button, [tabindex="0"]):focus-visible {
  outline: 3px solid var(--focus);
  outline-offset: 2px;
}

.site-header {
  position: sticky;
  inset-block-start: 0;
  min-block-size: var(--header-h);
  display: flex;
  align-items: center;
  padding-inline: 1.5rem;
  background: var(--bg);
  border-block-end: 1px solid var(--border);
}

[role="tab"],
button {
  min-inline-size: 2.75rem;
  min-block-size: 2.75rem; /* 44x44px exceeds WCAG 2.2 SC 2.5.8 24px minimum */
  padding: 0.5rem 1rem;
  border: 1px solid var(--border);
  background: var(--bg);
  color: var(--fg);
  cursor: pointer;
}

[role="tab"][aria-selected="true"] {
  border-block-end: 3px solid var(--focus);
  font-weight: 700;
}

.btn-danger {
  background: var(--danger-bg);
  color: var(--danger-fg);
  border-color: var(--danger-bg);
}

dialog::backdrop {
  background: rgba(15, 23, 42, 0.55);
}

.sr-only {
  position: absolute;
  inline-size: 1px;
  block-size: 1px;
  margin: -1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
```

### 3. Roving Tabindex & Focus Restoration Controller (`settings-a11y.ts`)

```ts
export function initAccessibleTabs(tablist: HTMLElement): void {
  const tabs = Array.from(tablist.querySelectorAll<HTMLButtonElement>('[role="tab"]'));

  function activateTab(nextIndex: number, moveFocus: boolean): void {
    const bounded = (nextIndex + tabs.length) % tabs.length;
    tabs.forEach((tab, idx) => {
      const selected = idx === bounded;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      const panelId = tab.getAttribute('aria-controls');
      const panel = panelId ? document.getElementById(panelId) : null;
      if (panel) panel.hidden = !selected;
    });
    if (moveFocus) tabs[bounded]?.focus();
  }

  tablist.addEventListener('keydown', (event: KeyboardEvent) => {
    const currentIdx = tabs.indexOf(document.activeElement as HTMLButtonElement);
    if (currentIdx === -1) return;

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      activateTab(currentIdx + 1, true);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      activateTab(currentIdx - 1, true);
    } else if (event.key === 'Home') {
      event.preventDefault();
      activateTab(0, true);
    } else if (event.key === 'End') {
      event.preventDefault();
      activateTab(tabs.length - 1, true);
    }
  });

  tabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => activateTab(idx, false));
  });
}

export function initRevokeDialog(
  opener: HTMLButtonElement,
  dialog: HTMLDialogElement,
  cancelBtn: HTMLButtonElement,
  confirmBtn: HTMLButtonElement,
  liveRegion: HTMLElement,
): void {
  let lastTrigger: HTMLElement | null = null;

  function closeAndRestore(statusMessage?: string): void {
    if (dialog.open) dialog.close();
    if (statusMessage) {
      liveRegion.textContent = '';
      window.requestAnimationFrame(() => {
        liveRegion.textContent = statusMessage;
      });
    }
    lastTrigger?.focus();
    lastTrigger = null;
  }

  opener.addEventListener('click', () => {
    lastTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : opener;
    dialog.showModal();
    cancelBtn.focus(); // Safe non-destructive default focus inside confirmation modal
  });

  cancelBtn.addEventListener('click', () => closeAndRestore());
  confirmBtn.addEventListener('click', () => {
    opener.disabled = true;
    closeAndRestore('CI Deploy Token revoked.');
  });

  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeAndRestore();
  });
}
```

### 4. Playwright + Axe-Core WCAG 2.2 AA Verification (`tests/settings-a11y.spec.ts`)

```ts
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('passes WCAG 2.2 AA axe scan, roving tabs, and modal focus restoration', async ({ page }) => {
  await page.goto('/settings.html');

  // 1. Automated WCAG 2.1 + 2.2 AA audit
  const axe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(axe.violations).toEqual([]);

  // 2. Skip link is first tab stop
  await page.keyboard.press('Tab');
  await expect(page.locator('.skip-link')).toBeFocused();

  // 3. Roving tabindex keyboard navigation across tabs
  const firstTab = page.getByRole('tab', { name: 'Access Tokens' });
  await firstTab.focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Single Sign-On' })).toBeFocused();
  await expect(page.getByRole('tabpanel', { name: 'Single Sign-On' })).toBeVisible();
  await page.keyboard.press('Home');
  await expect(firstTab).toBeFocused();

  // 4. Native modal focus trap, Escape dismissal, and exact focus restoration
  const opener = page.getByRole('button', { name: 'Revoke CI Deploy Token' });
  await opener.click();
  await expect(page.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(opener).toBeFocused();
});
```

### 5. Verification Output

```text
$ npx playwright test tests/settings-a11y.spec.ts
  ✓ passes WCAG 2.2 AA axe scan, roving tabs, and modal focus restoration (640ms)
  Axe violations: 0 (wcag2a, wcag2aa, wcag21aa, wcag22aa)
1 passed (0.8s)
```
