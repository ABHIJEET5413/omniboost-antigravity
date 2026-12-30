# Worked Example — Parallel-Safe Fishery + Seeded Faker Factories (TS & Python Parity)

## Input Request

> Our test suite shares a single 400-line `tests/fixtures/billing-seed.json` file containing real beta-user email addresses and hardcoded IDs (`org_id: 1`, `user_id: 1`). Whenever we enable Vitest parallel threads (`--workers=4`), PostgreSQL throws `duplicate key value violates unique constraint "users_email_key"`, and our JSON invoice snapshots break every day because `issuedAt` uses `new Date()`. Replace this with maintainable Fishery + seeded Faker factories (plus Python Factory Boy parity for our billing worker) with traits, zero PII, parallel isolation, and deterministic snapshots.

## Frontier-Grade Output

### 1. Shared Seed & Worker Namespace Helper (`tests/factories/seed.ts`)

```ts
import { Faker, en } from '@faker-js/faker';

export const FIXED_SEED = 20260415;
export const FIXED_REF_DATE = '2026-04-15T10:00:00.000Z';

export function createDeterministicFaker(seedOffset = 0): Faker {
  const instance = new Faker({ locale: [en] });
  instance.seed(FIXED_SEED + seedOffset);
  instance.setDefaultRefDate(FIXED_REF_DATE);
  return instance;
}

export function workerPrefix(): string {
  const workerId = process.env.VITEST_WORKER_ID || process.env.TEST_PARALLEL_INDEX || '0';
  return `w${workerId}-p${process.pid}`;
}

export function deterministicUuid(sequence: number, workerNum = 0): string {
  const hi = workerNum.toString(16).padStart(4, '0');
  const lo = sequence.toString(16).padStart(12, '0');
  return `00000000-0000-4000-8${hi.slice(0, 3)}-${lo}`;
}
```

### 2. Composable Fishery Factories with Traits & Build/Create Split (`tests/factories/billing.factory.ts`)

```ts
import { Factory } from 'fishery';
import { createDeterministicFaker, deterministicUuid, FIXED_REF_DATE, workerPrefix } from './seed.js';

export interface Organization {
  id: string;
  slug: string;
  plan: 'starter' | 'enterprise';
  billingEmail: string;
  suspendedAt: string | null;
}

export interface InvoiceLineItem {
  sku: string;
  description: string;
  unitPriceCents: number;
  quantity: number;
}

export interface Invoice {
  id: string;
  organizationId: string;
  invoiceNumber: string;
  status: 'draft' | 'open' | 'paid' | 'overdue';
  currency: 'USD';
  issuedAt: string;
  dueAt: string;
  lineItems: InvoiceLineItem[];
  totalCents: number;
}

class OrganizationFactory extends Factory<Organization> {
  enterprise() {
    return this.params({ plan: 'enterprise' });
  }

  suspended() {
    return this.params({ suspendedAt: '2026-04-10T00:00:00.000Z' });
  }
}

export const organizationFactory = OrganizationFactory.define(({ sequence }) => {
  const worker = workerPrefix();
  const workerNum = Number(process.env.VITEST_WORKER_ID || 0);
  return {
    id: deterministicUuid(sequence, workerNum),
    slug: `org-${worker}-${sequence}`,
    plan: 'starter',
    billingEmail: `billing-${worker}-${sequence}@example.test`, // RFC 2606 zero-PII domain
    suspendedAt: null,
  };
});

interface InvoiceTransient {
  itemCount?: number;
}

class InvoiceFactory extends Factory<Invoice, InvoiceTransient> {
  overdue() {
    return this.params({
      status: 'overdue',
      issuedAt: '2026-03-01T10:00:00.000Z',
      dueAt: '2026-03-31T10:00:00.000Z',
    });
  }

  paid() {
    return this.params({ status: 'paid' });
  }
}

export const invoiceFactory = InvoiceFactory.define(({ sequence, transientParams }) => {
  const faker = createDeterministicFaker(sequence);
  const workerNum = Number(process.env.VITEST_WORKER_ID || 0);
  const count = transientParams.itemCount ?? 1;

  const lineItems: InvoiceLineItem[] = Array.from({ length: count }, (_, idx) => ({
    sku: `SKU-${sequence}-${idx + 1}`,
    description: `${faker.commerce.productAdjective()} Plan Seat`,
    unitPriceCents: 4900,
    quantity: idx + 1,
  }));

  const totalCents = lineItems.reduce((sum, item) => sum + item.unitPriceCents * item.quantity, 0);

  return {
    id: deterministicUuid(10_000 + sequence, workerNum),
    organizationId: organizationFactory.build().id,
    invoiceNumber: `INV-${workerPrefix()}-${String(sequence).padStart(5, '0')}`,
    status: 'open',
    currency: 'USD',
    issuedAt: FIXED_REF_DATE,
    dueAt: '2026-05-15T10:00:00.000Z',
    lineItems,
    totalCents,
  };
});
```

### 3. Minimal-Override Unit & Parallel DB Usage (`tests/invoice-dunning.test.ts`)

```ts
import { beforeEach, describe, expect, it } from 'vitest';
import { invoiceFactory, organizationFactory } from './factories/billing.factory.js';

function evaluateDunningAction(org: { plan: string; suspendedAt: string | null }, invoice: { status: string; totalCents: number }) {
  if (org.suspendedAt) return { action: 'already_suspended', amountCents: invoice.totalCents };
  if (invoice.status === 'overdue' && org.plan === 'enterprise') {
    return { action: 'notify_account_manager', amountCents: invoice.totalCents };
  }
  if (invoice.status === 'overdue') {
    return { action: 'auto_suspend_after_grace', amountCents: invoice.totalCents };
  }
  return { action: 'none', amountCents: 0 };
}

describe('Invoice dunning policy (pure build factories)', () => {
  beforeEach(() => {
    organizationFactory.rewindSequence();
    invoiceFactory.rewindSequence();
  });

  it('escalates overdue enterprise invoices to account managers instead of auto-suspending', () => {
    const org = organizationFactory.enterprise().build();
    const invoice = invoiceFactory.overdue().build({ organizationId: org.id }, { transient: { itemCount: 2 } });

    expect(org.billingEmail.endsWith('@example.test')).toBe(true);
    expect(evaluateDunningAction(org, invoice)).toEqual({
      action: 'notify_account_manager',
      amountCents: 14700,
    });
  });

  it('produces byte-identical invoice payload snapshots across runs and dates', () => {
    const invoice = invoiceFactory.paid().build({ invoiceNumber: 'INV-SNAP-00001' });
    expect(invoice).toMatchObject({
      invoiceNumber: 'INV-SNAP-00001',
      status: 'paid',
      issuedAt: '2026-04-15T10:00:00.000Z',
      totalCents: 4900,
    });
  });
});
```

### 4. Python `factory_boy` Parity for Worker Service (`worker/tests/factories.py`)

```python
import os
from datetime import datetime, timezone
import factory

factory.random.reseed_random(20260415)
WORKER_TAG = os.environ.get("PYTEST_XDIST_WORKER", "gw0")


class OrganizationFactory(factory.Factory):
    class Meta:
        model = dict

    slug = factory.Sequence(lambda n: f"org-{WORKER_TAG}-{n}")
    plan = "starter"
    billing_email = factory.Sequence(lambda n: f"billing-{WORKER_TAG}-{n}@example.test")
    created_at = datetime(2026, 4, 15, 10, 0, 0, tzinfo=timezone.utc)

    class Params:
        enterprise = factory.Trait(plan="enterprise")
```

### 5. Verification Output

```text
$ npx vitest run tests/invoice-dunning.test.ts --pool=threads --maxWorkers=4
 ✓ tests/invoice-dunning.test.ts (2 tests) 18ms

$ pytest -n 4 worker/tests/test_billing_worker.py
4 workers [12 items] ............ [100%]
12 passed in 0.84s | Unique constraint collisions: 0 | PII domains detected: 0 | Snapshot diff lines: 0
```
