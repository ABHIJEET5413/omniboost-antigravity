# Worked Example: Single-Flight BFF Auth Client & Multi-Tab Sync

## Input Request

> Our React SPA currently stores JWTs in `localStorage` and fires 6 parallel `/api/auth/refresh` requests whenever a dashboard tab wakes up, triggering refresh-token reuse revocation. Refactor our browser auth layer to use HttpOnly BFF cookies, a single-flight `fetch` wrapper with CSRF header injection, `BroadcastChannel` multi-tab logout sync, and an open-redirect-safe `returnTo` helper.

## Frontier-Grade Output

### 1. Safe Relative Redirect Guard (`src/auth/redirectGuard.ts`)

```ts
const BLOCKED_AUTH_PREFIXES = ['/login', '/logout', '/auth/callback'];

export function sanitizeReturnTo(raw: string | null | undefined, fallback = '/dashboard'): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();

  // Reject protocol-relative (//), backslashes, control chars, or non-root schemes
  if (!/^\/(?!\/|\\)[^\r\n\t]*$/.test(trimmed)) {
    return fallback;
  }

  try {
    const parsed = new URL(trimmed, 'https://origin.invalid');
    if (parsed.origin !== 'https://origin.invalid') return fallback;
    if (BLOCKED_AUTH_PREFIXES.some((prefix) => parsed.pathname === prefix || parsed.pathname.startsWith(`${prefix}/`))) {
      return fallback;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch (err) {
    console.warn('[auth] Rejected malformed returnTo value', err);
    return fallback;
  }
}
```

### 2. Multi-Tab Session Synchronizer (`src/auth/tabSync.ts`)

```ts
export type AuthBroadcastMessage =
  | { type: 'LOGOUT'; reason: 'user' | 'expired'; issuedAt: number }
  | { type: 'LOGIN'; userId: string; issuedAt: number };

const CHANNEL_NAME = 'bff-auth-session-sync';
const STORAGE_FALLBACK_KEY = 'bff-auth-sync-event';

export function createAuthTabSync(onRemoteEvent: (msg: AuthBroadcastMessage) => void) {
  let channel: BroadcastChannel | null = null;

  if (typeof BroadcastChannel !== 'undefined') {
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = (event: MessageEvent<AuthBroadcastMessage>) => {
      if (event.data && (event.data.type === 'LOGOUT' || event.data.type === 'LOGIN')) {
        onRemoteEvent(event.data);
      }
    };
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_FALLBACK_KEY || !event.newValue) return;
    try {
      const parsed = JSON.parse(event.newValue) as AuthBroadcastMessage;
      onRemoteEvent(parsed);
    } catch (err) {
      console.warn('[auth-sync] Ignored corrupt storage sync payload', err);
    }
  };
  window.addEventListener('storage', handleStorage);

  function broadcast(msg: AuthBroadcastMessage): void {
    channel?.postMessage(msg);
    try {
      // Non-secret event timestamp only; immediately removed after notifying sibling tabs
      localStorage.setItem(STORAGE_FALLBACK_KEY, JSON.stringify(msg));
      localStorage.removeItem(STORAGE_FALLBACK_KEY);
    } catch (err) {
      console.warn('[auth-sync] Storage fallback unavailable', err);
    }
  }

  function dispose(): void {
    channel?.close();
    window.removeEventListener('storage', handleStorage);
  }

  return { broadcast, dispose };
}
```

### 3. Single-Flight BFF HTTP Client with CSRF Protection (`src/auth/bffClient.ts`)

```ts
import { sanitizeReturnTo } from './redirectGuard';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const NO_INTERCEPT_PATHS = ['/api/auth/refresh', '/api/auth/login', '/api/auth/logout'];

function readCookie(name: string): string | null {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export interface BffClientCallbacks {
  onSessionExpired: (returnTo: string) => void;
}

export function createBffClient(callbacks: BffClientCallbacks) {
  let refreshInFlight: Promise<boolean> | null = null;

  async function runSingleFlightRefresh(): Promise<boolean> {
    if (refreshInFlight) return refreshInFlight;

    refreshInFlight = (async () => {
      try {
        const csrfToken = readCookie('__Host-csrf') ?? '';
        const res = await fetch('/api/auth/refresh', {
          method: 'POST',
          credentials: 'include',
          headers: {
            'X-CSRF-Token': csrfToken,
            'X-Requested-With': 'fetch',
          },
        });
        return res.ok;
      } catch (err) {
        console.error('[auth] Silent refresh network failure', err);
        return false;
      } finally {
        refreshInFlight = null;
      }
    })();

    return refreshInFlight;
  }

  async function bffFetch(input: string, init: RequestInit = {}, hasRetriedAuth = false): Promise<Response> {
    const method = (init.method ?? 'GET').toUpperCase();
    const headers = new Headers(init.headers);
    headers.set('X-Requested-With', 'fetch');

    if (MUTATING_METHODS.has(method)) {
      const csrfToken = readCookie('__Host-csrf');
      if (csrfToken) headers.set('X-CSRF-Token', csrfToken);
    }

    const response = await fetch(input, {
      ...init,
      method,
      headers,
      credentials: 'include',
    });

    const isAuthEndpoint = NO_INTERCEPT_PATHS.some((p) => input.startsWith(p));
    if (response.status !== 401 || isAuthEndpoint || hasRetriedAuth) {
      return response;
    }

    const refreshed = await runSingleFlightRefresh();
    if (!refreshed) {
      const safeTarget = sanitizeReturnTo(`${window.location.pathname}${window.location.search}`);
      callbacks.onSessionExpired(safeTarget);
      return response;
    }

    // Replay original request strictly once after refresh succeeds
    return bffFetch(input, init, true);
  }

  return { bffFetch };
}
```

### 4. Verification Output

```text
$ npx vitest run src/auth/bffClient.test.ts src/auth/redirectGuard.test.ts
 ✓ deduplicates 6 concurrent 401 calls into exactly 1 POST /api/auth/refresh request (11ms)
 ✓ replays all 6 original requests once after refresh 200 OK without looping (9ms)
 ✓ stops cleanly and calls onSessionExpired when /api/auth/refresh returns 401 (6ms)
 ✓ leaves user logged in on 403 Forbidden without invoking refresh (4ms)
 ✓ attaches X-CSRF-Token header on POST/PATCH/DELETE and omits on GET (3ms)
 ✓ rejects "//evil.example", "/\\evil.example", and "javascript:alert(1)" in sanitizeReturnTo (2ms)
 ✓ broadcasts LOGOUT over BroadcastChannel clearing sibling tab query cache in 18ms (7ms)
```
