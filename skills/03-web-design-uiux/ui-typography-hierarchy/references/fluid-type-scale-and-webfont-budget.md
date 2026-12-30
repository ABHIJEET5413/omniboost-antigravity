# Fluid Type Scale, Optical Readability & WOFF2 Delivery Reference

## 1. Fluid Modular Type Scale Reference (`320px` -> `1280px` Interpolation)

Computed with root `1rem = 16px`, scaling smoothly from a **1.150** mobile ratio to a **1.250 (Major Third)** desktop ratio. Every `clamp()` expression retains a `rem` anchor so `200%` text zoom passes WCAG 1.4.4.

| Token | Min (`320px`) | Fluid `clamp()` Formula | Max (`1280px`) | Line Height | Letter Spacing |
| --- | --- | --- | --- | --- | --- |
| `--type-xs` | `0.75rem` (`12px`) | `0.75rem` (fixed floor) | `0.75rem` (`12px`) | `1.40` | `+0.02em` |
| `--type-sm` | `0.875rem` (`14px`) | `0.875rem` | `0.875rem` (`14px`) | `1.45` | `0` |
| `--type-base` | `1rem` (`16px`) | `clamp(1rem, 0.96rem + 0.2vw, 1.125rem)` | `1.125rem` (`18px`) | `1.60` | `0` |
| `--type-lg` | `1.125rem` (`18px`) | `clamp(1.125rem, 1.04rem + 0.42vw, 1.375rem)` | `1.375rem` (`22px`) | `1.40` | `-0.005em` |
| `--type-xl` | `1.3125rem` (`21px`) | `clamp(1.3125rem, 1.16rem + 0.73vw, 1.75rem)` | `1.75rem` (`28px`) | `1.28` | `-0.012em` |
| `--type-2xl` | `1.5625rem` (`25px`) | `clamp(1.5625rem, 1.31rem + 1.25vw, 2.3125rem)` | `2.3125rem` (`37px`) | `1.20` | `-0.02em` |
| `--type-display` | `2rem` (`32px`) | `clamp(2rem, 1.50rem + 2.5vw, 3.5rem)` | `3.5rem` (`56px`) | `1.12` | `-0.028em` |

---

## 2. Optimal Reading Measure & Line-Wrap Controls

| Content Surface | Measure Constraint | Line-Wrapping CSS | Typographic Purpose |
| --- | --- | --- | --- |
| Long-form Docs / Blog Prose | `max-inline-size: 65ch` (`45–75ch` safe band) | `text-wrap: pretty; hyphens: auto;` | Eliminates eye-tracking fatigue across wide monitors |
| Display Headlines & Card Titles | `max-inline-size: 22ch–32ch` | `text-wrap: balance;` | Prevents awkward 1-word orphan last line (`<= 6` lines limit) |
| Narrow Sidebar Metadata / Captions | `max-inline-size: 38ch` | `overflow-wrap: break-word;` | Keeps dense labels legible without bursting narrow tracks |
| Code Blocks & CLI Snippets | `overflow-x: auto; tab-size: 2;` | `white-space: pre;` | Preserves syntactic indentation without ragged wrapping |

---

## 3. OpenType `font-variant-numeric` & Feature Reference

| CSS Property / Value | Visual Behavior | Mandatory Surface |
| --- | --- | --- |
| `font-variant-numeric: tabular-nums lining-nums;` | Equal advance width for `0–9`, uniform cap height | KPI figures, prices, live timers, data table columns |
| `font-variant-numeric: proportional-nums oldstyle-nums;` | Natural kerning and varying ascenders/descenders | Long-form narrative prose (dates, years in body paragraphs) |
| `font-variant-numeric: slashed-zero;` | Diagonal slash inside `0` | Monospace API keys, commit SHAs, hex addresses, serial IDs |
| `font-optical-sizing: auto;` | Activates variable font `opsz` axis automatically | Variable serif/sans display + caption pairings |
| `font-synthesis-weight: none;` | Prevents browser faux-bold smearing when weight file missing | All custom `@font-face` stacks |

---

## 4. Zero-CLS Metric-Matched `@font-face` & WOFF2 Subsetting

### Fallback Metric Override Math (From Font OS/2 & `hhea` Tables)
Given a target webfont with metrics `(unitsPerEm, ascender, descender, lineGap, xAvgCharWidth)` and a system fallback (e.g., `Arial` or `Roboto`):
- `size-adjust = (target.xAvgCharWidth / target.unitsPerEm) / (fallback.xAvgCharWidth / fallback.unitsPerEm) * 100%`
- `ascent-override = (target.ascender / target.unitsPerEm) / (size-adjust / 100)`
- `descent-override = (|target.descender| / target.unitsPerEm) / (size-adjust / 100)`
- `line-gap-override = (target.lineGap / target.unitsPerEm) / (size-adjust / 100)`

### Production WOFF2 Subsetting Command (`fonttools` / `pyftsubset`)
```bash
# Subset variable Inter WOFF2 to Latin + punctuation/currency (~28 KB instead of 340 KB)
pyftsubset InterVariable.ttf \
  --output-file=public/fonts/inter-var-latin.woff2 \
  --flavor=woff2 \
  --layout-features="kern,liga,tnum,cv05,zero" \
  --unicodes="U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+FEFF,U+FFFD"
```

### Preload Budget Checklist
- [ ] Preload at most `1–2` primary above-the-fold WOFF2 files with `<link rel="preload" as="font" type="font/woff2" crossorigin href="/fonts/inter-var-latin.woff2">`.
- [ ] Always include the `crossorigin` attribute on font preloads even for same-origin URLs (without it, browsers fetch the font twice).
- [ ] Declare `unicode-range` matching the subset on `@font-face` so extended Cyrillic/Greek chunks download lazily only when matching characters appear on the page.
- [ ] Keep total critical-path font transfer `<= 100 KB` gzipped/WOFF2.
