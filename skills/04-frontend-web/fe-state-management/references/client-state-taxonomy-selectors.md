# Client State Ownership Taxonomy & Selector Performance Reference

Decision tables and library-specific recipes for separating client UI state cleanly across URL params, Zustand, Redux Toolkit, and Jotai.

## 1. Four-Tier Frontend State Ownership Matrix

| State Archetype | Examples | Canonical Owner | Why Not Global Store? |
| --- | --- | --- | --- |
| Shareable / Navigational | Search query, category facets, sort order, page number, open detail drawer ID | URL Search Params (`URLSearchParams`, `nuqs`, TanStack Router search) | Preserves browser Back/Forward, deep links, and full-page refreshes automatically |
| Remote Server Entities | Invoices, users, inventory counts, infinite feeds | TanStack Query / SWR (`fe-server-state-caching`) or RSC/SSR loaders | Requires deduplication, staleness invalidation, background refetch, and rollback—not manual reducers |
| Ephemeral Local / Form | Draft input text, field touched/dirty status, open dropdown/popover | Local `useState` / `useReducer` or `react-hook-form` | Mount/unmount auto-resets cleanly without polluting global memory |
| Shared Client UI | Multi-pane layout width, selected row IDs across toolbar & table, canvas active tool, undo/redo stack | Zustand / Jotai / Redux Toolkit | Needs cross-tree atomic subscriptions independent of route URL or HTTP responses |

## 2. Selector Stability Rules by Library

| Library | Safe Atomic Read | Safe Multi-Field / Derived Read | Crash / Cascade Trap |
| --- | --- | --- | --- |
| **Zustand v5** | `useStore((s) => s.activeTool)` | `useStore(useShallow((s) => ({ a: s.a, b: s.b })))` | `useStore((s) => ({ a: s.a }))` without `useShallow` throws `getSnapshot should be cached` infinite loop |
| **Redux Toolkit** | `useAppSelector((s) => s.ui.sidebarOpen)` | Memoized `createSelector([selectIds, selectMap], (ids, map) => ...)` | Inline `.map()` / `.filter()` inside `useSelector` breaks `===` equality and re-renders every dispatch |
| **Jotai** | `useAtomValue(activeToolAtom)` (read-only) / `useSetAtom(activeToolAtom)` (write-only) | Derived `const countAtom = atom((get) => get(selectedIdsAtom).size)` | Using `useAtom` in a trigger-only button subscribes it to value changes needlessly; use `useSetAtom` |

## 3. Choosing Between Zustand, Jotai & Redux Toolkit

- **Choose Zustand** when you need lightweight, cohesive multi-action UI stores (toolbars, media controls, workspace panels) with minimal boilerplate, simple `persist` middleware, and easy Context-wrapped SSR factories.
- **Choose Jotai** when UI state forms a fine-grained dependency graph (spreadsheet cells, node-graph editors, canvas inspectors) where independent atoms compose bottom-up without defining a central state tree.
- **Choose Redux Toolkit** when strict action-log auditability, complex multi-slice event choreography (`createListenerMiddleware`), time-travel debugging, or an existing Redux enterprise codebase is already standardized.

## 4. SSR-Safe Store Factory Blueprint

Never instantiate user-seeded Zustand or Redux stores at module top level in SSR apps:

1. Create a factory: `export const createWorkbenchStore = (init?: Partial<State>) => createStore<Store>()(...)`.
2. Hold the store instance in a `useRef<WorkbenchStoreApi | null>(null)` (or `useState(() => createWorkbenchStore(init))[0]`) inside a `'use client'` Provider component mounted at the route boundary.
3. Expose a typed hook `useWorkbenchStore<T>(selector: (s: Store) => T): T` backed by `useStore(ctx, selector)`.
4. Result: every SSR HTTP request receives an isolated store instance with zero cross-request leakage.

## 5. `persist` Middleware Hardening Rules

When saving user preferences (e.g., table column visibility, collapsed sidebar) to `localStorage`:

- **Explicit `partialize`**: Whitelist only durable preference fields (`partialize: (s) => ({ sidebarWidth: s.sidebarWidth, density: s.density })`).
- **Explicit `version` + `migrate`**: Increment `version` whenever persisted keys change shape; validate unknown stored JSON inside `migrate` and fall back to safe defaults if corrupted.
- **Hydration Guard**: Avoid rendering persisted browser-only layout widths directly during SSR HTML generation—use `skipHydration: true` + `rehydrate()` in `useEffect` (or CSS custom property cookie) to prevent layout hydration mismatches.
- **Storage Quota & Private Mode**: Wrap custom storage adapters in `try/catch` handling `QuotaExceededError` or disabled storage gracefully by degrading to in-memory state.

## 6. URL Search Param Serialization Contract

Follow these rules whenever encoding UI filter or view state in URL query parameters:

1. **Canonical Defaults Omitted**: Delete parameters equal to default values (`page=1`, `q=""`) so shared URLs stay concise and cache keys do not fragment.
2. **Allowlist Enum Validation**: Never trust raw `searchParams.get('sort')` strings directly—validate against a `ReadonlySet` of permitted literals and fall back deterministically to the default sort column.
3. **Numeric Clamping**: Parse integers via `Number.parseInt(raw, 10)` and check `Number.isFinite(n) && n >= 1 && n <= maxPage` to guard against `NaN`, `-5`, or `999999999`.
4. **History Mode Discipline**:
   - Use `router.replace(..., { scroll: false })` for high-frequency filter typing, checkbox facets, and sort toggles so browser Back returns to the previous page instead of stepping through 40 keystrokes.
   - Use `router.push(...)` for intentional major navigation transitions (opening a detail drawer, switching primary tabs, advancing pagination pages).

## 7. Selector Performance Verification Checklist

- **Render-Count Assertion**: In Vitest + React Testing Library, attach a `vi.fn()` render counter to a sibling subscriber component, trigger an unrelated store mutation, and assert `expect(siblingRenderCount).toHaveBeenCalledTimes(1)` (initial mount only).
- **Redux Selector Memoization Check**: Pass `devModeChecks: { identityFunctionCheck: 'always', inputStabilityCheck: 'always' }` in RTK `createSelector` during development/tests to surface unstable derived selectors immediately.
- **Jotai Write-Only Hygiene**: Verify toolbar buttons that only mutate atoms import `useSetAtom(targetAtom)` rather than `useAtom(targetAtom)` so button trees stay static when atom values change.
- **Store Bloat Audit**: Flag any store file exceeding `12` state keys or importing `fetch`/`axios` inside reducers for immediate decomposition into domain slices or `fe-server-state-caching`.
