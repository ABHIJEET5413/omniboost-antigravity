# Offline Sync, Lifecycle Suspension & Secure Credential Storage

## 1. Offline-First Outbox & Conflict Resolution Architecture

Mobile devices lose signal in elevators and subways; laptops sleep mid-request. Treat **offline as the normal state**:

1. **Local Source of Truth**: UI reads exclusively from the local SQLite/indexed store so cold start and screen transitions render in `< 100 ms`.
2. **Durable Mutation Outbox**:
   - Every user mutation writes optimistically to the local DB AND appends a record to `sync_outbox (op_id UUID PK, entity_type, entity_id, base_version, payload_json, status, retry_count, created_at)` inside a **single local SQLite transaction**.
3. **Idempotent Replay on Reconnect**:
   - Sync worker sends `op_id` as `Idempotency-Key` to the backend.
   - If the response times out after the server committed, retrying with the same `op_id` returns the saved result with zero duplicate creations.
4. **Explicit Conflict Handling**:
   - Server checks `base_version === current_version`. On HTTP `409 Conflict`, never silently overwrite the server or discard the user's local draft:
     - *Field-level safe merge*: Auto-merge disjoint edited fields.
     - *Overlapping edits*: Persist both local and server snapshots into a `conflicts` queue and prompt the user cleanly to pick/merge.

## 2. Secure Credential Storage Matrix

| Platform | Approved Secure Storage | Banned for Tokens / Secrets |
| --- | --- | --- |
| **iOS (Swift)** | Keychain (`kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly`) | `UserDefaults`, `.plist`, plaintext Documents |
| **Android (Kotlin)** | Android Keystore + `EncryptedSharedPreferences` / Tink DataStore | Plain `SharedPreferences`, external storage |
| **React Native** | `react-native-keychain` / `expo-secure-store` | `@react-native-async-storage/async-storage`, unencrypted MMKV |
| **Flutter** | `flutter_secure_storage` (Keychain + Keystore backed) | `shared_preferences` |
| **Electron** | `safeStorage` API (DPAPI / Keychain / libsecret) in Main process | Renderer `localStorage`, plaintext JSON in `userData` |
| **Tauri** | OS Keyring crate (`keyring`) or `tauri-plugin-stronghold` in Rust backend | Frontend `localStorage` / WebView IndexedDB |

**Token Refresh Safety**: Use a single-flight refresh mutex so 5 simultaneous `401` responses trigger **1** refresh-token call rather than 5 competing calls that invalidate rotating refresh tokens and log the user out.

## 3. Background/Foreground Lifecycle & Battery Discipline

- **On Background / Minimize**:
  - Cancel active non-essential HTTP polling, pause animations/camera/GPS listeners, and checkpoint unsaved editor drafts to local DB immediately (the OS can terminate backgrounded processes without calling `onDestroy`).
- **On Foreground / Resume**:
  - Refresh expired auth sessions via single-flight mutex, trigger one coalesced delta sync (`GET /changes?since=cursor`), and re-attach WebSocket with backoff + jitter.
- **Process Death Restoration**:
  - On Android (`SavedStateHandle`) and iOS (`StateRestoration`), persist navigation route IDs and critical form drafts—never rely solely on in-memory singletons surviving background kills.
- **Battery Hygiene**:
  - Batch background telemetry uploads, use coarse location unless turn-by-turn navigation is active, and delegate deferred sync jobs to OS schedulers (`WorkManager` / `BGAppRefreshTask`) with network/charging constraints.
