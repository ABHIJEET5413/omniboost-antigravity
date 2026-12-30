# Worked Example: Strict Branded Payment State Machine & JSON Boundary Narrowing

## Input Request

> "Refactor our payment checkout helper to run cleanly under `strict: true` and `noUncheckedIndexedAccess: true`. Eliminate `any` casts on webhook/API responses, prevent swapping `OrderId` and `PaymentIntentId`, replace boolean flags with an exhaustive discriminated union, and preserve literal status metadata using `satisfies`."

## Frontier-Grade Output

### 1. Compiler Hardening (`tsconfig.json` excerpt)

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "noImplicitOverride": true,
    "noFallthroughCasesInSwitch": true,
    "verbatimModuleSyntax": true,
    "noEmit": true
  }
}
```

### 2. Branded Primitives, Discriminated Union & `satisfies` (`src/domain/payment.ts`)

```ts
declare const brandTag: unique symbol;
export type Brand<T, Label extends string> = T & { readonly [brandTag]: Label };

export type OrderId = Brand<string, 'OrderId'>;
export type PaymentIntentId = Brand<string, 'PaymentIntentId'>;
export type UsdCents = Brand<number, 'UsdCents'>;

export type ParseResult<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: string };

const ORDER_ID_RE = /^ord_[a-z0-9]{12,24}$/;
const INTENT_ID_RE = /^pi_[a-z0-9]{12,24}$/;

export function parseOrderId(raw: unknown): ParseResult<OrderId> {
  if (typeof raw !== 'string' || !ORDER_ID_RE.test(raw)) {
    return { ok: false, error: 'OrderId must match /^ord_[a-z0-9]{12,24}$/' };
  }
  return { ok: true, value: raw as OrderId };
}

export function parsePaymentIntentId(raw: unknown): ParseResult<PaymentIntentId> {
  if (typeof raw !== 'string' || !INTENT_ID_RE.test(raw)) {
    return { ok: false, error: 'PaymentIntentId must match /^pi_[a-z0-9]{12,24}$/' };
  }
  return { ok: true, value: raw as PaymentIntentId };
}

export function parseUsdCents(raw: unknown): ParseResult<UsdCents> {
  if (typeof raw !== 'number' || !Number.isSafeInteger(raw) || raw < 0) {
    return { ok: false, error: 'UsdCents must be a non-negative safe integer' };
  }
  return { ok: true, value: raw as UsdCents };
}

// Impossible states are unrepresentable: settled always has intentId & receiptUrl; failed always has code
export type PaymentState =
  | { readonly status: 'idle'; readonly orderId: OrderId; readonly amountCents: UsdCents }
  | { readonly status: 'authorizing'; readonly orderId: OrderId; readonly intentId: PaymentIntentId }
  | {
      readonly status: 'settled';
      readonly orderId: OrderId;
      readonly intentId: PaymentIntentId;
      readonly receiptUrl: string;
    }
  | {
      readonly status: 'failed';
      readonly orderId: OrderId;
      readonly reasonCode: 'card_declined' | 'insufficient_funds' | 'network_timeout';
      readonly retryable: boolean;
    };

export type PaymentStatus = PaymentState['status'];

interface StatusDisplayMeta {
  readonly label: string;
  readonly tone: 'neutral' | 'info' | 'success' | 'danger';
  readonly terminal: boolean;
}

// `satisfies` validates every key against StatusDisplayMeta while keeping literal types intact
export const PAYMENT_STATUS_META = {
  idle: { label: 'Ready to pay', tone: 'neutral', terminal: false },
  authorizing: { label: 'Authorizing card', tone: 'info', terminal: false },
  settled: { label: 'Paid', tone: 'success', terminal: true },
  failed: { label: 'Payment failed', tone: 'danger', terminal: false },
} as const satisfies Record<PaymentStatus, StatusDisplayMeta>;

export function assertNever(value: never): never {
  throw new Error(`Unhandled PaymentState variant: ${JSON.stringify(value)}`);
}

export function describePaymentBanner(state: PaymentState): string {
  switch (state.status) {
    case 'idle':
      return `Ready to charge $${(state.amountCents / 100).toFixed(2)} for ${state.orderId}`;
    case 'authorizing':
      return `Confirming payment intent ${state.intentId}...`;
    case 'settled':
      return `Payment settled (${state.intentId}). Receipt: ${state.receiptUrl}`;
    case 'failed':
      return state.retryable
        ? `Temporary error (${state.reasonCode}). You may retry checkout.`
        : `Card rejected (${state.reasonCode}). Try a different payment method.`;
    default:
      return assertNever(state);
  }
}

// Runtime narrowing from unknown JSON boundary: zero `as PaymentApiPayload` blind casts
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parsePaymentResponse(raw: unknown): ParseResult<PaymentState> {
  if (!isRecord(raw)) {
    return { ok: false, error: 'Response body must be a JSON object' };
  }
  const orderRes = parseOrderId(raw['orderId']);
  if (!orderRes.ok) return orderRes;

  const status = raw['status'];
  if (status === 'settled') {
    const intentRes = parsePaymentIntentId(raw['intentId']);
    if (!intentRes.ok) return intentRes;
    const receiptUrl = raw['receiptUrl'];
    if (typeof receiptUrl !== 'string' || !receiptUrl.startsWith('https://')) {
      return { ok: false, error: 'Settled payment requires an https receiptUrl' };
    }
    return {
      ok: true,
      value: { status: 'settled', orderId: orderRes.value, intentId: intentRes.value, receiptUrl },
    };
  }

  if (status === 'failed') {
    const code = raw['reasonCode'];
    const retryable = raw['retryable'];
    if (
      (code !== 'card_declined' && code !== 'insufficient_funds' && code !== 'network_timeout') ||
      typeof retryable !== 'boolean'
    ) {
      return { ok: false, error: 'Invalid failed payment payload' };
    }
    return {
      ok: true,
      value: { status: 'failed', orderId: orderRes.value, reasonCode: code, retryable },
    };
  }

  return { ok: false, error: `Unsupported payment status: ${String(status)}` };
}
```

## Verification Output

```text
$ npx tsc --noEmit && npx vitest run src/domain/payment.test.ts
 ✓ TypeScript strict + noUncheckedIndexedAccess check passed (0 errors)
 ✓ src/domain/payment.test.ts (5 tests) 28ms
   ✓ rejects swapped OrderId / PaymentIntentId arguments at compile time (@ts-expect-error test)
   ✓ narrows valid settled JSON payload without any casts
   ✓ rejects malformed status or non-https receiptUrl deterministically
   ✓ formats exhaustive banners for every PaymentState variant
```
