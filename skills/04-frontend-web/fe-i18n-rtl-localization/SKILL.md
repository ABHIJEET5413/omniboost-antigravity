---
name: fe-i18n-rtl-localization
category: 04-frontend-web
tags: [i18n, l10n, rtl, icu-messageformat, intl-api]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Implements standards-compliant frontend internationalization and bidirectional
  RTL localization using ICU MessageFormat, native Intl formatters, CSS logical
  properties, and automated string-extraction gates. Use when externalizing UI
  copy into ICU plural/select message catalogs, formatting locale-aware dates,
  currencies, and numbers via Intl.DateTimeFormat/Intl.NumberFormat, replacing
  physical CSS left/right properties with logical margin-inline/padding-block
  rules, mirroring dir="rtl" layouts, or eliminating hardcoded strings. Do not
  use when structuring Next.js, Nuxt, or SvelteKit route handlers (use
  fe-nextjs-app-router, fe-vue-nuxt, fe-svelte-sveltekit), authoring Canvas2D
  or SVG charts (use fe-data-viz-canvas), calibrating font CLS metrics or
  Lighthouse budgets (use fe-web-performance-cwv), or modeling strict
  TypeScript domain types unrelated to translations (use
  fe-typescript-strict-types).
---

# Frontend Internationalization (i18n) & Bidirectional RTL Localization

Design UI copy, formatting, and layout geometry to adapt cleanly across arbitrary BCP-47 locales, complex grammatical plural rules (Arabic 6-form, Polish 4-form), text expansion (+40% German/Finnish), and right-to-left scripts (`ar`, `he`, `fa`, `ur`).

## Pre-Flight Inspection Gate

Examine locale scope, formatting dependencies, and stylesheet debt before extracting strings or toggling directionality:

1. **Confirm Target BCP-47 Locale Matrix**: List exact language-region pairs (e.g., `en-US`, `de-DE`, `ar-SA`, `ja-JP`, `pt-BR`), script direction (`ltr` vs `rtl`), and fallback resolution chain (`ar-EG` -> `ar` -> `en`).
2. **Audit Hardcoded Strings & Concatenation**: Scan JSX/Vue/Svelte templates for raw string literals, naive English ternary plurals (`count === 1 ? 'item' : 'items'`), and hand-built currency/date concatenations (`'$' + price.toFixed(2)`).
3. **Scan Physical CSS Properties**: Grep stylesheets and utility classes for `margin-left`, `padding-right`, `text-align: left`, `left:`, `right:`, `border-left`, and Tailwind `ml-*`/`pr-*`/`rounded-l-*` that break when `dir="rtl"` activates.
4. **Verify Font & Script Coverage**: Confirm that webfonts include Latin Extended, Arabic, Hebrew, or CJK subsets and support proper cursive shaping without letter-spacing breaks (`letter-spacing: 0` on Arabic).

## Deterministic Execution Protocol

Apply localization upgrades in strict layer order using [icu-intl-logical-css-guide.md](references/icu-intl-logical-css-guide.md):

1. **Externalize Copy with ICU MessageFormat**:
   - Store every user-facing label, placeholder, ARIA attribute, validation error, and `<title>` in typed translation catalogs keyed by domain namespace (`checkout.summary.itemCount`).
   - Author full sentences with named ICU variables and `{count, plural, zero {...} one {...} two {...} few {...} many {...} other {...}}` or `{gender, select, ...}` clauses—never concatenate partial sentence fragments across word-order boundaries.
   - Lazy-load only the active locale bundle dynamically (`import(\`./locales/\${locale}.json\`)`) so users never download 15 unused languages.
2. **Format Values Strictly via Native `Intl` APIs**:
   - Format monetary amounts with `new Intl.NumberFormat(locale, { style: 'currency', currency })`, passing ISO 4217 codes (`USD`, `EUR`, `SAR`, `JPY`) rather than hardcoded symbols.
   - Format timestamps and ranges with `Intl.DateTimeFormat` (`dateStyle`, `timeStyle`, explicit `timeZone`) and relative deltas with `Intl.RelativeTimeFormat`.
   - Format lists ("A, B, and C") via `Intl.ListFormat` and sort user-visible lists using `Intl.Collator`.
3. **Migrate Layout to CSS Logical Properties & Bidirectional HTML**:
   - Set both `<html lang={bcp47} dir={isRtl ? 'rtl' : 'ltr'}>` dynamically during SSR and client switches to prevent flash of wrong direction.
   - Replace every physical directional CSS property with logical equivalents (`margin-inline-start`, `padding-inline-end`, `padding-block`, `inset-inline-start`, `border-inline-start`, `text-align: start`, Tailwind `ms-*`/`me-*`/`ps-*`/`pe-*`/`start-*`/`end-*`).
   - Mirror directional icons (chevrons, back arrows, progress steps) with `[dir="rtl"] .icon-directional { transform: scaleX(-1); }`, while keeping universal/physical icons (play button, checkmarks, clocks, phone numbers, URLs, code snippets) unmirrored and wrapped in `<bdi>` or `dir="ltr"`.
4. **Verify with Pseudo-Localization & RTL Visual Testing**:
   - Run a pseudo-locale build (`[!! Àççöüñţ Şëţţîñğş !!]` with +35% string padding) to surface clipped containers, hardcoded strings, and truncation bugs before translators touch keys.
   - Verify Arabic/Hebrew rendering (`dir="rtl"`): zero horizontal overflow, zero overlapping icons inside inputs, and zero broken cursive Arabic ligatures (`letter-spacing` disabled in RTL).

## Quantitative & Structural Guardrails

- **Zero Hardcoded UI Copy**: `0` untranslated user-visible text literals or `aria-label` strings in production components (enforced via ESLint `i18next/no-literal-string` or custom AST check).
- **Text Expansion Headroom**: Buttons, tabs, and nav items must tolerate `+40%` string width expansion without overflowing containers or clipping text.
- **Locale Bundle Hygiene**: Only `1` active locale JSON chunk loaded at initial paint (`<= 25 KB` gzipped per route namespace).
- **Zero Physical Directional Leakage**: `0` raw `ml-`/`mr-`/`pl-`/`pr-`/`left-`/`right-` utilities or `margin-left`/`padding-right` declarations in RTL-supported components unless explicitly annotated for media coordinates.
- **Formatting Integrity**: `100%` of currencies, percentages, dates, and relative times formatted through `Intl.*` with explicit locale and ISO currency/timezone parameters.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Constructing sentences by stitching translated fragments in JavaScript (`t('youHave') + ' ' + count + ' ' + t('messages')`), which breaks grammar in SOV languages (Japanese/Korean) and gendered/plural languages.
- **Strictly Forbidden**: Using binary `count === 1 ? singular : plural` checks instead of ICU `plural` rules (fails on Arabic's 6 plural forms and Slavic `few`/`many` distinctions).
- **Strictly Forbidden**: Applying CSS `letter-spacing` (`tracking-wide` / `tracking-wider`) to Arabic or Persian scripts, which disconnects cursive glyphs into unreadable isolated letters.
- **Strictly Forbidden**: Relying on browser `Accept-Language` or IP geolocation to force-redirect users without providing a persistent manual locale switcher and `hreflang` alternates.
- **Strictly Forbidden**: Assuming a country flag equals a language (e.g., Spanish spans 20+ countries; Switzerland has 4 official languages)—label locale pickers with native language autonyms (`العربية`, `Deutsch`, `日本語`).

## Progressive References & Worked Example

- ICU MessageFormat syntax, `Intl` options & CSS logical property mapping: [references/icu-intl-logical-css-guide.md](references/icu-intl-logical-css-guide.md)
- Complete checkout summary component localized for `en-US`, `de-DE` & `ar-SA` RTL: [examples/checkout-arabic-rtl-localization.md](examples/checkout-arabic-rtl-localization.md)
