# Node.js (Express & Fastify) Runtime Tuning & Graceful Lifecycle Playbook

## 1. Fastify vs Express Production Architecture Matrix

| Capability | Fastify 4/5 | Express 4 | Express 5 |
| --- | --- | --- | --- |
| Request validation | Native compiled Ajv JSON Schema | External middleware (Zod/Joi) | External middleware (Zod/Joi) |
| Response serialization | Compiled `fast-json-stringify` (`2x–5x` faster + auto-strips unmapped keys) | Manual DTO mapping + `JSON.stringify` | Manual DTO mapping + `JSON.stringify` |
| Async error capture | Native `async/await` rejection handling | **Requires wrapper** (`asyncHandler`) or hangs/crashes | Native `async/await` rejection handling |
| Plugin scoping | Encapsulated DAG via `fastify.register()` + `fastify-plugin` | Flat global middleware stack | Flat global middleware stack |
| Built-in structured logging | Native Pino instance (`req.log`) | Add `pino-http` explicitly | Add `pino-http` explicitly |
| Load shedding | `@fastify/under-pressure` (event-loop delay + RSS + heap) | Custom `monitorEventLoopDelay` middleware | Custom `monitorEventLoopDelay` middleware |

## 2. Event-Loop Delay & Libuv Threadpool Mechanics

Node.js runs JavaScript on 1 main thread while offloading `fs.*`, `dns.lookup`, `zlib.*`, and async `crypto.*` (`scrypt`, `pbkdf2`, `randomBytes`) to the libuv threadpool.

| Resource | Default Setting | Production Guidance | Failure Mode When Ignored |
| --- | --- | --- | --- |
| `UV_THREADPOOL_SIZE` | `4` | Set to `min(16, max(4, 2 * vCPUs))` when using `scrypt`/`zlib`/`fs` heavily | DNS lookups and file reads stall behind 4 slow `scrypt` hashes |
| `monitorEventLoopDelay` | Disabled | `resolution: 20` ms; alert p99 `> 40ms`, shed load at `> 100ms` | Health checks time out; Kubernetes restarts healthy pods |
| `--max-old-space-size` | Auto (~50–75% host) | Set explicitly to `floor(containerMemoryLimitMB * 0.75)` | Container OOM-killed (`exit 137`) before V8 triggers full GC |
| Undici `Agent` (`fetch`) | `connections: null` (unlimited) | Bound `connections: 64`, `pipelining: 1`, `keepAliveTimeout: 30_000` | Upstream socket exhaustion under downstream latency spikes |

### Express 4 Safe Async Wrapper & 4-Argument Error Handler
```ts
import type { Request, Response, NextFunction, RequestHandler } from 'express';

export const asyncRoute = (
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
): RequestHandler => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};
```
Always mount the 4-argument `(err, req, res, next)` error middleware **last** after all routers, and check `if (res.headersSent) return next(err);`.

## 3. HTTP Keep-Alive & Proxy Timeout Alignment

```mermaid
sequenceDiagram
    participant ALB as Load Balancer (60s Idle)
    participant Node as Node HTTP Server (65s KeepAlive)

    Note over ALB,Node: Safe ordering: Node keepAliveTimeout (65s) > ALB idle timeout (60s)
    ALB->>Node: Reuse idle TCP socket at t=59.9s
    Node-->>ALB: HTTP 200 OK (socket still open)
    Note over ALB: At t=60.0s idle, ALB initiates FIN cleanly -> Zero 502 races
```

Required Node.js `http.Server` timeout settings behind a `60s` ALB/NGINX idle timeout:
- `server.keepAliveTimeout = 65_000` (`65s` — strictly greater than LB `60s`)
- `server.headersTimeout = 66_000` (`keepAliveTimeout + 1_000ms` — Node docs mandate `headersTimeout > keepAliveTimeout`)
- `server.requestTimeout = 30_000` (guards against slowloris body trickling)
- `server.maxRequestsPerSocket = 1_000` (prevents infinite sticky pinning to a single pod after horizontal scale-out)

## 4. Pino Structured Logging & Secret Redaction Contract

```ts
export const PINO_BASE_CONFIG = {
  level: process.env.LOG_LEVEL ?? 'info',
  timestamp: () => `,"time":"${new Date().toISOString()}"`,
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'req.headers["x-api-key"]',
      '*.password',
      '*.passwordHash',
      '*.secret',
      '*.accessToken',
      '*.refreshToken',
      '*.creditCardNumber',
    ],
    censor: '[REDACTED]',
  },
};
```
- Never run `pino-pretty` in production (adds heavy synchronous formatting overhead on the main thread); pipe JSON straight to stdout for Fluent Bit / Vector / Datadog collection.
- Attach `reqId` from incoming `x-request-id` (validated against `^[A-Za-z0-9_-]{8,64}$`, else `crypto.randomUUID()`).

## 5. Connection Pool Sizing & Graceful Shutdown Sequence

PostgreSQL connection budget formula across horizontally scaled Node pods:
```text
pgPoolMaxPerPod = max(5, floor((pgMaxConnections * 0.80 - reservedAdminConns) / maxHpaReplicas))
```
Example: RDS `max_connections = 500`, reserve `20` for migrations/ops, HPA max `24` pods -> `floor((400 - 20) / 24) = 15` connections per pod.

### Deterministic `SIGTERM` Shutdown Checklist
1. Catch `SIGTERM` and `SIGINT` once (guard against duplicate signal re-entry with `let shuttingDown = false`).
2. Set `isReady = false` so `/readyz` immediately returns `503` (keep `/livez` returning `200`).
3. Sleep `3_000ms`–`5_000ms` (`READINESS_DRAIN_DELAY_MS`) so kube-proxy / ALB finishes removing the pod from target pools before refusing sockets.
4. Invoke `await app.close()` (Fastify) or `server.close()` + `server.closeIdleConnections()` (Node 18.2+ HTTP) to stop accepting new connections and close idle keep-alive sockets while letting active requests finish.
5. Close `pg.Pool`, `ioredis`, and worker pools (`await pool.end(); await redis.quit()`).
6. Arm a hard safety watchdog timer (`setTimeout(() => process.exit(1), 20_000).unref()`) so a wedged socket cannot hang termination indefinitely.
