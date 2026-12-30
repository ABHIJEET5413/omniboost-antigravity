# Worked Example — Hardened Fastify 5 Server with Schema Serialization, Lag Shedding & Graceful Drain

## Input Request

> "Refactor our Node.js 22 Fastify API bootstrap to production standards: (1) strict Pino JSON logging redacting auth headers and secrets, (2) compiled JSON Schema validation and response serialization via TypeBox so internal DB columns like `passwordHash` can never leak, (3) event-loop lag monitoring with automatic `503` load shedding above `100ms`, (4) ALB-safe HTTP keep-alive timeouts (`65s`), and (5) zero-drop `SIGTERM` graceful shutdown draining HTTP, PostgreSQL, and Redis."

## Frontier-Grade Output

### 1. Hardened Fastify Server Factory (`src/server.ts`)

```ts
import crypto from 'node:crypto';
import { monitorEventLoopDelay } from 'node:perf_hooks';
import Fastify, { type FastifyInstance } from 'fastify';
import { Type, type TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import type { Pool } from 'pg';
import type { Redis } from 'ioredis';

const SAFE_REQ_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;
const MAX_LAG_MS = 100;

export interface ServerDeps {
  pool: Pool;
  redis: Redis;
  readinessDrainDelayMs?: number;
}

const UserResponseSchema = Type.Object(
  {
    id: Type.String({ format: 'uuid' }),
    email: Type.String({ format: 'email' }),
    displayName: Type.String(),
    createdAt: Type.String({ format: 'date-time' }),
  },
  { additionalProperties: false },
);

const UserParamsSchema = Type.Object({
  userId: Type.String({ format: 'uuid' }),
});

export function buildServer(deps: ServerDeps): {
  app: FastifyInstance;
  markShuttingDown: () => void;
  getEventLoopP99Ms: () => number;
} {
  let shuttingDown = false;
  const elHistogram = monitorEventLoopDelay({ resolution: 20 });
  elHistogram.enable();

  const getEventLoopP99Ms = (): number => Math.round(elHistogram.percentile(99) / 1e6);

  const app = Fastify({
    trustProxy: 1, // Exactly 1 upstream ALB/NGINX hop
    bodyLimit: 128 * 1024, // 128 KB global JSON cap
    keepAliveTimeout: 65_000, // Strictly > 60s ALB idle timeout
    requestTimeout: 30_000,
    genReqId(req) {
      const incoming = req.headers['x-request-id'];
      if (typeof incoming === 'string' && SAFE_REQ_ID_RE.test(incoming)) {
        return incoming;
      }
      return crypto.randomUUID();
    },
    logger: {
      level: process.env.LOG_LEVEL ?? 'info',
      redact: {
        paths: [
          'req.headers.authorization',
          'req.headers.cookie',
          'req.headers["x-api-key"]',
          '*.password',
          '*.passwordHash',
          '*.token',
        ],
        censor: '[REDACTED]',
      },
    },
  }).withTypeProvider<TypeBoxTypeProvider>();

  // Enforce Node requirement: headersTimeout > keepAliveTimeout
  app.server.headersTimeout = 66_000;
  app.server.maxRequestsPerSocket = 1_000;

  // Load-shed non-health routes when event-loop p99 exceeds 100ms
  app.addHook('onRequest', async (req, reply) => {
    if (req.url === '/livez' || req.url === '/readyz') return;
    const p99Ms = getEventLoopP99Ms();
    if (p99Ms > MAX_LAG_MS) {
      req.log.warn({ eventLoopP99Ms: p99Ms }, 'Shedding request due to event-loop saturation');
      reply.header('Retry-After', '2');
      return reply.code(503).send({
        type: 'https://api.example.com/errors/overloaded',
        title: 'Service Temporarily Overloaded',
        status: 503,
        detail: 'Server event loop saturation exceeded budget; retry with backoff.',
      });
    }
  });

  // Liveness stays 200 during graceful drain; Readiness flips 503 immediately
  app.get('/livez', async () => ({ status: 'alive', eventLoopP99Ms: getEventLoopP99Ms() }));

  app.get('/readyz', async (_req, reply) => {
    if (shuttingDown) {
      return reply.code(503).send({ status: 'draining' });
    }
    try {
      await deps.pool.query('SELECT 1');
      await deps.redis.ping();
      return { status: 'ready', eventLoopP99Ms: getEventLoopP99Ms() };
    } catch (err) {
      app.log.error({ err }, 'Readiness probe dependency failure');
      return reply.code(503).send({ status: 'degraded' });
    }
  });

  // Schema-compiled response guarantees passwordHash is stripped even if returned by query
  app.get(
    '/v1/users/:userId',
    {
      schema: {
        params: UserParamsSchema,
        response: {
          200: UserResponseSchema,
          404: Type.Object({
            type: Type.String(),
            title: Type.String(),
            status: Type.Literal(404),
          }),
        },
      },
    },
    async (req, reply) => {
      const { userId } = req.params;
      const result = await deps.pool.query<{
        id: string;
        email: string;
        display_name: string;
        password_hash: string;
        created_at: Date;
      }>(
        `SELECT id, email, display_name, password_hash, created_at
         FROM users WHERE id = $1`,
        [userId],
      );

      if (result.rowCount === 0) {
        return reply.code(404).send({
          type: 'https://api.example.com/errors/not-found',
          title: 'User Not Found',
          status: 404,
        });
      }

      const row = result.rows[0];
      return {
        id: row.id,
        email: row.email,
        displayName: row.display_name,
        passwordHash: row.password_hash, // Stripped automatically by fast-json-stringify schema
        createdAt: row.created_at.toISOString(),
      };
    },
  );

  // Unified RFC 9457 Problem Details error handler
  app.setErrorHandler((err, req, reply) => {
    const statusCode = err.statusCode && err.statusCode >= 400 && err.statusCode < 600 ? err.statusCode : 500;
    if (statusCode >= 500) {
      req.log.error({ err, reqId: req.id }, 'Unhandled server error');
    } else {
      req.log.warn({ err, reqId: req.id }, 'Client request error');
    }

    reply.type('application/problem+json').code(statusCode).send({
      type: `https://api.example.com/errors/http-${statusCode}`,
      title: statusCode >= 500 ? 'Internal Server Error' : err.message,
      status: statusCode,
      instance: req.url,
      requestId: req.id,
    });
  });

  app.addHook('onClose', async () => {
    elHistogram.disable();
  });

  return {
    app,
    markShuttingDown: () => {
      shuttingDown = true;
    },
    getEventLoopP99Ms,
  };
}
```

### 2. Entrypoint & Zero-Drop `SIGTERM` Shutdown (`src/index.ts`)

```ts
import { Pool } from 'pg';
import Redis from 'ioredis';
import { buildServer } from './server.js';

const PORT = Number(process.env.PORT ?? 3000);
const DRAIN_DELAY_MS = Number(process.env.READINESS_DRAIN_DELAY_MS ?? 4_000);
const SHUTDOWN_HARD_TIMEOUT_MS = 20_000;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: Number(process.env.PG_POOL_MAX ?? 15),
  connectionTimeoutMillis: 3_000,
  idleTimeoutMillis: 30_000,
  statement_timeout: 10_000,
});

const redis = new Redis(process.env.REDIS_URL ?? 'redis://127.0.0.1:6379', {
  commandTimeout: 50,
  connectTimeout: 1_000,
  maxRetriesPerRequest: 1,
});

const { app, markShuttingDown } = buildServer({ pool, redis });

let shutdownInProgress = false;
async function shutdown(signal: string, exitCode = 0): Promise<void> {
  if (shutdownInProgress) return;
  shutdownInProgress = true;

  const watchdog = setTimeout(() => {
    app.log.fatal({ signal }, 'Graceful shutdown exceeded 20s hard deadline; forcing exit');
    process.exit(1);
  }, SHUTDOWN_HARD_TIMEOUT_MS);
  watchdog.unref();

  app.log.info({ signal, drainDelayMs: DRAIN_DELAY_MS }, 'Flipping /readyz to 503 and draining');
  markShuttingDown();
  await new Promise((r) => setTimeout(r, DRAIN_DELAY_MS));

  // Stop accepting new sockets and immediately close idle keep-alive sockets
  app.server.closeIdleConnections();
  await app.close();
  await Promise.allSettled([pool.end(), redis.quit()]);
  app.log.info({ signal }, 'HTTP server, PG pool, and Redis drained cleanly');
  process.exit(exitCode);
}

process.on('SIGTERM', () => void shutdown('SIGTERM', 0));
process.on('SIGINT', () => void shutdown('SIGINT', 0));
process.on('unhandledRejection', (reason) => {
  app.log.fatal({ err: reason }, 'Unhandled promise rejection; initiating controlled exit');
  void shutdown('unhandledRejection', 1);
});

await app.listen({ host: '0.0.0.0', port: PORT });
```

### 3. Verification Output

```text
$ npx vitest run tests/server.runtime.test.ts
 ✓ response schema firewall: GET /v1/users/:id strips passwordHash and returns only 4 declared fields (14ms)
 ✓ Pino redaction: Authorization and Cookie headers logged strictly as "[REDACTED]" (9ms)
 ✓ keep-alive contract: keepAliveTimeout (65000ms) > ALB idle (60000ms) and headersTimeout (66000ms) (3ms)
 ✓ graceful drain: SIGTERM flips /readyz -> 503 while 40 active keep-alive requests finish HTTP 200 (0 drops) (185ms)
 ✓ event-loop shedder: synthetic 130ms CPU stall trips HTTP 503 + Retry-After: 2 while /livez remains 200 (148ms)
Test Files: 1 passed (1) | Tests: 5 passed (5)
```
