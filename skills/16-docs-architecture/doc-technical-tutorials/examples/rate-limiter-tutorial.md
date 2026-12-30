# Worked Example: Hands-On Tutorial — Build a Fixed-Window Rate Limiter in Node.js

## Input Request
> "Write a concise, runnable Diataxis tutorial teaching a developer how to add a deterministic per-IP rate limiter middleware to a zero-dependency Node.js 20 HTTP server with live `429` verification."

## Frontier-Grade Output (`docs/tutorials/build-http-rate-limiter.md`)

```markdown
# Tutorial: Build a Zero-Dependency HTTP Rate Limiter in Node.js

In 15 minutes you will build a working Node.js HTTP server that enforces a 3-requests-per-10-seconds limit per client IP, emits standard `Retry-After` headers, and returns `429 Too Many Requests` when exceeded.

- **Prerequisites**: Node.js `>= 20.11.0`, `curl`
- **External dependencies**: None

## Step 1: Initialize the Project Workspace
Create a clean workspace and enable ES modules:

```bash
mkdir rate-limit-demo && cd rate-limit-demo
npm init -y
npm pkg set type="module"
node -v
```

**Checkpoint 1**: Confirm `node -v` outputs `v20.x.x` or newer.

## Step 2: Implement the In-Memory Fixed-Window Limiter
Create `limiter.js` with bounded window resets and explicit remaining-quota metadata:

```js
// File: limiter.js
export function createFixedWindowLimiter({ maxRequests, windowMs }) {
  const buckets = new Map();

  return function checkLimit(clientKey, nowMs = Date.now()) {
    const existing = buckets.get(clientKey);
    if (!existing || nowMs >= existing.resetAt) {
      const fresh = { count: 1, resetAt: nowMs + windowMs };
      buckets.set(clientKey, fresh);
      return { allowed: true, remaining: maxRequests - 1, retryAfterSec: 0 };
    }
    if (existing.count >= maxRequests) {
      const retryAfterSec = Math.ceil((existing.resetAt - nowMs) / 1000);
      return { allowed: false, remaining: 0, retryAfterSec };
    }
    existing.count += 1;
    return { allowed: true, remaining: maxRequests - existing.count, retryAfterSec: 0 };
  };
}
```

## Step 3: Wire the Limiter Into an HTTP Server
Create `server.js`:

```js
// File: server.js
import http from 'node:http';
import { createFixedWindowLimiter } from './limiter.js';

const checkLimit = createFixedWindowLimiter({ maxRequests: 3, windowMs: 10_000 });

const server = http.createServer((req, res) => {
  const ip = req.socket.remoteAddress ?? 'unknown';
  const verdict = checkLimit(ip);
  res.setHeader('X-RateLimit-Remaining', String(verdict.remaining));

  if (!verdict.allowed) {
    res.setHeader('Retry-After', String(verdict.retryAfterSec));
    res.writeHead(429, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'rate_limit_exceeded', retryAfterSec: verdict.retryAfterSec }));
    return;
  }
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ ok: true, remaining: verdict.remaining }));
});

server.listen(3050, () => console.log('Listening on http://127.0.0.1:3050'));
```

Start the server in Terminal 1:
```bash
node server.js
```

## Step 4: Verify Normal Requests and the `429` Boundary
In Terminal 2, send 4 rapid requests:
```bash
for i in 1 2 3 4; do
  curl -s -i http://127.0.0.1:3050 | grep -E "HTTP/|Retry-After|\{"
done
```

**Checkpoint 2 (Expected Output)**:
- Requests `1–3` return `HTTP/1.1 200 OK` with `remaining` counting down `2 -> 1 -> 0`.
- Request `4` returns `HTTP/1.1 429 Too Many Requests`, a numeric `Retry-After` header, and `{"error":"rate_limit_exceeded",...}`.
- Waiting 10 seconds resets the bucket so the next request succeeds with `200 OK`.

## Cleanup & Next Steps
Press `Ctrl+C` in Terminal 1 to stop the server. For multi-replica deployments where in-memory maps do not share state across processes, move buckets to Redis atomic Lua scripts.
```
