---
name: fe-pwa-offline-storage
category: 04-frontend-web
tags: [pwa, service-worker, workbox, indexeddb, offline-first]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Architects resilient Progressive Web Apps with Workbox caching policies,
  transactional IndexedDB mutation outboxes, Background Sync recovery, and
  non-disruptive Service Worker update lifecycles. Use when authoring Web App
  Manifests, selecting Workbox CacheFirst/NetworkFirst/StaleWhileRevalidate
  routes, persisting offline writes in IndexedDB outboxes, wiring Background
  Sync queues, pruning versioned caches, or prompting users for safe Service
  Worker activation. Do not use when managing in-memory TanStack Query or SWR
  server-state caches (use fe-server-state-caching), streaming live WebSocket
  or SSE telemetry feeds (use fe-realtime-ws-sse), managing HttpOnly auth
  cookies or silent refresh flows (use fe-auth-session-ux), auditing Lighthouse
  LCP/INP/CLS metrics (use fe-web-performance-cwv), or tuning Vite build-time
  chunk splitting (use fe-bundler-vite-tuning).
---

# Progressive Web Apps, Service Workers & Offline Storage

Deliver deterministic offline usability and zero lost mutations by matching each URL pattern to an explicit Workbox cache policy and storing offline writes in a durable IndexedDB outbox.

## Pre-Flight Inspection Gate

Audit browser storage limits, auth boundaries, and cache blast radius before writing `sw.ts`:

1. **Inventory Route Classes**: Classify every endpoint into static hashed assets, HTML navigation documents, read-only user APIs, sensitive PII/billing endpoints, and mutating `POST`/`PUT`/`PATCH`/`DELETE` routes.
2. **Verify HTTPS & Scope Boundaries**: Confirm the Service Worker script serves from root (`/sw.js`) with `Cache-Control: no-cache, max-age=0` so browsers detect new revisions immediately without stale SW pinning.
3. **Check Storage Quota & Persistence**: Inspect `navigator.storage.estimate()` and decide whether to request `navigator.storage.persist()` for field/offline-heavy apps to guard against Safari 7-day / LRU eviction.
4. **Confirm Multi-Tab Coordination**: Determine whether active form drafts or open IndexedDB connections could break if an updated Service Worker takes control mid-session.

## Deterministic Execution Protocol

Build the offline architecture sequentially using [workbox-idb-sync-playbook.md](references/workbox-idb-sync-playbook.md):

1. **Author Valid Web App Manifest**:
   - Provide `name`, `short_name`, `start_url`, `scope`, `display: "standalone"`, `theme_color`, `background_color`, and both `192x192` and `512x512` PNG icons (including a dedicated `purpose: "maskable"` icon).
2. **Assign Explicit Workbox Route Strategies**:
   - **Hashed static assets (`/assets/*`)**: `CacheFirst` with `ExpirationPlugin` (`maxEntries`, `maxAgeSeconds`) and `CacheableResponsePlugin({ statuses: [0, 200] })`.
   - **HTML navigation documents**: `NetworkFirst` (`networkTimeoutSeconds: 3`) falling back to a precached `/offline.html` shell so deploys propagate promptly.
   - **Semi-static reference APIs (catalogs, lookup tables)**: `StaleWhileRevalidate` with bounded entry count (`<= 100`).
   - **Auth, billing, and unencrypted sensitive endpoints**: `NetworkOnly`—never cache `Set-Cookie` or cross-tenant responses in Cache Storage.
3. **Implement Transactional IndexedDB Outbox**:
   - Store offline mutations in a dedicated `outbox` object store keyed by client-generated UUIDv4 (`idempotencyKey`), `createdAt`, `endpoint`, `method`, `payload`, `retryCount`, and `status`.
   - Wrap schema upgrades inside versioned `onupgradeneeded` migrations; handle `onversionchange` by closing stale DB handles cleanly.
   - Drain the outbox in FIFO order via `BackgroundSyncPlugin` (Chromium) paired with an explicit `online` + `visibilitychange` flush loop (Safari/Firefox fallback where Background Sync API is absent).
   - Send `Idempotency-Key` headers on every replay so duplicate network deliveries never double-charge or duplicate records.
4. **Enforce Safe Worker Activation & Cache Versioning**:
   - Call `cleanupOutdatedCaches()` on `activate` and bind every runtime cache name to an explicit schema prefix (e.g., `api-ref-v3`).
   - Do **not** call `self.skipWaiting()` unconditionally during install; instead wait for user confirmation on a toast ("New version available — Reload"), send `{ type: 'SKIP_WAITING' }` via `postMessage`, and reload once on `controllerchange`.
   - On user logout, purge all user-scoped runtime caches (`caches.delete(...)`) and clear user IndexedDB stores.

## Quantitative & Structural Guardrails

- **Precache Ceiling**: Keep precached app-shell manifest `<= 2.5 MB` compressed so first-load Service Worker installation finishes rapidly on metered mobile links.
- **Navigation Timeout**: Configure `NetworkFirst` `networkTimeoutSeconds` between `2s` and `4s` to prevent indefinite hang on lie-fi networks.
- **Storage Headroom**: Enforce `ExpirationPlugin` caps (`maxEntries <= 150` images, `maxAgeSeconds <= 30 days`) and warn users when `usage / quota > 0.80`.
- **Outbox Retry Cap**: Halt automatic replay after `5` consecutive `5xx`/network failures (exponential backoff) or immediately on non-retryable `4xx` responses (surface conflict resolution UI instead of dropping data).
- **Zero Auth Leakage**: `0` authenticated private API responses retained in Cache Storage after logout.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Calling `self.skipWaiting()` unconditionally inside `install` on code-split SPAs, which causes running tabs to request deleted hashed lazy chunks and throw `ChunkLoadError`.
- **Strictly Forbidden**: Storing large binary blobs or multi-megabyte offline datasets in synchronous `localStorage` (5 MB limit, blocks main thread).
- **Strictly Forbidden**: Caching `POST`/`PATCH`/`DELETE` responses or opaque `status: 0` third-party errors (`CacheableResponsePlugin` must explicitly validate statuses; avoid caching opaque responses under `CacheFirst` without strict quota caps due to ~7 MB padding).
- **Strictly Forbidden**: Relying solely on the Chromium-only `SyncManager` (`BackgroundSync`) without an `online` event replay fallback for Safari and Firefox users.
- **Strictly Forbidden**: Setting immutable long-term `Cache-Control` headers on `/sw.js` itself.

## Progressive References & Worked Example

- Workbox strategy selection, IndexedDB outbox schema & SW update sequence: [references/workbox-idb-sync-playbook.md](references/workbox-idb-sync-playbook.md)
- Complete offline field-inspection PWA outbox & safe update prompt: [examples/field-inspection-offline-outbox.md](examples/field-inspection-offline-outbox.md)
