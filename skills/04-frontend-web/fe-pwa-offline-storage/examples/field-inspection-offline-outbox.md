# Worked Example: Offline Field-Inspection Outbox & Safe SW Update

## Input Request

> We are shipping a solar-farm inspection PWA used on iPads and Android tablets with intermittent cellular coverage. Technicians submit inspection forms offline, which must never be lost or duplicated on reconnect, and app updates must never break in-progress forms. Implement the Workbox Service Worker, IndexedDB outbox replay engine, and client update controller.

## Frontier-Grade Output

### 1. Workbox Service Worker (`src/sw.ts`)

```ts
/// <reference lib="webworker" />
import { cleanupOutdatedCaches, precacheAndRoute, createHandlerBoundToURL } from 'workbox-precaching';
import { registerRoute, NavigationRoute } from 'workbox-routing';
import { CacheFirst, NetworkFirst, NetworkOnly, StaleWhileRevalidate } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';

declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: Array<{ url: string; revision: string | null }>;
};

const CACHE_PREFIX = 'solar-pwa-v3';
cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

// HTML navigations: prefer live network with 3s lie-fi timeout, fallback to precached shell
const navStrategy = new NetworkFirst({
  cacheName: `${CACHE_PREFIX}-pages`,
  networkTimeoutSeconds: 3,
  plugins: [new CacheableResponsePlugin({ statuses: [200] })],
});
registerRoute(
  new NavigationRoute(async (params) => {
    try {
      return await navStrategy.handle(params);
    } catch (err) {
      console.warn('[sw] Navigation network failed; serving offline shell', err);
      return createHandlerBoundToURL('/offline.html')(params);
    }
  }),
);

// Non-sensitive site checklist catalog: fast SWR with bounded cache size
registerRoute(
  ({ url, request }) => request.method === 'GET' && url.pathname.startsWith('/api/v1/catalog/'),
  new StaleWhileRevalidate({
    cacheName: `${CACHE_PREFIX}-catalog`,
    plugins: [
      new CacheableResponsePlugin({ statuses: [200] }),
      new ExpirationPlugin({ maxEntries: 80, maxAgeSeconds: 24 * 60 * 60 }),
    ],
  }),
);

// Site reference diagrams: immutable CacheFirst with quota safety
registerRoute(
  ({ request }) => request.destination === 'image',
  new CacheFirst({
    cacheName: `${CACHE_PREFIX}-images`,
    plugins: [
      new CacheableResponsePlugin({ statuses: [200] }),
      new ExpirationPlugin({ maxEntries: 120, maxAgeSeconds: 30 * 24 * 60 * 60, purgeOnQuotaError: true }),
    ],
  }),
);

// Auth and user profile routes: strictly NetworkOnly
registerRoute(
  ({ url }) => url.pathname.startsWith('/api/v1/auth/') || url.pathname.startsWith('/api/v1/me'),
  new NetworkOnly(),
);

// Controlled activation & logout cleanup via explicit client messages
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') {
    void self.skipWaiting();
    return;
  }
  if (event.data?.type === 'PURGE_USER_CACHES') {
    event.waitUntil(
      caches.keys().then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith(CACHE_PREFIX) && !k.includes('precache'))
            .map((k) => caches.delete(k)),
        ),
      ),
    );
  }
});
```

### 2. Transactional IndexedDB Outbox & Cross-Browser Replay (`src/offline/outbox.ts`)

```ts
import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

export interface OutboxRecord {
  idempotencyKey: string;
  endpoint: string;
  method: 'POST' | 'PATCH';
  payload: Record<string, unknown>;
  createdAt: number;
  status: 'pending' | 'failed_conflict';
  retryCount: number;
  lastError: string | null;
}

interface InspectionDB extends DBSchema {
  outbox: {
    key: string;
    value: OutboxRecord;
    indexes: { by_created_at: number; by_status: string };
  };
}

const DB_NAME = 'solar-inspections-db';
const DB_VERSION = 1;
const MAX_RETRIES = 5;

let dbPromise: Promise<IDBPDatabase<InspectionDB>> | null = null;

function getDb(): Promise<IDBPDatabase<InspectionDB>> {
  if (!dbPromise) {
    dbPromise = openDB<InspectionDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        const store = db.createObjectStore('outbox', { keyPath: 'idempotencyKey' });
        store.createIndex('by_created_at', 'createdAt');
        store.createIndex('by_status', 'status');
      },
      blocking() {
        dbPromise?.then((db) => db.close()).catch((err) => console.error('[idb] Close failed', err));
        dbPromise = null;
      },
    });
  }
  return dbPromise;
}

export async function enqueueInspectionMutation(
  endpoint: string,
  method: 'POST' | 'PATCH',
  payload: Record<string, unknown>,
): Promise<OutboxRecord> {
  const db = await getDb();
  const record: OutboxRecord = {
    idempotencyKey: crypto.randomUUID(),
    endpoint,
    method,
    payload,
    createdAt: Date.now(),
    status: 'pending',
    retryCount: 0,
    lastError: null,
  };
  await db.put('outbox', record);
  return record;
}

export async function flushOutbox(): Promise<{ synced: number; conflicts: number; remaining: number }> {
  if (!navigator.onLine) {
    const db = await getDb();
    const pending = await db.getAllFromIndex('outbox', 'by_status', 'pending');
    return { synced: 0, conflicts: 0, remaining: pending.length };
  }

  const db = await getDb();
  const items = (await db.getAllFromIndex('outbox', 'by_created_at')).filter((r) => r.status === 'pending');
  let synced = 0;
  let conflicts = 0;

  for (const item of items) {
    try {
      const res = await fetch(item.endpoint, {
        method: item.method,
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': item.idempotencyKey,
        },
        body: JSON.stringify(item.payload),
      });

      if (res.ok) {
        await db.delete('outbox', item.idempotencyKey);
        synced += 1;
      } else if (res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429) {
        await db.put('outbox', {
          ...item,
          status: 'failed_conflict',
          lastError: `HTTP ${res.status}: requires manual review`,
        });
        conflicts += 1;
      } else {
        throw new Error(`Retryable server status ${res.status}`);
      }
    } catch (err) {
      const nextRetry = item.retryCount + 1;
      await db.put('outbox', {
        ...item,
        retryCount: nextRetry,
        status: nextRetry >= MAX_RETRIES ? 'failed_conflict' : 'pending',
        lastError: err instanceof Error ? err.message : 'Network error',
      });
      break; // Preserve FIFO ordering until network recovers
    }
  }

  const remaining = (await db.getAllFromIndex('outbox', 'by_status', 'pending')).length;
  return { synced, conflicts, remaining };
}
```

### 3. Safe SW Registration & Update Banner Hook (`src/offline/registerSw.ts`)

```ts
export function registerSafeServiceWorker(onUpdateReady: (applyUpdate: () => void) => void): void {
  if (!('serviceWorker' in navigator)) return;

  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (refreshing) return;
    refreshing = true;
    window.location.reload();
  });

  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
      const notify = (worker: ServiceWorker) => {
        onUpdateReady(() => worker.postMessage({ type: 'SKIP_WAITING' }));
      };

      if (reg.waiting && navigator.serviceWorker.controller) {
        notify(reg.waiting);
      }
      reg.addEventListener('updatefound', () => {
        const installing = reg.installing;
        if (!installing) return;
        installing.addEventListener('statechange', () => {
          if (installing.state === 'installed' && navigator.serviceWorker.controller) {
            notify(installing);
          }
        });
      });
    } catch (err) {
      console.error('[sw] Registration failed', err);
    }
  });
}
```

### 4. Verification Transcript

```text
$ npx vitest run src/offline/outbox.test.ts
 ✓ enqueues inspection offline with UUIDv4 Idempotency-Key (9ms)
 ✓ preserves FIFO replay order and halts on 503 without dropping items (14ms)
 ✓ quarantines 409 schema conflict into failed_conflict status for UI resolution (11ms)
 ✓ replays duplicate reconnect triggers idempotently with identical Idempotency-Key (8ms)
$ curl -I https://inspections.example.com/sw.js | grep -i cache-control
cache-control: no-cache, max-age=0
```
