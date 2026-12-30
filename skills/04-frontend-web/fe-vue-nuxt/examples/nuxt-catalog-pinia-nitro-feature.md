# Worked Example: Nuxt 3/4 SSR Catalog, Pinia Setup Store & Nitro Guard

## Input Request

> "Build a Nuxt 3/4 inventory catalog page with category filtering, a Pinia cart store that survives SSR safely without cross-user state leaks, and a Nitro POST endpoint for reserving stock with Zod validation and auth middleware."

## Frontier-Grade Output

### 1. Nitro Auth Context Middleware (`server/middleware/auth-context.ts`)

```ts
import { defineEventHandler, getCookie } from 'h3';
import { verifySessionToken } from '../utils/session';

export default defineEventHandler(async (event) => {
  const token = getCookie(event, 'app_session');
  if (!token) {
    event.context.auth = null;
    return;
  }
  event.context.auth = await verifySessionToken(token);
});
```

### 2. Validated Nitro Mutation Route (`server/api/cart/reserve.post.ts`)

```ts
import { createError, defineEventHandler, readValidatedBody, setResponseHeader } from 'h3';
import { z } from 'zod';
import { reserveInventoryItem } from '../../utils/inventory-repo';

const ReserveBodySchema = z.object({
  sku: z.string().regex(/^[A-Z0-9-]{4,24}$/, 'Invalid SKU format'),
  quantity: z.number().int().min(1).max(20),
});

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store');

  const auth = event.context.auth;
  if (!auth?.userId) {
    throw createError({ statusCode: 401, statusMessage: 'Authentication required' });
  }

  const parsed = await readValidatedBody(event, (raw) => ReserveBodySchema.safeParse(raw));
  if (!parsed.success) {
    throw createError({
      statusCode: 422,
      statusMessage: 'Validation failed',
      data: parsed.error.flatten().fieldErrors,
    });
  }

  const reservation = await reserveInventoryItem({
    userId: auth.userId,
    sku: parsed.data.sku,
    quantity: parsed.data.quantity,
  });

  if (!reservation.ok) {
    throw createError({ statusCode: 409, statusMessage: reservation.reason });
  }

  return {
    reservationId: reservation.id,
    sku: reservation.sku,
    quantity: reservation.quantity,
    expiresAtIso: reservation.expiresAtIso,
  };
});
```

### 3. SSR-Safe Pinia Setup Store (`app/stores/cart.ts`)

```ts
import { computed, ref } from 'vue';
import { defineStore } from 'pinia';

export interface CartLine {
  readonly sku: string;
  readonly name: string;
  readonly unitPriceCents: number;
  readonly quantity: number;
}

export const useCartStore = defineStore('cart', () => {
  // Scoped inside Pinia factory: isolated per SSR request, never shared across users
  const lines = ref<CartLine[]>([]);
  const reservingSku = ref<string | null>(null);
  const lastError = ref<string | null>(null);

  const itemCount = computed(() => lines.value.reduce((acc, item) => acc + item.quantity, 0));
  const subtotalCents = computed(() =>
    lines.value.reduce((acc, item) => acc + item.unitPriceCents * item.quantity, 0),
  );

  async function reserveAndAdd(product: { sku: string; name: string; unitPriceCents: number }) {
    reservingSku.value = product.sku;
    lastError.value = null;
    try {
      await $fetch('/api/cart/reserve', {
        method: 'POST',
        body: { sku: product.sku, quantity: 1 },
      });
      const existing = lines.value.find((line) => line.sku === product.sku);
      if (existing) {
        lines.value = lines.value.map((line) =>
          line.sku === product.sku ? { ...line, quantity: line.quantity + 1 } : line,
        );
      } else {
        lines.value = [...lines.value, { ...product, quantity: 1 }];
      }
    } catch (err) {
      lastError.value = err instanceof Error ? err.message : 'Unable to reserve inventory';
    } finally {
      reservingSku.value = null;
    }
  }

  return { lines, reservingSku, lastError, itemCount, subtotalCents, reserveAndAdd };
});
```

### 4. Hydration-Safe Catalog Page (`app/pages/catalog.vue`)

```vue
<script setup lang="ts">
import { computed, ref } from 'vue';
import { storeToRefs } from 'pinia';
import { useCartStore } from '~/stores/cart';

interface CatalogItem {
  readonly sku: string;
  readonly name: string;
  readonly category: string;
  readonly unitPriceCents: number;
  readonly inStock: boolean;
}

const selectedCategory = ref<string>('all');
const cartStore = useCartStore();
// Preserve proxy reactivity with storeToRefs; destructure actions directly
const { itemCount, subtotalCents, reservingSku, lastError } = storeToRefs(cartStore);
const { reserveAndAdd } = cartStore;

const { data: products, status, error, refresh } = await useFetch<CatalogItem[]>('/api/catalog', {
  key: () => `catalog-${selectedCategory.value}`,
  query: computed(() =>
    selectedCategory.value === 'all' ? {} : { category: selectedCategory.value },
  ),
  transform: (rows) =>
    rows.map(({ sku, name, category, unitPriceCents, inStock }) => ({
      sku,
      name,
      category,
      unitPriceCents,
      inStock,
    })),
  default: () => [],
});

const formattedSubtotal = computed(() => `$${(subtotalCents.value / 100).toFixed(2)}`);
</script>

<template>
  <section class="mx-auto max-w-4xl space-y-6 p-6">
    <header class="flex items-center justify-between">
      <h1 class="text-2xl font-semibold">Inventory Catalog</h1>
      <output class="text-sm font-medium">
        Cart: {{ itemCount }} items ({{ formattedSubtotal }})
      </output>
    </header>

    <div class="flex items-center gap-3">
      <label for="cat-select" class="text-sm font-medium">Category</label>
      <select id="cat-select" v-model="selectedCategory" class="rounded border px-2 py-1 text-sm">
        <option value="all">All</option>
        <option value="sensors">Sensors</option>
        <option value="actuators">Actuators</option>
      </select>
      <button type="button" class="rounded border px-3 py-1 text-sm" @click="refresh()">
        Refresh
      </button>
    </div>

    <p v-if="lastError" role="alert" class="text-sm text-red-700">{{ lastError }}</p>
    <p v-if="error" role="alert" class="text-sm text-red-700">Failed to load catalog.</p>
    <p v-else-if="status === 'pending'" class="text-sm text-slate-500">Loading catalog...</p>

    <ul v-else class="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <li
        v-for="item in products"
        :key="item.sku"
        class="flex items-center justify-between rounded border p-4"
      >
        <div>
          <h2 class="font-medium">{{ item.name }}</h2>
          <p class="text-xs text-slate-600">
            {{ item.sku }} · ${{ (item.unitPriceCents / 100).toFixed(2) }}
          </p>
        </div>
        <button
          type="button"
          :disabled="!item.inStock || reservingSku === item.sku"
          class="rounded bg-slate-900 px-3 py-1.5 text-sm text-white disabled:opacity-50"
          @click="reserveAndAdd(item)"
        >
          {{ reservingSku === item.sku ? 'Reserving...' : 'Add' }}
        </button>
      </li>
    </ul>
  </section>
</template>
```

## Verification Output

```text
$ npx nuxi typecheck && npx vitest run tests/catalog.spec.ts
 ✓ Nuxt TypeScript check passed (0 errors)
 ✓ tests/catalog.spec.ts (3 tests) 142ms
   ✓ hydrates catalog payload once without duplicate client $fetch calls
   ✓ preserves reactive cart badge updates via storeToRefs across SSR contexts
   ✓ rejects unauthenticated and invalid-SKU Nitro POST requests with 401/422
```
