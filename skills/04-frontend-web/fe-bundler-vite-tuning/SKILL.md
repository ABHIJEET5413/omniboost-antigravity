---
name: fe-bundler-vite-tuning
category: 04-frontend-web
tags: [vite, rollup, esbuild, code-splitting, tree-shaking]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Optimizes frontend build graphs in Vite, Rollup, esbuild, and Webpack through
  route-level code-splitting, strict ESM tree-shaking, vendor chunk budgets,
  visualizer audits, env prefix safety, and SRI/sourcemap hardening. Use when
  configuring Vite or Rollup manualChunks, introducing dynamic import() route
  boundaries, auditing package.json sideEffects for dead-code elimination,
  inspecting bundle visualizer treemaps, preventing VITE_ environment variable
  secret leaks, or generating Subresource Integrity hashes and hidden
  production sourcemaps. Do not use when profiling browser LCP/INP/CLS vitals
  or virtualizing long DOM lists (use fe-web-performance-cwv), authoring
  Workbox Service Worker precache routes (use fe-pwa-offline-storage),
  tightening TypeScript compiler options (use fe-typescript-strict-types),
  refactoring React/Vue/Svelte component state (use fe-react-architecture,
  fe-vue-nuxt, fe-svelte-sveltekit), or configuring Next.js App Router server
  boundaries (use fe-nextjs-app-router).
---

# Frontend Bundler Optimization & Vite / Rollup Tuning

Shrink initial download and parse budgets by aligning ESM module graphs with route boundaries, auditing every kilobyte inside a treemap visualizer, and locking production builds against accidental secret bundling or sourcemap exposure.

## Pre-Flight Inspection Gate

Inspect the build manifest and emitted asset graph before modifying `vite.config.ts` or Webpack configuration:

1. **Measure Current Bundle Composition**: Run a production build (`vite build --mode production`) with `rollup-plugin-visualizer` (or `webpack-bundle-analyzer`) emitting Brotli and gzip sizes. Record exact entry chunk size, vendor chunk count, and top 10 heaviest modules.
2. **Audit Barrel Imports & CJS Dependencies**: Inspect `package.json` for CommonJS-only packages (e.g., `moment`, full `lodash`, un-modularized icon packs) and internal `index.ts` barrel files that pull unused sibling modules into the initial entry graph.
3. **Check Environment Variable Exposure**: Inspect `.env*` files, `vite.config.ts` (`envPrefix`, `define`), and `import.meta.env` usages to verify zero private API keys, database URLs, or signing secrets are statically inlined into client JS.
4. **Verify Target Browser Matrix & Sourcemap Policy**: Check `build.target` (e.g., `es2022` / `baseline-widely-available`) and confirm where production `.map` files upload (error tracker such as Sentry/Datadog vs public CDN).

## Deterministic Execution Protocol

Tune the module bundler in disciplined order using [vite-rollup-chunking-playbook.md](references/vite-rollup-chunking-playbook.md):

1. **Split Entry Graph at Route & Heavy-Feature Boundaries**:
   - Convert non-initial route pages and heavy modals (PDF viewers, rich text editors, chart engines, markdown renderers) to dynamic `import()` boundaries so first paint downloads only the active view.
   - Replace barrel imports (`import { Search } from 'lucide-react'` if unoptimized or `import _ from 'lodash'`) with direct ESM sub-path imports (`lodash-es` or single-module paths) and declare `"sideEffects": false` (or `["*.css"]`) in internal workspace packages.
2. **Design Cache-Stable `manualChunks` Without Circular Graphs**:
   - Group only stable, high-reuse framework runtimes (`react`, `react-dom`, `scheduler`) into a dedicated `framework` chunk; allow Rollup's default splitter to co-locate route-exclusive dependencies instead of creating one monolithic `vendor.js` that invalidates on every minor package bump.
   - Verify Rollup emits zero circular chunk warnings (`Circular chunk: ...`) after customizing `output.manualChunks`.
   - Set `build.chunkSizeWarningLimit` tightly (e.g., `250` KB raw) and enforce CI gzip/Brotli caps via `size-limit` or custom build-stat assertions.
3. **Harden Environment Safety, SRI & Sourcemaps**:
   - Keep Vite's `envPrefix` strictly restricted to `'VITE_'` (or `'PUBLIC_'`); never widen it to `''` or serialize `process.env` wholesale inside `define`.
   - Emit `build.sourcemap: 'hidden'` in production so error trackers resolve stack traces using uploaded `.map` artifacts while public bundles omit `//# sourceMappingURL=` comments and block public `.map` hosting.
   - Attach Subresource Integrity (`integrity="sha384-..."`, `crossorigin="anonymous"`) to emitted `<script>` and `<link rel="stylesheet">` tags via a Vite SRI plugin when serving static assets from third-party CDNs.
4. **Gate Every PR Against Regression Budgets**:
   - Run `vite build` + automated bundle-budget check comparing initial entry JS (`<= 170 KB` gzipped) and CSS (`<= 35 KB` gzipped), plus a post-build grep verifying zero secret prefixes appear in `dist/assets/*.js`.

## Quantitative & Structural Guardrails

- **Initial Entry JS Ceiling**: `<= 170 KB` gzipped (`<= 140 KB` Brotli) for interactive SPA entry chunks; `<= 250 KB` raw per lazy route chunk.
- **Initial CSS Ceiling**: `<= 35 KB` gzipped critical + route stylesheet.
- **Chunk Granularity**: Avoid HTTP/2 fragmentation (`<= 10` parallel JS chunks fetched on initial load) while splitting any optional library `> 40 KB` gzipped behind dynamic `import()`.
- **Zero Circular Chunks**: `0` Rollup circular-chunk warnings and `0` duplicate copies of core runtimes (e.g., multiple versions of `react` or `date-fns`) in visualizer output.
- **Zero Client Secret Leakage**: `0` non-`VITE_` env variables embedded in `dist/`, and `0` publicly exposed `.map` files on production CDN origins.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Dumping all of `node_modules` into a single catch-all `vendor` chunk, forcing every user to re-download megabytes of unused chart/admin libraries on initial visit.
- **Strictly Forbidden**: Setting `define: { 'process.env': process.env }` or `envPrefix: ''` in Vite config, which embeds server database credentials and signing keys straight into browser JS.
- **Strictly Forbidden**: Shipping `sourcemap: true` (or `'inline'`) directly to a public production CDN, exposing proprietary client source code and internal comments.
- **Strictly Forbidden**: Importing entire CommonJS utility libraries (`import moment from 'moment'`, `import _ from 'lodash'`) that defeat Rollup ESM tree-shaking.
- **Strictly Forbidden**: Guessing bundle wins without generating and diffing before/after Brotli/gzip visualizer stats.

## Progressive References & Worked Example

- Rollup chunking heuristics, ESM `sideEffects` rules & build-security checklist: [references/vite-rollup-chunking-playbook.md](references/vite-rollup-chunking-playbook.md)
- Production `vite.config.ts` with route splitting, SRI, hidden sourcemaps & CI budget script: [examples/vite-react-bundle-audit-config.md](examples/vite-react-bundle-audit-config.md)
