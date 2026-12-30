---
name: mob-offline-first-sync
category: 12-mobile-desktop
tags: [offline-first, local-db, outbox-sync, conflict-resolution, keychain]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces offline-first client persistence with durable local mutation outboxes,
  idempotent reconnect replay, HTTP 409 conflict preservation, single-flight token
  refresh, hardware Keychain/Keystore storage, and background lifecycle suspension.
  Use when building offline-capable mobile or desktop sync engines, local SQLite
  mutation queues, conflict merge UIs, or background/foreground reconnect logic.
  Do not use when scaffolding React Native screens (use mob-react-native-expo),
  building Flutter widget trees (use mob-flutter-dart-arch), securing Electron IPC
  bridges (use desk-electron-ipc-security), or profiling client battery/memory
  (use mob-perf-battery-memory).
---

# Domain Pack — Mobile & Desktop Client Engineering

Ship responsive 60/120 FPS mobile and desktop applications that never freeze the UI thread, survive airplane mode and OS background kills cleanly, keep credentials out of plaintext storage, and respect battery and memory budgets.

## Pre-Flight Inspection Gate

Before authoring client screens, local persistence, or native bridge code:

1. **Inspect Platform & SDK Manifests**: Read `package.json`, `pubspec.yaml`, `Cargo.toml`, `src-tauri/tauri.conf.json`, `Podfile`, `build.gradle.kts`, or `Info.plist` / `AndroidManifest.xml` to verify exact SDK targets, minimum OS versions, and permissions.
2. **Audit Storage & Threading Primitives**: Identify the local store (SQLite/Drift/Room/CoreData/WatermelonDB), secure vault (iOS Keychain / Android Keystore / `tauri-plugin-stronghold` / OS credential vault), and background worker APIs already installed.
3. **Check Lifecycle & Permission Surface**: Map foreground, background, app-termination, deep-link, and offline reconnect transitions plus runtime permission denials (camera, location, notifications).

## Deterministic Execution Protocol

Follow these steps during every mobile/desktop milestone (consult [references/offline-sync-lifecycle-security.md](references/offline-sync-lifecycle-security.md) and [references/platform-playbooks-rn-flutter-native-tauri.md](references/platform-playbooks-rn-flutter-native-tauri.md)):

1. **Protect the Main / UI Thread Unconditionally**:
   - Execute **zero** synchronous disk I/O, JSON parsing of large payloads (> 100 KB), crypto hashing, image decoding, or SQL queries on the UI thread. Offload to isolates (Flutter), coroutines `Dispatchers.IO` (Kotlin), `Task.detached`/actors (Swift), background threads/Rust async commands (Tauri), or Worker/JSI threads (RN/Electron).
2. **Design Offline-First Local Storage & Deterministic Conflict Resolution**:
   - Read UI state from local cache/DB first for instant rendering; queue mutations in a persistent local outbox table (`mutation_id`, `entity_id`, `base_version`, `payload`, `retry_count`).
   - Implement explicit conflict resolution (optimistic version checks + server merge, deterministic LWW with logical clock, or user-prompted merge)—never silently drop offline edits.
3. **Store Credentials Only in Hardware-Backed Secure Vaults**:
   - Save auth tokens, refresh tokens, and encryption keys exclusively in iOS Keychain, Android EncryptedSharedPreferences/Keystore, or OS native credential vaults (`safeStorage` in Electron, OS keyring in Tauri). Never store tokens in `AsyncStorage`, `SharedPreferences`, `UserDefaults`, `localStorage`, or unencrypted SQLite.
4. **Handle Lifecycle Suspension, Process Death & Resource Teardown**:
   - Flush pending writes and pause timers/polling/sensors/WebSockets on background transition; re-validate stale sessions and flush the offline outbox safely on foreground resume.
   - Dispose every listener, subscription, animation controller, stream, and native IPC bridge handler on screen unmount/window close.
5. **Enforce Desktop IPC & Webview Hardening (Electron / Tauri)**:
   - Keep `contextIsolation: true`, `nodeIntegration: false`, strict CSP, and typed allowlisted IPC commands (Tauri capabilities / Electron preload bridge). Never expose raw filesystem or shell execution to untrusted web content.
6. **Verify Battery, Bundle Size & Memory Hygiene**:
   - Check release artifact size, image/asset compression, list virtualization (`FlatList`/`FlashList`/`ListView.builder`/`LazyColumn`), and confirm zero growing subscriptions across repeated screen open/close cycles.

## Quantitative & Structural Guardrails

- **Zero Main-Thread Blocking I/O**: 0 synchronous filesystem, database, or network calls on UI threads; frame budget target `<= 16.6 ms` (60 FPS) / `<= 8.3 ms` (120 FPS).
- **Zero Plaintext Credential Storage**: 0 auth tokens or API secrets stored in `AsyncStorage`, `UserDefaults`, `SharedPreferences`, `localStorage`, or plaintext config files.
- **100% Offline Mutation Durability**: Offline writes persist across OS app kill and replay idempotently using client-generated UUIDs upon reconnect.
- **100% Subscription Cleanup**: Every mounted event listener, stream, WebSocket, or timer has a paired teardown in unmount/dispose lifecycle hooks.
- **Minimal Permissions**: Request runtime OS permissions only just-in-time with graceful fallback UI when denied.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Storing JWTs, OAuth refresh tokens, or user secrets in `AsyncStorage`, `localStorage`, `UserDefaults`, or unencrypted `SharedPreferences`.
- **Strictly Forbidden**: Running synchronous disk reads, large JSON parses, or SQLite writes on the main UI thread.
- **Strictly Forbidden**: Enabling `nodeIntegration: true` or disabling `contextIsolation` in Electron, or exposing unconstrained shell/FS commands in Tauri.
- **Strictly Forbidden**: Polling the network in tight background intervals (draining battery) instead of using push/backoff or OS background schedulers (`WorkManager` / `BGTaskScheduler`).
- **Strictly Forbidden**: Rendering unbounded lists in non-virtualized `ScrollView` / `Column` containers or leaking subscriptions on navigation unmount.

## Progressive References & Worked Example

- Offline sync, lifecycle suspension & secure credential storage: [references/offline-sync-lifecycle-security.md](references/offline-sync-lifecycle-security.md)
- Platform playbooks (React Native, Flutter, Swift, Kotlin, Electron, Tauri): [references/platform-playbooks-rn-flutter-native-tauri.md](references/platform-playbooks-rn-flutter-native-tauri.md)
- Complete worked example: [examples/offline-sync-mobile-feature-example.md](examples/offline-sync-mobile-feature-example.md)
