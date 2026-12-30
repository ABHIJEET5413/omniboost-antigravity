# Worked Example: Reviewing a Payment Webhook Handler PR

## Input Request

Review PR `#418` (`feat(billing): add invoice.paid webhook processor`, `+114 / -12`, 3 files changed, CI green). The primary changed file `src/webhooks/billingHandler.ts` contains:

```ts
// src/webhooks/billingHandler.ts (PR #418 head diff excerpt)
import crypto from 'node:crypto';
import type { Request, Response } from 'express';
import { db } from '../db/client.js';
import { activateSubscription } from '../services/subscriptions.js';

export async function handleBillingWebhook(req: Request, res: Response) {
  const sig = req.headers['x-billing-signature'] as string;
  const raw = JSON.stringify(req.body);
  const expected = crypto
    .createHmac('sha256', process.env.WEBHOOK_SECRET || '')
    .update(raw)
    .digest('hex');

  if (sig !== expected) {
    return res.status(401).json({ error: 'invalid signature' });
  }

  const event = req.body;
  if (event.type === 'invoice.paid') {
    await db.query(
      `UPDATE invoices SET status = 'paid', paid_at = NOW() WHERE external_id = '${event.data.invoiceId}'`,
    );
    await activateSubscription(event.data.accountId, event.data.planTier);
  }

  return res.status(200).json({ ok: true });
}
```

---

## Frontier-Grade Output

### Top-Level Review Verdict: **Request Changes**

**Severity Tally:** `P0: 2 | P1: 2 | P2: 1 | Nit: 0`

**Executive Summary:**
Thank you for keeping PR `#418` tightly scoped to 3 files (`+114/-12`). Before merging, we must close two `[P0 Blocker]` security defects (SQL injection on `external_id` and broken HMAC verification against re-serialized JSON with non-constant-time equality) and two `[P1 Major]` reliability gaps (missing webhook idempotency ledger and unguarded empty `WEBHOOK_SECRET`). One non-blocking `[P2]` note covers structured logging.

---

### Inline Diff Comments

#### 1. `src/webhooks/billingHandler.ts:9-17` — `[P0 Blocker]` Fragile HMAC Verification, Empty Secret Fallback, & Timing Side-Channel

**Defect:** Three security issues compound here:
1. `process.env.WEBHOOK_SECRET || ''` silently computes valid HMACs with an empty key if the env var is misconfigured in staging/prod.
2. `JSON.stringify(req.body)` re-serializes parsed JSON, which differs in whitespace/key order from the exact raw bytes signed by the provider.
3. `sig !== expected` leaks timing information and throws if `sig` is missing or malformed.

**Fix:** Fail closed on missing secret, verify over `req.rawBody` (`Buffer`), validate hex length, and use `crypto.timingSafeEqual`:

````markdown
```suggestion
  const secret = process.env.WEBHOOK_SECRET;
  if (!secret) {
    return res.status(500).json({ error: 'webhook verification misconfigured' });
  }
  const sigHeader = req.get('x-billing-signature');
  if (!sigHeader || !Buffer.isBuffer(req.rawBody)) {
    return res.status(401).json({ error: 'missing signature or raw payload' });
  }
  const expectedBuf = crypto.createHmac('sha256', secret).update(req.rawBody).digest();
  const actualBuf = Buffer.from(sigHeader, 'hex');
  if (actualBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(actualBuf, expectedBuf)) {
    return res.status(401).json({ error: 'invalid signature' });
  }
```
````

*(Note: verify Express route mounts `express.raw({ type: 'application/json' })` and attaches `req.rawBody` in `src/webhooks/router.ts`.)*

---

#### 2. `src/webhooks/billingHandler.ts:21-23` — `[P0 Blocker]` SQL Injection via Interpolated `external_id`

**Defect:** Interpolating `event.data.invoiceId` directly into the SQL string permits arbitrary SQL execution if a compromised webhook sender or crafted test payload passes `x' OR '1'='1`.

**Fix:** Switch to positional parameter binding:

````markdown
```suggestion
    await db.query(
      `UPDATE invoices SET status = 'paid', paid_at = NOW() WHERE external_id = $1`,
      [event.data.invoiceId],
    );
```
````

---

#### 3. `src/webhooks/billingHandler.ts:19-25` — `[P1 Major]` Non-Idempotent Webhook Processing & Non-Atomic State Transition

**Defect:** Payment providers guarantee at-least-once delivery and retry on transient 5xx/timeouts. Re-delivering `invoice.paid` re-runs `activateSubscription` (risking duplicate entitlement credits or notification emails), and a crash between `UPDATE invoices` and `activateSubscription` leaves invoice status `paid` while the account remains inactive.

**Required Remediation:**
- Insert `event.id` into a unique `processed_webhook_events(event_id PK)` table inside the same DB transaction as the invoice update (`INSERT ... ON CONFLICT DO NOTHING RETURNING event_id`).
- If `rowCount === 0`, return `200 { ok: true, deduplicated: true }` immediately.
- Add an integration test replaying the exact same signed `invoice.paid` payload twice and asserting `activateSubscription` executes once.

---

#### 4. `src/webhooks/billingHandler.ts:8-18` — `[P1 Major]` Missing Replay-Window Timestamp Validation

**Defect:** A valid historical webhook captured in transit can be replayed indefinitely because no signed timestamp header (`x-billing-timestamp`) is checked against a bounded skew window (e.g., `<= 300s`).

**Required Remediation:** Verify signed `timestamp.rawBody` and reject payloads older than 5 minutes (`Math.abs(nowSec - ts) > 300`) with HTTP `401`.

---

#### 5. `src/webhooks/billingHandler.ts:26` — `[P2 Follow-up]` Emit Structured Audit Log Without PII

*(Non-blocking — safe to address in a follow-up PR.)*
Log `{ eventId: event.id, eventType: event.type, accountId: event.data.accountId }` at `info` level after deduplication so billing support can trace activation timing without logging raw payloads or customer email addresses.

---

### Verification Command Executed by Reviewer

```bash
$ gh pr checks 418
lint        pass    14s   https://github.com/acme/billing/actions/runs/91021
typecheck   pass    19s   https://github.com/acme/billing/actions/runs/91021
unit-tests  pass    41s   https://github.com/acme/billing/actions/runs/91021

$ gh api repos/acme/billing/pulls/418/reviews --method POST --input review-418.json --jq '{id, state}'
{"id": 228904115, "state": "CHANGES_REQUESTED"}
```
