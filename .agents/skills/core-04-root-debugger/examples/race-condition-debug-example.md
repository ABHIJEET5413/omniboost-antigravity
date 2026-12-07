# Worked Example: Scientific 5-Step Debugging (`core-04-root-debugger`)

## Input Bug Report

> "In our SaaS workspace billing service, two simultaneous credit redemption requests occasionally drive a workspace's credit balance negative (`-50` instead of rejecting the second request), and `GET /api/v1/workspaces/:id/invoices` slows from 40 ms to 2.4 seconds once a workspace reaches 100 invoices."

---

## Frontier-Grade Output (5-Step Execution Trace)

### Step 1 — Reproduce Reliably
Before touching any production file, we write and run a deterministic reproduction test (`tests/billing/repro-concurrency-and-n1.test.mjs`):
- Fires `10` concurrent `redeemCredits({ workspaceId, amount: 60 })` calls on a workspace seeded with `100` credits.
- Seeds `50` invoices with `3` line items each and counts SQL statements issued by `listWorkspaceInvoices(workspaceId)`.

**Observed Failure Output (Exit 1)**:
- Concurrent redemption: `4` of `10` requests succeeded; final DB balance = `-140` (expected: `1` success, `9` `InsufficientCreditsError`, final balance = `40`).
- Invoice listing: Executed **`51` SQL queries** (`1` query for invoices + `50` per-invoice line-item queries) in `412 ms` (expected: `<= 2` queries).

### Step 2 — Ranked Falsifiable Hypotheses
1. **H1 (TOCTOU Race)**: `src/billing/creditsRepo.mjs:19-31` executes `SELECT credits FROM workspaces` followed by an application-side `if (credits < amount)` check and a separate `UPDATE workspaces SET credits = credits - $1`, allowing multiple concurrent transactions to pass the read check simultaneously.
   - *Falsifying check*: Inspect SQL log during concurrent run for overlapping `SELECT`s returning `100` before any `UPDATE` commits.
2. **H2 (N+1 Loop)**: `src/billing/invoicesRepo.mjs:42-50` queries `invoices` and then executes `SELECT * FROM invoice_items WHERE invoice_id = $1` inside a `for (const inv of invoices)` loop.
   - *Falsifying check*: Inspect query counter hook; query count scales linearly (`1 + N`).

### Step 3 — Instrument & Isolate
SQL instrumentation confirms both hypotheses conclusively:
- Concurrent log shows 4 workers reading `credits = 100` within 1.2 ms before the first `UPDATE` commits.
- Query log shows `SELECT ... FROM invoice_items WHERE invoice_id = $1` repeated exactly 50 times.

**Proven Root Causes**:
1. Non-atomic read-then-write balance check lacks an atomic conditional predicate (`WHERE credits >= $1`) and DB `CHECK (credits >= 0)` constraint.
2. Per-row child query inside loop causes O(N) database round-trips.

### Step 4 — Minimal Root-Cause Patch (2 Files)

#### Patch A: `src/billing/creditsRepo.mjs` (Atomic Conditional Update)
```javascript
export async function redeemCredits(db, { workspaceId, amount, idempotencyKey }) {
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new RangeError('amount must be a positive integer.');
  }

  return db.transaction(async (tx) => {
    const existing = await tx.query(
      'SELECT id, remaining_credits FROM credit_redemptions WHERE workspace_id = $1 AND idempotency_key = $2',
      [workspaceId, idempotencyKey],
    );
    if (existing.rows.length > 0) {
      return { replayed: true, remainingCredits: existing.rows[0].remaining_credits };
    }

    const updated = await tx.query(
      `UPDATE workspaces
       SET credits = credits - $1
       WHERE id = $2 AND credits >= $1
       RETURNING credits`,
      [amount, workspaceId],
    );
    if (updated.rows.length === 0) {
      throw new InsufficientCreditsError(workspaceId, amount);
    }

    const remainingCredits = updated.rows[0].credits;
    await tx.query(
      `INSERT INTO credit_redemptions (workspace_id, idempotency_key, amount, remaining_credits)
       VALUES ($1, $2, $3, $4)`,
      [workspaceId, idempotencyKey, amount, remainingCredits],
    );
    return { replayed: false, remainingCredits };
  });
}
```

#### Patch B: `src/billing/invoicesRepo.mjs` (Batched O(1) Query Count)
```javascript
export async function listWorkspaceInvoices(db, { workspaceId, limit = 50, offset = 0 }) {
  const invoicesRes = await db.query(
    `SELECT id, workspace_id, status, total_cents, created_at
     FROM invoices
     WHERE workspace_id = $1
     ORDER BY created_at DESC
     LIMIT $2 OFFSET $3`,
    [workspaceId, limit, offset],
  );
  if (invoicesRes.rows.length === 0) {
    return [];
  }

  const invoiceIds = invoicesRes.rows.map((row) => row.id);
  const itemsRes = await db.query(
    `SELECT id, invoice_id, description, amount_cents
     FROM invoice_items
     WHERE invoice_id = ANY($1::uuid[])
     ORDER BY id ASC`,
    [invoiceIds],
  );

  const itemsByInvoice = new Map();
  for (const item of itemsRes.rows) {
    const bucket = itemsByInvoice.get(item.invoice_id) ?? [];
    bucket.push(item);
    itemsByInvoice.set(item.invoice_id, bucket);
  }

  return invoicesRes.rows.map((inv) => ({
    ...inv,
    items: itemsByInvoice.get(inv.id) ?? [],
  }));
}
```

### Step 5 — Permanent Regression Test & Full Verification
Promoted reproducer into `tests/billing/concurrency-and-n1.regression.test.mjs`:
- Asserts `10` concurrent `redeemCredits(60)` calls on `100` credits produce **exactly `1` success**, **`9` rejections**, and final DB balance === `40`.
- Asserts duplicate `idempotencyKey` replay deducts credits only once.
- Asserts `listWorkspaceInvoices` over `50` invoices issues **exactly `2` SQL queries** (O(1) query count regardless of `N`).

**Final Verification Output**:
- `npx vitest run tests/billing/` -> `14 passed (14)` (Exit `0`)
- `node scripts/check-stubs.mjs --path src/billing` -> `0 violations` (Exit `0`)
