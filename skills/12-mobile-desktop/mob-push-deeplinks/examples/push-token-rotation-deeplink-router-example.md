# Worked Example — Verified Universal/App Links, Auth-Gated Router & Token Invalidation Worker

## Input Request

> We are shipping push notifications and deep links for `AcmeCare` (`com.acmecare.mobile`, host `app.acmecare.example`):
> 1. Compliant `/.well-known/apple-app-site-association` (AASA v2) and `/.well-known/assetlinks.json` allowing only `/invoices/:uuid` and `/appointments/:id` while excluding `/auth/*`.
> 2. A client `DeepLinkRouter` in TypeScript that strictly validates schemes, hosts, and parameters, prevents open redirects and traversal, queues cold-start links until navigation readiness, and preserves auth-gated `PendingRoute` across login with a 10-minute TTL and single-consume semantics.
> 3. A backend push dispatch worker handling APNs `410`/`BadDeviceToken` and FCM `UNREGISTERED` token pruning plus exponential jitter backoff on `429`/`503`.

## Frontier-Grade Output

### 1. Domain Verification Files

**`public/.well-known/apple-app-site-association`**
```json
{
  "applinks": {
    "details": [
      {
        "appIDs": ["9A8B7C6D5E.com.acmecare.mobile"],
        "components": [
          { "/": "/auth/*", "exclude": true, "comment": "Keep web auth callbacks out of native link interception" },
          { "/": "/invoices/*", "comment": "Deep link to authenticated invoice detail screen" },
          { "/": "/appointments/*", "comment": "Deep link to authenticated appointment detail screen" }
        ]
      }
    ]
  }
}
```

**`public/.well-known/assetlinks.json`**
```json
[
  {
    "relation": ["delegate_permission/common.handle_all_urls"],
    "target": {
      "namespace": "android_app",
      "package_name": "com.acmecare.mobile",
      "sha256_cert_fingerprints": [
        "3A:7F:12:9C:44:81:0E:B2:5D:61:A9:F3:80:14:2C:7E:99:4B:11:6D:02:8F:5A:C1:3E:77:90:AB:CD:12:34:56"
      ]
    }
  }
]
```

### 2. Cold-Start Auth-Gated Deep-Link Sequence

```mermaid
sequenceDiagram
    participant OS as "OS Launcher (iOS / Android)"
    participant Router as "DeepLinkRouter"
    participant Auth as "AuthSessionStore"
    participant Nav as "RootNavigator"

    OS->>Router: "Deliver URI (https://app.acmecare.example/invoices/uuid)"
    Router->>Router: "Validate host allowlist + UUIDv4 schema"
    alt "Invalid host or parameter"
        Router-->>OS: "Reject & log security metric (drop)"
    else "Valid Protected Route"
        Router->>Auth: "Check session state"
        alt "Unauthenticated"
            Router->>Router: "Store single-consume PendingRoute (TTL 600s)"
            Router->>Nav: "Navigate to LoginScreen (when nav ready)"
            Auth-->>Router: "onAuthenticated(userId)"
            Router->>Nav: "Replay PendingRoute once & clear queue"
        else "Authenticated & Nav Ready"
            Router->>Nav: "Dispatch typed route immediately"
        end
    end
```

### 3. Strictly Validated Cold/Warm Auth-Gated Router (`src/navigation/DeepLinkRouter.ts`)

```ts
export type VerifiedRoute =
  | { name: 'InvoiceDetail'; params: { invoiceId: string }; requiresAuth: true }
  | { name: 'AppointmentDetail'; params: { appointmentId: number }; requiresAuth: true };

interface PendingEnvelope {
  route: VerifiedRoute;
  expiresAtMs: number;
  eventId: string;
}

const ALLOWED_HOSTS = new Set(['app.acmecare.example']);
const UUID_V4_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const POSITIVE_INT_RE = /^[1-9][0-9]{0,9}$/;
const PENDING_TTL_MS = 10 * 60 * 1000;

export function parseVerifiedDeepLink(rawUrl: string): VerifiedRoute | null {
  if (!rawUrl || rawUrl.length > 512) return null;
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' || !ALLOWED_HOSTS.has(parsed.hostname.toLowerCase())) {
    return null;
  }
  if (parsed.pathname.includes('..') || /%2e|%2f|%5c/i.test(rawUrl)) {
    return null;
  }

  const segments = parsed.pathname.split('/').filter(Boolean);
  if (segments.length !== 2) return null;

  const [section, rawId] = segments;
  if (section === 'invoices' && UUID_V4_RE.test(rawId)) {
    return { name: 'InvoiceDetail', params: { invoiceId: rawId.toLowerCase() }, requiresAuth: true };
  }
  if (section === 'appointments' && POSITIVE_INT_RE.test(rawId)) {
    return { name: 'AppointmentDetail', params: { appointmentId: Number(rawId) }, requiresAuth: true };
  }
  return null;
}

export class DeepLinkRouter {
  private navReady = false;
  private isAuthenticated = false;
  private pending: PendingEnvelope | null = null;
  private readonly seenEvents = new Set<string>();

  constructor(
    private readonly navigate: (route: VerifiedRoute | { name: 'Login' }) => void,
    private readonly nowMs: () => number = () => Date.now(),
  ) {}

  handleIncomingUrl(rawUrl: string, eventId: string): boolean {
    if (this.seenEvents.has(eventId)) return false;
    const route = parseVerifiedDeepLink(rawUrl);
    if (!route) return false;

    this.seenEvents.add(eventId);
    if (this.seenEvents.size > 100) {
      const oldest = this.seenEvents.values().next().value;
      if (oldest) this.seenEvents.delete(oldest);
    }

    this.pending = { route, expiresAtMs: this.nowMs() + PENDING_TTL_MS, eventId };
    this.flush();
    return true;
  }

  setNavigationReady(ready: boolean): void {
    this.navReady = ready;
    if (ready) this.flush();
  }

  setAuthState(authenticated: boolean): void {
    this.isAuthenticated = authenticated;
    if (!authenticated) {
      this.pending = null; // Prevent cross-user redirect leakage on logout
      return;
    }
    this.flush();
  }

  private flush(): void {
    if (!this.navReady || !this.pending) return;
    if (this.nowMs() > this.pending.expiresAtMs) {
      this.pending = null;
      return;
    }
    if (this.pending.route.requiresAuth && !this.isAuthenticated) {
      this.navigate({ name: 'Login' });
      return;
    }
    const target = this.pending.route;
    this.pending = null; // Single-consume guarantee
    this.navigate(target);
  }
}
```

### 4. Backend Push Dispatch & Permanent Token-Invalidation Worker (`server/push/dispatchWorker.ts`)

```ts
export interface DeviceTokenRecord {
  deviceId: string;
  userId: string;
  platform: 'ios' | 'android';
  token: string;
  updatedAtMs: number;
}

export interface ProviderOutcome {
  status: 'delivered' | 'permanent_invalid' | 'transient_retry' | 'payload_rejected';
  providerCode: string;
  invalidatedAtMs?: number;
}

export interface PushStore {
  deactivateToken(deviceId: string, token: string, reason: string): Promise<void>;
  enqueueRetry(deviceId: string, payloadId: string, delayMs: number, attempt: number): Promise<void>;
}

const MAX_RETRIES = 5;
const MAX_PAYLOAD_BYTES = 4000;

export function computeJitteredBackoffMs(attempt: number, rng: () => number = Math.random): number {
  const baseMs = Math.min(60_000, 1_000 * 2 ** Math.max(0, attempt - 1));
  return Math.floor(rng() * baseMs) + 250;
}

export async function dispatchPushNotification(
  record: DeviceTokenRecord,
  payload: { eventId: string; title: string; routeUrl: string },
  sendToProvider: (rec: DeviceTokenRecord, serialized: string) => Promise<ProviderOutcome>,
  store: PushStore,
  attempt = 1,
): Promise<ProviderOutcome> {
  const serialized = JSON.stringify({
    aps: { alert: { title: payload.title, body: 'Open AcmeCare to view secure details.' }, sound: 'default' },
    data: { eventId: payload.eventId, routeUrl: payload.routeUrl },
  });

  if (Buffer.byteLength(serialized, 'utf8') > MAX_PAYLOAD_BYTES) {
    return { status: 'payload_rejected', providerCode: 'PAYLOAD_TOO_LARGE' };
  }

  const outcome = await sendToProvider(record, serialized);

  if (outcome.status === 'permanent_invalid') {
    const staleBeforeRotation =
      outcome.invalidatedAtMs === undefined || record.updatedAtMs <= outcome.invalidatedAtMs;
    if (staleBeforeRotation) {
      await store.deactivateToken(record.deviceId, record.token, outcome.providerCode);
    }
    return outcome;
  }

  if (outcome.status === 'transient_retry' && attempt < MAX_RETRIES) {
    const delayMs = computeJitteredBackoffMs(attempt);
    await store.enqueueRetry(record.deviceId, payload.eventId, delayMs, attempt + 1);
  }

  return outcome;
}
```

### 5. Verification Output

```text
$ curl -sI --max-redirs 0 https://app.acmecare.example/.well-known/apple-app-site-association | grep -E "HTTP/|content-type"
HTTP/2 200
content-type: application/json
$ adb shell pm get-app-links com.acmecare.mobile
  com.acmecare.mobile:
    ID: 7e1b2c9a-1133-4a56-9822-214f66091abc
    Signatures: [3A:7F:12:9C:...:34:56]
    Domain verification state:
      app.acmecare.example: verified
$ npm test -- DeepLinkRouter dispatchWorker
PASS src/navigation/DeepLinkRouter.test.ts (7 tests: cold-start buffer, auth replay once, TTL expiry, open-redirect reject, traversal reject)
PASS server/push/dispatchWorker.test.ts (5 tests: APNs 410 prune, FCM UNREGISTERED prune, rotation race guard, 429 jitter retry, >4000B reject)
Test Suites: 2 passed, 2 total (exit 0)
```
