---
name: be-node-express-fastify
category: 05-backend-apis
tags: [nodejs, fastify, express, event-loop]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Hardens Node.js Express and Fastify backend services with event-loop lag budgets, JSON-Schema
  compiled Fastify serialization, redacted Pino structured logs, leak-free async error
  propagation, keep-alive graceful shutdown, and bounded connection pool sizing.
  Use when architecting Node.js Express or Fastify HTTP runtimes, monitoring event-loop delay
  with `monitorEventLoopDelay`, configuring Fastify `fast-json-stringify` response schemas and
  Ajv compilers, wiring Pino JSON logging with redaction, fixing Express async error forwarding,
  sequencing HTTP keep-alive graceful shutdown, or sizing `pg`/Undici pools and `UV_THREADPOOL_SIZE`.
  Do not use when engineering Python FastAPI or Django backends (use be-python-fastapi-django),
  authoring OpenAPI contract specifications across languages (use be-rest-openapi-contracts),
  designing RBAC/ABAC policy matrices (use be-auth-rbac-abac), scaling stateful WebSocket/SSE
  hubs (use be-realtime-websockets), or building Redis cache stampede defenses (use
  be-caching-redis-patterns).
---

# Production Node.js (Express & Fastify) Runtime Architecture

Node.js achieves high I/O throughput on a single JavaScript execution thread only while every request yields cleanly and stays within tight CPU, memory, and socket budgets. Unhandled promise rejections, synchronous crypto/JSON loops, unredacted console logs, or mismatched keep-alive timeouts cause cascading `502 Bad Gateway` errors and silent stalls under production load.

## Pre-Flight Inspection Gate

Audit the Node.js runtime configuration before authoring routes, plugins, or middleware:

1. **Runtime & Framework Version Check**: Inspect `package.json` and `.nvmrc` for Node LTS (`>= 20.x`), Express (`4.x` requires explicit async error wrappers; `5.x` catches rejected Promises natively) vs Fastify (`4.x`/`5.x` plugin encapsulation via `fastify-plugin`).
2. **Load Balancer Keep-Alive Alignment**: Check upstream ALB / NGINX / Envoy idle keep-alive timeout (`commonly 60s`). Node's default `server.keepAliveTimeout` (`5s`) causes intermittent `ECONNRESET` / `502` races unless set strictly higher than the proxy (`65_000ms`), with `headersTimeout` set `1_000ms` above `keepAliveTimeout`.
3. **Synchronous Bottleneck Scan**: Search for `*Sync` filesystem/crypto calls (`readFileSync`, `pbkdf2Sync`, `bcrypt.hashSync`), unbounded `JSON.parse` on huge bodies, catastrophic regexes, or `console.log` inside request paths.
4. **Pool & Threadpool Capacity**: Check `pg.Pool` `max`, Undici/HTTP agent `connections`, and `process.env.UV_THREADPOOL_SIZE` (default `4` threads shared across `fs`, `dns.lookup`, `zlib`, and `crypto` async work).

## Deterministic Execution Protocol

Structure every Node.js service around these runtime invariants (consult [references/node-eventloop-fastify-express-playbook.md](references/node-eventloop-fastify-express-playbook.md)):

1. **Enforce Event-Loop Lag Budgets & Offload Heavy CPU**:
   - Instrument `perf_hooks.monitorEventLoopDelay({ resolution: 20 })` at startup; export p99 lag to Prometheus/OTel and flip load-shedding (`503 Service Unavailable` + `Retry-After`) if event-loop lag exceeds `70ms`–`100ms` (`under-pressure` in Fastify).
   - Offload any synchronous CPU task exceeding `10ms` (PDF generation, image resizing, large CSV parsing, Argon2/scrypt bursts) to a bounded `worker_threads` pool (e.g., `piscina`) or dedicated background worker.
2. **Compile Validation & Response Serialization**:
   - In **Fastify**, declare JSON Schema (`TypeBox` or `fastify-type-provider-zod` + response schema) on every route so Ajv compiles validators once at boot and `fast-json-stringify` serializes responses `2x–5x` faster while automatically stripping undeclared PII fields (`passwordHash`, internal tokens).
   - In **Express**, set strict body limits (`express.json({ limit: '100kb' })`), disable `x-powered-by`, configure `trust proxy` explicitly to the exact hop count (never blanket `true` on public internet), and validate every route boundary via compiled schemas.
3. **Guarantee Deterministic Async Error Propagation**:
   - Register a centralized error handler returning RFC 9457 `application/problem+json` without leaking stack traces in production; wrap every Express 4 `async` handler so rejected Promises reach `(err, req, res, next)`.
   - Never swallow errors silently; on `unhandledRejection` / `uncaughtException`, log fatally, mark readiness false, drain active requests within a bounded deadline (`<= 10s`), and exit with code `1` so the orchestrator restarts cleanly.
4. **Emit Asynchronous Structured Pino Logs with Redaction**:
   - Use **Pino** (`pino-http` for Express, built-in `logger` in Fastify) writing newline-delimited JSON to `stdout` with `reqId` correlation propagated via `AsyncLocalStorage`.
   - Configure mandatory `redact` paths (`req.headers.authorization`, `req.headers.cookie`, `*.password`, `*.secret`, `*.token`, `*.apiKey`) with `censor: '[REDACTED]'` at logger initialization.
5. **Size Connection Pools & Sequence Keep-Alive Graceful Shutdown**:
   - Size PostgreSQL pools by replica count: `poolMaxPerPod = floor((dbMaxConnections * 0.80) / maxPodReplicas)` (typically `10–25` per Node pod, never `100+` per pod); enforce `connectionTimeoutMillis <= 3000`, `statement_timeout <= 10000`, and `AbortSignal.timeout()` on all outbound `fetch`/Undici calls.
   - On `SIGINT`/`SIGTERM`: (1) flip `/readyz` to `503`, (2) wait `3s–5s` for load balancer deregistration, (3) call `app.close()` / `server.close()` + `server.closeIdleConnections()`, (4) await in-flight requests up to `15s`, (5) close DB/Redis pools cleanly, and exit `0`.

## Quantitative & Structural Guardrails

- **Event-Loop Lag Ceiling**: Steady-state p99 event-loop delay `< 20ms`; automatic `503` load shedding triggers at `>= 100ms` lag or `>= 85%` V8 heap limit.
- **Keep-Alive Race Margin**: `server.keepAliveTimeout` (`65_000ms`) strictly exceeds upstream proxy idle timeout (`60_000ms`) by `>= 5s`; `server.headersTimeout = keepAliveTimeout + 1_000ms`.
- **Body & Timeout Bounds**: Global JSON payload cap `<= 256 KB` (route-specific opt-in for larger uploads); `requestTimeout <= 30_000ms`; outbound HTTP calls carry explicit `AbortSignal.timeout(<= 5_000ms)`.
- **Zero Synchronous Hot-Path I/O**: `0` calls to `*Sync` `fs`/`crypto`/`zlib` APIs or `console.log` inside HTTP route modules.
- **Graceful Drain Completion**: `100%` of in-flight HTTP requests complete with `2xx`/`4xx` (zero `502`/`ECONNRESET` drops) during rolling restart load tests; shutdown completes in `< 20s`.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Leaving `server.keepAliveTimeout` at Node's default `5000ms` behind an AWS ALB or NGINX proxy with a `60s` idle timeout (triggers random `502 Bad Gateway` errors under keep-alive reuse).
- **Strictly Forbidden**: Returning raw ORM database entities directly in `res.json(user)` without a Fastify response schema or explicit DTO serializer (accidentally leaks `passwordHash`, `mfaSecret`, or internal flags).
- **Strictly Forbidden**: Using `console.log` or synchronous file transports for request logging in production (blocks event loop and drops structured correlation IDs).
- **Strictly Forbidden**: Calling `crypto.pbkdf2Sync`, `fs.readFileSync`, or unbounded synchronous loops inside HTTP handlers instead of async APIs or `worker_threads`.
- **Strictly Forbidden**: Mounting an async route handler in Express 4 without forwarding rejected Promises to `next(err)`, or calling `process.exit(0)` on `SIGTERM` before closing HTTP keep-alive connections and database pools.

## Progressive References & Worked Example

- Event-loop budgets, Fastify vs Express architecture, Pino redaction, pool math & shutdown playbook: [references/node-eventloop-fastify-express-playbook.md](references/node-eventloop-fastify-express-playbook.md)
- Complete worked implementation (Fastify 5 + TypeBox schema-compiled serialization + Pino redaction + `under-pressure` + keep-alive graceful shutdown): [examples/fastify-graceful-server-walkthrough.md](examples/fastify-graceful-server-walkthrough.md)
