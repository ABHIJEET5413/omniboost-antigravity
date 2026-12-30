# Worked Example: `@acme/queue-sdk` v1 to v2 Upgrade Guide

## Input Request
> "Draft a concise breaking-change migration guide for `@acme/queue-sdk` moving from v1.x to v2.0 (Node 20+ ESM-only, `QueueClient` now requires explicit `ackTimeoutMs`, `enqueue()` takes an options object instead of positional args, and default retry count changed silently from `0` to `3`)."

## Frontier-Grade Output (`docs/MIGRATING-V1-TO-V2.md`)

```markdown
# Migrating `@acme/queue-sdk` from v1.x to v2.0

- **Prerequisites**: Node.js `>= 20.11.0`, ESM (`"type": "module"` or dynamic `import()`).
- **Estimated Effort**: 15–45 minutes for typical services (< 30 call sites).
- **Rollback Feasibility**: Safe for rolling deploys — v1 and v2 share identical Redis wire message envelopes (`v2` adds optional `attempt` header ignored by `v1`).

## 1. `[RUNTIME-SILENT]` Default Retries Changed (`0` -> `3`)
In v1, failed jobs were dead-lettered immediately unless `maxRetries` was set. In v2, failed jobs retry **3 times** with exponential backoff by default.
- **Find affected queues**: `rg "new QueueClient\(" src/`
- **Action**: If a handler is **not idempotent** (e.g., sends emails without dedup keys), explicitly pass `maxRetries: 0`:

```ts
// Before (v1 — defaulted to 0 retries)
const client = new QueueClient(process.env.REDIS_URL!);

// After (v2 — explicit opt-out for non-idempotent handlers + required ackTimeoutMs)
const client = new QueueClient({
  redisUrl: process.env.REDIS_URL!,
  ackTimeoutMs: 30_000,
  maxRetries: 0,
});
```

## 2. `[COMPILE-TIME]` Positional `enqueue()` Replaced With Options Object
- **Find affected call sites**: `rg "\.enqueue\(" src/`
- **Automated codemod**: `npx @acme/queue-codemod v1-to-v2 src/`

```ts
// Before (v1)
await client.enqueue('emails', payload, 60_000, 'high');

// After (v2)
await client.enqueue({
  queue: 'emails',
  payload,
  delayMs: 60_000,
  priority: 'high',
});
```

## 3. `[RUNTIME-HARD]` CommonJS `require()` Dropped (ESM-Only)
- Node.js CommonJS `require('@acme/queue-sdk')` throws `ERR_REQUIRE_ESM` on Node 20.
- Upgrade package to `"type": "module"` or switch entry files to `const { QueueClient } = await import('@acme/queue-sdk')`.

## 4. Post-Upgrade Verification Gate
```bash
npm run typecheck                  # Confirms zero remaining positional enqueue() calls
npm test -- tests/queue.spec.ts    # Confirms retry counts & ack timeout bounds
node -e "import('@acme/queue-sdk').then(m => console.log('Loaded:', Object.keys(m)))"
```
```
