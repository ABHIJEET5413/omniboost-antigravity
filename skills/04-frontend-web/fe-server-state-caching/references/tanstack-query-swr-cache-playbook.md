# TanStack Query v5 & SWR v2 Server-State Playbook

Operational reference for query-key architecture, `staleTime`/`gcTime` tuning, optimistic rollback guarantees, pagination, and SSR hydration boundaries.

## 1. Hierarchical Query-Key Factory Convention

Organize keys from coarsest scope to finest parameters so prefix invalidation works cleanly at every granularity:

```ts
export const boardKeys = {
  all: ['boards'] as const,
  lists: () => [...boardKeys.all, 'list'] as const,
  list: (orgId: string, filters: { status?: string; q?: string }) =>
    [...boardKeys.lists(), orgId, filters] as const,
  details: () => [...boardKeys.all, 'detail'] as const,
  detail: (orgId: string, boardId: string) =>
    [...boardKeys.details(), orgId, boardId] as const,
};
```

- **Invalidate one board**: `queryClient.invalidateQueries({ queryKey: boardKeys.detail(orgId, id) })`.
- **Invalidate all filtered board lists**: `queryClient.invalidateQueries({ queryKey: boardKeys.lists() })`.
- **Reset on tenant switch / logout**: `queryClient.removeQueries({ queryKey: boardKeys.all })` or `queryClient.clear()`.
- **Multi-tenant rule**: Always include `orgId` / `userId` in keys if users can switch workspaces without a full document reload.

## 2. `staleTime` vs `gcTime` Calibration Matrix

| Domain Data Class | `staleTime` | `gcTime` | `refetchOnWindowFocus` | Rationale |
| --- | --- | --- | --- | --- |
| Live balances, inventory stock, booking locks | `0` – `5_000` ms | `5 * 60_000` ms | `true` | Must verify freshness on mount and tab focus |
| Collaborative tasks, comments, Kanban boards | `15_000` – `30_000` ms | `10 * 60_000` ms | `true` | Balances snappy navigation with background sync |
| User profile, workspace settings, permissions | `2 * 60_000` ms | `15 * 60_000` ms | `false` | Mutated via explicit actions that invalidate target keys |
| Reference tables (countries, currencies, static plans) | `30 * 60_000` ms | `60 * 60_000` ms | `false` | Near-immutable during a browser session |
| SSR hydrated initial queries | `>= 30_000` ms | `5 * 60_000` ms | domain-dependent | Prevents redundant immediate client refetch right after SSR hydration |

## 3. Smart HTTP Retry & Error Policy

```ts
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

export function shouldRetryHttpQuery(failureCount: number, error: unknown): boolean {
  if (error instanceof HttpError) {
    if (error.status >= 400 && error.status < 500 && error.status !== 408 && error.status !== 429) {
      return false; // Never retry deterministic 400/401/403/404/422 errors
    }
  }
  return failureCount < 2;
}
```

## 4. TanStack Query v5 vs SWR v2 Feature Equivalence

| Pattern | TanStack Query v5 | SWR v2 |
| --- | --- | --- |
| Key deduplication | Automatic across same `queryKey` | Automatic within `dedupingInterval` (default `2000ms`) |
| Optimistic mutation + rollback | `useMutation` (`onMutate` / `onError` / `onSettled`) | `useSWRMutation` or `mutate(key, fn, { optimisticData, rollbackOnError: true, revalidate: true })` |
| Keep previous page on transition | `placeholderData: keepPreviousData` | `keepPreviousData: true` |
| Infinite cursor scroll | `useInfiniteQuery` (`initialPageParam`, `getNextPageParam`, `maxPages`) | `useSWRInfinite(getKey, fetcher)` |
| Type-safe shared options | `queryOptions({ queryKey, queryFn, staleTime })` | Typed key factory + shared fetcher helper |
| Abort on unmount | `queryFn: ({ signal }) => fetch(url, { signal })` | Manual `AbortController` or custom fetcher middleware |

## 5. Optimistic Mutation Concurrency Pitfall (Overlapping Edits)

When a user rapidly triggers two mutations against the same list (e.g., dragging card A, then card B 100ms later):

- Only call `invalidateQueries` in `onSettled` when `queryClient.isMutating({ mutationKey }) === 1` (the last in-flight mutation for that resource) so the first mutation settling does not trigger a refetch that briefly snaps card B back before card B's POST finishes.
- Always return a fresh top-level object/array reference in `setQueryData((prev) => ...)` so structural sharing notifies every subscribed component cleanly.
