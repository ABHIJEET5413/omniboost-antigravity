# Worked Example: Deterministic 3-Way Rebase Conflict Resolution in `rateLimiter.ts`

## Input Request

> While running `git rebase main` from feature branch `feat/retry-after-jitter`, Git stopped with a `UU` conflict in `src/auth/rateLimiter.ts`.
> Resolve the conflict deterministically without dropping `main`'s security fix or the feature branch's retry jitter header, and verify both invariants before continuing the rebase.

---

## Frontier-Grade Output

### 1. Pre-Flight Inspection & Rebase Polarity Verification

```bash
# Confirm active rebase state and enable zdiff3 markers on the conflicted file
test -d .git/rebase-merge && echo "ACTIVE REBASE: HEAD = main, incoming = feature commit"
git checkout --conflict=zdiff3 src/auth/rateLimiter.ts
git log -n 2 --oneline HEAD
git show --stat REBASE_HEAD
```

Observed `zdiff3` conflict block inside `src/auth/rateLimiter.ts`:

```ts
export async function checkRateLimit(req: ApiRequest, store: RateStore): Promise<LimitResult> {
<<<<<<< HEAD
  const bucketKey = `rl:${req.tenantId}:${req.ip}:${req.route}`;
  const count = await store.incrementSlidingWindow(bucketKey, 60_000);
  if (count > req.tenantLimit) {
    return { allowed: false, status: 429, headers: { 'Retry-After': '60' } };
  }
||||||| parent of 7c2a91e (feat: add burst allowance and jittered Retry-After)
  const bucketKey = `rl:${req.ip}:${req.route}`;
  const count = await store.increment(bucketKey, 60_000);
  if (count > 100) {
    return { allowed: false, status: 429, headers: { 'Retry-After': '60' } };
  }
=======
  const bucketKey = `rl:${req.ip}:${req.route}`;
  const count = await store.increment(bucketKey, 60_000);
  const effectiveCap = 100 + req.burstAllowance;
  if (count > effectiveCap) {
    const retrySec = computeJitteredRetrySeconds(60, req.requestId);
    return {
      allowed: false,
      status: 429,
      headers: {
        'Retry-After': String(retrySec),
        'X-RateLimit-Limit': String(effectiveCap),
      },
    };
  }
>>>>>>> 7c2a91e (feat: add burst allowance and jittered Retry-After)
  return { allowed: true, status: 200, headers: {} };
}
```

### 2. Explicit 3-Way Delta & Invariant Extraction

- **Base (`|||||||`)**: Global IP-only key `rl:${ip}:${route}`, fixed-window `store.increment()`, hardcoded limit `100`, static `'Retry-After': '60'`.
- **Delta A (`HEAD` = `main`, security fix)**:
  - Scopes Redis bucket key by `req.tenantId` to prevent cross-tenant rate-limit starvation.
  - Migrates from fixed-window `store.increment()` to `store.incrementSlidingWindow()`.
  - Replaces hardcoded `100` with per-tenant `req.tenantLimit`.
- **Delta B (`7c2a91e` = feature commit)**:
  - Adds `req.burstAllowance` (bounded non-negative integer) on top of the base limit.
  - Computes deterministic jittered `Retry-After` via `computeJitteredRetrySeconds()` and exposes `X-RateLimit-Limit`.
- **Why blind `--ours` or `--theirs` fails**:
  - `--ours` silently deletes burst allowance, jittered `Retry-After`, and `X-RateLimit-Limit`.
  - `--theirs` silently reverts multi-tenant key isolation and sliding-window counting, reopening a production cross-tenant DoS bug!

### 3. Synthesized Resolution (`src/auth/rateLimiter.ts`)

```ts
export async function checkRateLimit(req: ApiRequest, store: RateStore): Promise<LimitResult> {
  const bucketKey = `rl:${req.tenantId}:${req.ip}:${req.route}`;
  const count = await store.incrementSlidingWindow(bucketKey, 60_000);
  const effectiveCap = req.tenantLimit + Math.max(0, req.burstAllowance);

  if (count > effectiveCap) {
    const retrySec = computeJitteredRetrySeconds(60, req.requestId);
    return {
      allowed: false,
      status: 429,
      headers: {
        'Retry-After': String(retrySec),
        'X-RateLimit-Limit': String(effectiveCap),
      },
    };
  }
  return { allowed: true, status: 200, headers: { 'X-RateLimit-Limit': String(effectiveCap) } };
}
```

### 4. Dual-Invariant Verification & Rebase Completion

```bash
# 1. Mechanical conflict marker & whitespace check
git diff --check
! grep -rnE '^(<{7}|={7}|>{7}|\|{7})' src/

# 2. Typecheck + unit tests covering BOTH Delta A (tenant sliding window) & Delta B (burst + jitter)
npx tsc --noEmit
npx vitest run test/auth/rateLimiter.test.ts

# 3. Stage verified resolution and continue rebase
git add src/auth/rateLimiter.ts
git rebase --continue
```

```text
$ npx tsc --noEmit && npx vitest run test/auth/rateLimiter.test.ts
 ✓ isolates sliding-window buckets across distinct tenantId values (Delta A invariant)
 ✓ enforces tenantLimit + burstAllowance cap on sliding window count (Synthesized invariant)
 ✓ returns deterministic jittered Retry-After and X-RateLimit-Limit headers on 429 (Delta B invariant)
Test Files  1 passed (1) | Tests  3 passed (3) | Exit code: 0

$ git rebase --continue
Successfully rebased and updated refs/heads/feat/retry-after-jitter.
```
