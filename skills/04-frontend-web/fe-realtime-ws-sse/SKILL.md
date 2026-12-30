---
name: fe-realtime-ws-sse
category: 04-frontend-web
tags: [websockets, sse, eventsource, streaming, reconnection]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Builds fault-tolerant browser real-time streaming clients over SSE and
  WebSockets with jittered exponential backoff, heartbeat liveness watchdogs,
  cursor resumption, and frame-coalesced UI updates. Use when choosing
  EventSource vs WebSocket transports, engineering truncated exponential backoff
  with full jitter reconnects, detecting zombie sockets via ping/pong
  heartbeats, resuming streams with Last-Event-ID or sequence cursors, or
  batching bursty socket deltas onto requestAnimationFrame buffers. Do not use
  when caching standard REST or GraphQL queries (use fe-server-state-caching),
  persisting offline mutation outboxes in IndexedDB (use
  fe-pwa-offline-storage), structuring global Zustand/Redux client state (use
  fe-state-management), handling HttpOnly cookie auth refreshes (use
  fe-auth-session-ux), or rendering Canvas2D/WebGL data visualizations (use
  fe-data-viz-canvas).
---

# Frontend Real-Time Streaming (WebSockets & SSE)

Treat every browser network transport as ephemeral: select the simplest protocol that fits message directionality, detect half-open connections deterministically, and coalesce burst arrivals so high-frequency streams never freeze the main thread.

## Pre-Flight Inspection Gate

Inspect transport topology, server contracts, and throughput bounds prior to writing socket hooks:

1. **Determine Directionality & Proxy Constraints**: Verify whether traffic is server-to-client push only (prefer HTTP/2+ SSE `EventSource` or `fetch` streaming) or full-duplex low-latency messaging (use WebSockets). Check whether corporate proxies or serverless gateways terminate idle connections after `30s–60s`.
2. **Audit Resume Semantics**: Confirm whether the backend emits monotonic event IDs (`id:` in SSE or `seq` numbers in WebSocket envelopes) and supports snapshot resync when a client falls behind the replay buffer window.
3. **Quantify Peak Burst Rate**: Estimate peak messages per second (`msg/s`) and payload size. Any feed exceeding `20 msg/s` requires frame-level batching before touching React/Vue/Svelte component state.
4. **Verify Auth Transport**: Confirm whether auth uses same-origin cookies (`withCredentials: true` on `EventSource`) or short-lived single-use connection tickets—never embed long-lived JWTs in WebSocket query strings where proxy logs capture them.

## Deterministic Execution Protocol

Implement streaming transports in strict resilience order using [streaming-resilience-protocol.md](references/streaming-resilience-protocol.md):

1. **Model an Explicit Connection State Machine**:
   - Track exact states: `idle` -> `connecting` -> `open` -> `reconnecting(attempt, nextRetryMs)` -> `closed` (user-initiated) or `fatal` (non-retryable close code such as `4001` unauthorized / `4003` forbidden).
   - Expose connection health and staleness timestamp to UI indicators ("Live", "Reconnecting in 4s...", "Offline — Showing stale data").
2. **Implement Truncated Exponential Backoff with Full Jitter**:
   - Compute reconnect delay as `Math.random() * Math.min(maxDelayMs, baseDelayMs * 2 ** attempt)` (e.g., `base = 500ms`, `cap = 30,000ms`) to prevent thundering-herd reconnect storms after server restarts.
   - Reset `attempt = 0` only after the socket stays open past a stability threshold (e.g., `5,000ms`), not immediately on `onopen`, preventing tight flap loops.
   - Pause reconnect timers while `navigator.onLine === false` and trigger an immediate jittered attempt on the window `online` event.
3. **Wire Heartbeat Liveness & Sequence Resumption**:
   - Enforce an inactivity watchdog timer (`heartbeatIntervalMs + graceMs`, e.g. `25s + 10s`): if neither data nor `pong`/heartbeat comment arrives before deadline, explicitly close and reconnect the zombie socket.
   - Persist the latest acknowledged `Last-Event-ID` (SSE) or monotonic `lastSeq` (WebSocket). On reconnect, pass the cursor to request missed deltas; if server responds with a gap/expired cursor, fetch a full REST snapshot before re-applying buffered deltas.
4. **Coalesce High-Frequency UI Updates**:
   - Push incoming parsed frames into a mutable ring/map buffer outside framework state (`useRef` or module queue).
   - Schedule a single `requestAnimationFrame` flush (or `50ms–100ms` throttle for tabular grids) that commits merged deltas in one batched state update.
   - Guarantee deterministic cleanup (`AbortController` / `ws.close(1000)` + `clearTimeout` + `cancelAnimationFrame`) on component unmount or route change.

## Quantitative & Structural Guardrails

- **Backoff Bounds**: Base delay `500ms–1,000ms`, ceiling `30,000ms`, mandatory full or equal jitter (`0` synchronized fixed-interval retries).
- **Liveness Watchdog**: Heartbeat timeout `<= 45,000ms` (must be strictly shorter than load-balancer idle timeout, typically `60s`).
- **UI Flush Ceiling**: Maximum `60` UI commits/sec (`requestAnimationFrame`) for animations/tickers, or `<= 10` commits/sec for dense tables—never trigger `setState` per raw packet on feeds `> 20 msg/s`.
- **Bounded Memory Buffer**: Cap client-side event history ring buffers (e.g., `maxItems <= 1,000`) to prevent unbounded heap growth during 8-hour tab sessions.
- **Zero Zombie Listeners**: 100% of sockets, `EventSource` instances, timers, and `online` listeners must dispose on unmount/abort.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Reconnecting on a fixed `setInterval(connect, 1000)` without exponential backoff and jitter, which DDoS-es recovering origins.
- **Strictly Forbidden**: Calling `setMessages(prev => [...prev, msg])` synchronously inside `ws.onmessage` for high-throughput streams without batching and max-length trimming.
- **Strictly Forbidden**: Retrying indefinitely on terminal auth/protocol close codes (`4001`, `4003`, `4401`, `1008`) instead of transitioning to `fatal` or triggering a single session refresh.
- **Strictly Forbidden**: Passing bearer JWT tokens in `?token=...` WebSocket URLs when same-origin cookies or short-lived single-use upgrade tickets are available.
- **Strictly Forbidden**: Opening duplicate socket instances per child component instead of multiplexing topics over one shared singleton connection per origin.

## Progressive References & Worked Example

- SSE vs WebSocket decision matrix, close-code taxonomy & reconnect math: [references/streaming-resilience-protocol.md](references/streaming-resilience-protocol.md)
- Production multiplexed WebSocket/SSE client with jittered backoff, heartbeat & rAF batching: [examples/orderbook-sse-ws-client.md](examples/orderbook-sse-ws-client.md)
