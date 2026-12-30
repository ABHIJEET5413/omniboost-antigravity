# CSS Cascade Layers, Tailwind v4/v3 & CVA Governance Playbook

Engineering reference for deterministic CSS cascade layering, Tailwind v4 CSS-first directives, variant API composition, and specificity/bundle hygiene.

## 1. CSS Cascade Layer Priority Rules (W3C CSS Cascading & Inheritance Level 5)

Within normal declarations, **layer order overrides selector specificity**:

```css
/* Declare canonical order ONCE at top of root stylesheet */
@layer reset, theme, base, third-party, components, utilities;
```

| Cascade Rank (Lowest -> Highest) | Layer | Intended Contents | Specificity Interaction |
| --- | --- | --- | --- |
| 1 (Lowest) | `reset` | Preflight / box-sizing / margin resets | Easily beaten by every higher layer |
| 2 | `theme` | `@theme` / `:root` CSS custom properties | Inherited variables, zero layout rules |
| 3 | `base` | Element defaults (`body`, `h1–h6`, `a`, `:focus-visible`) | Single-element `(0,0,1)` selectors only |
| 4 | `third-party` | `@import "pkg/dist/style.css" layer(third-party);` | Isolated so app classes override cleanly |
| 5 | `components` | Multi-part semantic recipes, `@scope` widgets | Overridable by `utilities` even with lower specificity |
| 6 | `utilities` | Single-purpose utility classes (`p-4`, `text-sm`) | Wins over `components` regardless of nesting |
| 7 (Dangerous!) | *(Unlayered CSS)* | Any top-level CSS outside `@layer` | **Outranks ALL `@layer` rules** — keep empty except deliberate global overrides |

> Critical Spec Footnote: For `!important` declarations, the cascade layer priority **reverses** (`reset !important` beats `utilities !important`). Avoid `!important` inside layered author styles to prevent inverted debugging traps.

## 2. Tailwind CSS v4 vs. v3 Architectural Comparison

| Capability | Tailwind CSS v3 | Tailwind CSS v4 |
| --- | --- | --- |
| Entry Directives | `@tailwind base; @tailwind components; @tailwind utilities;` | `@import "tailwindcss";` (auto-creates `theme`, `base`, `components`, `utilities` layers) |
| Design Tokens | `tailwind.config.ts` (`theme.extend`) | CSS-first `@theme { --color-brand: oklch(...); }` (auto-emits CSS vars + utilities) |
| Custom Utilities | `plugin(({ addUtilities }) => ...)` in JS | Native `@utility scrollbar-thin { scrollbar-width: thin; }` |
| Content Scanning | Manual `content: ['./src/**/*.{ts,tsx}']` globs | Automatic `.gitignore`-aware detection + `@source "../packages/ui";` for monorepos |
| Container Queries | `@tailwindcss/container-queries` plugin | Built-in (`@container`, `@sm:`, `@md:`, `@max-lg:`) |
| Dark Mode Selector | `darkMode: ['selector', '[data-theme="dark"]']` | `@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));` |

## 3. Variant Composition & `cn()` Merge Hygiene

1. **Keep Variant Axes Orthogonal**: Separate visual intent (`primary`, `secondary`, `ghost`, `danger`), geometry (`sm`, `md`, `lg`), and layout (`fullWidth: boolean`) rather than creating `primarySmallFullWidth`.
2. **Use `compoundVariants` for Intersections**: Express rare cross-axis adjustments (e.g., `intent: 'ghost'` + `size: 'sm'` needing tighter padding) declaratively instead of branching `if/else` class strings inside JSX.
3. **Configure `extendTailwindMerge` When Adding Custom Scale Tokens**:
   - If you define `--text-display-xl` (`text-display-xl`) and `--color-surface-card` (`text-surface-card`), `tailwind-merge` needs `extendTailwindMerge({ extend: { classGroups: { 'font-size': [{ text: ['display-xl'] }] } } })` so `cn('text-display-xl', 'text-surface-card')` does not drop the font size thinking both are color classes.
4. **Static Lookup Maps Over Template Strings**:
   - Wrong: `` `bg-${tone}-100 text-${tone}-800` `` (purged to empty CSS in production).
   - Right: `const TONE_CLASS = { info: 'bg-sky-100 text-sky-900', warn: 'bg-amber-100 text-amber-950' } as const;`.

## 4. `@scope` Containment & Dead-CSS Auditing

### Native CSS `@scope` Donut Scoping (Baseline Modern Browsers)
```css
@layer components {
  @scope (.prose-card) to (.prose-card-slot) {
    a {
      color: var(--color-link);
      text-decoration: underline;
      text-underline-offset: 0.18em;
    }
  }
}
```
Donut scoping styles links inside `.prose-card` without leaking into nested interactive widgets mounted inside `.prose-card-slot`.

### Production CSS Pruning Verification Checklist
- [ ] Run production build and inspect `gzip -c dist/assets/*.css | wc -c` (`<= 25,600` bytes target).
- [ ] Grep `src/**/*.css` for `!important` (`count === 0` in component styles) and `#` ID selectors (`count === 0`).
- [ ] Verify `@source` paths in Tailwind v4 cover shared workspace UI packages (`packages/ui/src`) and exclude test fixtures or generated Storybook docs.
- [ ] Verify Stylelint rules `selector-max-id: 0`, `selector-max-compound-selectors: 3`, and `declaration-no-important: true` pass in CI.
