---
name: be-rpc-trpc-grpc
category: 05-backend-apis
tags: [grpc, protobuf, trpc, wire-compatibility, streaming-backpressure]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Engineers wire-safe Protobuf/gRPC services and end-to-end typed tRPC routers covering field-number
  evolution, deadline propagation, streaming flow-control backpressure, canonical status mapping,
  and composable procedure middleware. Use when authoring .proto v3 schemas, enforcing buf breaking
  compatibility rules, propagating gRPC deadlines across microservices, tuning gRPC streaming
  backpressure, mapping gRPC error codes, or building typed tRPC routers and middleware chains.
  Do not use when designing public OpenAPI 3.1 REST APIs (use be-rest-openapi-contracts),
  building GraphQL SDL schemas or DataLoaders (use be-graphql-schema-resolvers), streaming browser
  WebSocket or SSE feeds (use be-realtime-websockets), delivering signed HTTP webhooks (use
  be-webhooks-idempotency), or orchestrating BullMQ/SQS async workers (use be-background-jobs-queues).
---

# Strongly-Typed RPC Engineering (gRPC/Protobuf & tRPC)

Build low-latency, schema-checked RPC boundaries where binary wire compatibility never breaks during rolling deployments and TypeScript monorepo clients share exact procedure contracts.

## Pre-Flight Inspection Gate

Inspect the workspace before defining `.proto` messages or tRPC routers:

1. **Detect RPC Stack & Codegen Pipeline**: Inspect `buf.yaml`, `buf.gen.yaml`, `proto/`, `go.mod`, `Cargo.toml`, or `package.json` (`@trpc/server`, `@grpc/grpc-js`, `connectrpc`, `tonic`, `google.golang.org/grpc`) to confirm protocol version and stub generator.
2. **Verify Transport & Proxy Topology**: Confirm whether HTTP/2 end-to-end (ALB/Envoy/Linkerd) is active for gRPC, or whether browser clients require Connect/gRPC-Web or tRPC over HTTP batching.
3. **Check Existing Status & Error Envelopes**: Locate shared error-mapping interceptors (`google.rpc.Status` / `ErrorInfo` or `TRPCError` formatter) and trace-context headers (`traceparent`, `x-request-id`).

## Deterministic Execution Protocol

Apply this workflow for gRPC and tRPC services (refer to [references/protobuf-wire-compat-trpc-guide.md](references/protobuf-wire-compat-trpc-guide.md) for wire rules and status mappings):

1. **Preserve Protobuf Wire Compatibility Strictly**:
   - Version packages explicitly (`package acme.inventory.v1;`) and wrap every RPC input/output in dedicated messages (`ReserveStockRequest` / `ReserveStockResponse`) so fields can be added without breaking signatures.
   - Reserve deleted field tags and names permanently (`reserved 4, 9 to 11; reserved "legacy_sku";`); never reuse a retired tag number or switch between incompatible wire types (`int32` vs `string`, `sint32` vs `int32`).
   - Start every enum with `<ENUM_NAME>_UNSPECIFIED = 0` so absent fields on the wire are distinguishable from explicit domain states.
2. **Enforce Deadline Propagation & Cancellation**:
   - Reject or clamp incoming gRPC calls lacking a deadline via a unary/stream server interceptor (e.g., default ceiling `5s`), and forward remaining deadline context (`ctx`) to every downstream DB query and RPC hop.
   - Short-circuit work immediately when `ctx.Err()` / `AbortSignal.aborted` fires so cancelled upstream requests never exhaust downstream connection pools.
3. **Control Streaming Backpressure & Message Bounds**:
   - Cap maximum inbound/outbound frame sizes (`MaxRecvMsgSize <= 4 MiB` unless explicitly justified for chunked streaming) and enforce explicit flow control (`stream.write()` checking return boolean and awaiting `'drain'` in Node, bounded channel buffer `<= 64` frames in Go/Rust).
   - Configure HTTP/2 keepalive timers conservatively (`keepalive_time >= 30s`, `keepalive_timeout = 10s`) to avoid `ENHANCE_YOUR_CALM` (`GOAWAY`) disconnects from load balancers.
4. **Map Domain Errors to Canonical RPC Status Codes**:
   - Use exact gRPC codes (`INVALID_ARGUMENT`, `NOT_FOUND`, `ALREADY_EXISTS`, `FAILED_PRECONDITION`, `DEADLINE_EXCEEDED`, `RESOURCE_EXHAUSTED`, `UNAVAILABLE`) with structured `google.rpc.ErrorInfo` details; never lump failures into `UNKNOWN`.
   - Retry only idempotent calls on `UNAVAILABLE` or `DEADLINE_EXCEEDED` using jittered backoff.
5. **Compose Typed tRPC Routers & Middleware Chains**:
   - Separate `publicProcedure`, `authedProcedure`, and `tenantAdminProcedure` using reusable `.use()` middlewares that narrow `ctx` types cleanly (avoiding non-null assertions inside resolvers).
   - Validate every `.input(...)` and `.output(...)` boundary with strict Zod schemas and map domain exceptions cleanly to `TRPCError` codes (`BAD_REQUEST`, `UNAUTHORIZED`, `FORBIDDEN`, `CONFLICT`, `PRECONDITION_FAILED`).
6. **Automate Contract Compatibility Gates**:
   - Run `buf lint` and `buf breaking --against '.git#branch=main'` for Protobuf, and `tsc --noEmit` across server + client workspace packages for tRPC.

## Quantitative & Structural Guardrails

- **Zero Wire-Breaking Diffs**: `buf breaking` exits `0` against the release branch; 100% of removed Protobuf fields have `reserved` tags and names.
- **100% Bounded RPC Deadlines**: Every outbound gRPC call sets an explicit deadline (`<= 5s` for interactive unary RPCs); downstream calls subtract hop overhead before propagating.
- **Bounded Stream Memory**: Server/bidirectional streaming handlers maintain `<= 64` buffered messages in memory and pause producers whenever transport write buffers signal backpressure.
- **Explicit Enum Zero Sentinel**: 100% of `.proto` enums define `0` as `*_UNSPECIFIED` and reject `0` on required write fields with `INVALID_ARGUMENT`.
- **Zero Unvalidated tRPC Inputs**: Every tRPC `.mutation()` and parameterized `.query()` declares a Zod `.input(...)` schema and returns zero raw ORM entity objects directly without `.output(...)` projection or DTO mapping.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Reusing a deleted Protobuf field number or changing a field from `int32` to `sint32` / `string` in-place (silently corrupts binary decoding across rolling pods).
- **Strictly Forbidden**: Using `google.protobuf.Empty` as a shared RPC request/response type on evolving services (prevents adding parameters later without breaking callers).
- **Strictly Forbidden**: Spawning unbounded goroutines or looping `call.write(chunk)` without awaiting `'drain'` backpressure on gRPC streams (triggers OOM under slow consumers).
- **Strictly Forbidden**: Returning gRPC `INTERNAL` or `UNKNOWN` for client validation errors (`INVALID_ARGUMENT`) or missing records (`NOT_FOUND`).
- **Strictly Forbidden**: Calling downstream gRPC/SQL operations with `context.Background()` instead of the incoming request context, detaching cancellation and leaking zombie work.

## Progressive References & Worked Example

- Protobuf wire compatibility table, gRPC/tRPC code matrix & streaming backpressure rules: [references/protobuf-wire-compat-trpc-guide.md](references/protobuf-wire-compat-trpc-guide.md)
- Complete `.proto` v3 + Go/TS deadline interceptor + tRPC middleware walkthrough: [examples/inventory-grpc-trpc-walkthrough.md](examples/inventory-grpc-trpc-walkthrough.md)
