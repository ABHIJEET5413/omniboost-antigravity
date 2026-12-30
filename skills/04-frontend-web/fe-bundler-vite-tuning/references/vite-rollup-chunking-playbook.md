# Vite, Rollup & esbuild Bundle Optimization Reference

## 1. Bundle Budget Targets by Application Tier

| Asset Category | Target (Gzip) | Hard CI Cap (Gzip) | Primary Lever |
| --- | --- | --- | --- |
| Initial JS (entry + preloaded chunks) | `<= 120 KB` | `<= 170 KB` | Route `import()`, remove CJS deps, strip unused locales |
| Lazy route chunk (per page) | `<= 60 KB` | `<= 120 KB` | Split charts/editors/PDF tools on user interaction |
| Initial CSS | `<= 20 KB` | `<= 35 KB` | Tailwind content purge, route-scoped CSS modules |
| Framework runtime chunk (`react`/`vue`) | `<= 55 KB` | `<= 70 KB` | Long-term immutable caching (`Cache-Control: max-age=31536000, immutable`) |
| Preloaded initial chunk count | `<= 6` files | `<= 10` files | Avoid over-fragmentation causing HTTP waterfall overhead |

## 2. ESM Tree-Shaking Diagnostics & Fixes

| Symptom in Visualizer Treemap | Root Cause | Exact Remediation |
| --- | --- | --- |
| Unused components remain in entry bundle | Workspace `package.json` omits `"sideEffects"` | Add `"sideEffects": ["*.css", "*.scss"]` so Rollup drops unreferenced re-exports |
| `moment/locale/*` adds `> 70 KB` gzip | Moment imports all locales dynamically via CJS | Replace with native `Intl.DateTimeFormat` or tree-shakeable ESM `date-fns` |
| `lodash` pulls `25 KB` gzip for 2 helpers | CJS `lodash` cannot be statically tree-shaken | Switch to `lodash-es` named imports or native ES2022 (`Object.groupBy`, `structuredClone`) |
| Duplicate versions of a library (`foo@2`, `foo@3`) | Lockfile peer mismatch across workspace packages | Deduplicate via `pnpm dedupe` / `npm dedupe` and pin `resolve.dedupe` in `vite.config.ts` |
| Circular chunk warning in Rollup stdout | Over-aggressive `manualChunks` splits interdependent pkgs | Only isolate leaf/framework groups; never split `react` apart from `scheduler` |

## 3. Production Sourcemap Modes Compared

| `build.sourcemap` | Emits `.map` Files? | Appends `//# sourceMappingURL`? | Recommended Environment |
| --- | --- | --- | --- |
| `true` | Yes (separate `.map`) | Yes | Staging / internal preview only |
| `'hidden'` | Yes (separate `.map`) | **No** | **Production** (upload `.map` to error tracker, then delete `.map` prior to CDN deploy) |
| `'inline'` | Embedded as base64 data URI | Yes | Local debugging only (bloats JS 2–3x) |
| `false` | No | No | Public static microsites without error tracking |

## 4. Environment Prefix & Build-Time Security Controls

1. **Strict Prefix Isolation**: Vite exposes only variables prefixed with `VITE_` via `import.meta.env`. Never put signing keys, webhook secrets, or database passwords in `VITE_*` variables—anything prefixed with `VITE_` is statically string-replaced into public JavaScript bundles.
2. **Typed Env Validation**: Validate `import.meta.env` at build time inside a tiny Vite plugin (e.g., failing `vite build` if `VITE_API_ORIGIN` is missing or if any `VITE_*` key name matches `/(SECRET|PRIVATE|PASSWORD|TOKEN)/i`).
3. **Subresource Integrity (SRI)**: Compute SHA-384 digests over finalized Rollup assets and inject `integrity="sha384-..." crossorigin="anonymous"` into emitted `index.html` tags (via `vite-plugin-sri` or custom `generateBundle`/`transformIndexHtml` hook) so compromised CDNs cannot execute tampered scripts.
4. **Target Alignment**: Set `build.target: ['es2022', 'chrome109', 'safari15.6', 'firefox115']` to avoid shipping unnecessary `async/await` or optional-chaining transpilation bloat to modern engines.

## 5. Rollup Visualizer Audit Workflow

```bash
# 1. Build with treemap stats (gzip + brotli)
ANALYZE=true npx vite build

# 2. Verify zero circular chunk warnings and enforce entry gzip budget
node scripts/check-bundle-budget.mjs dist/

# 3. Upload hidden sourcemaps to telemetry, then scrub .map before CDN sync
rm -f dist/assets/*.map
```
