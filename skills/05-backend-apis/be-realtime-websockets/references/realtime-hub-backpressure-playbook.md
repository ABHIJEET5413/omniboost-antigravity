# Realtime WebSocket & SSE Hub Scaling & Backpressure Playbook

## 1. WebSocket vs Server-Sent Events (SSE) Decision Matrix

| Dimension | WebSocket (RFC 6455) | Server-Sent Events (`text/event-stream`) |
| --- | --- | --- |
| Directionality | Full-duplex bidirectional frames | Server -> Client push (Client -> Server uses regular HTTP POST) |
| Protocol multiplexing | Dedicated TCP socket per tab | Multiplexes over HTTP/2 (`<= 100` streams per TCP connection) |
| Native reconnect & gap replay | Custom client logic required | Built-in `EventSource` retry + `Last-Event-ID` header |
| Binary payloads | Native binary frames (Protobuf/MsgPack) | UTF-8 text only (Base64 overhead for binary) |
| Proxy / corporate firewall friction | Requires `Upgrade` support + long idle timeouts | Standard HTTP response; set `X-Accel-Buffering: no`, `Cache-Control: no-cache` |
| Ideal use cases | Collaborative editing, multiplayer lobbies, trading ticks | Notifications, LLM token streaming, live order status, dashboards |

## 2. Secure WebSocket Handshake Sequence

```mermaid
sequenceDiagram
    participant Client as Browser Client
    participant API as REST Auth API
    participant Redis as Redis Ephemeral Store
    participant Hub as WS Gateway Pod

    Client->>API: POST /v1/ws-tickets (Cookie or Bearer Auth)
    API->>Redis: SET ws:ticket:<rand> {userId,tenantId} EX 30
    API-->>Client: 201 {ticket, wsUrl}
    Client->>Hub: GET /ws (Origin check + Sec-WebSocket-Protocol: ticket.<rand>)
    Hub->>Redis: GETDEL ws:ticket:<rand>
    alt Ticket invalid, expired, or Origin untrusted
        Hub-->>Client: HTTP 401/403 (reject before 101 Upgrade)
    else Ticket valid
        Hub-->>Client: HTTP 101 Switching Protocols
    end
```

Key security invariants:
- Single-use `GETDEL` guarantees a leaked or replayed ticket cannot open a second connection.
- Strict `Origin` header exact-match allowlist blocks Cross-Site WebSocket Hijacking (CSWSH) when cookies authenticate the handshake.

## 3. RFC 6455 & Application Close Code Contract

| Code | Meaning | Client Reconnect Behavior |
| --- | --- | --- |
| `1000` | Normal Closure | Do not auto-reconnect (user signed out or tab closed) |
| `1001` | Going Away (Server Pod Drain) | Reconnect immediately with randomized jitter (`500ms–10s`) |
| `1008` | Policy Violation (Auth expired / rate abuse) | Refresh auth ticket first; backoff aggressively if repeated |
| `1009` | Message Too Big (`> maxPayload`) | Do not retry offending payload; surface client validation error |
| `1013` | Try Again Later (Pod overloaded / slow consumer) | Exponential backoff with full jitter (`1s -> 2s -> 4s ... cap 30s`) |
| `4401` / `4403` | Custom Unauthorized / Room Revoked | Re-authenticate or remove revoked channel subscription |

## 4. Slow-Consumer Backpressure & Fan-Out Architecture

Per-pod memory formula for capacity planning:
```text
maxSocketsPerPod = floor((podMemoryBudgetMB * 0.60 * 1024) / (baseSocketKB + avgOutboundBufferKB))
```
Example: `1024 MB` budget, `32 KB` base + `64 KB` average buffer -> `floor(629145 / 96) ≈ 6,550` sockets/pod safe ceiling.

### Tiered Backpressure Rules
1. **Low Watermark (`bufferedAmount < 64 KB`)**: Normal delivery for all event priorities (`critical` and `ephemeral`).
2. **High Watermark (`64 KB <= bufferedAmount <= 512 KB`)**: Drop `ephemeral` messages (typing indicators, presence heartbeats, cursor positions); enqueue only `critical` state diffs and set a `staleSync` flag so client can pull snapshot once recovered.
3. **Hard Eviction Ceiling (`bufferedAmount > 512 KB`)**: Terminate socket with `ws.close(1013, 'slow_consumer')` (and force `ws.terminate()` if close handshake stalls `> 2s`).

### Redis Pub/Sub vs Redis Streams Fan-Out
- **Redis Pub/Sub (`SUBSCRIBE`/`PUBLISH`)**: Sub-millisecond fire-and-forget fan-out. Always allocate **two separate Redis clients** (`pubClient` and `subClient`). Subscribe lazily per active room (`rooms.get(roomId).size === 1`) and unsubscribe on empty (`size === 0`) to prevent receiving cluster-wide noise for rooms with zero local listeners.
- **Redis Streams (`XADD ... MAXLEN ~ 1000` + `XREAD`)**: Required whenever clients need lossless gap recovery across brief mobile disconnects via `Last-Event-ID` or sequence numbers.

## 5. Reverse Proxy & Kubernetes Graceful Drain Settings

### NGINX Upstream Snippet
```nginx
location /ws {
  proxy_pass http://ws_hub_upstream;
  proxy_http_version 1.1;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection "upgrade";
  proxy_read_timeout 75s;   # > 2x server ping interval (30s)
  proxy_send_timeout 30s;
}

location /events {
  proxy_pass http://ws_hub_upstream;
  proxy_http_version 1.1;
  proxy_set_header Connection "";
  proxy_buffering off;
  add_header X-Accel-Buffering no;
  proxy_read_timeout 300s;
}
```

### Kubernetes Drain Checklist
- [ ] Set `terminationGracePeriodSeconds: 60` (must exceed `preStop` sleep + staggered socket drain duration).
- [ ] Add `preStop: { exec: { command: ["sh", "-c", "sleep 5"] } }` so kube-proxy/ALB removes pod endpoints before drain begins.
- [ ] Set `readinessProbe` failure to trigger immediately upon `SIGTERM` receipt while keeping `livenessProbe` green until drain finishes.
