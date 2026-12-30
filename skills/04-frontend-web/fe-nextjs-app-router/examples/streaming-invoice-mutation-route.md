# Worked Example: Streaming Invoice Detail Route & Hardened Server Action

## Input Request

> "Build the Next.js 15 App Router `/invoices/[id]` page. Show invoice metadata immediately while streaming the slow payment-events audit table, add a 'Void Invoice' form action with reason validation, and enforce tenant isolation without leaking sensitive database columns to the browser."

## Frontier-Grade Output

### 1. Server-Only Data Access Layer (`src/lib/invoices-dal.ts`)

```ts
import 'server-only';
import { cache } from 'react';
import { db } from '@/lib/db';
import { requireSession } from '@/lib/auth-dal';

export interface InvoiceDto {
  readonly id: string;
  readonly number: string;
  readonly amountCents: number;
  readonly status: 'draft' | 'issued' | 'paid' | 'void';
  readonly customerEmail: string;
}

export interface InvoiceAuditEventDto {
  readonly id: string;
  readonly eventType: string;
  readonly actorEmail: string;
  readonly createdAtIso: string;
}

// Per-request React cache deduplicates calls between generateMetadata and page.tsx
export const getInvoiceById = cache(async (invoiceId: string): Promise<InvoiceDto | null> => {
  const session = await requireSession();
  const row = await db.invoice.findFirst({
    where: { id: invoiceId, organizationId: session.organizationId },
    select: {
      id: true,
      number: true,
      amountCents: true,
      status: true,
      customerEmail: true,
    },
  });
  return row;
});

export async function listInvoiceAuditEvents(invoiceId: string): Promise<ReadonlyArray<InvoiceAuditEventDto>> {
  const session = await requireSession();
  const rows = await db.invoiceAuditEvent.findMany({
    where: { invoiceId, invoice: { organizationId: session.organizationId } },
    orderBy: { createdAt: 'desc' },
    take: 50,
    select: { id: true, eventType: true, actorEmail: true, createdAt: true },
  });
  return rows.map((r) => ({
    id: r.id,
    eventType: r.eventType,
    actorEmail: r.actorEmail,
    createdAtIso: r.createdAt.toISOString(),
  }));
}
```

### 2. Hardened Server Action (`src/app/invoices/[id]/actions.ts`)

```ts
'use server';

import { revalidateTag } from 'next/cache';
import { z } from 'zod';
import { db } from '@/lib/db';
import { requireSession } from '@/lib/auth-dal';

const VoidInvoiceSchema = z.object({
  invoiceId: z.string().uuid(),
  reason: z.string().trim().min(10, 'Provide at least 10 characters explaining why this invoice is voided.').max(240),
});

export type VoidInvoiceActionState =
  | { status: 'idle' }
  | { status: 'success'; message: string }
  | { status: 'error'; formError?: string; fieldErrors?: { reason?: string[] } };

export async function voidInvoiceAction(
  _prevState: VoidInvoiceActionState,
  formData: FormData,
): Promise<VoidInvoiceActionState> {
  const session = await requireSession();
  if (session.role !== 'billing_admin' && session.role !== 'owner') {
    return { status: 'error', formError: 'Insufficient permissions to void invoices.' };
  }

  const parsed = VoidInvoiceSchema.safeParse({
    invoiceId: formData.get('invoiceId'),
    reason: formData.get('reason'),
  });

  if (!parsed.success) {
    return { status: 'error', fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const updated = await db.$transaction(async (tx) => {
    const result = await tx.invoice.updateMany({
      where: {
        id: parsed.data.invoiceId,
        organizationId: session.organizationId,
        status: { in: ['draft', 'issued'] },
      },
      data: { status: 'void', voidReason: parsed.data.reason },
    });
    if (result.count === 0) return false;

    await tx.invoiceAuditEvent.create({
      data: {
        invoiceId: parsed.data.invoiceId,
        eventType: 'invoice.voided',
        actorEmail: session.email,
      },
    });
    return true;
  });

  if (!updated) {
    return { status: 'error', formError: 'Invoice not found, unauthorized, or already finalized.' };
  }

  revalidateTag(`invoice:${parsed.data.invoiceId}`);
  revalidateTag(`org-invoices:${session.organizationId}`);
  return { status: 'success', message: 'Invoice voided and audit event recorded.' };
}
```

### 3. Leaf Client Form (`src/app/invoices/[id]/VoidInvoiceForm.tsx`)

```tsx
'use client';

import { useActionState } from 'react';
import { voidInvoiceAction, type VoidInvoiceActionState } from './actions';

const INITIAL_STATE: VoidInvoiceActionState = { status: 'idle' };

export function VoidInvoiceForm({ invoiceId }: { invoiceId: string }) {
  const [state, formAction, isPending] = useActionState(voidInvoiceAction, INITIAL_STATE);

  return (
    <form action={formAction} className="space-y-3 rounded border p-4">
      <input type="hidden" name="invoiceId" value={invoiceId} />
      <div>
        <label htmlFor="void-reason" className="block text-sm font-medium">
          Void reason
        </label>
        <input
          id="void-reason"
          name="reason"
          required
          minLength={10}
          className="mt-1 w-full rounded border px-3 py-1.5 text-sm"
        />
        {state.status === 'error' && state.fieldErrors?.reason && (
          <p role="alert" className="mt-1 text-xs text-red-700">{state.fieldErrors.reason[0]}</p>
        )}
      </div>
      {state.status === 'error' && state.formError && (
        <p role="alert" className="text-xs text-red-700">{state.formError}</p>
      )}
      {state.status === 'success' && (
        <p role="status" className="text-xs text-emerald-700">{state.message}</p>
      )}
      <button
        type="submit"
        disabled={isPending}
        className="rounded bg-red-700 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60"
      >
        {isPending ? 'Voiding...' : 'Void invoice'}
      </button>
    </form>
  );
}
```

### 4. Streaming RSC Page (`src/app/invoices/[id]/page.tsx`)

```tsx
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { getInvoiceById, listInvoiceAuditEvents } from '@/lib/invoices-dal';
import { VoidInvoiceForm } from './VoidInvoiceForm';

async function AuditTimeline({ invoiceId }: { invoiceId: string }) {
  const events = await listInvoiceAuditEvents(invoiceId);
  return (
    <ul className="divide-y rounded border">
      {events.map((evt) => (
        <li key={evt.id} className="flex justify-between px-3 py-2 text-sm">
          <span className="font-medium">{evt.eventType}</span>
          <span className="text-slate-600">{evt.actorEmail} · {evt.createdAtIso}</span>
        </li>
      ))}
    </ul>
  );
}

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const invoice = await getInvoiceById(id);
  if (!invoice) notFound();

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-6">
      <header className="flex items-baseline justify-between">
        <h1 className="text-2xl font-semibold">Invoice #{invoice.number}</h1>
        <span className="rounded bg-slate-100 px-2.5 py-1 text-sm uppercase">{invoice.status}</span>
      </header>

      {(invoice.status === 'draft' || invoice.status === 'issued') && (
        <VoidInvoiceForm invoiceId={invoice.id} />
      )}

      <section aria-labelledby="audit-heading" className="space-y-2">
        <h2 id="audit-heading" className="text-lg font-medium">Audit trail</h2>
        <Suspense fallback={<div className="h-32 animate-pulse rounded bg-slate-100" />}>
          <AuditTimeline invoiceId={invoice.id} />
        </Suspense>
      </section>
    </main>
  );
}
```

## Verification Output

```text
$ npx tsc --noEmit && npx next build
 ✓ Compiled successfully in 3.4s
 ✓ Linting and checking validity of types
 Route (app)                        Size     First Load JS
 ƒ /invoices/[id]                   1.84 kB        104 kB
   (Only VoidInvoiceForm ships client JS; DAL & AuditTimeline remain server-only)
```
