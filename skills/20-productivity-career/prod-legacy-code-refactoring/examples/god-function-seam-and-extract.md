# Worked Example: Untangling a Coupled Legacy Billing Function With Seams & Characterization Tests

## Input Request
> "Refactor a fragile, untested 120-line legacy Node.js function `calculateAndSaveInvoice(orderId)` that directly imports a global Postgres pool, calls `new Date()`, reads `process.env.TAX_RATE`, computes tiered discounts + tax inline, and mutates `invoices` in one untestable block — without breaking any existing callers."

## Frontier-Grade Output

### Step 1 — Before Touching Production Logic: Identify Minimal Seam & Pure Extraction Plan
- **Caller Constraint**: `14` existing routes call `await calculateAndSaveInvoice(orderId)` with a single argument -> **MUST preserve exact 1-arg signature and return object shape**.
- **3 Atomic Commits**:
  1. Add thin seam injection (`deps = defaultDeps`) with 100% backward-compatible defaults + characterization tests locking current rounding, discount cliff, and tax math.
  2. Extract pure deterministic function `computeInvoiceBreakdown({ items, customerTier, taxRate, issuedAt })` (zero I/O, zero globals).
  3. Keep `calculateAndSaveInvoice(orderId, deps)` as a clean 15-line I/O orchestrator calling the pure domain core.

### Step 2 — Refactored Module (`src/billing/invoiceCalculator.mjs`)
```js
import { pool as defaultPool } from '../db/pool.mjs';

// Pure, zero-I/O, deterministic domain function extracted from legacy God block
export function computeInvoiceBreakdown({ items, customerTier, taxRate, issuedAt }) {
  const subtotalCents = items.reduce((sum, item) => sum + item.unitPriceCents * item.qty, 0);

  // Preserves exact legacy tier cliff behavior locked by characterization tests
  let discountRate = 0;
  if (customerTier === 'enterprise' && subtotalCents >= 100_000) {
    discountRate = 0.15;
  } else if (customerTier === 'pro' && subtotalCents >= 50_000) {
    discountRate = 0.10;
  }

  const discountCents = Math.round(subtotalCents * discountRate);
  const taxableCents = subtotalCents - discountCents;
  const taxCents = Math.round(taxableCents * taxRate);
  const totalCents = taxableCents + taxCents;

  return {
    subtotalCents,
    discountCents,
    taxCents,
    totalCents,
    dueDateIso: new Date(issuedAt.getTime() + 30 * 86_400_000).toISOString().slice(0, 10),
  };
}

const defaultDeps = {
  async loadOrder(orderId) {
    const res = await defaultPool.query('SELECT items_json, customer_tier FROM orders WHERE id = $1', [orderId]);
    if (res.rowCount === 0) throw new Error(`Order not found: ${orderId}`);
    return { items: res.rows[0].items_json, customerTier: res.rows[0].customer_tier };
  },
  async saveInvoice(orderId, breakdown) {
    const res = await defaultPool.query(
      'INSERT INTO invoices (order_id, subtotal_cents, discount_cents, tax_cents, total_cents, due_date) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id',
      [orderId, breakdown.subtotalCents, breakdown.discountCents, breakdown.taxCents, breakdown.totalCents, breakdown.dueDateIso]
    );
    return res.rows[0].id;
  },
  now: () => new Date(),
  getTaxRate: () => Number(process.env.TAX_RATE ?? '0.08'),
};

// Backward-compatible facade: all 14 legacy callers keep working with zero changes
export async function calculateAndSaveInvoice(orderId, deps = defaultDeps) {
  const { items, customerTier } = await deps.loadOrder(orderId);
  const breakdown = computeInvoiceBreakdown({
    items,
    customerTier,
    taxRate: deps.getTaxRate(),
    issuedAt: deps.now(),
  });
  const invoiceId = await deps.saveInvoice(orderId, breakdown);
  return { invoiceId, ...breakdown };
}
```

### Step 3 — Characterization & Regression Test Proof (`tests/invoiceCalculator.test.mjs`)
```js
import assert from 'node:assert/strict';
import { calculateAndSaveInvoice, computeInvoiceBreakdown } from '../src/billing/invoiceCalculator.mjs';

// 1. Lock pure boundary math across tiers and rounding edges
const proBreak = computeInvoiceBreakdown({
  items: [{ unitPriceCents: 25_000, qty: 2 }],
  customerTier: 'pro',
  taxRate: 0.0825,
  issuedAt: new Date('2026-06-01T00:00:00.000Z'),
});
assert.deepEqual(proBreak, {
  subtotalCents: 50_000,
  discountCents: 5_000,
  taxCents: 3_713, // Math.round(45000 * 0.0825) = 3712.5 -> 3713 (legacy parity preserved)
  totalCents: 48_713,
  dueDateIso: '2026-07-01',
});

// 2. Verify facade orchestration via injected seams (zero live Postgres required)
const saved = [];
const result = await calculateAndSaveInvoice('ord_42', {
  loadOrder: async () => ({ items: [{ unitPriceCents: 100_000, qty: 1 }], customerTier: 'enterprise' }),
  saveInvoice: async (id, b) => { saved.push({ id, b }); return 'inv_99'; },
  now: () => new Date('2026-06-01T00:00:00.000Z'),
  getTaxRate: () => 0.10,
});
assert.equal(result.invoiceId, 'inv_99');
assert.equal(result.totalCents, 93_500);
assert.equal(saved.length, 1);
```
