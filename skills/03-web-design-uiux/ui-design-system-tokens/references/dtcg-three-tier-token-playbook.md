# W3C DTCG Three-Tier Token Playbook

## 1. W3C DTCG JSON Anatomy & Supported `$type` Values

Follow the W3C Design Tokens Community Group (DTCG) format specification so token files stay interoperable across Figma Variables, Tokens Studio, Style Dictionary v4, and custom Node compilers.

| DTCG `$type` | Canonical `$value` Representation | Compiled CSS Representation |
| --- | --- | --- |
| `color` | `"oklch(0.58 0.21 258)"` or sRGB hex fallback `"#2563eb"` | `oklch(0.58 0.21 258)` |
| `dimension` | `{"value": 16, "unit": "px"}` or `"1rem"` | `1rem` (prefer `rem` for spacing, `px` for `1px`/`2px` hairlines) |
| `border` | `{"color": "{border.default}", "width": "{border.width.thin}", "style": "solid"}` | `1px solid var(--ds-border-default)` |
| `shadow` | Array of `{color, offsetX, offsetY, blur, spread}` objects | Comma-separated `box-shadow` stack |
| `number` | `400` (unitless z-index, opacity multipliers, scale ratios) | `400` |
| `duration` | `{"value": 180, "unit": "ms"}` | `180ms` |

### Alias Reference Syntax
- Wrap token paths in curly braces using dot notation: `"{primitive.color.indigo.600}"`.
- Resolve aliases recursively during build while tracking a `visited` set per token key; abort immediately with exit code `1` if a cycle (`A -> B -> A`) or dangling reference occurs.
- Preserve CSS custom property indirection between Tier 3 and Tier 2 (`--ds-btn-primary-bg: var(--ds-action-primary-default);`) so runtime scoped overrides work without recompiling stylesheets.

---

## 2. Three-Tier Naming Taxonomy

Use a deterministic 4-slot grammar: `--<prefix>-<category>-<role>-<state|scale>`.

| Tier | File Path | Prefix Pattern | Allowed `$value` Forms | Consumer Access |
| --- | --- | --- | --- | --- |
| **Tier 1: Primitive** | `tokens/01-primitive/*.tokens.json` | `--ds-ref-*` | Raw literals (`oklch`, `rem`, `px`, numbers) | Referenced ONLY by Tier 2 semantic files |
| **Tier 2: Semantic** | `tokens/02-semantic/*.tokens.json` | `--ds-*` (e.g., `--ds-surface-raised`) | Tier 1 `{ref.*}` aliases ONLY | Consumed by layouts, utilities, and Tier 3 |
| **Tier 3: Component** | `tokens/03-component/*.tokens.json` | `--ds-cmp-<widget>-*` | Tier 2 `{semantic.*}` aliases ONLY | Consumed strictly inside `<widget>` stylesheet |

### Mandatory Semantic Surface, Foreground & Feedback Matrix

| Token Group | Required Minimum Keys | Purpose |
| --- | --- | --- |
| `surface` | `canvas`, `subtle`, `raised`, `sunken`, `overlay`, `inverse` | Page backdrops, cards, inset wells, scrims |
| `text` | `primary`, `secondary`, `muted`, `disabled`, `inverse`, `link` | Body copy, metadata, captions, anchors |
| `border` | `subtle`, `default`, `strong`, `focus`, `inverse` | Hairlines, input frames, focus rings |
| `action` | `primary.{default,hover,active,disabled}`, `secondary.*`, `danger.*` | Interactive button/control states |
| `status` | `{info,success,warning,danger}.{bg,fg,border}` | Inline banners, badges, validation alerts |

---

## 3. Spatial, Radius, Elevation & Z-Index Reference Scales

### 4px/8px Spacing Ladder
| Token | `rem` | `px` (16px root) | Canonical Usage |
| --- | --- | --- | --- |
| `space.0.5` | `0.125rem` | `2px` | Micro badge vertical padding, focus-ring offset |
| `space.1` | `0.25rem` | `4px` | Icon-to-label tight gap, hairline inset |
| `space.2` | `0.5rem` | `8px` | Inline control gap, compact chip padding |
| `space.3` | `0.75rem` | `12px` | Input horizontal padding, list item spacing |
| `space.4` | `1rem` | `16px` | Default card padding, stack rhythm |
| `space.6` | `1.5rem` | `24px` | Section inner padding, dialog body inset |
| `space.8` | `2rem` | `32px` | Inter-card layout gutters, panel gaps |
| `space.12` | `3rem` | `48px` | Major content block vertical separation |
| `space.16` | `4rem` | `64px` | Page section rhythm on desktop viewports |

### Nested Corner Radius Law
When an inner rounded element sits inside a padded rounded container, enforce concentric geometry:
`innerRadius = max(0px, outerRadius - containerPadding)`
- Example: Card uses `--ds-radius-lg` (`12px`) with `--ds-space-1` (`4px`) padding -> nested media frame uses `--ds-radius-md` (`8px`).

### Multi-Layer Elevation Stack (Ambient + Umbra)
| Token | Ambient + Key Shadow Formula | Intended Surface |
| --- | --- | --- |
| `elevation.0` | `none` | Flat canvas, embedded tables |
| `elevation.1` | `0 1px 2px 0 oklch(0.18 0.02 260 / 0.06), 0 1px 3px 0 oklch(0.18 0.02 260 / 0.08)` | Cards, elevated inputs |
| `elevation.2` | `0 4px 6px -1px oklch(0.18 0.02 260 / 0.08), 0 2px 4px -2px oklch(0.18 0.02 260 / 0.06)` | Sticky toolbars, floating headers |
| `elevation.3` | `0 10px 15px -3px oklch(0.18 0.02 260 / 0.10), 0 4px 6px -4px oklch(0.18 0.02 260 / 0.06)` | Dropdown menus, popovers, tooltips |
| `elevation.4` | `0 20px 25px -5px oklch(0.18 0.02 260 / 0.14), 0 8px 10px -6px oklch(0.18 0.02 260 / 0.08)` | Modals, command palettes, drawers |

### Z-Index Strata Table
| Token | Value | Layer Occupants |
| --- | --- | --- |
| `z.base` | `0` | Normal document flow |
| `z.sticky` | `100` | Sticky table headers, pinned sidebars |
| `z.dropdown` | `200` | Combobox lists, context menus |
| `z.overlay` | `300` | Modal/drawer backdrop scrims |
| `z.modal` | `400` | Dialogs, slide-over sheets |
| `z.popover` | `500` | Tooltips anchored above dialogs |
| `z.toast` | `600` | Transient status notifications |

---

## 4. CI Token Governance & Style Dictionary v4 Checklist

- [ ] **Schema Lint**: Every leaf token node declares `$value` and inherits or declares `$type`.
- [ ] **Tier Boundary Lint**: Regex asserts Tier 2 semantic JSON values match `^\{ref\.[^}]+\}$` and Tier 3 component JSON values match `^\{(?!ref\.)[^}]+\}$`.
- [ ] **Stylelint Guardrail**: Enable `declaration-property-value-disallowed-list` blocking raw `#hex`, `rgb(`, `hsl(` and raw `z-index` literals in `src/components/**/*.css`.
- [ ] **Output Determinism**: Sort keys lexicographically before writing `tokens.css` so Git diffs show only intentional token mutations.
- [ ] **Deprecation Window**: Tag retiring tokens with `"$extensions": { "com.ds.deprecated": { "since": "2.4.0", "replacement": "{surface.subtle}" } }` for one minor cycle before removal.
