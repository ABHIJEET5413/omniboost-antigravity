# Visual Regression Determinism Playbook

## 1. Visual Diff Platform Selection Matrix

| Dimension | Playwright `toHaveScreenshot` | Chromatic (Storybook) | Percy (BrowserStack) |
| --- | --- | --- | --- |
| **Primary Scope** | Full pages, multi-component states, authenticated routes | Isolated Storybook stories, design-system components & variants | Full app pages + Storybook via serialized DOM snapshots |
| **Rendering Parity** | Requires pinned Docker image (`mcr.microsoft.com/playwright:vX.Y.Z-noble`) | Managed cloud browsers (Chrome/Firefox/Safari/Edge) — zero host drift | Managed cloud rendering infrastructure across widths |
| **Baseline Storage** | Git repo or Git LFS (`*.spec.ts-snapshots/*.png`) | Managed cloud baselines tied to Git commit ancestry | Managed cloud baselines with branch approval workflow |
| **PR Review UX** | CI artifact diff zip or GitHub image diff | Native side-by-side / overlay review UI + required GitHub status check | Native diff review UI + responsive width toggles |
| **Cost & Self-Hosting** | Free / open source; CI compute only | Usage-based per snapshot; free tier for small projects | Commercial per-snapshot quota |

## 2. Deterministic Pre-Capture Readiness Checklist

Run this exact barrier before calling `toHaveScreenshot()` or `percySnapshot()`:

1. **Network Idle on Static Assets**: Stub external APIs or await deterministic mock responses (`page.route`) so images, avatars, and charts render identical payloads.
2. **Font Loading Barrier**: Execute `await page.evaluate(() => document.fonts.ready)` so fallback system fonts never race webfont swaps (`FOUT`/`FOIT`).
3. **Image Decode Verification**: Assert every visible `<img>` satisfies `img.complete && img.naturalWidth > 0`.
4. **Animation & Caret Freeze**:
   - Configure `reducedMotion: 'reduce'` at browser context level.
   - Pass `{ animations: 'disabled', caret: 'hide' }` to `toHaveScreenshot`.
   - Inject snapshot CSS (`*, *::before, *::after { transition-duration: 0s !important; animation-duration: 0s !important; scroll-behavior: auto !important; }`) for third-party widgets ignoring media queries.
5. **Deterministic Time & Viewport**: Lock `timezoneId: 'UTC'`, `locale: 'en-US'`, `deviceScaleFactor: 1`, and fixed explicit viewport dimensions (`375x812`, `1440x900`).

## 3. Threshold Calibration Guide (Pixelmatch / YIQ)

| Parameter | Recommended Default | Hard Upper Bound | What It Controls |
| --- | --- | --- | --- |
| `threshold` (YIQ color delta) | `0.10` | `0.15` | Per-pixel luminance/chrominance tolerance for GPU subpixel antialiasing (`0` = exact RGB match) |
| `maxDiffPixelRatio` (component) | `0.001` (0.1%) | `0.002` (0.2%) | Max differing pixel fraction for isolated buttons, modals, cards, and navbars |
| `maxDiffPixelRatio` (full page) | `0.002` (0.2%) | `0.005` (0.5%) | Max differing pixel fraction across long scrolling views |
| `maxDiffPixels` (small icon/badge) | `5` | `25` | Absolute pixel budget when ratio is too coarse on small bounding boxes |

## 4. Masking Strategy Decision Rules

- **Mask, Never Loosen**: If a live timestamp (`"2 minutes ago"`), rotating banner, or real-time WebGL canvas changes every run, pass its stable `data-testid` locator to `mask: [...]` with `maskColor: '#FF00FF'` so reviewers visibly confirm what is excluded.
- **Mask Scope Discipline**: Mask only the leaf volatile element (e.g., `<time data-testid="invoice-updated">`), never the parent card or table row, so surrounding padding, alignment, and borders remain covered by pixel diffing.
- **Chromatic / Percy Equivalents**: Use `.chromatic-ignore` / `data-chromatic="ignore"` or Percy CSS `@media only percy { .live-clock { visibility: hidden; } }` strictly on leaf volatile nodes.

## 5. Intentional Baseline Update Workflow

1. Pull the latest target branch and run `npm run test:visual` inside the pinned Docker container to confirm only intended diffs fail.
2. Inspect `test-results/*-diff.png` visually to verify zero unintended regressions (spacing, font weight, clipped text, dark-mode contrast).
3. Regenerate only the affected spec: `npm run test:visual:update -- tests/visual/pricing.visual.spec.ts`.
4. Commit updated PNGs in a dedicated commit message (`test(visual): update pricing card baselines for annual toggle`) with before/after diff context in the PR description.
5. Require `>= 1` human reviewer approval on any PR modifying `*-snapshots/*.png` via `.github/CODEOWNERS`.

## 6. Cross-Platform Font, GPU & Subpixel Pitfalls

| Rendering Variance Source | Symptom in Diff PNG | Deterministic Mitigation |
| --- | --- | --- |
| **macOS CoreText vs. Linux FreeType** | 1px halo around every glyph across entire screenshot | Run both baseline generation and CI checks in identical `mcr.microsoft.com/playwright:vX.Y.Z-noble` container |
| **Missing Emoji / CJK Fallback Fonts** | Tofu boxes (`□`) or shifted line heights on Linux runners | Install pinned `fonts-liberation`, `fonts-noto-core`, and `fonts-noto-color-emoji` in visual test Docker image |
| **Hardware GPU vs. SwiftShader Software Raster** | Slight gradient banding or WebGL canvas anti-aliasing delta | Pass `--use-gl=angle --use-angle=swiftshader --font-render-hinting=none --disable-lcd-text` to Chromium launch args |
| **Dynamic Scrollbar Width** | 15px horizontal layout shift between Windows classic and macOS overlay scrollbars | Force `scrollbar-gutter: stable` or hide scrollbars deterministically inside container headless Chromium |
| **Lazy-Loaded Images Below Fold** | Blank gray boxes in `fullPage: true` captures | Scroll viewport incrementally or trigger `loading="eager"` in test harness before awaiting `img.decode()` |

## 7. Chromatic & Percy CLI Gate Reference

- **Chromatic Storybook CI Gate**: `npx chromatic --exit-zero-on-changes=false --only-changed --auto-accept-changes=main --junit-report=chromatic-results.xml`
- **Percy Playwright Snapshot Gate**: `npx percy exec -- npx playwright test tests/visual/ --workers=2` with `.percy.yml` locking `widths: [375, 1440]`, `min-height: 812`, and `enable-javascript: false` (since DOM is already hydrated by Playwright).
- **Review Policy**: Never enable `--auto-accept-changes` on feature branches; restrict auto-accept strictly to post-merge `main` baseline synchronization after PR approval.

