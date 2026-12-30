# Protobuf Wire Compatibility, gRPC Status & tRPC Composition Reference

## 1. Protobuf v3 Wire-Compatibility Matrix

| Schema Modification | Wire Safe? | Reason / Rule |
| --- | --- | --- |
| Add new field with unused tag number | Yes | Unknown tags are ignored by older decoders; new decoders read default zero value |
| Delete field + add `reserved <tag>; reserved "<name>";` | Yes | Prevents accidental tag reuse in future commits |
| Rename a field (binary Protobuf only) | Yes (Binary), **No (ProtoJSON)** | JSON serialization uses camelCase field names; breaks JSON gateways |
| Change `int32` <-> `int64` / `uint32` / `bool` | Compatible with truncation risk | All use Varint wire type `0`, but negative `int32` sign-extends to 10 bytes |
| Change `int32` <-> `sint32` | **NO (Corrupts data)** | `sint32` uses ZigZag encoding; bit patterns decode to wrong integers |
| Change `string` <-> `bytes` | Only if valid UTF-8 | Both use wire type `2` (LEN); invalid UTF-8 fails string decode |
| Change singular `T` <-> `repeated T` | Primitive: safe; Message: merges | Unpacked vs packed encoding handled by proto3 decoders |
| Reuse a previously deleted tag number | **NO (Catastrophic)** | Rolling pods decode old payloads into wrong field semantics |

## 2. Canonical gRPC <-> tRPC <-> HTTP Status Mapping

| Failure Semantics | gRPC Code | tRPC Code | HTTP Equivalent | Safe to Retry? |
| --- | --- | --- | --- | --- |
| Schema / field validation failure | `INVALID_ARGUMENT` (3) | `BAD_REQUEST` | `400` | No |
| Missing/expired auth credentials | `UNAUTHENTICATED` (16) | `UNAUTHORIZED` | `401` | Only after token refresh |
| Authenticated, lacks permission | `PERMISSION_DENIED` (7) | `FORBIDDEN` | `403` | No |
| Resource does not exist | `NOT_FOUND` (5) | `NOT_FOUND` | `404` | No |
| Duplicate unique entity creation | `ALREADY_EXISTS` (6) | `CONFLICT` | `409` | No |
| System state blocks op (e.g. out of stock) | `FAILED_PRECONDITION` (9) | `PRECONDITION_FAILED` | `412` | No |
| Rate limit / quota exhausted | `RESOURCE_EXHAUSTED` (8) | `TOO_MANY_REQUESTS` | `429` | Yes (with `Retry-After`) |
| Caller aborted request | `CANCELLED` (1) | `CLIENT_CLOSED_REQUEST` | `499` | Caller decides |
| RPC deadline expired | `DEADLINE_EXCEEDED` (4) | `TIMEOUT` | `504` | Idempotent ops only |
| Transient upstream disconnect | `UNAVAILABLE` (14) | `SERVICE_UNAVAILABLE` | `503` | Idempotent ops w/ jitter |
| Unhandled bug / invariant violation | `INTERNAL` (13) | `INTERNAL_SERVER_ERROR` | `500` | No |

## 3. Deadline Budget Propagation Rules

1. **Edge Entry**: API gateway attaches `grpc-timeout` (e.g., `2500m` = 2.5s) from route SLO budget.
2. **Remaining Budget Check**: Inside each service hop, inspect `remaining = deadline - now()`. If `remaining < 50ms`, fail fast with `DEADLINE_EXCEEDED` instead of starting doomed DB I/O.
3. **Database Tie-In**: Pass the same context or `SET LOCAL statement_timeout` derived from `remaining - 30ms` so Postgres aborts queries when the caller disconnects.
4. **Never Extend Deadlines**: Downstream hops may tighten a deadline (`min(parentDeadline, now + 500ms)`), never lengthen it beyond the caller's budget.

## 4. Streaming Flow-Control & Keepalive Defaults

- **Unary / Streaming Frame Cap**: `grpc.max_receive_message_length = 4 * 1024 * 1024` (4 MiB). For payloads larger than 4 MiB, chunk into `64 KiB` frames or switch to presigned object storage transfers.
- **Node.js Backpressure Pattern**: When `call.write(msg)` returns `false`, pause upstream iterator and `await once(call, 'drain')` (racing against `call.cancelled` / `close` to prevent deadlocks).
- **Client Keepalive Parameters**: `grpc.keepalive_time_ms: 30000`, `grpc.keepalive_timeout_ms: 10000`, `grpc.keepalive_permit_without_calls: 0`. Always match server `GRPC_ARG_HTTP2_MIN_RECV_PING_INTERVAL_WITHOUT_DATA_MS` (`<= 20000`).

## 5. tRPC Procedure Composition Checklist

- Use `superjson` only when Date/BigInt/Map fidelity is needed across TS monorepo clients; never leak class instances or ORM proxies.
- Attach correlation `requestId` and authenticated `actor` in `createContext`; enforce narrow context typing inside `authedProcedure = t.procedure.use(...)` so downstream handlers receive `ctx.actor: Actor` (non-null by construction).
- Co-locate router namespaces by domain aggregate (`inventoryRouter`, `shipmentRouter`) and export `type AppRouter = typeof appRouter` solely as a TypeScript `import type` to client packages so zero server code enters browser bundles.

## 6. Mandatory CI Compatibility Commands (`buf` & `tsc`)

```bash
buf lint proto/
buf breaking proto/ --against '.git#branch=main'
buf generate proto/
git diff --exit-code src/generated/proto/
pnpm --filter @acme/api-router --filter @acme/web-client exec tsc --noEmit
```

- Enforce `breaking: { use: [WIRE_JSON] }` inside `buf.yaml` whenever Connect/gRPC-Gateway JSON endpoints are exposed publicly; use `WIRE` only for strictly internal binary-only service meshes.
- Pin `buf`, `protoc-gen-es`, and `@trpc/server` major/minor versions in lockfiles so generated stubs stay byte-for-byte deterministic across developer machines and CI runners.
