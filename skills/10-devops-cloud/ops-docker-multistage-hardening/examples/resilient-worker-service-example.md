# Worked Example: Resilient Worker Service & Hardened Dockerfile (`domain-systems-devops`)

## Input Request

> "Create a Node.js 22 ESM HTTP + background-delivery module featuring full-jitter exponential backoff, a circuit breaker, `/healthz` vs `/readyz` probes, structured JSON logging with correlation IDs, graceful `SIGTERM` drain, and a production multi-stage non-root `Dockerfile`."

---

## Frontier-Grade Output

### 1. Resilience Primitive (`src/infra/resilience.mjs`)
```javascript
export class CircuitOpenError extends Error {
  constructor(serviceName, retryAfterMs) {
    super(`Circuit breaker OPEN for ${serviceName}; retry after ${retryAfterMs}ms`);
    this.name = 'CircuitOpenError';
    this.retryAfterMs = retryAfterMs;
  }
}

export class CircuitBreaker {
  constructor({ name, failureThreshold = 5, cooldownMs = 30_000, now = () => Date.now() }) {
    this.name = name;
    this.failureThreshold = failureThreshold;
    this.cooldownMs = cooldownMs;
    this.now = now;
    this.state = 'CLOSED';
    this.consecutiveFailures = 0;
    this.openedAt = 0;
  }

  async execute(fn) {
    const ts = this.now();
    if (this.state === 'OPEN') {
      const elapsed = ts - this.openedAt;
      if (elapsed < this.cooldownMs) {
        throw new CircuitOpenError(this.name, this.cooldownMs - elapsed);
      }
      this.state = 'HALF_OPEN';
    }

    try {
      const result = await fn();
      this.state = 'CLOSED';
      this.consecutiveFailures = 0;
      return result;
    } catch (err) {
      this.consecutiveFailures += 1;
      if (this.state === 'HALF_OPEN' || this.consecutiveFailures >= this.failureThreshold) {
        this.state = 'OPEN';
        this.openedAt = this.now();
      }
      throw err;
    }
  }
}

export async function retryWithFullJitter(
  operation,
  { maxAttempts = 4, baseMs = 200, capMs = 5_000, isRetryable, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), rng = Math.random } = {},
) {
  let lastError;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      return await operation(attempt + 1);
    } catch (err) {
      lastError = err;
      const shouldRetry = attempt + 1 < maxAttempts && (isRetryable ? isRetryable(err) : true);
      if (!shouldRetry) throw err;
      const ceiling = Math.min(capMs, baseMs * 2 ** attempt);
      const delayMs = Math.floor(rng() * ceiling);
      await sleep(delayMs);
    }
  }
  throw lastError;
}
```

### 2. Probes, Structured Logging & Graceful Drain (`src/infra/serverLifecycle.mjs`)
```javascript
import http from 'node:http';
import { randomUUID } from 'node:crypto';

export function logJson(level, event, fields = {}) {
  const safe = { ...fields };
  for (const key of ['authorization', 'token', 'password', 'secret', 'apiKey']) {
    if (key in safe) safe[key] = '[REDACTED]';
  }
  process.stdout.write(`${JSON.stringify({ ts: new Date().toISOString(), level, event, ...safe })}\n`);
}

export function createServiceServer({ checkDependencies, handleRequest, drainTimeoutMs = 20_000 }) {
  let isDraining = false;
  const inFlight = new Set();

  const server = http.createServer(async (req, res) => {
    const correlationId = req.headers['x-request-id']?.toString().trim() || randomUUID();
    res.setHeader('X-Request-Id', correlationId);
    const startedAt = Date.now();

    if (req.url === '/healthz') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'alive' }));
      return;
    }

    if (req.url === '/readyz') {
      if (isDraining) {
        res.writeHead(503, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'draining' }));
        return;
      }
      const depsOk = await checkDependencies();
      res.writeHead(depsOk ? 200 : 503, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: depsOk ? 'ready' : 'degraded' }));
      return;
    }

    if (isDraining) {
      res.writeHead(503, { 'Content-Type': 'application/json', Connection: 'close' });
      res.end(JSON.stringify({ error: 'service_draining' }));
      return;
    }

    const work = Promise.resolve()
      .then(() => handleRequest(req, res, { correlationId }))
      .catch((err) => {
        logJson('error', 'request_failed', { correlationId, message: err.message });
        if (!res.headersSent) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'internal_error', correlationId }));
        }
      })
      .finally(() => {
        inFlight.delete(work);
        logJson('info', 'request_completed', {
          correlationId,
          method: req.method,
          path: req.url,
          statusCode: res.statusCode,
          durationMs: Date.now() - startedAt,
        });
      });

    inFlight.add(work);
  });

  async function shutdown(signal, closePools) {
    if (isDraining) return;
    isDraining = true;
    logJson('info', 'shutdown_started', { signal, inFlightCount: inFlight.size });
    server.close();

    const deadline = new Promise((resolve) => setTimeout(resolve, drainTimeoutMs));
    await Promise.race([Promise.allSettled([...inFlight]), deadline]);
    if (closePools) await closePools();
    logJson('info', 'shutdown_complete', { signal, remaining: inFlight.size });
  }

  return { server, shutdown };
}
```

### 3. Production Multi-Stage Non-Root `Dockerfile`
```dockerfile
# Stage 1: Deterministic dependency build
FROM node:22.17.1-alpine3.21 AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Stage 2: Minimal non-root runtime
FROM node:22.17.1-alpine3.21 AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=deps --chown=node:node /app/node_modules ./node_modules
COPY --chown=node:node package.json ./
COPY --chown=node:node src ./src

USER node
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1
CMD ["node", "src/index.mjs"]
```
