# ICU MessageFormat, Native Intl & CSS Logical Properties Guide

## 1. CSS Physical-to-Logical Property Migration Map

| Physical Property (Avoid) | CSS Logical Equivalent | Tailwind v3.3+ / v4 Logical Utility | RTL Behavior (`dir="rtl"`) |
| --- | --- | --- | --- |
| `margin-left` / `margin-right` | `margin-inline-start` / `margin-inline-end` | `ms-*` / `me-*` | Automatically flips start to right edge |
| `padding-left` / `padding-right` | `padding-inline-start` / `padding-inline-end` | `ps-*` / `pe-*` | Automatically flips inline padding |
| `padding-top` / `padding-bottom` | `padding-block-start` / `padding-block-end` | `pt-*` / `pb-*` (or `py-*`) | Remains vertical in horizontal writing modes |
| `left: 0` / `right: 0` | `inset-inline-start: 0` / `inset-inline-end: 0` | `start-0` / `end-0` | Anchors badges/drawers to reading start |
| `border-left` / `border-right` | `border-inline-start` / `border-inline-end` | `border-s-*` / `border-e-*` | Mirrors callout accent bars cleanly |
| `border-top-left-radius` | `border-start-start-radius` | `rounded-ss-*` / `rounded-se-*` | Preserves pill/input group outer corners |
| `text-align: left` / `right` | `text-align: start` / `end` | `text-start` / `text-end` | Aligns prose with script direction |
| `float: left` / `right` | `float: inline-start` / `inline-end` | `float-start` / `float-end` | Mirrors floated media naturally |

## 2. ICU MessageFormat Syntax Reference

| Grammatical Pattern | ICU MessageFormat Syntax | Notes |
| --- | --- | --- |
| Pluralization (all CLDR forms) | `{count, plural, =0 {No items} one {# item} two {# items} few {# items} many {# items} other {# items}}` | `#` formats localized digits (`٠١٢٣` or `0123`) automatically |
| Gender / Enum Select | `{role, select, admin {Administrator} editor {Editor} other {Member}}` | Always include mandatory `other` fallback branch |
| Nested Plural + Select | `{gender, select, female {{n, plural, one {She added # file} other {She added # files}}} other {{n, plural, one {They added # file} other {They added # files}}}}` | Keep entire grammatical clause inside every leaf branch |
| Embedded Currency / Date | `Total due: {amount, number, ::currency/EUR} by {dueDate, date, medium}` | Skeleton syntax supported by `intl-messageformat` / FormatJS |

### CLDR Plural Categories by Locale Sample

| Locale | Required Plural Categories | Example (`count = 2`, `3`, `11`, `100`) |
| --- | --- | --- |
| `en` | `one`, `other` | `1` -> `one`; `0, 2, 11` -> `other` |
| `fr` | `one`, `many`, `other` | `0, 1` -> `one`; `1000000` -> `many` |
| `pl` | `one`, `few`, `many`, `other` | `2..4` -> `few`; `5..21` -> `many` |
| `ar` | `zero`, `one`, `two`, `few`, `many`, `other` | `0` -> `zero`, `1` -> `one`, `2` -> `two`, `3..10` -> `few`, `11..99` -> `many` |
| `ja` / `zh` / `ko` | `other` | No grammatical plural inflection |

## 3. Native Browser `Intl` API Cookbook

| Task | Native API Call | Pitfall Prevented |
| --- | --- | --- |
| Currency | `new Intl.NumberFormat(locale, { style: 'currency', currency: 'SAR', currencyDisplay: 'symbol' }).format(val)` | Correct symbol placement (`12,50 €` in `de-DE` vs `$12.50` in `en-US`) & decimal precision (`JPY` has 0 decimals, `KWD` has 3) |
| Compact stats | `new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(14200)` | Produces `14.2K` (`en-US`), `1,4万` (`ja-JP`) |
| Date & Time | `new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short', timeZone }).format(date)` | Respects 12h vs 24h clock and `DD/MM/YYYY` vs `MM/DD/YYYY` order |
| Relative time | `new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(-1, 'day')` | Produces "yesterday", "gestern", "أمس" automatically |
| Human lists | `new Intl.ListFormat(locale, { style: 'long', type: 'conjunction' }).format(items)` | Respects Oxford comma and locale conjunction rules |

## 4. Bidirectional (BiDi) & RTL Icon Mirroring Checklist

- **Mirror in RTL (`rtl:-scale-x-100`)**: Back/forward arrows, chevrons, breadcrumb dividers, undo/redo icons, step progress bars, list indent icons, send paper-plane arrows.
- **Do NOT Mirror in RTL**: Checkmarks, clocks, playback controls (`play`, `pause`, `fast-forward`), brand logos, mathematical operators (`+`, `=`), credit-card numbers, phone numbers, email addresses, and code blocks.
- **Isolate Embedded LTR Strings**: Wrap SKUs, tracking numbers, URLs, and phone numbers inside `<bdi dir="ltr">{sku}</bdi>` so Unicode BiDi algorithm never scrambles punctuation (`-`, `/`, `+`) inside Arabic sentences.
- **Disable Letter-Spacing on Cursive Scripts**: Add `:lang(ar), :lang(fa), :lang(ur) { letter-spacing: 0 !important; }` to prevent broken Arabic glyph ligatures.
