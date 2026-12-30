# Worked Example: Progressively Enhanced SvelteKit Coupon & Checkout Action

## Input Request

> "Create a SvelteKit `/checkout` route using Svelte 5 runes. Load cart items strictly on the server via `+page.server.ts`, compute live discount totals with `$derived`, submit orders via a `+page.server.ts` form action validated with Zod that works without JavaScript and upgrades cleanly with `use:enhance`."

## Frontier-Grade Output

### 1. Server-Only Load & Form Action (`src/routes/checkout/+page.server.ts`)

```ts
import { error, fail, isRedirect, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { createOrderFromCart, getActiveCartForUser } from '$lib/server/checkout-service';

const CheckoutSchema = z.object({
  shippingName: z.string().trim().min(2, 'Enter a recipient name').max(120),
  couponCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^$|^[A-Z0-9]{4,16}$/, 'Coupon must be 4-16 alphanumeric characters'),
});

export const load: PageServerLoad = async ({ locals }) => {
  if (!locals.user) {
    redirect(303, '/login?next=/checkout');
  }

  const cart = await getActiveCartForUser(locals.user.id);
  if (!cart) {
    error(404, 'Active cart not found');
  }

  return {
    items: cart.items.map((item) => ({
      id: item.id,
      title: item.title,
      unitPriceCents: item.unitPriceCents,
      quantity: item.quantity,
    })),
    validCoupons: {
      SAVE10: 10,
      LAUNCH20: 20,
    } as Record<string, number>,
  };
};

export const actions: Actions = {
  placeOrder: async ({ request, locals }) => {
    if (!locals.user) {
      return fail(401, { formError: 'Session expired. Sign in again.' });
    }

    const raw = await request.formData();
    const shippingName = String(raw.get('shippingName') ?? '');
    const couponCode = String(raw.get('couponCode') ?? '');

    const parsed = CheckoutSchema.safeParse({ shippingName, couponCode });
    if (!parsed.success) {
      return fail(422, {
        fieldErrors: parsed.error.flatten().fieldErrors,
        values: { shippingName, couponCode },
      });
    }

    let orderId: string;
    try {
      const outcome = await createOrderFromCart({
        userId: locals.user.id,
        shippingName: parsed.data.shippingName,
        couponCode: parsed.data.couponCode || null,
      });
      if (!outcome.ok) {
        return fail(409, {
          formError: outcome.reason,
          values: { shippingName, couponCode },
        });
      }
      orderId = outcome.orderId;
    } catch (err) {
      if (isRedirect(err)) throw err;
      return fail(500, {
        formError: 'Unable to process checkout right now. Retry shortly.',
        values: { shippingName, couponCode },
      });
    }

    // Called cleanly outside try/catch so SvelteKit 303 redirect propagates intact
    redirect(303, `/orders/${encodeURIComponent(orderId)}/confirmation`);
  },
};
```

### 2. Svelte 5 Runes Checkout View (`src/routes/checkout/+page.svelte`)

```svelte
<script lang="ts">
  import { enhance } from '$app/forms';
  import { fade } from 'svelte/transition';
  import type { SubmitFunction } from '@sveltejs/kit';
  import type { ActionData, PageData } from './$types';

  interface Props {
    data: PageData;
    form: ActionData;
  }

  let { data, form }: Props = $props();

  let shippingName = $state(form?.values?.shippingName ?? '');
  let couponCode = $state(form?.values?.couponCode ?? '');
  let isSubmitting = $state(false);
  let reducedMotion = $state(false);

  // Sync user motion preference imperatively inside $effect with cleanup
  $effect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotion = mq.matches;
    const onChange = (event: MediaQueryListEvent) => {
      reducedMotion = event.matches;
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  });

  // Pure fine-grained derivations: zero $effect synchronization
  const subtotalCents = $derived(
    data.items.reduce((sum, item) => sum + item.unitPriceCents * item.quantity, 0),
  );

  const normalizedCoupon = $derived(couponCode.trim().toUpperCase());
  const discountPercent = $derived(data.validCoupons[normalizedCoupon] ?? 0);
  const discountCents = $derived(Math.round((subtotalCents * discountPercent) / 100));
  const finalTotalCents = $derived(subtotalCents - discountCents);

  const handleCheckoutEnhance: SubmitFunction = () => {
    isSubmitting = true;
    return async ({ result, update }) => {
      isSubmitting = false;
      if (result.type === 'failure') {
        await update({ reset: false });
        return;
      }
      await update();
    };
  };

  function formatUsd(cents: number): string {
    return `$${(cents / 100).toFixed(2)}`;
  }
</script>

<main class="mx-auto max-w-2xl space-y-6 p-6">
  <h1 class="text-2xl font-semibold">Checkout</h1>

  <ul class="divide-y rounded border">
    {#each data.items as item (item.id)}
      <li class="flex justify-between px-4 py-2.5 text-sm">
        <span>{item.title} x {item.quantity}</span>
        <span>{formatUsd(item.unitPriceCents * item.quantity)}</span>
      </li>
    {/each}
  </ul>

  <dl class="space-y-1 rounded bg-slate-50 p-4 text-sm">
    <div class="flex justify-between">
      <dt>Subtotal</dt>
      <dd>{formatUsd(subtotalCents)}</dd>
    </div>
    {#if discountPercent > 0}
      <div
        class="flex justify-between text-emerald-700"
        transition:fade={{ duration: reducedMotion ? 0 : 150 }}
      >
        <dt>Coupon ({normalizedCoupon} -{discountPercent}%)</dt>
        <dd>-{formatUsd(discountCents)}</dd>
      </div>
    {/if}
    <div class="flex justify-between border-t pt-2 font-semibold">
      <dt>Total due</dt>
      <dd>{formatUsd(finalTotalCents)}</dd>
    </div>
  </dl>

  <form
    method="POST"
    action="?/placeOrder"
    use:enhance={handleCheckoutEnhance}
    class="space-y-4 rounded border p-4"
  >
    <div>
      <label for="shipping-name" class="block text-sm font-medium">Recipient name</label>
      <input
        id="shipping-name"
        name="shippingName"
        bind:value={shippingName}
        required
        class="mt-1 w-full rounded border px-3 py-1.5 text-sm"
      />
      {#if form?.fieldErrors?.shippingName}
        <p role="alert" class="mt-1 text-xs text-red-700">{form.fieldErrors.shippingName[0]}</p>
      {/if}
    </div>

    <div>
      <label for="coupon-code" class="block text-sm font-medium">Coupon code (optional)</label>
      <input
        id="coupon-code"
        name="couponCode"
        bind:value={couponCode}
        class="mt-1 w-full rounded border px-3 py-1.5 text-sm uppercase"
      />
      {#if form?.fieldErrors?.couponCode}
        <p role="alert" class="mt-1 text-xs text-red-700">{form.fieldErrors.couponCode[0]}</p>
      {/if}
    </div>

    {#if form?.formError}
      <p role="alert" class="text-sm text-red-700">{form.formError}</p>
    {/if}

    <button
      type="submit"
      disabled={isSubmitting || data.items.length === 0}
      class="rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
    >
      {isSubmitting ? 'Placing order...' : `Pay ${formatUsd(finalTotalCents)}`}
    </button>
  </form>
</main>
```

## Verification Output

```text
$ npx svelte-kit sync && npx svelte-check --tsconfig ./tsconfig.json
svelte-check found 0 errors and 0 warnings
$ npx playwright test tests/checkout-progressive.spec.ts
  ✓ submits valid order with JavaScript disabled and follows 303 redirect (410ms)
  ✓ preserves recipient input and displays 422 field errors under use:enhance (295ms)
```
