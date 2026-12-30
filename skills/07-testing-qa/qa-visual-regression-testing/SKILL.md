---
name: qa-visual-regression-testing
category: 07-testing-qa
tags: [visual-regression, screenshot-diff, chromatic, percy]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Builds deterministic automated visual diff pipelines using Playwright toHaveScreenshot,
  Chromatic, or Percy with pinned Docker font rendering, dynamic content masking,
  reduced-motion freezes, calibrated pixel thresholds, and audited baseline updates.
  Use when configuring pixel-diff screenshot comparisons via Playwright toHaveScreenshot,
  Chromatic, or Percy, pinning Docker font rendering and viewport dimensions, freezing CSS
  animations or reduced-motion states, masking volatile timestamps or avatars, calibrating
  maxDiffPixelRatio thresholds, or governing intentional baseline snapshot updates.
  Do not use when writing functional multi-step browser checkout flows without pixel diffs
  (use qa-e2e-playwright-cypress), gating WCAG 2.1 AA accessibility violations with axe-core
  (use qa-a11y-automated-audits), diagnosing intermittent timing flakes across retries
  (use qa-flaky-test-forensics), authoring design tokens or visual critiques
  (use ui-visual-design-critique), or building seeded entity fixtures
  (use qa-test-data-fixtures).
---

# QA — Visual Regression Testing

Eliminate silent layout shifts, broken CSS cascades, and responsive clipping without drowning engineers in false-positive pixel noise. Visual diff gates succeed only when rendering environments are container-pinned, nondeterministic pixels are frozen or masked, and every baseline update requires explicit human review.

## Pre-Flight Inspection Gate

Before generating or updating baseline screenshots:

1. **Audit Rendering Parity**: Verify the exact browser engine version, OS/Linux font stack (e.g., `mcr.microsoft.com/playwright:v1.50.0-noble`), device scale factor (`deviceScaleFactor`), and locale/timezone shared between local snapshot generation and CI runners.
2. **Inventory Dynamic Surfaces**: Enumerate every volatile DOM region on target screens—live timestamps, blinking carets, animated spinners, streaming charts, video thumbnails, third-party embeds, and random user avatars.
3. **Select Granularity & Tooling**: Match the project's component vs. page architecture to the tool matrix in [references/visual-diff-determinism-playbook.md](references/visual-diff-determinism-playbook.md) (Playwright `toHaveScreenshot`, Chromatic Storybook snapshots, or Percy DOM snapshots).

## Deterministic Execution Protocol

1. **Step 1 — Pin the Rendering Container & Fonts**:
   - Execute Playwright screenshot comparisons inside a version-pinned Linux Docker image matching CI (`mcr.microsoft.com/playwright:vX.Y.Z-noble`) so macOS CoreText vs. Linux FreeType subpixel antialiasing never diverges.
   - Wait explicitly for webfont settlement (`await page.evaluate(() => document.fonts.ready)`) and decoded images before capturing.
2. **Step 2 — Freeze Motion & Deterministic Browser State**:
   - Set `reducedMotion: 'reduce'`, fixed `viewport` breakpoints (e.g., `375x812` mobile, `1440x900` desktop), `deviceScaleFactor: 1`, `locale: 'en-US'`, and `timezoneId: 'UTC'`.
   - Pass `animations: 'disabled'` and `caret: 'hide'` to `toHaveScreenshot()`, or inject a snapshot stylesheet disabling CSS transitions, animations, and smooth scrolling.
3. **Step 3 — Mask Volatile Regions & Pin Data**:
   - Pass explicit locator arrays to `mask: [page.getByTestId('relative-time'), page.locator('canvas.live-sparkline')]` with a uniform `maskColor` rather than loosening global pixel thresholds.
   - Stub or freeze API timestamps, UUID labels, and chart datasets so pixel comparisons isolate genuine UI/CSS deltas.
4. **Step 4 — Calibrate Thresholds & Capture Targeted Viewports**:
   - Prefer component-scoped or above-the-fold screenshots over brittle 8,000px `fullPage: true` captures whenever layout allows.
   - Calibrate tight tolerances (`maxDiffPixelRatio <= 0.002` or `maxDiffPixels <= 25`, YIQ color threshold `<= 0.15`) and test light + dark color schemes where supported.
5. **Step 5 — Enforce Audited Baseline Governance**:
   - Store diffs (`expected`, `actual`, `diff`) as CI artifacts on every failed run.
   - Restrict `--update-snapshots` to an intentional Dockerized npm script (`npm run test:visual:update`) reviewed via PR diff; never auto-commit updated baselines from an unreviewed CI job.

## Quantitative & Structural Guardrails

- **Pixel Diff Ceiling**: Component snapshots MUST hold `maxDiffPixelRatio <= 0.002` (0.2% of pixels); full-page captures MUST hold `<= 0.005` with YIQ perceptual `threshold <= 0.15`.
- **Viewport Coverage**: Every critical page or shared layout MUST be verified at `>= 2` explicit viewports (mobile `375x812` and desktop `1440x900`) plus dark mode if themed.
- **Zero Unpinned OS Baselines**: Baselines MUST carry platform-locked naming or run inside the identical pinned container image; macOS-generated PNGs MUST NOT be committed against Linux CI runners.
- **Font & Image Settlement**: Every capture helper MUST await `document.fonts.ready` and verify zero `naturalWidth === 0` broken `<img>` elements prior to snapshotting.
- **Baseline Size Hygiene**: Strip uncompressed metadata/EXIF where possible and store large visual suites via Git LFS or cloud diff platforms (Chromatic/Percy) once baselines exceed `50 MB`.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Raising `maxDiffPixelRatio` above `0.02` (2%) to "fix" noisy diffs—a 2% tolerance hides broken icons, truncated buttons, and misaligned badges.
- **Strictly Forbidden**: Generating baseline PNGs on a developer's macOS host and committing them for an Ubuntu GitHub Actions runner without Docker container parity.
- **Strictly Forbidden**: Leaving CSS transitions, loading skeletons, blinking input carets, or unmasked `Date.now()` timestamps active during capture.
- **Strictly Forbidden**: Blindly running `--update-snapshots` across the entire repository without inspecting every generated `-diff.png` image.
- **Strictly Forbidden**: Replacing behavioral assertions (form submission, HTTP payloads, auth guards) with screenshot-only checks.

## Progressive References & Worked Example

- Rendering parity, Playwright/Chromatic/Percy matrix & threshold tuning: [references/visual-diff-determinism-playbook.md](references/visual-diff-determinism-playbook.md)
- Complete worked example (Dockerized Playwright visual diff gate, dynamic masking & CI workflow): [examples/playwright-docker-visual-gate.md](examples/playwright-docker-visual-gate.md)
