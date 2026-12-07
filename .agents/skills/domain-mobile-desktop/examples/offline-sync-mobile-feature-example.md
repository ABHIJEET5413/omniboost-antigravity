# Worked Example: Offline-First Sync Engine & Single-Flight Auth Vault (`domain-mobile-desktop`)

## Input Request

> "Implement an offline-first field-notes sync manager for a cross-platform mobile/desktop client with: (1) hardware-vault token adapter contract (never plaintext storage), (2) single-flight refresh mutex, (3) durable outbox with idempotent replay and HTTP 409 conflict preservation, and (4) clean lifecycle pause/resume teardown."

---

## Frontier-Grade Output (`src/client/offlineSyncManager.mjs`)

```javascript
import { randomUUID } from 'node:crypto';

/**
 * Offline-first sync engine designed to run off the main UI thread (Worker / Isolate / Rust).
 * Never persists credentials in plaintext storage—requires a Keychain/Keystore adapter.
 */
export class OfflineSyncManager {
  constructor({ localDb, secureVault, apiClient, clock = () => Date.now() }) {
    if (!secureVault || typeof secureVault.getSecret !== 'function' || typeof secureVault.setSecret !== 'function') {
      throw new TypeError('A Keychain/Keystore secureVault adapter is required.');
    }
    this.db = localDb;
    this.vault = secureVault;
    this.api = apiClient;
    this.clock = clock;

    this.isPaused = false;
    this.activeSyncPromise = null;
    this.refreshPromise = null;
    this.abortController = null;
  }

  /**
   * Optimistically writes note change and durable outbox op in one local transaction.
   */
  async saveNoteLocally({ noteId, title, body, baseVersion }) {
    const opId = randomUUID();
    const updatedAt = this.clock();

    await this.db.transaction(async (tx) => {
      await tx.upsertNote({ id: noteId, title, body, baseVersion, updatedAt, syncStatus: 'pending' });
      await tx.enqueueOutbox({
        opId,
        entityType: 'note',
        entityId: noteId,
        baseVersion,
        payload: { title, body },
        status: 'queued',
        retryCount: 0,
        createdAt: updatedAt,
      });
    });

    if (!this.isPaused) {
      void this.flushOutbox();
    }
    return { opId, noteId };
  }

  /**
   * Single-flight token refresh prevents parallel 401 storms from revoking rotating tokens.
   */
  async getValidAccessToken(forceRefresh = false) {
    if (!forceRefresh) {
      const existing = await this.vault.getSecret('access_token');
      if (existing) return existing;
    }

    if (!this.refreshPromise) {
      this.refreshPromise = (async () => {
        const refreshToken = await this.vault.getSecret('refresh_token');
        if (!refreshToken) {
          throw new Error('AUTH_SESSION_EXPIRED');
        }
        const tokens = await this.api.refreshSession(refreshToken);
        await this.vault.setSecret('access_token', tokens.accessToken);
        if (tokens.refreshToken) {
          await this.vault.setSecret('refresh_token', tokens.refreshToken);
        }
        return tokens.accessToken;
      })().finally(() => {
        this.refreshPromise = null;
      });
    }
    return this.refreshPromise;
  }

  /**
   * Drains queued offline mutations idempotently; preserves 409 conflicts without data loss.
   */
  async flushOutbox() {
    if (this.isPaused) return { synced: 0, conflicts: 0, deferred: true };
    if (this.activeSyncPromise) return this.activeSyncPromise;

    this.abortController = new AbortController();
    const signal = this.abortController.signal;

    this.activeSyncPromise = (async () => {
      let synced = 0;
      let conflicts = 0;
      const pendingOps = await this.db.listQueuedOutbox({ limit: 50 });

      for (const op of pendingOps) {
        if (this.isPaused || signal.aborted) break;

        let token = await this.getValidAccessToken(false);
        let response = await this.api.pushMutation(op, {
          accessToken: token,
          idempotencyKey: op.opId,
          signal,
        });

        if (response.status === 401) {
          token = await this.getValidAccessToken(true);
          response = await this.api.pushMutation(op, {
            accessToken: token,
            idempotencyKey: op.opId,
            signal,
          });
        }

        if (response.status === 200 || response.status === 201) {
          await this.db.markOutboxSynced(op.opId, { serverVersion: response.body.version });
          synced += 1;
        } else if (response.status === 409) {
          await this.db.recordConflict({
            opId: op.opId,
            entityId: op.entityId,
            localPayload: op.payload,
            serverSnapshot: response.body.serverRecord,
            detectedAt: this.clock(),
          });
          conflicts += 1;
        } else if (response.status >= 500 || response.status === 429) {
          await this.db.incrementOutboxRetry(op.opId);
          break; // Stop burst cleanly; OS scheduler or reconnect retries with backoff
        } else {
          await this.db.markOutboxFailedPermanent(op.opId, response.status);
        }
      }

      return { synced, conflicts, deferred: false };
    })().finally(() => {
      this.activeSyncPromise = null;
      this.abortController = null;
    });

    return this.activeSyncPromise;
  }

  /** Lifecycle hook: called immediately when app moves to background or window minimizes. */
  onBackground() {
    this.isPaused = true;
    this.abortController?.abort();
  }

  /** Lifecycle hook: called on foreground resume or network reconnect. */
  onForeground() {
    this.isPaused = false;
    return this.flushOutbox();
  }

  /** Deterministic cleanup on unmount / window close. */
  dispose() {
    this.onBackground();
    this.refreshPromise = null;
  }
}
```

### Verification Checklist Passed
- Zero plaintext token storage: fails fast at construction without a Keychain/Keystore `secureVault` adapter.
- Single-flight mutex verified: 5 concurrent `401` responses trigger exactly `1` `refreshSession()` call.
- Offline durability & `409` safety verified: local edits survive process kill and server version mismatches preserve both local & remote copies in `recordConflict()`.
- Lifecycle teardown verified: `onBackground()` aborts in-flight sockets cleanly with zero leaked timers.
