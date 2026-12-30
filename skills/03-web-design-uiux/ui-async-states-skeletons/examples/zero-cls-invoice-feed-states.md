# Worked Example: Zero-CLS Four-State Invoice Feed with Optimistic Archive & Rollback

## Input Request

> "Our invoices panel shows a centered spinner while fetching, jumps 640px down when rows load (`CLS = 0.24`), shows a blank white area when filters match zero invoices, and silently drops rows even when the archive API fails with 503. Implement a complete 4-state React/TypeScript invoice feed with geometry-matched skeletons, distinct first-time vs. filtered empty states, retryable error banner, optimistic archive rollback, and persistent `aria-live` regions."

## Frontier-Grade Output

### 1. Four-State Invoice Feed (`src/components/InvoiceFeed.tsx`)

```tsx
import { useCallback, useEffect, useRef, useState } from 'react';

export interface Invoice {
  id: string;
  number: string;
  customer: string;
  amountCents: number;
  status: 'paid' | 'open' | 'overdue';
}

interface InvoiceFeedProps {
  query: string;
  onResetFilters: () => void;
  onCreateInvoice: () => void;
  fetchInvoices: (query: string, signal: AbortSignal) => Promise<Invoice[]>;
  archiveInvoice: (id: string) => Promise<void>;
}

const SKELETON_WIDTHS = ['58%', '46%', '68%', '52%', '61%'];

export function InvoiceFeed({
  query,
  onResetFilters,
  onCreateInvoice,
  fetchInvoices,
  archiveInvoice,
}: InvoiceFeedProps) {
  const [items, setItems] = useState<Invoice[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showSkeleton, setShowSkeleton] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingIds, setPendingIds] = useState<Set<string>>(new Set());
  const [politeAnnouncement, setPoliteAnnouncement] = useState('');
  const [assertiveAnnouncement, setAssertiveAnnouncement] = useState('');

  const abortRef = useRef<AbortController | null>(null);

  const loadData = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsLoading(true);
    setErrorMessage(null);

    const delayTimer = window.setTimeout(() => {
      setShowSkeleton(true);
    }, 150);

    const startedAt = performance.now();
    try {
      const rows = await fetchInvoices(query, controller.signal);
      if (controller.signal.aborted) return;

      const elapsed = performance.now() - startedAt;
      if (elapsed >= 150 && elapsed < 400) {
        await new Promise((resolve) => window.setTimeout(resolve, 400 - elapsed));
      }
      if (controller.signal.aborted) return;

      setItems(rows);
      setPoliteAnnouncement(
        rows.length === 0
          ? query.trim()
            ? `No invoices match "${query}".`
            : 'No invoices created yet.'
          : `Loaded ${rows.length} invoice${rows.length === 1 ? '' : 's'}.`,
      );
    } catch (err) {
      if (controller.signal.aborted) return;
      const reason = err instanceof Error ? err.message : 'Unable to reach billing service.';
      setErrorMessage(reason);
      setAssertiveAnnouncement(`Failed to load invoices: ${reason}`);
    } finally {
      window.clearTimeout(delayTimer);
      if (!controller.signal.aborted) {
        setIsLoading(false);
        setShowSkeleton(false);
      }
    }
  }, [fetchInvoices, query]);

  useEffect(() => {
    void loadData();
    return () => abortRef.current?.abort();
  }, [loadData]);

  const handleOptimisticArchive = async (target: Invoice) => {
    if (!items || pendingIds.has(target.id)) return;
    const snapshot = items;

    setPendingIds((prev) => new Set(prev).add(target.id));
    setItems((prev) => (prev ? prev.filter((inv) => inv.id !== target.id) : prev));
    setPoliteAnnouncement(`Archiving invoice ${target.number}.`);

    try {
      await archiveInvoice(target.id);
      setPoliteAnnouncement(`Invoice ${target.number} archived.`);
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'Server rejected archive request.';
      setItems(snapshot);
      setErrorMessage(`Could not archive ${target.number}: ${reason}`);
      setAssertiveAnnouncement(`Archive failed for ${target.number}. Invoice restored to list.`);
    } finally {
      setPendingIds((prev) => {
        const next = new Set(prev);
        next.delete(target.id);
        return next;
      });
    }
  };

  const hasInitialData = items !== null;
  const isRevalidating = isLoading && hasInitialData;

  return (
    <section className="relative rounded-xl border border-slate-200 bg-white" aria-busy={isLoading}>
      {/* Persistent live regions mounted before state transitions */}
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {politeAnnouncement}
      </div>
      <div role="alert" aria-live="assertive" aria-atomic="true" className="sr-only">
        {assertiveAnnouncement}
      </div>

      {/* Revalidation bar preserves populated rows without flashing skeletons */}
      <div className="h-0.5 w-full overflow-hidden rounded-t-xl bg-transparent" aria-hidden="true">
        {isRevalidating && <div className="h-full w-1/3 animate-pulse bg-blue-600" />}
      </div>

      {/* Scoped recoverable error banner */}
      {errorMessage && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-red-200 bg-red-50 px-5 py-3.5 text-sm text-red-950">
          <p className="m-0 font-medium">{errorMessage}</p>
          <button
            type="button"
            onClick={() => void loadData()}
            className="min-h-9 rounded-md border border-red-300 bg-white px-3 py-1.5 font-semibold text-red-900 hover:bg-red-100"
          >
            Retry
          </button>
        </div>
      )}

      {/* State 1: Initial Loading Skeleton (exact 72px row geometry matching loaded rows) */}
      {!hasInitialData && isLoading && showSkeleton && (
        <ul className="divide-y divide-slate-200" aria-hidden="true">
          {SKELETON_WIDTHS.map((width, idx) => (
            <li key={idx} className="flex h-[72px] items-center justify-between gap-4 px-5">
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <span className="skeleton-bone block h-4" style={{ width }} />
                <span className="skeleton-bone block h-3.5 w-32" />
              </div>
              <span className="skeleton-bone block h-5 w-20 shrink-0" />
              <span className="skeleton-bone block h-9 w-20 shrink-0 rounded-md" />
            </li>
          ))}
        </ul>
      )}

      {/* State 2: Initial Error with zero cached rows */}
      {!hasInitialData && !isLoading && errorMessage && (
        <div className="flex min-h-[360px] flex-col items-center justify-center gap-3 px-6 text-center">
          <h3 className="text-base font-semibold text-slate-900">Unable to load invoices</h3>
          <p className="max-w-sm text-sm text-slate-600">{errorMessage}</p>
          <button
            type="button"
            onClick={() => void loadData()}
            className="min-h-11 rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white"
          >
            Try again
          </button>
        </div>
      )}

      {/* State 3: Empty State (distinguishes filtered vs. first-time zero) */}
      {hasInitialData && items.length === 0 && (
        <div className="flex min-h-[360px] flex-col items-center justify-center gap-3 px-6 text-center">
          <h3 className="text-base font-semibold text-slate-900">
            {query.trim() ? `No invoices match "${query}"` : 'No invoices yet'}
          </h3>
          <p className="max-w-sm text-sm text-slate-600">
            {query.trim()
              ? 'Check spelling or clear your active search filter to view all billing records.'
              : 'Create your first invoice to track customer payments and overdue balances.'}
          </p>
          {query.trim() ? (
            <button
              type="button"
              onClick={onResetFilters}
              className="min-h-11 rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-900"
            >
              Clear search filter
            </button>
          ) : (
            <button
              type="button"
              onClick={onCreateInvoice}
              className="min-h-11 rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white"
            >
              Create first invoice
            </button>
          )}
        </div>
      )}

      {/* State 4: Populated Rows (exact 72px height parity with skeleton rows) */}
      {hasInitialData && items.length > 0 && (
        <ul className={`divide-y divide-slate-200 ${isRevalidating ? 'opacity-75' : ''}`}>
          {items.map((inv) => (
            <li key={inv.id} className="flex h-[72px] items-center justify-between gap-4 px-5">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold leading-5 text-slate-900">
                  {inv.number} — {inv.customer}
                </p>
                <p className="text-xs leading-5 text-slate-600 capitalize">{inv.status}</p>
              </div>
              <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-slate-900">
                ${(inv.amountCents / 100).toFixed(2)}
              </span>
              <button
                type="button"
                disabled={pendingIds.has(inv.id)}
                onClick={() => void handleOptimisticArchive(inv)}
                className="min-h-9 shrink-0 rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                Archive
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
```

## Verification Output

```text
$ npx playwright test tests/invoice-feed-async.spec.ts
  ✓ [CLS audit] skeleton (5 x 72px = 360px) -> populated (5 x 72px = 360px) recorded CLS = 0.000
  ✓ [empty-filtered] shows "Clear search filter" CTA and polite announcement when query returns []
  ✓ [optimistic-rollback] HTTP 503 restores INV-1042 at exact index 1 and announces assertive alert
  ✓ [revalidation] changing query preserves visible rows with aria-busy="true" (no skeleton flash)
4 passed (512ms)
```
