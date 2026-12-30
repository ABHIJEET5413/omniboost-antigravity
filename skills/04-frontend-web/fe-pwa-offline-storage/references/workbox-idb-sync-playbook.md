# Workbox Caching, IndexedDB Outbox & Safe SW Lifecycle Playbook

## 1. Workbox Strategy Selection Matrix

| Resource Pattern | Recommended Strategy | Cache Expiration / Options | Rationale |
| --- | --- | --- | --- |
| Hashed JS/CSS bundles (`/assets/*.js`) | `Precache` or `CacheFirst` | `maxEntries: 80`, `maxAgeSeconds: 30d` | Content hash guarantees immutability; zero network latency |
| Document navigations (`request.mode === 'navigate'`) | `NetworkFirst` | `networkTimeoutSeconds: 3`, fallback `/offline.html` | Fresh HTML deploys win when online; resilient shell offline |
| Fonts (`*.woff2`) | `CacheFirst` | `maxEntries: 20`, `maxAgeSeconds: 365d` | Static binary fonts rarely change; eliminates FOUT |
| Non-sensitive catalog/metadata JSON | `StaleWhileRevalidate` | `maxEntries: 100`, `maxAgeSeconds: 24h` | Instant cached render plus background freshness refresh |
| User avatars / CDN thumbnails | `CacheFirst` | `maxEntries: 150`, `purgeOnQuotaError: true` | Bounds disk footprint; auto-evicts if quota tightens |
| Auth (`/api/auth/*`), checkout, PII mutations | `NetworkOnly` | Optional `BackgroundSyncPlugin` for idempotent writes | Eliminates stale-session or shared-device data exposure |

## 2. Service Worker Update Lifecycle (No Mid-Session Chunk Breakage)

```mermaid
sequenceDiagram
    participant Tab as Browser Tab
    participant OldSW as Active SW (v1)
    participant NewSW as Waiting SW (v2)
    Tab->>OldSW: Periodic check finds byte-diff sw.js (v2)
    NewSW->>NewSW: install & precache v2 assets (no skipWaiting)
    NewSW-->>Tab: statechange -> installed (waiting)
    Tab->>Tab: Render "Update Available" banner
    alt User clicks Reload Now
        Tab->>NewSW: postMessage({ type: "SKIP_WAITING" })
        NewSW->>NewSW: skipWaiting() -> activate -> cleanupOutdatedCaches()
        NewSW-->>Tab: controllerchange event
        Tab->>Tab: window.location.reload() (single reload guard)
    else User continues editing form
        Tab->>OldSW: Keep serving consistent v1 chunks until tab closes
    end
```

## 3. IndexedDB Transactional Outbox Schema

| Field | Type | Index | Purpose |
| --- | --- | --- | --- |
| `idempotencyKey` | `string` (UUIDv4) | Primary Key | Sent as `Idempotency-Key` HTTP header on replay |
| `endpoint` | `string` | None | Relative API URL (e.g., `/api/v1/inspections`) |
| `method` | `'POST' \| 'PUT' \| 'PATCH' \| 'DELETE'` | None | HTTP mutation verb |
| `payload` | `unknown` (JSON-serializable) | None | Structured mutation body |
| `createdAt` | `number` (epoch ms) | `by_created_at` | Preserves strict FIFO replay ordering |
| `status` | `'pending' \| 'in_flight' \| 'failed_conflict'` | `by_status` | Prevents duplicate concurrent drains and isolates 4xx conflicts |
| `retryCount` | `number` | None | Incremented on 5xx / network failure; dead-lettered at `>= 5` |
| `lastError` | `string \| null` | None | Diagnostic message surfaced in sync center UI |

## 4. Browser Storage Quotas & Eviction Protections

- **Chromium**: Up to ~60% of total disk space per origin; LRU eviction only under global disk pressure unless `navigator.storage.persist()` is granted.
- **Safari / WebKit**: Script-writable storage (IndexedDB + Cache API) in non-installed browser tabs can be purged after **7 days of no user interaction**; installing to Home Screen grants durable origin storage.
- **Opaque Responses**: A single `no-cors` opaque response counts for ~7 MB against storage quota in Chrome regardless of true byte size; enable CORS on asset CDNs and filter `CacheableResponsePlugin({ statuses: [200] })` whenever possible.

## 5. Logout & Multi-Tenant Cache Hygiene Checklist

1. Notify Service Worker via `postMessage({ type: 'PURGE_USER_CACHES' })` and await confirmation before redirecting to `/login`.
2. Delete every cache matching `user-*` or `api-*` via `caches.keys()`.
3. Run `idb.clear('outbox')` and `idb.clear('drafts')` inside a `readwrite` transaction (or prompt before wiping unsynced drafts).
4. Set `Cache-Control: no-store` on server auth/profile JSON responses as defense-in-depth.
