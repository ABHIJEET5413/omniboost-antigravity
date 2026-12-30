# SVG Sprite, Optical Geometry & SVGO Optimization Playbook

Technical reference for standardizing vector geometry, choosing sprite vs. inline delivery, hardening SVGO pipelines, and implementing WAI-ARIA icon semantics.

## 1. Delivery Architecture Decision Matrix

| Criterion | External SVG `<symbol>` Sprite | Inline React/HTML `<svg>` Components | `<img src="icon.svg">` |
| --- | --- | --- | --- |
| JS Bundle Overhead | ~0 KB (static cached HTTP asset) | Scales linearly with imported icon count | 0 KB |
| `currentColor` Inheritance | Yes (inherits across shadow `<use>` tree) | Yes (full CSS/DOM access) | No (isolated image document) |
| Per-Path Multi-Tone Styling | Limited to `currentColor` + 1 CSS var | Full control over every `<path>` | No |
| HTTP Caching Across Pages | Excellent (immutable hashed sprite URL) | Re-serialized in every SSR HTML payload | Cached per file (high request count) |
| Recommended Scale | 40–500+ app icons, MPA/SSR/SPA | <= 35 critical icons or interactive duotone | Brand illustrations, partner logos |

## 2. Optical Grid & Stroke Geometry Rules

| Visual Size | Canonical `viewBox` | Live Inset Zone | Stroke Width | Keyline Shapes (24px Grid) |
| --- | --- | --- | --- | --- |
| `16px` (Micro/Badge) | `0 0 16 16` | `1px` padding (`14x14`) | `1.5px` (or solid fill) | Square `12x12`, Circle `r=6` |
| `20px` (Compact UI) | `0 0 24 24` | `2px` padding (`20x20`) | `1.75px` | Square `18x18`, Circle `r=9` |
| `24px` (Default UI) | `0 0 24 24` | `2px` padding (`20x20`) | `1.75px` or `2.0px` | Square `18x18`, Vertical rect `16x20`, Circle `r=10` |
| `32px+` (Empty State) | `0 0 24 24` or `0 0 32 32` | `2px–3px` padding | `1.5px` (preserve optical delicacy) | Avoid naive `2x` stroke bloat |

### Subpixel Crispness Checklist
- Align horizontal and vertical `2px` strokes onto integer coordinates (`x="4"`, `y="12"`).
- Align `1px` hairline strokes onto half-pixel centers (`x="4.5"`, `y="12.5"`) on `1x` DPR displays to prevent fuzzy 2px anti-aliased gray blurs.
- Keep `shape-rendering="geometricPrecision"` only for small circles/diagonals; do not globally force `crispEdges` (which jags curves).

## 3. Mandatory SVGO v3 Configuration Rules

```js
// svgo.config.mjs — safe monochrome UI icon profile
export default {
  multipass: true,
  floatPrecision: 2,
  plugins: [
    {
      name: 'preset-default',
      params: {
        overrides: {
          removeViewBox: false,          // REQUIRED: preserves responsive scaling
          cleanupIds: false,             // Handled below with deterministic icon prefix
          removeUnknownsAndDefaults: {
            keepRoleAttr: true,          // Preserves role="img" on standalone SVGs
          },
        },
      },
    },
    'removeDimensions',                  // Strips fixed width/height so viewBox governs ratio
    {
      name: 'convertColors',
      params: { currentColor: true },    // Converts hardcoded monochrome fills/strokes
    },
    {
      name: 'removeAttrs',
      params: { attrs: ['data-name', 'class', 'style'] },
    },
  ],
};
```

### Multicolor Icon Exception Rule
Place multicolor brand marks or status illustrations in a dedicated `icons/multicolor/` folder with `convertColors: { currentColor: false }` and explicit `prefixIds: { prefix: iconFileName }` so gradients and `<clipPath>` IDs never collide when inlined simultaneously.

## 4. Accessibility Semantics Decision Table

| UI Pattern | Wrapper Markup | `<svg>` Attributes | Screen Reader Output |
| --- | --- | --- | --- |
| Button with visible label | `<button type="button"><Icon ... />Save</button>` | `aria-hidden="true" focusable="false"` | "Save, button" |
| Icon-only action button | `<button type="button" aria-label="Close modal"><Icon ... /></button>` | `aria-hidden="true" focusable="false"` | "Close modal, button" |
| Standalone status icon (no button) | `<Icon name="shield-check" label="Verified organization" />` | `role="img" aria-labelledby="t-1" focusable="false"` + `<title id="t-1">` | "Verified organization, image" |
| Pure decorative accent | `<span className="badge-dot"><Icon ... /></span>` | `aria-hidden="true" focusable="false"` | Skipped cleanly |

### Browser Quirks to Guard Against
- **Safari + VoiceOver**: Always pair `role="img"` with `<title>` + `aria-labelledby` (or `aria-label`) on standalone `<svg>`; without `role="img"`, VoiceOver skips `<svg>` elements containing `<use>`.
- **RTL Directional Mirroring**: Directional icons (arrows, chevron-right, reply, redo, indent) must add `[dir="rtl"] .icon-directional { transform: scaleX(-1); }`, while universal symbols (checkmark, clock, search magnifier, play triangle) must NOT flip.
- **Forced Colors Mode**: Ensure `<svg>` strokes/fills use `currentColor` so Windows High Contrast substitutes `ButtonText` / `LinkText` automatically.
