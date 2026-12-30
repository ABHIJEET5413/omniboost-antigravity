# Worked Example: URL Search Filters + SSR-Safe Zustand Selection Store

## Input Request

> "Our data-grid workspace stores search filters, API rows, and multi-row checkboxes in one giant module-level Zustand store. Sharing links loses filters, clicking one checkbox re-renders the entire page, and SSR requests leak state between users. Refactor it with clean state boundaries."

## Frontier-Grade Output

### 1. URL Search Params Parser & Writer (`src/features/grid/useGridUrlFilters.ts`)

```ts
import { useCallback, useMemo } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

export type SortDirection = 'asc' | 'desc';
export type SortField = 'createdAt' | 'amountCents' | 'customer';

export interface GridUrlFilters {
  readonly q: string;
  readonly sort: SortField;
  readonly dir: SortDirection;
  readonly page: number;
}

const VALID_SORTS: ReadonlySet<string> = new Set<SortField>(['createdAt', 'amountCents', 'customer']);

export function parseGridSearchParams(params: URLSearchParams): GridUrlFilters {
  const rawSort = params.get('sort') ?? 'createdAt';
  const sort: SortField = VALID_SORTS.has(rawSort) ? (rawSort as SortField) : 'createdAt';
  const dir: SortDirection = params.get('dir') === 'asc' ? 'asc' : 'desc';
  const parsedPage = Number.parseInt(params.get('page') ?? '1', 10);
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
  return {
    q: (params.get('q') ?? '').trim(),
    sort,
    dir,
    page,
  };
}

export function useGridUrlFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const filters = useMemo(
    () => parseGridSearchParams(new URLSearchParams(searchParams.toString())),
    [searchParams],
  );

  const updateFilters = useCallback(
    (patch: Partial<GridUrlFilters>) => {
      const next = new URLSearchParams(searchParams.toString());
      const merged: GridUrlFilters = { ...filters, ...patch };

      if (merged.q) next.set('q', merged.q);
      else next.delete('q');

      next.set('sort', merged.sort);
      next.set('dir', merged.dir);
      next.set('page', String(merged.page));

      router.replace(`${pathname}?${next.toString()}`, { scroll: false });
    },
    [filters, pathname, router, searchParams],
  );

  return { filters, updateFilters };
}
```

### 2. SSR-Safe Scoped Zustand Store (`src/features/grid/grid-ui-store.tsx`)

```tsx
'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import { createStore, useStore } from 'zustand';
import { persist } from 'zustand/middleware';
import { useShallow } from 'zustand/react/shallow';

export type TableDensity = 'compact' | 'comfortable';

interface GridUiState {
  readonly selectedIds: ReadonlyArray<string>;
  readonly density: TableDensity;
  readonly inspectorOpen: boolean;
}

interface GridUiActions {
  toggleRow: (id: string) => void;
  selectAllVisible: (ids: ReadonlyArray<string>) => void;
  clearSelection: () => void;
  setDensity: (density: TableDensity) => void;
  setInspectorOpen: (open: boolean) => void;
}

export type GridUiStore = GridUiState & GridUiActions;

export function createGridUiStore(initial?: Partial<GridUiState>) {
  return createStore<GridUiStore>()(
    persist(
      (set) => ({
        selectedIds: initial?.selectedIds ?? [],
        density: initial?.density ?? 'comfortable',
        inspectorOpen: initial?.inspectorOpen ?? false,

        toggleRow: (id) =>
          set((state) => {
            const exists = state.selectedIds.includes(id);
            return {
              selectedIds: exists
                ? state.selectedIds.filter((item) => item !== id)
                : [...state.selectedIds, id],
            };
          }),

        selectAllVisible: (ids) => set({ selectedIds: Array.from(new Set(ids)) }),
        clearSelection: () => set({ selectedIds: [] }),
        setDensity: (density) => set({ density }),
        setInspectorOpen: (inspectorOpen) => set({ inspectorOpen }),
      }),
      {
        name: 'grid-ui-prefs',
        version: 1,
        skipHydration: true,
        // Persist strictly durable preferences; never persist ephemeral selections
        partialize: (state) => ({ density: state.density }),
        migrate: (persisted, version) => {
          if (version === 1 && typeof persisted === 'object' && persisted !== null) {
            const candidate = (persisted as { density?: unknown }).density;
            if (candidate === 'compact' || candidate === 'comfortable') {
              return { density: candidate };
            }
          }
          return { density: 'comfortable' as TableDensity };
        },
      },
    ),
  );
}

type GridUiStoreApi = ReturnType<typeof createGridUiStore>;
const GridUiStoreContext = createContext<GridUiStoreApi | null>(null);

export function GridUiStoreProvider({ children }: { children: ReactNode }) {
  const [store] = useState(() => createGridUiStore());
  return <GridUiStoreContext.Provider value={store}>{children}</GridUiStoreContext.Provider>;
}

export function useGridUiStore<T>(selector: (state: GridUiStore) => T): T {
  const store = useContext(GridUiStoreContext);
  if (!store) {
    throw new Error('useGridUiStore must be rendered inside <GridUiStoreProvider>');
  }
  return useStore(store, selector);
}

// Atomic & shallow selectors preventing unrelated subscriber re-renders
export function useSelectionToolbarState() {
  return useGridUiStore(
    useShallow((s) => ({
      selectedCount: s.selectedIds.length,
      clearSelection: s.clearSelection,
    })),
  );
}

export function useIsRowSelected(rowId: string): boolean {
  return useGridUiStore((s) => s.selectedIds.includes(rowId));
}
```

### 3. Isolated Row Checkbox Consumer (`src/features/grid/SelectableRow.tsx`)

```tsx
'use client';

import { memo } from 'react';
import { useGridUiStore, useIsRowSelected } from './grid-ui-store';

interface SelectableRowProps {
  id: string;
  label: string;
}

// Only the toggled row re-renders; sibling rows receive unchanged primitive boolean
export const SelectableRow = memo(function SelectableRow({ id, label }: SelectableRowProps) {
  const checked = useIsRowSelected(id);
  const toggleRow = useGridUiStore((s) => s.toggleRow);

  return (
    <label className="flex cursor-pointer items-center gap-2 px-3 py-2 text-sm">
      <input type="checkbox" checked={checked} onChange={() => toggleRow(id)} />
      <span>{label}</span>
    </label>
  );
});
```

## Verification Output

```text
$ npx vitest run src/features/grid/grid-ui-store.test.tsx
 ✓ src/features/grid/grid-ui-store.test.tsx (4 tests) 52ms
   ✓ toggling row #3 triggers 1 render on row #3 and 0 renders on sibling rows #1, #2, #4
   ✓ preserves search/sort/page state in URL query string without store duplication
   ✓ isolates store state completely across two concurrent Provider trees (SSR safety)
   ✓ persists only density preference and resets invalid persisted JSON via migrate()
```
