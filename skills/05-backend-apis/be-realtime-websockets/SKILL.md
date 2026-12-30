---
name: be-realtime-websockets
category: 05-backend-apis
tags: [websockets, sse, redis-pubsub, backpressure]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Architects horizontally scalable backend WebSocket and Server-Sent Events (SSE) hubs with Redis
  Pub/Sub fan-out, upgrade-handshake authentication, heartbeat ping/pong eviction, slow-consumer
  backpressure buffers, room ACLs, and graceful sticky-session draining.
  Use when designing backend WebSocket gateways or SSE streaming endpoints, scaling multi-node
  room broadcasts via Redis Pub/Sub or Streams, securing WebSocket upgrade handshakes, evicting
  zombie sockets with ping/pong heartbeats, bounding slow-consumer outbound queues, enforcing
  channel/room authorization, or draining stateful connections during deployments.
  Do not use when coding browser WebSocket/EventSource client reconnect hooks (use
  fe-realtime-ws-sse), building Redis entity caches or stampede prevention (use
  be-caching-redis-patterns), exposing unary or streaming gRPC/tRPC APIs (use be-rpc-trpc-grpc),
  verifying outbound HTTP webhook deliveries (use be-webhooks-idempotency), or tuning general
  Node.js Express/Fastify HTTP servers (use be-node-express-fastify).
---

# Scalable Backend WebSocket & SSE Realtime Hubs

Stateful push servers fail silently under memory exhaustion when zombie sockets accumulate, slow mobile clients bloat outbound kernel buffers, or rolling deploys sever thousands of sockets simultaneously. Every realtime gateway must separate authentication from message routing, bound per-socket memory strictly, fan out horizontally across pods, and drain gracefully with jittered client reconnects.

## Pre-Flight Inspection Gate

Inspect transport topology, proxy limits, and broker architecture before implementing realtime endpoints:

1. **Transport Fit Verification**: Confirm whether traffic is unidirectional server-to-client (prefer **SSE** over HTTP/2 with native `Last-Event-ID` resume and stateless proxy compatibility) or bidirectional low-latency messaging (use **WebSocket** RFC 6455).
2. **Reverse Proxy & Load Balancer Settings**: Inspect NGINX / Envoy / AWS ALB timeouts (`proxy_read_timeout`, idle timeout `>= 60s`), `Upgrade`/`Connection` forwarding, HTTP/2 multiplexing for SSE (`X-Accel-Buffering: no`), and sticky-session cookie policy (needed for Socket.IO HTTP long-polling fallback).
3. **File Descriptor & Memory Budget**: Inspect `ulimit -n` (`>= 65535`), V8 `--max-old-space-size` / OS memory limit, and per-socket RAM footprint (`~15–40 KB` per idle WebSocket) to calculate safe max concurrent connections per pod.
4. **Horizontal Fan-Out Broker**: Verify dedicated Redis Pub/Sub (ephemeral at-most-once fan-out) vs Redis Streams / NATS JetStream (ordered replay for `Last-Event-ID` gap recovery).

## Deterministic Execution Protocol

Build realtime hubs in five deterministic layers (consult [references/realtime-hub-backpressure-playbook.md](references/realtime-hub-backpressure-playbook.md)):

1. **Authenticate on Upgrade & Enforce Room-Level ACLs**:
   - Validate an opaque short-lived ticket (`<= 30s` single-use token minted via authenticated REST endpoint) or `HttpOnly` session cookie + strict `Origin` header allowlist inside the HTTP `upgrade` handler—never pass long-lived JWTs in URL query strings where proxies log them.
   - Authorize every `subscribe(roomId)` command against server-side tenant/room membership before adding the socket to the room registry; re-check or publish revocation events on membership removal.
2. **Evict Zombie Connections via Protocol Heartbeats**:
   - Send WebSocket RFC 6455 `ping` frames (or SSE `: heartbeat\n\n` comments) every `25s–30s`.
   - Track `isAlive` per connection; immediately `terminate()` sockets missing `pong` after `1` missed interval (`<= 60s` max zombie lifetime) and clean up every room/user map reference inside the `close` handler to guarantee zero map leaks.
3. **Bound Slow-Consumer Backpressure & Inbound Abuse**:
   - Enforce `maxPayload <= 64 KB` on inbound WebSocket frames and per-connection inbound message rate limits (`e.g. 20 msg/s`, closing with RFC 6455 code `1008` Policy Violation on abuse).
   - Check `socket.bufferedAmount` before every `send()`. Apply a tiered backpressure policy: drop non-critical ephemeral frames (e.g., cursor/typing ticks) above `64 KB`, and disconnect chronically stalled consumers (`bufferedAmount > 512 KB` for `> 5s`) with close code `1013` / `4008` so one throttled client cannot OOM the hub.
4. **Scale Horizontally with Redis Pub/Sub or Streams**:
   - Maintain local in-memory `Map<roomId, Set<Socket>>` per pod; subscribe the pod's dedicated Redis subscriber client only to rooms with `>= 1` local member (`SUBSCRIBE` on `0 -> 1`, `UNSUBSCRIBE` on `1 -> 0`).
   - Tag published envelopes with `originNodeId` or route all broadcasts through the broker so local and remote subscribers receive identical ordered payloads without duplicate echo loops.
   - For SSE, emit monotonic `id: <streamId>` fields and honor `Last-Event-ID` on reconnect by replaying bounded history (`<= 500` events / `5m` window) from Redis Streams.
5. **Drain Stateful Pods Gracefully Without Reconnect Storms**:
   - On `SIGTERM`, flip readiness probes to `503` (stop new upgrades), emit an application `reconnect_soon` advisory with randomized client backoff (`0–15s`), and close active sockets in staggered waves (`code 1001 Going Away`, e.g., `10%` of sockets per second) before `terminationGracePeriodSeconds` elapses.

## Quantitative & Structural Guardrails

- **Heartbeat Eviction SLA**: Half-open/dead TCP sockets detected and reclaimed within `<= 60s` (`25s–30s` ping interval + `1` miss threshold).
- **Per-Socket Backpressure Cap**: Hard outbound `bufferedAmount` disconnect ceiling `<= 512 KB`; inbound frame `maxPayload <= 64 KB`.
- **Zero Map Leaks**: After `10,000` connect/subscribe/disconnect cycles, active entries in `roomsById`, `socketsByUser`, and Redis `PUBSUB CHANNELS` return to `0` (`heapUsed` drift `< 5%`).
- **Staggered Drain Rate**: During `SIGTERM`, socket closure spreads across `10s–30s` with `code 1001` so reconnect QPS across remaining pods stays `< 2x` steady state.
- **Origin & Auth Enforcement**: `100%` of unauthorized or cross-origin upgrade attempts rejected with HTTP `401`/`403` before switching protocols (`101`).

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Accepting long-lived bearer JWTs in WebSocket URL query strings (`wss://api.example.com/ws?token=eyJ...`), exposing credentials in reverse-proxy access logs and browser history.
- **Strictly Forbidden**: Calling `ws.send(data)` blindly in a fan-out loop without checking `ws.readyState === OPEN` and `ws.bufferedAmount` (triggers silent unbounded RAM growth and OOM kills).
- **Strictly Forbidden**: Broadcasting events solely to an in-memory `Set` when running `> 1` backend replica without a cross-node Pub/Sub or Streams broker.
- **Strictly Forbidden**: Reusing a single Redis client connection for both `SUBSCRIBE` mode and normal commands (`PUBLISH`/`GET`), which fails with protocol state errors.
- **Strictly Forbidden**: Calling `process.exit(0)` immediately on `SIGTERM` and dropping all active WebSocket connections simultaneously (triggers a thundering-herd reconnect storm against auth/DB).

## Progressive References & Worked Example

- WebSocket vs SSE matrix, RFC 6455 close codes, NGINX/ALB tuning & backpressure playbook: [references/realtime-hub-backpressure-playbook.md](references/realtime-hub-backpressure-playbook.md)
- Complete worked implementation (Node.js `ws` gateway + Redis Pub/Sub room fan-out + backpressure + staggered `SIGTERM` drain): [examples/ws-redis-fanout-hub-walkthrough.md](examples/ws-redis-fanout-hub-walkthrough.md)
