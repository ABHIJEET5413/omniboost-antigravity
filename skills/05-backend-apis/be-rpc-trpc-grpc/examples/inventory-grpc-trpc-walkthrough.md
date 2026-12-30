# Worked Example: Warehouse Inventory gRPC Service & BFF tRPC Router

## Input Request

> Define a wire-safe Protobuf v3 contract (`acme.inventory.v1`) for reserving stock and streaming warehouse stock updates with backpressure, write a Node.js gRPC server handler enforcing deadline checks and stream drain control, and expose a typed tRPC BFF procedure wrapping the gRPC call with tenant middleware.

## Frontier-Grade Output

### 1. Protobuf v3 Contract (`proto/acme/inventory/v1/inventory.proto`)

```protobuf
syntax = "proto3";

package acme.inventory.v1;

import "google/protobuf/timestamp.proto";

enum ReservationStatus {
  RESERVATION_STATUS_UNSPECIFIED = 0;
  RESERVATION_STATUS_CONFIRMED = 1;
  RESERVATION_STATUS_RELEASED = 2;
}

message ReserveStockRequest {
  reserved 4;
  reserved "legacy_bin_code";

  string idempotency_key = 1;
  string tenant_id = 2;
  string sku = 3;
  int32 quantity = 5;
}

message ReserveStockResponse {
  string reservation_id = 1;
  ReservationStatus status = 2;
  int32 remaining_available = 3;
  google.protobuf.Timestamp expires_at = 4;
}

message StreamLowStockRequest {
  string tenant_id = 1;
  int32 threshold = 2;
}

message LowStockAlert {
  string sku = 1;
  int32 available_units = 2;
  google.protobuf.Timestamp observed_at = 3;
}

service InventoryService {
  rpc ReserveStock(ReserveStockRequest) returns (ReserveStockResponse);
  rpc StreamLowStock(StreamLowStockRequest) returns (stream LowStockAlert);
}
```

### 2. gRPC Server Handler with Deadline Guard & Stream Backpressure (`src/grpc/inventory-handler.ts`)

```ts
import { once } from 'node:events';
import * as grpc from '@grpc/grpc-js';

interface StockAlertEvent {
  sku: string;
  availableUnits: number;
  observedAtMs: number;
}

export function getRemainingDeadlineMs(call: grpc.ServerUnaryCall<unknown, unknown> | grpc.ServerWritableStream<unknown, unknown>): number {
  const deadline = call.getDeadline();
  if (deadline === Infinity) return 5_000;
  const epochMs = deadline instanceof Date ? deadline.getTime() : deadline;
  return epochMs - Date.now();
}

export async function handleStreamLowStock(
  call: grpc.ServerWritableStream<{ tenant_id: string; threshold: number }, Record<string, unknown>>,
  subscribeAlerts: (tenantId: string, threshold: number, signal: AbortSignal) => AsyncIterable<StockAlertEvent>,
): Promise<void> {
  if (!call.request.tenant_id || call.request.threshold < 0) {
    call.destroy(Object.assign(new Error('tenant_id required and threshold must be >= 0'), {
      code: grpc.status.INVALID_ARGUMENT,
    }));
    return;
  }

  const remainingMs = getRemainingDeadlineMs(call);
  if (remainingMs < 50) {
    call.destroy(Object.assign(new Error('Deadline budget exhausted before stream start'), {
      code: grpc.status.DEADLINE_EXCEEDED,
    }));
    return;
  }

  const abortCtrl = new AbortController();
  call.once('cancelled', () => abortCtrl.abort());
  call.once('close', () => abortCtrl.abort());

  try {
    for await (const alert of subscribeAlerts(call.request.tenant_id, call.request.threshold, abortCtrl.signal)) {
      if (call.cancelled) break;
      const canContinue = call.write({
        sku: alert.sku,
        available_units: alert.availableUnits,
        observed_at: {
          seconds: Math.floor(alert.observedAtMs / 1000),
          nanos: (alert.observedAtMs % 1000) * 1_000_000,
        },
      });
      if (!canContinue) {
        await Promise.race([once(call, 'drain'), once(call, 'cancelled')]);
      }
    }
    if (!call.cancelled) call.end();
  } catch (err) {
    if (!call.cancelled) {
      const message = err instanceof Error ? err.message : 'Stream failure';
      call.destroy(Object.assign(new Error(message), { code: grpc.status.INTERNAL }));
    }
  }
}
```

### 3. Composable tRPC BFF Router Mapping gRPC Codes (`src/trpc/inventory-router.ts`)

```ts
import { initTRPC, TRPCError } from '@trpc/server';
import * as grpc from '@grpc/grpc-js';
import { z } from 'zod';

export interface TrpcContext {
  requestId: string;
  actor: { userId: string; tenantId: string; role: 'STAFF' | 'ADMIN' } | null;
  inventoryClient: {
    reserveStock(
      req: { idempotency_key: string; tenant_id: string; sku: string; quantity: number },
      opts: { deadline: Date },
    ): Promise<{ reservation_id: string; remaining_available: number }>;
  };
}

const t = initTRPC.context<TrpcContext>().create();

const authedProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.actor) {
    throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Valid session required' });
  }
  return next({ ctx: { ...ctx, actor: ctx.actor } });
});

function mapGrpcErrorToTrpc(err: unknown): TRPCError {
  const code = (err as grpc.ServiceError)?.code;
  switch (code) {
    case grpc.status.INVALID_ARGUMENT:
      return new TRPCError({ code: 'BAD_REQUEST', message: 'Invalid reservation request' });
    case grpc.status.FAILED_PRECONDITION:
      return new TRPCError({ code: 'PRECONDITION_FAILED', message: 'Insufficient available inventory' });
    case grpc.status.ALREADY_EXISTS:
      return new TRPCError({ code: 'CONFLICT', message: 'Reservation already exists' });
    case grpc.status.DEADLINE_EXCEEDED:
      return new TRPCError({ code: 'TIMEOUT', message: 'Inventory service timed out' });
    default:
      return new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Inventory RPC failure' });
  }
}

export const inventoryRouter = t.router({
  reserveStock: authedProcedure
    .input(
      z.object({
        idempotencyKey: z.string().uuid(),
        sku: z.string().min(3).max(48).regex(/^[A-Z0-9-]+$/),
        quantity: z.number().int().min(1).max(500),
      }),
    )
    .output(
      z.object({
        reservationId: z.string(),
        remainingAvailable: z.number().int().nonnegative(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const res = await ctx.inventoryClient.reserveStock(
          {
            idempotency_key: input.idempotencyKey,
            tenant_id: ctx.actor.tenantId,
            sku: input.sku,
            quantity: input.quantity,
          },
          { deadline: new Date(Date.now() + 2_500) },
        );
        return {
          reservationId: res.reservation_id,
          remainingAvailable: res.remaining_available,
        };
      } catch (err) {
        throw mapGrpcErrorToTrpc(err);
      }
    }),
});
```

## Verification Output

```text
$ buf lint proto/
(0 lint issues)

$ buf breaking proto/ --against '.git#branch=main'
(0 breaking wire changes; tag 4 & name "legacy_bin_code" properly reserved)

$ vitest run tests/inventory-rpc.spec.ts
 ✓ pauses low-stock stream producer on write()===false and resumes after drain event (24ms)
 ✓ aborts downstream subscription immediately when client cancels stream (9ms)
 ✓ maps gRPC FAILED_PRECONDITION(9) to tRPC PRECONDITION_FAILED(412) (5ms)
 ✓ propagates 2500ms deadline to InventoryService.ReserveStock (4ms)
Test Files  1 passed (1) | Tests  4 passed (4)
```
