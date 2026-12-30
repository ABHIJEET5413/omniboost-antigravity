---
name: be-payments-billing-ledger
category: 05-backend-apis
tags: [payments, double-entry-ledger, stripe-billing, financial-reconciliation]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Architects financially sound SaaS billing and money-movement backends using integer minor-unit
  arithmetic, immutable double-entry ledgers, provider webhook state machines, idempotent charges,
  proration, and reconciliation audits.
  Use when designing Stripe or PSP payment flows, double-entry accounting schemas, subscription
  lifecycle transitions, invoice proration, partial refunds, chargeback reversals, or daily
  settlement reconciliation jobs.
  Do not use when designing generic webhook HMAC verification or delivery retries outside billing
  (use be-webhooks-idempotency), modeling RBAC route permissions (use be-auth-rbac-abac),
  orchestrating general async job queues (use be-background-jobs-queues), scoping PostgreSQL RLS
  tenant isolation (use be-multi-tenancy-isolation), or setting SaaS pricing tiers and packaging
  strategy (use pm-pricing-packaging).
---

# Backend Payments, Billing & Double-Entry Ledger

Financial backends fail silently when floating-point rounding drifts, retried charges double-debit cards, or mutable `balance` columns erase audit trails. Every monetary state transition must be immutable, balanced to zero, idempotent across retries, and reconcilable against payment processor settlement reports.

## Pre-Flight Inspection Gate

Inspect the billing surface before writing schema migrations or PSP calls:

1. **Currency & Precision Audit**: Inspect ORM schemas (`prisma/schema.prisma`, SQL migrations, SQLAlchemy models) for `FLOAT`, `DOUBLE PRECISION`, `REAL`, or JS `number` dollar columns; record every supported ISO-4217 currency and its minor-unit exponent (`0` for JPY/KRW, `2` for USD/EUR, `3` for KWD/BHD).
2. **Payment Processor Contract Check**: Identify the PSP SDK version (Stripe, Adyen, Razorpay, Braintree), webhook endpoint route, raw-body middleware ordering, and clock-skew tolerance (`<= 300s`).
3. **Entitlement Source of Truth**: Verify whether access checks read a local persisted subscription state table synced via webhooks rather than making live synchronous PSP API calls on hot request paths.
4. **Concurrency & Isolation Level**: Confirm database isolation level (`READ COMMITTED` with `SELECT ... FOR UPDATE` row ordering vs `SERIALIZABLE` with retry loop) for wallet debits and credit consumption.

## Deterministic Execution Protocol

Execute billing changes strictly in this sequence (consult [references/double-entry-billing-playbook.md](references/double-entry-billing-playbook.md)):

1. **Represent Money Exclusively as Integer Minor Units + ISO-4217 Currency**:
   - Store amounts as `BIGINT` (`int64`) minor units paired with a `CHAR(3)` uppercase ISO-4217 currency code; use `BigInt` in TypeScript or `int` in Python—never IEEE-754 floating-point math.
   - Perform proration, tax, and split allocations using largest-remainder (Hamilton) integer division so component shares sum identically to the invoice total down to the final minor unit.
2. **Enforce an Append-Only Double-Entry Ledger**:
   - Model `ledger_accounts` (`ASSET`, `LIABILITY`, `REVENUE`, `EXPENSE`), `ledger_transactions` (with unique `idempotency_key`), and `ledger_entries` (signed or `DEBIT`/`CREDIT` lines).
   - Enforce the zero-sum invariant inside the transaction (`SUM(debits) == SUM(credits)` per currency per transaction) via a `DEFERRABLE INITIALLY DEFERRED` constraint trigger or atomic batch insert.
   - Never execute `UPDATE` or `DELETE` on posted ledger entries; correct refunds, disputes, or errors exclusively via compensating reversing entries linked by `reverses_transaction_id`.
3. **Lock Idempotent Outbound Charges**:
   - Generate a deterministic `idempotency_key` scoped to `(tenant_id, intent_type, business_object_id, revision)` persisted in a local `payment_intents` record *before* invoking the PSP charge endpoint.
   - Pass that exact key in the PSP `Idempotency-Key` header and persist the returned external provider ID immediately upon response.
4. **Drive Subscriptions Through a Monotonic Webhook State Machine**:
   - Verify PSP webhook signatures over the untouched raw byte stream; deduplicate by `(provider, event_id)` inside a unique constraint table before mutating state.
   - Guard subscription transitions (`trialing -> active -> past_due -> canceled`, `incomplete -> active | incomplete_expired`) using a strict transition table and monotonic event timestamps (`event.created >= sub.last_event_at`) to ignore out-of-order deliveries.
5. **Reconcile Against Settlement Reports**:
   - Run an automated daily reconciliation job comparing internal posted `CLEARING` / `REVENUE` ledger totals against PSP balance transactions (`gross`, `fee`, `net`, `refunds`, `disputes`) per currency, paging on any discrepancy `!= 0` minor units.

## Quantitative & Structural Guardrails

- **Zero Float Tolerance**: `0` occurrences of `FLOAT`/`DOUBLE`/`Number(dollars) * 100` in billing calculations; `100%` of persisted monetary fields use `BIGINT` minor units plus `CHAR(3)` currency.
- **Zero-Sum Ledger Invariant**: `SUM(amount_minor WHERE direction = 'DEBIT') - SUM(amount_minor WHERE direction = 'CREDIT') == 0` enforced per `(transaction_id, currency)` at commit time.
- **Idempotency Replay Window**: Re-submitting an identical checkout/charge request within `>= 24 hours` produces `0` duplicate PSP charges and returns the original intent outcome (`200`/`201`).
- **Webhook Ack SLA**: Signature verification, event deduplication insert, and local state transition or queue handoff complete within `< 2000ms` (returning HTTP `200` only after durable commit).
- **Reconciliation Variance Ceiling**: Daily internal ledger vs PSP settlement balance delta must equal `0` minor units; any non-zero drift emits a `CRITICAL` alert within `15 minutes` of report ingestion.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Computing currency totals, taxes, discounts, or prorations with IEEE-754 floats (`0.1 + 0.2 !== 0.3` causes penny drift and broken audits).
- **Strictly Forbidden**: Updating a single mutable `users.balance_cents = balance_cents - $1` column without an accompanying immutable double-entry ledger transaction.
- **Strictly Forbidden**: Accepting client-submitted `unitPriceMinor`, `discountPercent`, or `currency` during checkout instead of resolving prices server-side from catalog price IDs.
- **Strictly Forbidden**: Marking an invoice `paid` on synchronous browser redirect (`success_url`) instead of verified server-to-server PSP webhook events.
- **Strictly Forbidden**: Deleting or editing historical `ledger_entries` rows to process refunds, partial voids, or chargebacks instead of posting reversing entries.

## Progressive References & Worked Example

- Double-entry schema, proration math, webhook state machine & reconciliation playbook: [references/double-entry-billing-playbook.md](references/double-entry-billing-playbook.md)
- Complete worked implementation (PostgreSQL zero-sum ledger + Stripe webhook state machine + proration tests): [examples/stripe-double-entry-ledger-walkthrough.md](examples/stripe-double-entry-ledger-walkthrough.md)
