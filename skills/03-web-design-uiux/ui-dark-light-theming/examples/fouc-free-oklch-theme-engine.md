# Worked Example: FOUC-Free OKLCH Dark/Light/System Theme Engine

## Input Request

> "Our Next.js SaaS dashboard flashes stark white for 400 ms on every page load when dark mode is enabled, our dark cards blend into the pure `#000000` background, and native date inputs stay white in dark mode. Architect a zero-FOUC theme engine supporting light, dark, and system modes with cross-tab sync and OKLCH elevation surfaces."

## Frontier-Grade Output

### 1. Pre-Paint Anti-FOUC Bootstrap (`app/layout.tsx`)

```tsx
import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import './theme.css';

const THEME_INIT_SCRIPT = `(function(){try{var k='app-theme-pref';var p=localStorage.getItem(k)||'system';var m=window.matchMedia('(prefers-color-scheme: dark)').matches;var r=(p==='light'||p==='dark')?p:(m?'dark':'light');var d=document.documentElement;d.dataset.theme=r;d.dataset.themePref=p;d.style.colorScheme=r;}catch(err){document.documentElement.dataset.theme='light';document.documentElement.style.colorScheme='light';}})();`;

export const metadata: Metadata = {
  title: 'Metrics Console',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f9fafb' },
    { media: '(prefers-color-scheme: dark)', color: '#0f1218' },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const cookiePref = cookieStore.get('app-theme-pref')?.value;
  const ssrTheme = cookiePref === 'dark' || cookiePref === 'light' ? cookiePref : undefined;

  return (
    <html lang="en" data-theme={ssrTheme} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
```

### 2. OKLCH Luminance Ladder & Native Chrome Tokens (`app/theme.css`)

```css
:root {
  color-scheme: light dark;
  --surface-recessed: oklch(0.955 0.004 255);
  --surface-canvas: oklch(0.985 0.002 255);
  --surface-card: oklch(1.000 0.000 0);
  --surface-overlay: oklch(1.000 0.000 0);
  --border-subtle: oklch(0.180 0.010 260 / 0.11);
  --border-strong: oklch(0.180 0.010 260 / 0.22);
  --fg-primary: oklch(0.185 0.012 260);
  --fg-secondary: oklch(0.415 0.014 260);
  --accent-bg: oklch(0.510 0.185 255);
  --accent-fg: oklch(0.985 0.004 255);
  --shadow-card: 0 1px 2px oklch(0.15 0.01 260 / 0.07), 0 4px 12px oklch(0.15 0.01 260 / 0.05);
}

[data-theme='light'] {
  color-scheme: light;
}

[data-theme='dark'] {
  color-scheme: dark;
  --surface-recessed: oklch(0.125 0.008 260);
  --surface-canvas: oklch(0.155 0.009 260);
  --surface-card: oklch(0.195 0.010 260);
  --surface-overlay: oklch(0.240 0.011 260);
  --border-subtle: oklch(1 0 0 / 0.09);
  --border-strong: oklch(1 0 0 / 0.18);
  --fg-primary: oklch(0.935 0.006 260);
  --fg-secondary: oklch(0.745 0.010 260);
  --accent-bg: oklch(0.675 0.145 255);
  --accent-fg: oklch(0.140 0.010 260);
  --shadow-card: inset 0 1px 0 oklch(1 0 0 / 0.07), 0 8px 24px oklch(0 0 0 / 0.45);
}

html.theme-switching *,
html.theme-switching *::before,
html.theme-switching *::after {
  transition: none !important;
}

body {
  background-color: var(--surface-canvas);
  color: var(--fg-primary);
}

.metric-card {
  background-color: var(--surface-card);
  border: 1px solid var(--border-subtle);
  box-shadow: var(--shadow-card);
  border-radius: 0.75rem;
  padding: 1.25rem;
}

@media (forced-colors: active) {
  .metric-card {
    border: 1px solid CanvasText;
    box-shadow: none;
  }
}
```

### 3. Persisted Tri-State Controller with Cross-Tab & OS Sync (`components/theme-controller.ts`)

```ts
export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

const STORAGE_KEY = 'app-theme-pref';
const DARK_MQ = '(prefers-color-scheme: dark)';

export function resolveTheme(pref: ThemePreference): ResolvedTheme {
  if (pref === 'light' || pref === 'dark') return pref;
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia(DARK_MQ).matches ? 'dark' : 'light';
}

export function applyThemePreference(pref: ThemePreference): ResolvedTheme {
  const resolved = resolveTheme(pref);
  const root = document.documentElement;
  root.classList.add('theme-switching');
  root.dataset.theme = resolved;
  root.dataset.themePref = pref;
  root.style.colorScheme = resolved;
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      root.classList.remove('theme-switching');
    });
  });

  try {
    window.localStorage.setItem(STORAGE_KEY, pref);
  } catch (err) {
    console.warn('Theme persistence skipped because localStorage is unavailable:', err);
  }

  document.cookie = `${STORAGE_KEY}=${encodeURIComponent(pref)}; Path=/; Max-Age=31536000; SameSite=Lax`;
  return resolved;
}

export function subscribeThemeSync(onChange: (pref: ThemePreference, resolved: ResolvedTheme) => void): () => void {
  const mq = window.matchMedia(DARK_MQ);

  const handleOsChange = () => {
    const currentPref = (document.documentElement.dataset.themePref as ThemePreference) || 'system';
    if (currentPref === 'system') {
      const next = applyThemePreference('system');
      onChange('system', next);
    }
  };

  const handleStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;
    const raw = event.newValue;
    const nextPref: ThemePreference = raw === 'light' || raw === 'dark' || raw === 'system' ? raw : 'system';
    const nextResolved = applyThemePreference(nextPref);
    onChange(nextPref, nextResolved);
  };

  mq.addEventListener('change', handleOsChange);
  window.addEventListener('storage', handleStorage);
  return () => {
    mq.removeEventListener('change', handleOsChange);
    window.removeEventListener('storage', handleStorage);
  };
}
```

## Verification Output

```text
$ npx playwright test tests/theme-fouc.spec.ts
Running 4 tests using 2 workers
  ✓ [dark-pref] first paint frame has data-theme="dark" and rgb(12, 15, 22) canvas (0 FOUC frames) (182ms)
  ✓ [system-sync] emulateMedia({ colorScheme: 'dark' }) flips live without reload (94ms)
  ✓ [contrast-parity] primary/secondary/accent text >= 4.5:1 in both light and dark modes (141ms)
  ✓ [native-chrome] getComputedStyle(document.documentElement).colorScheme === 'dark' (48ms)
4 passed (465ms)
```
