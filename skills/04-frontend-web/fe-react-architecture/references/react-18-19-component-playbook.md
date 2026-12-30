# React 18/19 Component Architecture Playbook

Use this reference when auditing component boundaries, replacing effect cascades with pure render derivations, wiring React 19 primitives, or deciding whether memoization is empirically warranted.

## 1. Replace-`useEffect` Decision Matrix

| Anti-Pattern Observed | Why It Breaks Under React 18/19 | Deterministic Replacement |
| --- | --- | --- |
| `useEffect` computing filtered/sorted items into `useState` | Triggers redundant second render pass, stale intermediate frame, and wasted reconciliation | Compute inline (`const visible = items.filter(...)`); add `useMemo` only if `items.length >= 1000` or profiler shows `> 16ms` |
| `useEffect` resetting child inputs when `props.userId` changes | Renders one stale frame with old user's draft before clearing | Pass `key={userId}` on the child element from the parent so React mounts a fresh instance atomically |
| `useEffect` firing analytics or POST on `isSubmitted` boolean | Re-fires on StrictMode double-mount or unrelated dependency updates | Invoke mutation/event directly inside `onSubmit` or React 19 `useActionState` |
| `useEffect` chaining 3 sequential `setState` hops | Cascading commits, impossible intermediate states, hard-to-trace waterfalls | Collapse into one `useReducer` transition or derive downstream fields inline |
| `useEffect` calling `onSelectionChange(selected)` | Forces parent commit after child commit, breaking synchronous event flow | Call `onSelectionChange(next)` directly inside the click/change event handler |

## 2. Composition vs Context vs Prop Drilling

1. **0–2 Hops**: Pass explicit typed props directly. Keep interfaces flat and narrow (`onSelect(id: string)` instead of passing entire `setState` dispatchers).
2. **Container Wrapping Heavy Static Tree**: Accept `children` or named slots (`header`, `sidebar`, `toolbar`). Because React creates the child element in the grandparent's render scope, changing state inside the layout shell preserves element reference identity and skips re-rendering `children`.
3. **Compound Components (`Tabs`, `Accordion`, `Dialog`)**: Share minimal coordination state (`activeValue`, `registerTrigger`) through a private Context created with `createContext<T | null>(null)` and a runtime-asserting hook (`useTabsContext`) that throws a descriptive error if rendered outside its provider.
4. **High-Frequency vs Low-Frequency Context Split**: Never combine a rarely changing `dispatch`/`actions` object and a rapidly changing `value` inside one Context provider; split into `StateContext` and `ActionsContext` so trigger-only buttons never re-render when state changes.

## 3. React 18 & React 19 Concurrency Primitives

| Primitive | React Version | Concrete Use Case | Pitfall to Avoid |
| --- | --- | --- | --- |
| `useTransition` | 18+ (async actions in 19) | Keep typing responsive while filtering large lists or switching heavy tabs | Do not wrap controlled `<input>` text state inside `startTransition`; keep input synchronous |
| `useDeferredValue` | 18+ (`initialValue` in 19) | Defer expensive downstream chart/table rendering behind urgent keystrokes | Pair with `React.memo` on the expensive consumer so urgent renders actually bail out |
| `useId` | 18+ | Deterministic SSR-safe IDs linking `<label htmlFor>` and `aria-describedby` | Never use `useId()` to generate React list `key` attributes |
| `useActionState` | 19+ | Progressive form submission with built-in `isPending` and structured error state | Always return serializable action result objects rather than mutating external refs |
| `use(promise)` | 19+ | Unwrap cached promises inside `<Suspense>` boundaries | Never construct a new `fetch()` promise directly inside render; create/cache the promise above render |
| `ref` as regular prop | 19+ | Pass `ref` directly in function props without `forwardRef` boilerplate | Verify `package.json` is `react >= 19.0.0` before dropping `forwardRef` |

## 4. `AbortController` & StrictMode Teardown Checklist

In development, `<React.StrictMode>` mounts -> unmounts -> remounts every component to surface missing cleanup logic:

- **Raw Fetch Inside Effect** (when TanStack Query/SWR is not used):
  - Instantiate `const controller = new AbortController()` at the start of the effect.
  - Pass `{ signal: controller.signal }` to `fetch()`.
  - Catch `AbortError` explicitly (`err instanceof DOMException && err.name === 'AbortError'`) and exit cleanly without writing to state.
  - Return `() => controller.abort()`.
- **Timers & RAF**: Store handle returned by `setTimeout` / `setInterval` / `requestAnimationFrame` and cancel inside cleanup.
- **External Store Subscriptions**: Prefer `useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)` over manual `useEffect` + `addEventListener` to avoid tearing during concurrent renders.

## 5. Error Boundary Placement & Recovery Contract

React function components still cannot catch render errors natively; author or reuse a minimal class `ErrorBoundary` implementing `static getDerivedStateFromError(error)` and `componentDidCatch(error, info)`:

- **Tier 1 — App Shell Boundary**: Catches fatal layout errors with full-page reload CTA.
- **Tier 2 — Route / Tab Boundary**: Resets automatically when `resetKey` (e.g., `pathname` or `orderId`) changes.
- **Tier 3 — Isolated Widget Boundary**: Wraps third-party charts, rich-text editors, or maps so failures degrade only that card.
- **Boundary Limitation**: Error Boundaries do **not** catch errors thrown in event handlers, `setTimeout`, or async promises—catch those explicitly in the handler and transition local error state.

## 6. Profiling Gate Before Applying Memoization

1. Open React DevTools Profiler -> enable **"Record why each component rendered"** and **"Highlight updates"**.
2. Interact with the slowest user flow (typing, filtering, tab switch) and inspect **Commit flamegraph**:
   - Commit `<= 8ms`: Do **not** add `useMemo`/`useCallback`/`React.memo`; keep code simple.
   - Commit `> 16ms`: First check whether **lifting `children` slots** or **pushing state down** removes the re-render completely (cheaper and less fragile than memoization).
   - If the subtree still re-renders unnecessarily with unchanged inputs, apply `React.memo` to the expensive child and stabilize only the exact callback/object props passed to it—or rely on React Compiler if enabled in the build pipeline.
