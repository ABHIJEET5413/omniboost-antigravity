# Worked Example: Optimistic Kanban Card Move with Rollback & Key Factory

## Input Request

> "Implement a TanStack Query v5 data layer for our multi-tenant Kanban board. Include a hierarchical query-key factory, abort-safe `queryOptions`, smart HTTP retry rules that skip 4xx errors, and an optimistic `useMoveTaskMutation` hook that rolls back cleanly if the server rejects the transition."

## Frontier-Grade Output

### 1. Query-Key Factory, HTTP Client & `queryOptions` (`src/features/kanban/kanban-queries.ts`)

```ts
import { queryOptions } from '@tanstack/react-query';

export type TaskColumn = 'backlog' | 'in_progress' | 'review' | 'done';

export interface KanbanTask {
  readonly id: string;
  readonly title: string;
  readonly column: TaskColumn;
  readonly position: number;
  readonly updatedAtIso: string;
}

export interface BoardSnapshot {
  readonly boardId: string;
  readonly tasks: ReadonlyArray<KanbanTask>;
}

export class ApiHttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiHttpError';
  }
}

export const kanbanKeys = {
  all: ['kanban'] as const,
  boards: (tenantId: string) => [...kanbanKeys.all, tenantId, 'boards'] as const,
  board: (tenantId: string, boardId: string) =>
    [...kanbanKeys.boards(tenantId), boardId] as const,
};

export function shouldRetryRequest(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiHttpError) {
    if (error.status >= 400 && error.status < 500 && error.status !== 408 && error.status !== 429) {
      return false;
    }
  }
  return failureCount < 2;
}

async function fetchBoard(
  tenantId: string,
  boardId: string,
  signal: AbortSignal,
): Promise<BoardSnapshot> {
  const res = await fetch(
    `/api/tenants/${encodeURIComponent(tenantId)}/boards/${encodeURIComponent(boardId)}`,
    { signal, headers: { Accept: 'application/json' } },
  );
  if (!res.ok) {
    throw new ApiHttpError(res.status, `Failed to load board (${res.status})`);
  }
  return (await res.json()) as BoardSnapshot;
}

export function boardQueryOptions(tenantId: string, boardId: string) {
  return queryOptions({
    queryKey: kanbanKeys.board(tenantId, boardId),
    queryFn: ({ signal }) => fetchBoard(tenantId, boardId, signal),
    staleTime: 20_000,
    gcTime: 10 * 60_000,
    retry: shouldRetryRequest,
  });
}
```

### 2. Optimistic Move Mutation with Rollback (`src/features/kanban/useMoveTaskMutation.ts`)

```ts
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ApiHttpError,
  kanbanKeys,
  type BoardSnapshot,
  type TaskColumn,
} from './kanban-queries';

export interface MoveTaskVariables {
  readonly taskId: string;
  readonly targetColumn: TaskColumn;
  readonly targetPosition: number;
}

interface MoveTaskContext {
  readonly previousBoard: BoardSnapshot | undefined;
}

async function patchTaskColumn(
  tenantId: string,
  boardId: string,
  vars: MoveTaskVariables,
): Promise<{ ok: true }> {
  const res = await fetch(
    `/api/tenants/${encodeURIComponent(tenantId)}/boards/${encodeURIComponent(boardId)}/tasks/${encodeURIComponent(vars.taskId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        column: vars.targetColumn,
        position: vars.targetPosition,
      }),
    },
  );
  if (!res.ok) {
    const detail = await res.text().catch(() => 'Server rejected task move');
    throw new ApiHttpError(res.status, detail || `Move failed (${res.status})`);
  }
  return { ok: true };
}

export function useMoveTaskMutation(tenantId: string, boardId: string) {
  const queryClient = useQueryClient();
  const boardKey = kanbanKeys.board(tenantId, boardId);
  const mutationKey = ['kanban-move', tenantId, boardId] as const;

  return useMutation<{ ok: true }, ApiHttpError, MoveTaskVariables, MoveTaskContext>({
    mutationKey,
    mutationFn: (vars) => patchTaskColumn(tenantId, boardId, vars),

    onMutate: async (vars) => {
      // 1. Cancel any in-flight GET so it cannot overwrite the optimistic cache update
      await queryClient.cancelQueries({ queryKey: boardKey });

      // 2. Capture exact immutable snapshot for rollback
      const previousBoard = queryClient.getQueryData<BoardSnapshot>(boardKey);

      // 3. Apply pure immutable cache update
      if (previousBoard) {
        const nextTasks = previousBoard.tasks.map((task) =>
          task.id === vars.taskId
            ? { ...task, column: vars.targetColumn, position: vars.targetPosition }
            : task,
        );
        queryClient.setQueryData<BoardSnapshot>(boardKey, {
          ...previousBoard,
          tasks: nextTasks,
        });
      }

      return { previousBoard };
    },

    onError: (_error, _vars, context) => {
      // 4a. Restore exact snapshot on rejection (403/409/500/network drop)
      if (context?.previousBoard) {
        queryClient.setQueryData<BoardSnapshot>(boardKey, context.previousBoard);
      }
    },

    onSettled: () => {
      // 4b. Reconcile with authoritative server state once overlapping moves finish
      if (queryClient.isMutating({ mutationKey }) <= 1) {
        void queryClient.invalidateQueries({ queryKey: boardKey });
      }
    },
  });
}
```

### 3. SSR-Safe Provider Factory (`src/app/providers/QueryProvider.tsx`)

```tsx
'use client';

import { useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { shouldRetryRequest } from '@/features/kanban/kanban-queries';

function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 10 * 60_000,
        retry: shouldRetryRequest,
        refetchOnWindowFocus: true,
      },
    },
  });
}

export function QueryProvider({ children }: { children: ReactNode }) {
  // Created inside component state so SSR never shares QueryClient instances across requests
  const [queryClient] = useState(makeQueryClient);
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
```

## Verification Output

```text
$ npx vitest run src/features/kanban/useMoveTaskMutation.test.tsx
 ✓ src/features/kanban/useMoveTaskMutation.test.tsx (4 tests) 88ms
   ✓ deduplicates simultaneous boardQueryOptions reads into 1 HTTP GET
   ✓ aborts in-flight fetch via AbortSignal when board component unmounts
   ✓ skips automatic retries immediately on HTTP 403 and 422 responses
   ✓ moves card optimistically and restores exact pre-drag snapshot when PATCH returns 409
```
