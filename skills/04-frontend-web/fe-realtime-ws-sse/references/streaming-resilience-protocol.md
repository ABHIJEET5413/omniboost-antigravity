# Browser Real-Time Streaming Protocol & Resilience Reference

## 1. Transport Selection Matrix (SSE vs. WebSockets vs. Fetch Stream)

| Criterion | Native `EventSource` (SSE) | `fetch()` ReadableStream (SSE) | WebSocket (`wss://`) |
| --- | --- | --- | --- |
| Directionality | Server -> Client only | Server -> Client only (POST body supported) | Full-duplex bidirectional |
| Protocol | Standard HTTP/1.1, HTTP/2, HTTP/3 | Standard HTTP/1.1, HTTP/2, HTTP/3 | Upgrade handshake (RFC 6455) |
| Custom Headers / POST | No (cookies only via `withCredentials`) | Yes (`Authorization`, custom headers, JSON body) | No headers in browser API (cookies or ticket) |
| Built-in `Last-Event-ID` | Yes (automatic on reconnect) | Manual header attachment | Manual `lastSeq` handshake |
| Binary Framing | Text/UTF-8 only (base64 overhead) | Arbitrary bytes / NDJSON / SSE | Native `ArrayBuffer` / `Blob` |
| Ideal Use Cases | Live notifications, build logs, status feeds | AI token streaming, authenticated POST streams | Collaborative editing, orderbooks, chat, multiplayer |

## 2. WebSocket Close Code Handling Policy

| Close Code | Meaning | Client Action |
| --- | --- | --- |
| `1000` | Normal Closure | Transition to `closed`; do NOT auto-reconnect |
| `1001` | Going Away (server deploy / restart) | Reconnect immediately with small jitter (`200ms–1,500ms`) |
| `1006` | Abnormal Closure (TCP drop, sleep, proxy cut) | Reconnect with full-jitter exponential backoff |
| `1008` / `1003` | Policy / Unsupported Data | Transition to `fatal`; log payload violation; stop retrying |
| `1011` / `1012` / `1013` | Server error / Restart / Try again later | Reconnect with exponential backoff (start `attempt >= 1`) |
| `4001` / `4401` | App-defined Unauthorized | Invoke single-flight auth refresh once; if denied, stop |
| `4003` / `4403` | App-defined Forbidden | Transition to `fatal`; surface permission banner |

## 3. Connection State Machine

```mermaid
stateDiagram-v2
    [*] --> idle
    idle --> connecting : connect()
    connecting --> open : onopen / headers 200
    connecting --> reconnecting : network error / timeout
    open --> open : data or pong resets watchdog
    open --> reconnecting : heartbeat timeout / 1006 / 1012
    open --> closed : user disconnect (1000)
    open --> fatal : close 1008 / 4003
    reconnecting --> connecting : jitter timer fired & navigator.onLine
    reconnecting --> closed : user disconnect
    fatal --> [*]
```

## 4. Truncated Exponential Backoff with Full Jitter

Formula (AWS Architecture Blog standard):

```text
ceilMs  = min(maxDelayMs, baseDelayMs * 2^attempt)
delayMs = floor(random() * ceilMs)
```

| Attempt | `base=500ms, cap=30000ms` Ceiling | Uniform Jitter Range |
| --- | --- | --- |
| `0` | `500ms` | `0ms – 500ms` |
| `1` | `1,000ms` | `0ms – 1,000ms` |
| `2` | `2,000ms` | `0ms – 2,000ms` |
| `3` | `4,000ms` | `0ms – 4,000ms` |
| `4` | `8,000ms` | `0ms – 8,000ms` |
| `5` | `16,000ms` | `0ms – 16,000ms` |
| `>= 6` | `30,000ms` | `0ms – 30,000ms` |

## 5. Gap Detection & Snapshot Resync Algorithm

1. Maintain `lastAppliedSeq: number` and an `inFlightDeltaQueue: Delta[]` while fetching a fresh REST snapshot.
2. When `incoming.seq === lastAppliedSeq + 1`, merge into frame buffer and advance `lastAppliedSeq`.
3. When `incoming.seq <= lastAppliedSeq`, discard as idempotent duplicate.
4. When `incoming.seq > lastAppliedSeq + 1` (gap detected), set `resyncing = true`, buffer new deltas, fetch `/api/snapshot` (returning `snapshotSeq`), replace base state, then replay buffered deltas where `delta.seq > snapshotSeq`.

## 6. Tab Visibility & Lifecycle Hygiene

- Avoid killing critical financial/alert streams when backgrounded, but downgrade UI flush cadence when `document.hidden === true` because `requestAnimationFrame` pauses in background tabs.
- For non-critical live dashboards, drop to coarse polling or close after `5 minutes` hidden and seamlessly resync on `visibilitychange === 'visible'`.
