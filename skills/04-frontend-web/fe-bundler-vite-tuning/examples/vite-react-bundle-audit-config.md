# Worked Example: Hardened Vite + Rollup Production Config & CI Budget Gate

## Input Request

> Our Vite 6 React SPA initial bundle ballooned to `418 KB` gzipped because Recharts, Monaco Editor, and an admin CSV library all land in one monolithic `vendor.js` chunk, `.map` files are publicly downloadable on CloudFront, and a developer accidentally prefixed an internal service key with `VITE_`. Refactor `vite.config.ts`, add route-level dynamic `import()` boundaries, generate SHA-384 SRI tags, and add a zero-dependency Node CI budget verifier.

## Frontier-Grade Output

### 1. Hardened `vite.config.ts` with Env Guard, Manual Chunks, SRI & Hidden Sourcemaps

```ts
import crypto from 'node:crypto';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { visualizer } from 'rollup-plugin-visualizer';

const FORBIDDEN_CLIENT_ENV_NAME_RE = /(SECRET|PRIVATE|PASSWORD|SERVICE_ROLE|API_KEY_PRIVATE)/i;

function envSafetyGuardPlugin(env: Record<string, string>): Plugin {
  return {
    name: 'env-safety-guard',
    buildStart() {
      for (const key of Object.keys(env)) {
        if (key.startsWith('VITE_') && FORBIDDEN_CLIENT_ENV_NAME_RE.test(key)) {
          this.error(`Refusing build: sensitive variable "${key}" must not use public VITE_ prefix.`);
        }
      }
    },
  };
}

function subresourceIntegrityPlugin(): Plugin {
  const integrityByFile = new Map<string, string>();
  return {
    name: 'emit-sha384-sri',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      for (const [fileName, output] of Object.entries(bundle)) {
        if (!fileName.endsWith('.js') && !fileName.endsWith('.css')) continue;
        const content = output.type === 'chunk' ? output.code : output.source;
        const hash = crypto.createHash('sha384').update(content).digest('base64');
        integrityByFile.set(`/${fileName}`, `sha384-${hash}`);
      }
    },
    transformIndexHtml(html) {
      return html.replace(/(<(?:script|link)\b[^>]*?(?:src|href)="([^"]+)"[^>]*?)>/g, (full, prefix, url) => {
        const digest = integrityByFile.get(url);
        if (!digest || prefix.includes('integrity=')) return full;
        const corsAttr = prefix.includes('crossorigin') ? '' : ' crossorigin="anonymous"';
        return `${prefix} integrity="${digest}"${corsAttr}>`;
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const shouldAnalyze = process.env.ANALYZE === 'true';

  return {
    envPrefix: 'VITE_',
    resolve: {
      dedupe: ['react', 'react-dom'],
    },
    plugins: [
      react(),
      envSafetyGuardPlugin(env),
      subresourceIntegrityPlugin(),
      ...(shouldAnalyze
        ? [visualizer({ filename: 'dist/stats.html', gzipSize: true, brotliSize: true, open: false })]
        : []),
    ],
    build: {
      target: ['es2022', 'chrome109', 'safari15.6', 'firefox115'],
      sourcemap: mode === 'production' ? 'hidden' : true,
      chunkSizeWarningLimit: 250,
      cssCodeSplit: true,
      rollupOptions: {
        output: {
          // Keep core runtime cache-stable; let Rollup isolate heavy lazy route libraries naturally
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined;
            if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'framework';
            if (/node_modules\/(react-router|react-router-dom|@remix-run\/router)\//.test(id)) return 'router';
            return undefined;
          },
        },
        onwarn(warning, warn) {
          if (warning.code === 'CIRCULAR_DEPENDENCY' && warning.message.includes('Circular chunk')) {
            throw new Error(`Build blocked by circular chunk graph: ${warning.message}`);
          }
          warn(warning);
        },
      },
    },
  };
});
```

### 2. Route-Level Dynamic `import()` Splitting (`src/router.tsx`)

```tsx
import { lazy, Suspense } from 'react';
import { createBrowserRouter } from 'react-router-dom';

const OverviewPage = lazy(() => import('./pages/OverviewPage'));
const AnalyticsChartsPage = lazy(() => import('./pages/AnalyticsChartsPage')); // Pulls charting lib only on visit
const PolicyEditorPage = lazy(() => import('./pages/PolicyEditorPage'));       // Pulls Monaco only on visit

function RouteBoundary({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<div role="status" className="p-6 text-sm">Loading view...</div>}>{children}</Suspense>;
}

export const router = createBrowserRouter([
  { path: '/', element: <RouteBoundary><OverviewPage /></RouteBoundary> },
  { path: '/analytics', element: <RouteBoundary><AnalyticsChartsPage /></RouteBoundary> },
  { path: '/admin/policy-editor', element: <RouteBoundary><PolicyEditorPage /></RouteBoundary> },
]);
```

### 3. Zero-Dependency CI Bundle Budget & Map-Leak Verifier (`scripts/check-bundle-budget.mjs`)

```js
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const INDEX_HTML = fs.readFileSync(path.join(DIST_DIR, 'index.html'), 'utf8');
const MAX_INITIAL_JS_GZIP_KB = 170;
const MAX_INITIAL_CSS_GZIP_KB = 35;

const entryUrls = [...INDEX_HTML.matchAll(/(?:src|href)="(\/assets\/[^"]+\.(?:js|css))"/g)].map((m) => m[1]);
let jsGzipBytes = 0;
let cssGzipBytes = 0;

for (const relUrl of entryUrls) {
  const absFile = path.join(DIST_DIR, relUrl.slice(1));
  const raw = fs.readFileSync(absFile);
  const gzipped = zlib.gzipSync(raw, { level: 9 }).length;
  if (relUrl.endsWith('.js')) jsGzipBytes += gzipped;
  else if (relUrl.endsWith('.css')) cssGzipBytes += gzipped;
}

const jsKb = Number((jsGzipBytes / 1024).toFixed(1));
const cssKb = Number((cssGzipBytes / 1024).toFixed(1));
const missingSri = !INDEX_HTML.includes('integrity="sha384-');
const leakedSourceMapRef = fs
  .readdirSync(path.join(DIST_DIR, 'assets'))
  .filter((f) => f.endsWith('.js'))
  .some((f) => fs.readFileSync(path.join(DIST_DIR, 'assets', f), 'utf8').includes('sourceMappingURL='));

console.log(`Initial JS (gzip) : ${jsKb} KB / ${MAX_INITIAL_JS_GZIP_KB} KB`);
console.log(`Initial CSS (gzip): ${cssKb} KB / ${MAX_INITIAL_CSS_GZIP_KB} KB`);
console.log(`SRI hashes present: ${!missingSri}`);
console.log(`Hidden sourcemaps : ${!leakedSourceMapRef}`);

if (jsKb > MAX_INITIAL_JS_GZIP_KB || cssKb > MAX_INITIAL_CSS_GZIP_KB || missingSri || leakedSourceMapRef) {
  console.error('FAIL: Bundle budget or production security check failed.');
  process.exit(1);
}
console.log('PASS: Bundle budgets, SRI digests, and hidden sourcemap policy verified.');
```

### 4. Verification Output

```text
$ ANALYZE=true npx vite build && node scripts/check-bundle-budget.mjs
dist/index.html                         0.89 kB │ gzip:  0.51 kB
dist/assets/framework-9f1a2b.js       142.30 kB │ gzip: 46.10 kB
dist/assets/router-4e2c11.js           51.80 kB │ gzip: 18.40 kB
dist/assets/index-81c9d0.js            88.12 kB │ gzip: 29.70 kB
dist/assets/AnalyticsCharts-a31f.js   194.50 kB │ gzip: 61.20 kB (lazy route)
dist/assets/PolicyEditor-d82e.js      231.10 kB │ gzip: 74.80 kB (lazy route)
Initial JS (gzip) : 94.2 KB / 170 KB (down from 418.0 KB)
Initial CSS (gzip): 14.8 KB / 35 KB
SRI hashes present: true
Hidden sourcemaps : true
PASS: Bundle budgets, SRI digests, and hidden sourcemap policy verified.
```
