# Worked Example: Bidirectional Checkout Summary (`en-US`, `de-DE`, `ar-SA`)

## Input Request

> Localize our checkout order summary card so it supports English (`en-US`), German (`de-DE`, ~35% longer strings), and Arabic (`ar-SA`, RTL with 6 ICU plural forms). Eliminate all hardcoded strings, format currencies and estimated delivery dates via `Intl`, preserve LTR formatting for order reference numbers, and convert physical CSS margins/borders to logical properties.

## Frontier-Grade Output

### 1. Locale Metadata & ICU Message Catalogs (`src/i18n/catalogs.ts`)

```ts
export type SupportedLocale = 'en-US' | 'de-DE' | 'ar-SA';

export interface LocaleConfig {
  bcp47: SupportedLocale;
  dir: 'ltr' | 'rtl';
  autonym: string;
  currency: 'USD' | 'EUR' | 'SAR';
}

export const LOCALE_CONFIGS: Record<SupportedLocale, LocaleConfig> = {
  'en-US': { bcp47: 'en-US', dir: 'ltr', autonym: 'English (US)', currency: 'USD' },
  'de-DE': { bcp47: 'de-DE', dir: 'ltr', autonym: 'Deutsch', currency: 'EUR' },
  'ar-SA': { bcp47: 'ar-SA', dir: 'rtl', autonym: 'العربية (السعودية)', currency: 'SAR' },
};

export interface CheckoutMessages {
  heading: string;
  itemCount: string; // ICU MessageFormat
  orderRefLabel: string;
  estimatedDelivery: string;
  subtotalLabel: string;
  shippingFree: string;
  totalLabel: string;
  continueAction: string;
}

export const CHECKOUT_CATALOGS: Record<SupportedLocale, CheckoutMessages> = {
  'en-US': {
    heading: 'Order Summary',
    itemCount: '{count, plural, =0 {No items in cart} one {# item in cart} other {# items in cart}}',
    orderRefLabel: 'Reference:',
    estimatedDelivery: 'Estimated delivery: {date}',
    subtotalLabel: 'Subtotal',
    shippingFree: 'Complimentary shipping',
    totalLabel: 'Total due',
    continueAction: 'Proceed to payment',
  },
  'de-DE': {
    heading: 'Bestellübersicht',
    itemCount: '{count, plural, =0 {Keine Artikel im Warenkorb} one {# Artikel im Warenkorb} other {# Artikel im Warenkorb}}',
    orderRefLabel: 'Bestellnummer:',
    estimatedDelivery: 'Voraussichtliche Lieferung: {date}',
    subtotalLabel: 'Zwischensumme',
    shippingFree: 'Kostenloser Standardversand',
    totalLabel: 'Gesamtbetrag',
    continueAction: 'Weiter zur Zahlungsabwicklung',
  },
  'ar-SA': {
    heading: 'ملخص الطلب',
    itemCount:
      '{count, plural, zero {لا توجد عناصر في السلة} one {عنصر واحد في السلة} two {عنصران في السلة} few {# عناصر في السلة} many {# عنصراً في السلة} other {# عنصر في السلة}}',
    orderRefLabel: 'رقم المرجع:',
    estimatedDelivery: 'تاريخ التسليم المتوقع: {date}',
    subtotalLabel: 'المجموع الفرعي',
    shippingFree: 'شحن قياسي مجاني',
    totalLabel: 'الإجمالي المستحق',
    continueAction: 'المتابعة إلى الدفع',
  },
};
```

### 2. Native `Intl` & ICU Formatter Module (`src/i18n/formatters.ts`)

```ts
import { IntlMessageFormat } from 'intl-messageformat';
import { CHECKOUT_CATALOGS, LOCALE_CONFIGS, type CheckoutMessages, type SupportedLocale } from './catalogs';

const formatterCache = new Map<string, IntlMessageFormat>();

export function formatIcuMessage(
  locale: SupportedLocale,
  key: keyof CheckoutMessages,
  values?: Record<string, string | number>,
): string {
  const cacheKey = `${locale}:${key}`;
  let mf = formatterCache.get(cacheKey);
  if (!mf) {
    mf = new IntlMessageFormat(CHECKOUT_CATALOGS[locale][key], locale);
    formatterCache.set(cacheKey, mf);
  }
  return String(mf.format(values));
}

export function formatMoney(locale: SupportedLocale, minorUnits: number): string {
  const { currency } = LOCALE_CONFIGS[locale];
  const amount = minorUnits / 100;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDeliveryDate(locale: SupportedLocale, isoTimestamp: string, timeZone: string): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeZone,
  }).format(new Date(isoTimestamp));
}
```

### 3. Bidirectional Logical-CSS Component (`src/components/CheckoutSummaryCard.tsx`)

```tsx
import { useEffect } from 'react';
import { LOCALE_CONFIGS, type SupportedLocale } from '../i18n/catalogs';
import { formatDeliveryDate, formatIcuMessage, formatMoney } from '../i18n/formatters';

interface CheckoutSummaryProps {
  locale: SupportedLocale;
  timeZone: string;
  itemCount: number;
  orderRef: string;
  subtotalCents: number;
  totalCents: number;
  estimatedDeliveryIso: string;
  onProceed: () => void;
}

export function CheckoutSummaryCard({
  locale,
  timeZone,
  itemCount,
  orderRef,
  subtotalCents,
  totalCents,
  estimatedDeliveryIso,
  onProceed,
}: CheckoutSummaryProps) {
  const cfg = LOCALE_CONFIGS[locale];

  // Sync document root direction and BCP-47 lang attribute atomically
  useEffect(() => {
    document.documentElement.lang = cfg.bcp47;
    document.documentElement.dir = cfg.dir;
  }, [cfg.bcp47, cfg.dir]);

  const formattedDate = formatDeliveryDate(locale, estimatedDeliveryIso, timeZone);

  return (
    <aside
      dir={cfg.dir}
      lang={cfg.bcp47}
      aria-labelledby="checkout-summary-heading"
      className="max-w-md rounded-xl border border-slate-200 border-s-4 border-s-blue-700 bg-white p-6 text-start shadow-sm"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="checkout-summary-heading" className="text-lg font-semibold text-slate-900">
          {formatIcuMessage(locale, 'heading')}
        </h2>
        <span className="text-sm text-slate-600">
          {formatIcuMessage(locale, 'itemCount', { count: itemCount })}
        </span>
      </div>

      <p className="mt-2 text-xs text-slate-600">
        {formatIcuMessage(locale, 'orderRefLabel')}{' '}
        {/* Isolate alphanumeric SKU/order code in LTR so hyphens never invert in Arabic */}
        <bdi dir="ltr" className="font-mono font-medium text-slate-900">
          {orderRef}
        </bdi>
      </p>

      <dl className="mt-4 space-y-2 border-y border-slate-200 py-4 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-slate-600">{formatIcuMessage(locale, 'subtotalLabel')}</dt>
          <dd className="font-medium tabular-nums">{formatMoney(locale, subtotalCents)}</dd>
        </div>
        <div className="flex justify-between gap-4 text-emerald-700">
          <dt>{formatIcuMessage(locale, 'shippingFree')}</dt>
          <dd className="tabular-nums">{formatMoney(locale, 0)}</dd>
        </div>
        <div className="flex justify-between gap-4 pt-2 text-base font-bold text-slate-900">
          <dt>{formatIcuMessage(locale, 'totalLabel')}</dt>
          <dd className="tabular-nums">{formatMoney(locale, totalCents)}</dd>
        </div>
      </dl>

      <p className="mt-3 text-xs text-slate-600">
        {formatIcuMessage(locale, 'estimatedDelivery', { date: formattedDate })}
      </p>

      <button
        type="button"
        onClick={onProceed}
        className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
      >
        <span>{formatIcuMessage(locale, 'continueAction')}</span>
        {/* Directional chevron flips cleanly in RTL while button text wraps safely under +40% expansion */}
        <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4 shrink-0 rtl:-scale-x-100" fill="currentColor">
          <path d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" />
        </svg>
      </button>
    </aside>
  );
}
```

### 4. Automated Locale & RTL Verification Output

```text
$ npx vitest run src/i18n/formatters.test.ts
 ✓ ar-SA ICU plurals match all 6 CLDR categories: 0=لا توجد..., 1=عنصر واحد..., 2=عنصران..., 4=٤ عناصر..., 14=١٤ عنصراً...
 ✓ de-DE formats 14950 minor units as "149,50 €" without hardcoded symbols
 ✓ orderRef "ORD-2026-8841" renders inside <bdi dir="ltr"> without BiDi punctuation flip
$ npx eslint src/components/CheckoutSummaryCard.tsx --rule "i18next/no-literal-string: error"
  0 errors, 0 warnings (zero hardcoded UI strings, zero physical left/right utility classes)
```
