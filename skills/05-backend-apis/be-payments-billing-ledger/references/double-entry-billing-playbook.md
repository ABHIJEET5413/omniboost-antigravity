# Double-Entry Billing, Proration & Reconciliation Playbook

## 1. ISO-4217 Minor-Unit Scale Matrix

Never assume every currency has 2 decimal places (`* 100`). Store the exponent in a static ISO-4217 lookup table and convert only at the presentation boundary.

| Currency | ISO Code | Minor Exponent | 1 Major Unit in Minor | Example Display (`12500` minor) |
| --- | --- | --- | --- | --- |
| US Dollar / Euro / GBP | `USD`, `EUR`, `GBP` | `2` | `100` | `$125.00` |
| Japanese Yen / Korean Won | `JPY`, `KRW` | `0` | `1` | `¥12,500` |
| Kuwaiti Dinar / Bahraini Dinar | `KWD`, `BHD` | `3` | `1000` | `12.500 KWD` |
| Indian Rupee | `INR` | `2` | `100` | `₹125.00` |

## 2. Chart of Accounts & Double-Entry Posting Matrix

Every financial event moves value between at least two accounts so assets, liabilities, revenue, and fees always reconcile.

| Business Event | Debit Account (Type) | Credit Account (Type) | Notes |
| --- | --- | --- | --- |
| Customer card authorized & captured (`$100.00`, `$3.20` PSP fee) | `psp_clearing:USD` (`ASSET`, `+10000`) | `deferred_revenue:USD` (`LIABILITY`, `+10000`) | Gross capture recognized as deferred liability until service period vests |
| PSP processing fee booked | `payment_fees:USD` (`EXPENSE`, `+320`) | `psp_clearing:USD` (`ASSET`, `-320`) | Matches PSP net settlement (`9680`) |
| Daily/monthly revenue recognition | `deferred_revenue:USD` (`LIABILITY`, `-10000`) | `subscription_revenue:USD` (`REVENUE`, `+10000`) | Amortized over billing interval |
| Full or partial refund (`$40.00`) | `refund_contra_rev:USD` (`REVENUE`, `+4000`) | `psp_clearing:USD` (`ASSET`, `-4000`) | Never delete original capture; link `reverses_transaction_id` |
| Chargeback / dispute opened (`$100.00` + `$15.00` fee) | `dispute_holdback:USD` (`ASSET`, `+10000`), `dispute_fees:USD` (`EXPENSE`, `+1500`) | `psp_clearing:USD` (`ASSET`, `-11500`) | Reversed back to `psp_clearing` if dispute won; moved to `chargeback_loss` if lost |
| Bank payout settled (`$96.80`) | `operating_bank:USD` (`ASSET`, `+9680`) | `psp_clearing:USD` (`ASSET`, `-9680`) | Zeroes out `psp_clearing` for settled batch |

### PostgreSQL Deferred Zero-Sum Enforcement

```sql
CREATE OR REPLACE FUNCTION assert_ledger_tx_balanced() RETURNS trigger AS $$
DECLARE
  imbalance BIGINT;
BEGIN
  SELECT COALESCE(SUM(CASE WHEN direction = 'DEBIT' THEN amount_minor ELSE -amount_minor END), 0)
  INTO imbalance
  FROM ledger_entries
  WHERE transaction_id = NEW.transaction_id;

  IF imbalance <> 0 THEN
    RAISE EXCEPTION 'Unbalanced ledger transaction %: net delta=% minor units', NEW.transaction_id, imbalance;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_ledger_entries_balanced
AFTER INSERT OR UPDATE ON ledger_entries
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW EXECUTE FUNCTION assert_ledger_tx_balanced();
```

Locking rules to eliminate deadlocks on concurrent wallet debits:
- Always lock participating `ledger_accounts` rows with `SELECT id FROM ledger_accounts WHERE id = ANY($1) ORDER BY id ASC FOR UPDATE` before checking available balance and inserting entries.
- Reject `UPDATE` and `DELETE` on `ledger_entries` via both database role grants (`REVOKE UPDATE, DELETE ON ledger_entries FROM app_role`) and a `BEFORE UPDATE OR DELETE` trigger raising an exception.

## 3. Exact Integer Proration & Allocation Formula

When upgrading mid-cycle from plan `P_old` to `P_new` at timestamp `t_now` within `[t_start, t_end)` (integer epoch seconds):

```text
total_seconds     = t_end - t_start
remaining_seconds = t_end - t_now
credit_old        = floor((P_old * remaining_seconds) / total_seconds)
charge_new        = ceil((P_new * remaining_seconds) / total_seconds)
net_proration     = charge_new - credit_old
```

When splitting a subtotal `T` across weights `[w_1, ..., w_n]` (e.g., multi-line tax or marketplace commission):
1. Compute integer floors `q_i = floor((T * w_i) / sum(w))` and remainders `r_i = (T * w_i) mod sum(w)`.
2. Compute leftover pennies `L = T - sum(q_i)`.
3. Distribute `+1` minor unit to the `L` items with largest `r_i` (tie-break deterministically by line index). Guaranteed invariant: `sum(allocations) === T`.

## 4. Subscription & Webhook State Machine

```mermaid
stateDiagram-v2
    [*] --> incomplete
    incomplete --> active : "invoice.paid"
    incomplete --> incomplete_expired : "checkout_timeout_23h"
    [*] --> trialing
    trialing --> active : "invoice.paid"
    trialing --> canceled : "customer.subscription.deleted"
    active --> past_due : "invoice.payment_failed"
    past_due --> active : "invoice.paid"
    past_due --> unpaid : "dunning_exhausted"
    past_due --> canceled : "customer.subscription.deleted"
    active --> canceled : "customer.subscription.deleted"
    unpaid --> canceled : "customer.subscription.deleted"
```

### Out-of-Order & Duplicate Webhook Defense Checklist
- [ ] Capture raw HTTP bytes before JSON body parsing; reject missing/invalid HMAC signatures with `400` and timestamps drifting beyond `300s`.
- [ ] Insert `(provider, provider_event_id)` into `billing_webhook_events` with `ON CONFLICT DO NOTHING RETURNING id`; if empty, return `200` immediately without reprocessing.
- [ ] Compare `event.created_at` against `subscriptions.last_provider_event_at`; ignore stale status downgrades (except terminal `canceled` / `dispute.created` overrides that trigger reconciliation).
- [ ] Keep `grace_period_until` separate from `status = 'past_due'` so transient card retry windows (`3-7 days`) do not hard-lock active workspaces prematurely.

## 5. Three-Way Settlement Reconciliation Runbook

Run daily at `T+1 02:00 UTC` per currency:
1. **PSP Ledger Extract**: Pull Stripe Balance Transactions (`type IN ('charge','refund','adjustment','payout')`) for the closed UTC window.
2. **Internal Ledger Aggregate**: Sum `ledger_entries` on `psp_clearing:<CCY>` grouped by `external_ref_id`.
3. **Diff Classification**:
   - `MISSING_INTERNAL`: PSP captured money absent from internal ledger -> auto-enqueue replay from PSP event API + alert `SEV-2`.
   - `MISSING_PSP`: Internal ledger posted capture absent from PSP -> freeze payout/credits + alert `SEV-1`.
   - `AMOUNT_MISMATCH`: `internal_minor != psp_minor` -> halt automated payouts for tenant + alert `SEV-1`.
4. **Bank Statement Tie-Out**: Verify `payout` sum matches settled bank credit transaction to `0` minor units.
