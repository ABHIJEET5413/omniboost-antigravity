---
name: fe-server-state-caching
category: 04-frontend-web
tags: [tanstack-query, swr, server-state, optimistic-ui, caching]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Architects resilient client-side remote data fetching and cache synchronization using
  TanStack Query or SWR with hierarchical query-key factories, calibrated staleness
  budgets, rollback-safe optimistic mutations, and request deduplication.
  Use when architecting TanStack Query (React Query) or SWR data-fetching layers,
  designing hierarchical query-key factories, calibrating staleTime versus gcTime
  lifecycles, writing optimistic mutations with onMutate query cancellation and onError
  snapshot rollback, configuring cursor infinite pagination, or wiring AbortSignal
  request deduplication and prefetching.
  Do not use when designing browser-only UI stores in Zustand, Redux Toolkit, Jotai, or
  URL search params (use fe-state-management), configuring Next.js server-side fetch
  revalidateTag caches or Server Actions (use fe-nextjs-app-router), refactoring pure
  React component hooks (use fe-react-architecture), configuring Nuxt useAsyncData (use
  fe-vue-nuxt), engineering WebSocket or SSE transports (use fe-realtime-ws-sse),
  persisting offline IndexedDB queues (use fe-pwa-offline-storage), or tuning backend
  Redis caches (use be-caching-redis-patterns).
---

# Server-State Caching (TanStack Query & SWR)

Treat remote API responses as cached asynchronous snapshots—not mutable client state—using deterministic query-key factories, domain-calibrated `staleTime`/`gcTime` budgets, abort-aware fetchers, and snapshot-rollback optimistic mutations.

## Pre-Flight Inspection Gate

Inspect the project setup before writing query hooks, mutations, or cache providers:

1. **Identify Library & Major Version**: Inspect `package.json` for `@tanstack/react-query` (`v5` uses `gcTime`, `placeholderData: keepPreviousData`, `initialPageParam`, single-object signatures) or `swr` (`v2`).
2. **Audit `QueryClient` / `SWRConfig` Instantiation**: Verify the client instance is created inside component state (`useState(() => new QueryClient(...))`) or a per-request server factory—never a module-level singleton shared across SSR requests.
3. **Map API Error & Freshness Contracts**: Review backend HTTP status codes (`400/401/403/404/422` non-retryable vs `429/503` retryable) and entity volatility budgets (financial ledger vs static catalog).
4. **Confirm Test Utilities**: Verify MSW (Mock Service Worker) or fetch mocks and Vitest/RTL are available to assert cache rollback and deduplication behavior.

## Deterministic Execution Protocol

Follow this six-step caching contract across all remote read/write hooks (see [references/tanstack-query-swr-cache-playbook.md](references/tanstack-query-swr-cache-playbook.md)):

1. **Centralize Hierarchical Query-Key Factories**:
   - Export one typed key factory per domain entity (`orderKeys.all`, `orderKeys.lists()`, `orderKeys.list(filters)`, `orderKeys.detail(id)`).
   - Include every reactive input that alters the response (`tenantId`, `filters`, `cursor`) inside the tuple so cache collisions and stale cross-tenant reads become impossible.
2. **Calibrate `staleTime`, `gcTime` & Retry Policies Explicitly**:
   - Set `staleTime` per data volatility tier instead of leaving `0` everywhere (causing burst refetches on mount/focus) or setting `Infinity` on mutable collaborative resources.
   - Keep `gcTime >= staleTime` (typically `5 * 60_000` to `30 * 60_000` ms) so inactive back-navigation views return instantly from cache.
   - Configure smart `retry`: return `false` immediately on `4xx` client errors (`400`, `401`, `403`, `404`, `422`), and cap transient `429`/`5xx` retries at `2–3` attempts with capped exponential backoff.
3. **Forward `AbortSignal` & Leverage Automatic Deduplication**:
   - Accept `{ signal }` in every `queryFn` and pass `{ signal }` into `fetch()` so unmounted components or superseded filter keys abort in-flight HTTP sockets cleanly.
   - Share identical `queryOptions(...)` definitions across sibling components and hover/route prefetchers (`queryClient.prefetchQuery`) to trigger automatic in-flight request deduplication.
4. **Enforce the 4-Step Optimistic Mutation Rollback Contract**:
   - `onMutate`: `await queryClient.cancelQueries({ queryKey })` to block stale background responses from overwriting the optimistic patch -> capture previous snapshot via `getQueryData` -> write immutable patch via `setQueryData` -> return `{ previous }`.
   - `onError`: Restore the exact `context.previous` snapshot via `setQueryData`.
   - `onSettled`: Call `queryClient.invalidateQueries({ queryKey })` so client cache converges deterministically with authoritative server state.
5. **Implement Cursor Pagination & Memory-Bounded Infinite Feeds**:
   - Use `placeholderData: keepPreviousData` on offset/page queries to prevent skeleton flicker during page switches.
   - Use `useInfiniteQuery` with explicit `initialPageParam`, deterministic `getNextPageParam`, and `maxPages` cap on long-lived feeds to prevent unbounded browser heap growth.
6. **Hydrate SSR Cleanly Without Cache Cross-Contamination**:
   - Construct one `QueryClient` per SSR request, dehydrate with `<HydrationBoundary state={dehydrate(queryClient)}>`, and ensure client `staleTime > 0` (e.g., `30_000` ms) so hydrated queries do not immediately double-fetch on client mount.

## Quantitative & Structural Guardrails

- **Zero Ad-Hoc String Keys**: `100%` of `useQuery`, `useInfiniteQuery`, `prefetchQuery`, and `invalidateQueries` calls reference a centralized typed key factory (`0` inline string-literal arrays duplicated across components).
- **100% Rollback Parity on Optimistic Mutations**: Every `setQueryData` call inside `onMutate` is paired with `await cancelQueries(...)`, a saved snapshot, an `onError` restoration branch, and an `onSettled` invalidation.
- **Zero Retries on Deterministic `4xx`**: Custom `retry` predicate immediately aborts retries (`0` extra network requests) for HTTP `400`, `401`, `403`, `404`, and `422`.
- **100% `AbortSignal` Forwarding**: Every `queryFn` calling `fetch` or `axios` passes the framework-provided `signal` so cancelled queries release network sockets immediately.
- **Bounded Infinite Cache**: Infinite scroll views exceeding 200 items specify `maxPages` (e.g., `<= 10` pages retained in memory) or virtualization.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Copying `useQuery().data` into local `useState` via `useEffect`, creating stale dual sources of truth and breaking background refetch updates.
- **Strictly Forbidden**: Performing optimistic `setQueryData` updates without calling `await queryClient.cancelQueries(...)` first, letting an already in-flight GET response silently clobber the user's edit milliseconds later.
- **Strictly Forbidden**: Calling `queryClient.invalidateQueries()` with an empty filter (nuking the entire application cache) after a single-row mutation when targeted prefix keys suffice.
- **Strictly Forbidden**: Exporting `export const queryClient = new QueryClient()` at module top level in SSR applications (Next.js/Remix), leaking cached authenticated data across users.
- **Strictly Forbidden**: Mutating objects returned by `getQueryData()` or `setQueryData((old) => { old.items.push(x); return old; })` in place, which breaks referential equality change detection and leaves subscribers stale.

## Progressive References & Worked Example

- TanStack Query v5 & SWR v2 freshness matrix, key-factory blueprint & retry policy guide: [references/tanstack-query-swr-cache-playbook.md](references/tanstack-query-swr-cache-playbook.md)
- Complete worked example (hierarchical key factory + optimistic Kanban move with rollback): [examples/optimistic-kanban-tanstack-query.md](examples/optimistic-kanban-tanstack-query.md)
