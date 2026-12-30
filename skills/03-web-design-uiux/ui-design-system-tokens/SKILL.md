---
name: ui-design-system-tokens
category: 03-web-design-uiux
tags: [design-tokens, dtcg-json, css-variables, spacing-scale, elevation]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Establishes semantic three-tier W3C DTCG design token architectures linking primitive palettes,
  semantic intent aliases, and component CSS custom properties with strict spacing, radius, and
  elevation scales.
  Use when authoring W3C DTCG JSON token files, mapping primitive-to-semantic-to-component CSS
  custom property hierarchies, configuring Style Dictionary transforms, defining 4px/8px spatial
  scales, radius or elevation shadow tiers, or eliminating hardcoded magic hex and pixel literals.
  Do not use when implementing light/dark color-scheme switching mechanics (use ui-dark-light-theming),
  building fluid typography ramps or font subsetting (use ui-typography-hierarchy), structuring CSS
  layers or Tailwind v4 utilities (use ui-css-tailwind-architecture), translating Figma nodes directly
  to markup (use ui-figma-to-code), or engineering CSS Grid breakpoints (use ui-responsive-grid-layout).
---

# UI Design System Tokens

## Pre-Flight Inspection Gate

Before generating or refactoring any token manifest or CSS custom property file, inspect the repository for existing design-system state:

1. **Locate Token Sources & Build Pipelines**: Inspect `tokens/**/*.json`, `style-dictionary.config.*`, `tokens.css`, `theme.css`, or `tailwind.config.*` to establish whether tokens follow W3C Design Tokens Community Group (DTCG) `$value`/`$type` notation or legacy key-value maps.
2. **Audit Magic Literal Debt**: Scan active stylesheets and component files for raw hex (`#[0-9a-fA-F]{3,8}`), inline `rgb()`/`hsl()` literals, unscaled pixel margins (`13px`, `19px`), and ad-hoc `box-shadow` declarations. Record the baseline count so refactors prove measurable reduction.
3. **Verify Naming Grammar & Prefixing**: Confirm whether CSS custom properties require a namespace prefix (e.g., `--ds-*`, `--acme-*`) to avoid colliding with third-party widget libraries or embedded portals.
4. **Confirm Supported Output Targets**: Identify every consumer surface (CSS custom properties, TypeScript constants, Tailwind v4 `@theme` bindings, iOS/Android JSON exports) before locking the schema.

## Deterministic Execution Protocol

Execute token engineering strictly in three layered tiers — never collapse tiers into a single flat dictionary:

1. **Tier 1 — Primitives (Context-Free Scale Values)**:
   - Define immutable atomic values in `tokens/primitive/*.tokens.json` using W3C DTCG format (`$type`, `$value`, `$description`).
   - Color ramps use perceptually uniform OKLCH lightness steps (`50` through `950`, plus `0` pure white and `1000` pure black where needed).
   - Spatial scale binds strictly to a `4px` base unit (`0.25rem`): `space-0` (`0`), `space-1` (`4px`), `space-2` (`8px`), `space-3` (`12px`), `space-4` (`16px`), `space-6` (`24px`), `space-8` (`32px`), `space-12` (`48px`), `space-16` (`64px`), with optional `space-0.5` (`2px`) exclusively for hairline strokes and micro-badges.
   - Radii (`0`, `4px`, `6px`, `8px`, `12px`, `16px`, `9999px`), border widths (`1px`, `2px`), z-index layers (`base: 0`, `sticky: 100`, `dropdown: 200`, `overlay: 300`, `modal: 400`, `toast: 500`), and multi-layer elevation shadows (`elevation-0` through `elevation-4`).
2. **Tier 2 — Semantic Aliases (Role & Intent)**:
   - Reference Tier 1 primitives via DTCG alias syntax (`{color.neutral.900}`, `{space.4}`) — zero raw hex or pixel values allowed in semantic files.
   - Group strictly by UI intent: `surface.*` (`canvas`, `subtle`, `raised`, `overlay`, `inverse`), `text.*` (`primary`, `secondary`, `muted`, `disabled`, `on-accent`), `border.*` (`subtle`, `default`, `strong`, `focus`), and `status.*` (`info`, `success`, `warning`, `danger` with `bg`, `fg`, `border` sub-tokens).
3. **Tier 3 — Component Tokens (Scoped Overrides)**:
   - Bind component anatomy only to Tier 2 semantic aliases (e.g., `button.primary.bg` -> `{action.primary.default}`, `card.padding` -> `{space.inset.md}`).
   - Emit CSS custom properties layered inside `@layer tokens` with deterministic fallback resolution and automatic reference cycle detection during build.
4. **Automated Build & Drift Verification**:
   - Compile DTCG JSON via a deterministic script or Style Dictionary v4 config emitting `dist/tokens.css`, `dist/tokens.d.ts`, and a token-audit summary reporting unresolved references (`0` allowed) and circular aliases (`0` allowed).

## Quantitative & Structural Guardrails

| Dimension | Hard Engineering Bound | Verification Signal |
| --- | --- | --- |
| Tier Purity | `0` raw hex/px literals inside Tier 2 semantic or Tier 3 component JSON files | Validator rejects non-alias values in `semantic/` & `component/` |
| Spatial Grid Adherence | `100%` of spacing tokens divide cleanly by `4px` (except `2px` hairline / `1px` border) | Numeric regex check on compiled `--ds-space-*` values |
| Elevation Budget | `<= 5` distinct shadow tiers (`elevation-0` to `elevation-4`); max 2 shadow layers per tier | Token count assertion on `shadow.*` group |
| Z-Index Discipline | `<= 7` named semantic z-index strata spaced by `100`; zero `z-index: 9999` escapes | Static CSS scan finds `0` raw numeric `z-index > 10` outside tokens |
| Alias Depth | Max reference chain depth `<= 3` (`component -> semantic -> primitive`) | Graph traversal fails build on depth `> 3` or cycles |
| Component Scope | Components consume Tier 2/3 CSS vars exclusively (`var(--ds-*)`); `0` direct Tier 1 palette imports in views | Lint rule blocks `--ds-primitive-*` in feature CSS |

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Palette-Named Semantic Tokens**: Naming semantic variables `--color-blue-button` or `--gray-border` instead of `--ds-action-primary-bg` and `--ds-border-default` breaks rebranding and multi-brand white-labeling.
- **Direct Primitive Coupling in Components**: Referencing `var(--ds-primitive-slate-700)` inside a feature stylesheet bypasses semantic contracts and causes silent regressions when surface contrast roles shift.
- **Flat Unlayered Token Sprawl**: Dumping 400+ ungrouped variables onto `:root` without distinguishing primitives, semantics, and component overrides creates naming collisions and dead token bloat.
- **Hardcoded Magic Literals in Feature CSS**: Embedding raw `#3b82f6`, `14px` padding, or one-off `box-shadow: 0 3px 11px rgba(...)` values directly in components fractures visual rhythm.
- **Arbitrary Z-Index Escalation**: Writing `z-index: 99999` on tooltips or modals instead of referencing `--ds-z-popover` or `--ds-z-modal` creates unmaintainable stacking-context wars.
- **Unvalidated Circular Aliases**: Shipping token JSON without a cycle-detection and broken-reference compiler step causes silent CSS `initial` fallback bugs at runtime.

## Progressive References & Worked Example

- Read [references/dtcg-three-tier-token-playbook.md](references/dtcg-three-tier-token-playbook.md) for the W3C DTCG JSON schema grammar, 3-tier naming taxonomy, Style Dictionary v4 configuration matrix, and CI drift-gate checklist.
- Read [examples/saas-token-pipeline-migration.md](examples/saas-token-pipeline-migration.md) for a complete 3-tier DTCG token set, zero-dependency Node.js validator/CSS compiler, migrated button/card CSS, and passing audit output.
