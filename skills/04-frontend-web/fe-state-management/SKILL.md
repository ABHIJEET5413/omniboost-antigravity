---
name: fe-state-management
category: 04-frontend-web
tags: [state-management, zustand, redux-toolkit, jotai, url-state]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Architects disciplined client-side UI state topologies across URL search parameters,
  local controllers, Zustand, Redux Toolkit, and Jotai with fine-grained selector
  slices and zero global store bloat.
  Use when partitioning frontend state across URL search parameters, form controllers,
  and client stores (Zustand, Redux Toolkit, Jotai), writing atomic selectors with
  useShallow or createSelector to halt wasted re-renders, isolating store instances per
  SSR request, or pruning monolithic global stores.
  Do not use when caching remote HTTP API responses with TanStack Query or SWR (use
  fe-server-state-caching), refactoring local React hook derivations without external
  stores (use fe-react-architecture), configuring Next.js App Router RSC caching (use
  fe-nextjs-app-router), writing Vue Pinia or Svelte 5 rune stores (use fe-vue-nuxt or
  fe-svelte-sveltekit), engineering offline IndexedDB sync queues (use
  fe-pwa-offline-storage), or managing WebSocket/SSE stream connections (use
  fe-realtime-ws-sse).
---

# Client UI State Architecture

Assign every piece of browser state to its narrowest rightful owner—URL search params, component state, form controller, or scoped client store—and enforce atomic selectors so unrelated UI updates never trigger tree-wide re-renders.

## Pre-Flight Inspection Gate

Audit state ownership and subscriber fan-out before adding a store slice or global dependency:

1. **Inspect Installed State Libraries**: Check `package.json` for `zustand` (`v4` vs `v5` `useShallow`), `@reduxjs/toolkit`, `jotai`, `nuqs`, or router search-param helpers; avoid adding a second overlapping store library.
2. **Audit Current Global Store Bloat**: Inspect existing store files for mirrored REST/GraphQL entity arrays, form input drafts, or modal open booleans that belong in URL params, form libraries, or server-state caches instead.
3. **Check SSR Execution Context**: Determine whether the app renders on a Node/Edge server (Next.js, Remix, Vite SSR) where module-scoped store singletons leak state between concurrent user requests.
4. **Verify Render-Count Tests**: Locate Vitest/RTL test suites so selector isolation and URL synchronization can be tested deterministically.

## Deterministic Execution Protocol

Apply this six-step ownership and selector discipline (see [references/client-state-taxonomy-selectors.md](references/client-state-taxonomy-selectors.md)):

1. **Classify Every State Field Into Its Canonical Tier**:
   - **URL / Router Search Params**: Filters, sort column/direction, pagination page/cursor, active tab, selected entity drawer ID—anything shareable by link or expected to survive reload/back-button navigation.
   - **Remote Server Cache**: API responses, pagination lists, user profile records -> delegate strictly to `fe-server-state-caching` (TanStack Query / SWR). Never duplicate API entities into Zustand/Redux.
   - **Local / Form Controller State**: Controlled draft inputs, validation dirty/touched maps, hover/tooltip states -> component `useState`/`useReducer` or `react-hook-form`.
   - **Shared Client UI Store (Zustand / Jotai / RTK)**: Cross-tree workspace layout (split-pane sizes, active canvas tool, multi-select IDs, undo/redo history stack, media player transport).
2. **Enforce Atomic Selectors & Referential Stability**:
   - Subscribe to single primitives or actions (`const tool = useWorkspaceStore((s) => s.activeTool)`).
   - When selecting multiple fields, wrap with `useShallow` (Zustand v5), `createSelector` memoized selectors (Redux Toolkit), or derived read-only atoms (`atom((get) => ...)`) in Jotai—never destructure `const { a, b } = useStore()` without a selector.
3. **Keep Mutations Atomic & Immutable**:
   - Expose named intent actions (`toggleSelection(id)`, `resetFilters()`) rather than generic `setField(key, val)` setters so state transitions stay auditable and testable.
   - Use Redux Toolkit Immer drafts or structural copy updates in Zustand without mutating nested arrays/Maps in place.
4. **Isolate Store Instances for SSR Routes**:
   - Export a `createWorkspaceStore(initialState)` factory and provide the instance via React Context per route/request—never mutate a module-level singleton store during SSR renders.
5. **Harden Persistence (`persist` / `localStorage`)**:
   - Declare explicit `version`, `migrate(persisted, version)`, and `partialize` allowlists so only durable user preferences (sidebar width, density mode) persist—never persist transient loading flags, error banners, or auth secrets.
6. **Synchronize URL State Without Feedback Loops**:
   - Treat `URLSearchParams` as the single source of truth for shareable filters: read parsed values directly from the URL and write updates via `router.replace` with shallow/scroll-preserved options instead of mirroring URL params into a Zustand store via `useEffect`.

## Quantitative & Structural Guardrails

- **Zero Server-Entity Duplication**: `0` remote HTTP response tables copied into Redux/Zustand slices when TanStack Query, SWR, or framework loaders own that entity.
- **Zero Unscoped Root Subscriptions**: `0` calls to `useStore()` with no selector argument inside components rendering `> 1` subtree.
- **Bounded Slice Cohesion**: Keep each store/slice under **12 state fields** and **180 lines**; split unrelated UI domains into independent stores or Jotai atom modules.
- **Persistence Allowlist & Versioning**: `100%` of persisted client stores define `partialize`, numeric `version`, and a deterministic `migrate` fallback for schema upgrades.
- **Zero Sensitive Secrets in Browser Storage**: `0` JWTs, refresh tokens, API keys, or PII records serialized into `localStorage` / `sessionStorage` via store middleware.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Calling `const { filter, sort, setFilter } = useAppStore()` without an atomic selector, forcing every subscriber to re-render whenever any unrelated key in the store changes.
- **Strictly Forbidden**: Returning a brand-new object or `.filter()` array directly from an unmemoized selector (`useStore((s) => s.ids.filter(...))` without `useShallow` or `createSelector`), triggering infinite re-render loops in Zustand v5 / React 18 `useSyncExternalStore`.
- **Strictly Forbidden**: Storing server pagination lists, `isLoading`, and `fetchError` manually inside Redux/Zustand thunks when a server-state cache belongs in `fe-server-state-caching`.
- **Strictly Forbidden**: Mirroring URL query parameters into a global store and synchronizing them back and forth with dual `useEffect` hooks.
- **Strictly Forbidden**: Initializing a module-level Zustand/Redux store with user-specific props during Next.js/SSR rendering, causing cross-tenant state bleed across concurrent requests.

## Progressive References & Worked Example

- 4-tier state taxonomy, Zustand/RTK/Jotai selector recipes & SSR factory checklist: [references/client-state-taxonomy-selectors.md](references/client-state-taxonomy-selectors.md)
- Complete worked example (URL search params + SSR-safe Zustand workbench store + `useShallow`): [examples/zustand-url-filter-workbench.md](examples/zustand-url-filter-workbench.md)
