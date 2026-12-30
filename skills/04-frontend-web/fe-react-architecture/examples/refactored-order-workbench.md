# Worked Example: Refactoring an Order Workbench Component Tree

## Input Request

> "Our `OrderWorkbench.tsx` component lags when users type in the filter box, flashes the previous customer's notes when switching orders, triggers race conditions when clicking rows rapidly, and crashes the entire screen if the timeline chart throws on malformed data. Refactor it using modern React 18/19 architecture."

## Diagnosis Before Editing

Auditing the legacy component surfaces five root architectural defects:
1. `filteredOrders` is stored in `useState` and synchronized via `useEffect`, causing double-render lag on every keystroke.
2. `OrderNoteEditor` resets `draftNote` inside `useEffect([order.id])`, flashing stale text for one frame.
3. Order detail fetching lacks `AbortController` teardown, allowing a slower earlier response to overwrite a newer selection.
4. `OrderList` passes `key={index}` and declares `RowBadge` inside the render body, causing DOM thrashing.
5. `TimelineChart` has no isolating `ErrorBoundary`, bringing down the entire workbench on bad telemetry.

## Frontier-Grade Output

### 1. Granular Class Error Boundary (`src/components/PanelErrorBoundary.tsx`)

```tsx
import { Component, type ErrorInfo, type ReactNode } from 'react';

interface PanelErrorBoundaryProps {
  resetKey: string;
  panelTitle: string;
  onReport?: (error: Error, componentStack: string) => void;
  children: ReactNode;
}

interface PanelErrorBoundaryState {
  error: Error | null;
}

export class PanelErrorBoundary extends Component<
  PanelErrorBoundaryProps,
  PanelErrorBoundaryState
> {
  state: PanelErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): PanelErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    this.props.onReport?.(error, info.componentStack ?? '');
  }

  componentDidUpdate(prevProps: PanelErrorBoundaryProps): void {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  private handleReset = (): void => {
    this.setState({ error: null });
  };

  render(): ReactNode {
    if (this.state.error) {
      return (
        <section role="alert" className="rounded border border-red-300 bg-red-50 p-4">
          <h3 className="font-semibold text-red-900">{this.props.panelTitle} unavailable</h3>
          <p className="mt-1 text-sm text-red-700">{this.state.error.message}</p>
          <button
            type="button"
            onClick={this.handleReset}
            className="mt-3 rounded bg-red-700 px-3 py-1.5 text-sm text-white"
          >
            Retry panel
          </button>
        </section>
      );
    }
    return this.props.children;
  }
}
```

### 2. Slot-Composed Workbench with Derived State & `AbortController` (`src/components/OrderWorkbench.tsx`)

```tsx
import { useDeferredValue, useEffect, useId, useState, type ReactNode } from 'react';
import { PanelErrorBoundary } from './PanelErrorBoundary';

export interface OrderSummary {
  readonly id: string;
  readonly customerName: string;
  readonly status: 'open' | 'shipped' | 'cancelled';
  readonly totalCents: number;
  readonly initialNote: string;
}

export interface OrderDetail {
  readonly id: string;
  readonly events: ReadonlyArray<{ readonly id: string; readonly label: string; readonly ts: string }>;
}

interface StatusBadgeProps {
  status: OrderSummary['status'];
}

// Hoisted top-level component: preserves identity across parent commits
function StatusBadge({ status }: StatusBadgeProps) {
  const palette: Record<OrderSummary['status'], string> = {
    open: 'bg-amber-100 text-amber-900',
    shipped: 'bg-emerald-100 text-emerald-900',
    cancelled: 'bg-slate-200 text-slate-700',
  };
  return <span className={`rounded px-2 py-0.5 text-xs font-medium ${palette[status]}`}>{status}</span>;
}

interface OrderNoteEditorProps {
  orderId: string;
  initialNote: string;
  onSave: (orderId: string, note: string) => Promise<void>;
}

// Reset atomically via parent `key={selectedOrder.id}` instead of a prop-sync useEffect
function OrderNoteEditor({ orderId, initialNote, onSave }: OrderNoteEditorProps) {
  const [note, setNote] = useState(initialNote);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const textareaId = useId();

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setSaveError(null);
    try {
      await onSave(orderId, note.trim());
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Unable to save note');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <label htmlFor={textareaId} className="block text-sm font-medium">
        Internal note
      </label>
      <textarea
        id={textareaId}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        rows={3}
        className="w-full rounded border p-2 text-sm"
      />
      {saveError && <p role="alert" className="text-xs text-red-700">{saveError}</p>}
      <button type="submit" disabled={saving} className="rounded bg-slate-900 px-3 py-1.5 text-sm text-white">
        {saving ? 'Saving...' : 'Save note'}
      </button>
    </form>
  );
}

interface OrderWorkbenchProps {
  orders: ReadonlyArray<OrderSummary>;
  headerSlot: ReactNode; // Static header slot avoids re-rendering on keystrokes
  renderTimeline: (detail: OrderDetail) => ReactNode;
  onSaveNote: (orderId: string, note: string) => Promise<void>;
}

export function OrderWorkbench({
  orders,
  headerSlot,
  renderTimeline,
  onSaveNote,
}: OrderWorkbenchProps) {
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(orders[0]?.id ?? null);
  const [detailState, setDetailState] = useState<
    { status: 'idle' } | { status: 'loading' } | { status: 'ready'; data: OrderDetail } | { status: 'error'; message: string }
  >({ status: 'idle' });

  const deferredQuery = useDeferredValue(query);
  const searchInputId = useId();

  // Pure inline derivation: zero mirror state or cascading useEffect
  const normalized = deferredQuery.trim().toLowerCase();
  const visibleOrders = normalized
    ? orders.filter((order) => order.customerName.toLowerCase().includes(normalized))
    : orders;
  const selectedOrder = orders.find((order) => order.id === selectedId) ?? null;

  useEffect(() => {
    if (!selectedId) {
      setDetailState({ status: 'idle' });
      return;
    }

    const controller = new AbortController();
    setDetailState({ status: 'loading' });

    fetch(`/api/orders/${encodeURIComponent(selectedId)}/timeline`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(`Timeline HTTP ${res.status}`);
        return (await res.json()) as OrderDetail;
      })
      .then((data) => {
        if (!controller.signal.aborted) {
          setDetailState({ status: 'ready', data });
        }
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setDetailState({
          status: 'error',
          message: err instanceof Error ? err.message : 'Failed to load timeline',
        });
      });

    return () => controller.abort();
  }, [selectedId]);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-12">{headerSlot}</div>
      <aside className="space-y-3 lg:col-span-5">
        <label htmlFor={searchInputId} className="sr-only">Filter orders</label>
        <input
          id={searchInputId}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by customer..."
          className="w-full rounded border px-3 py-2 text-sm"
        />
        <ul className="divide-y rounded border">
          {visibleOrders.map((order) => (
            <li key={order.id}>
              <button
                type="button"
                aria-current={order.id === selectedId ? 'true' : undefined}
                onClick={() => setSelectedId(order.id)}
                className="flex w-full items-center justify-between px-3 py-2 text-left hover:bg-slate-50"
              >
                <span className="font-medium">{order.customerName}</span>
                <StatusBadge status={order.status} />
              </button>
            </li>
          ))}
        </ul>
      </aside>
      <main className="space-y-4 lg:col-span-7">
        {selectedOrder ? (
          <>
            <OrderNoteEditor
              key={selectedOrder.id}
              orderId={selectedOrder.id}
              initialNote={selectedOrder.initialNote}
              onSave={onSaveNote}
            />
            <PanelErrorBoundary resetKey={selectedOrder.id} panelTitle="Order Timeline">
              {detailState.status === 'loading' && <p className="text-sm text-slate-500">Loading timeline...</p>}
              {detailState.status === 'error' && <p role="alert" className="text-sm text-red-700">{detailState.message}</p>}
              {detailState.status === 'ready' && renderTimeline(detailState.data)}
            </PanelErrorBoundary>
          </>
        ) : (
          <p className="text-sm text-slate-500">Select an order to inspect details.</p>
        )}
      </main>
    </div>
  );
}
```

## Verification Output

```text
$ npx vitest run src/components/OrderWorkbench.test.tsx
 ✓ src/components/OrderWorkbench.test.tsx (4 tests) 64ms
   ✓ derives filtered rows synchronously without extra effect renders
   ✓ resets note draft cleanly via key change when switching orders
   ✓ aborts superseded timeline fetches when clicking rapidly under StrictMode
   ✓ isolates TimelineChart runtime throws inside PanelErrorBoundary with retry

Test Files  1 passed (1)
     Tests  4 passed (4)
```
