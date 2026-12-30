# Platform Playbooks: React Native, Flutter, Swift, Kotlin, Electron & Tauri

## 1. React Native (TypeScript)
- **Thread Protection**: Keep JS thread light; run gesture/layout animations on the UI thread via Reanimated worklets (`useAnimatedStyle`) rather than JS `setState` timers.
- **Virtualization**: Use `FlashList` or tuned `FlatList` (`keyExtractor`, memoized `renderItem`, `removeClippedSubviews`) for > 20 items; never map hundreds of items inside `<ScrollView>`.
- **Memory & Cleanup**: Cancel `AbortController` fetches, clear `AppState.addEventListener` subscriptions, and release timers inside `useEffect` cleanup functions.
- **Bundle Size**: Enable Hermes bytecode, Android R8/ProGuard shrinking, and avoid shipping full Node polyfills or giant locale bundles.

## 2. Flutter (Dart)
- **Isolate Offloading**: Offload JSON decoding of large payloads, encryption, and image processing via `Isolate.run(...)` (`compute`) so UI frames stay under `16.6 ms` (or `8.3 ms` on 120 Hz screens).
- **Widget Rebuild Discipline**: Use `const` constructors, scoped selectors (`ref.watch(provider.select(...))`), and `ListView.builder` / `SliverList`—never trigger full-tree `setState` from scroll listeners.
- **Disposal**: Override `dispose()` on every `StatefulWidget` to dispose `TextEditingController`, `AnimationController`, `FocusNode`, and `StreamSubscription`.

## 3. Swift / iOS (SwiftUI & UIKit)
- **Structured Concurrency**: Mark UI models `@MainActor`; run disk/network/parsing work off-main in non-isolated `async` helpers or dedicated `actor`s; cancel `Task` handles on `.onDisappear` or use `.task(id:)`.
- **Retain Cycle Prevention**: Capture `[weak self]` inside escaping closures, Combine `.sink`, and notification observers; avoid strong reference cycles between delegates and view models.
- **Keychain Cleanup**: Note iOS Keychain entries can survive app uninstall—track a `hasLaunchedBefore` flag in `UserDefaults` to clear stale tokens cleanly on fresh install when appropriate.

## 4. Kotlin / Android (Jetpack Compose)
- **Dispatcher Hygiene**: Inject `CoroutineDispatcher` (`Dispatchers.IO` for DB/network, `Dispatchers.Default` for CPU parsing, `Dispatchers.Main` only for UI state emission). Collect flows safely with `collectAsStateWithLifecycle()` so backgrounded screens stop collecting upstream streams!
- **Compose Stability**: Keep UI state classes immutable (`@Immutable` / `val` data classes + `ImmutableList`), key `LazyColumn` items with stable database IDs, and never call repository methods directly inside composable bodies.
- **Background Work**: Use `WorkManager` with `NetworkType.CONNECTED` constraints for guaranteed sync retries instead of starting fragile raw `Service` threads.

## 5. Electron & Tauri (Desktop)
- **Electron Security Baseline**:
  - `nodeIntegration: false`, `contextIsolation: true`, `sandbox: true`, `webSecurity: true`.
  - Expose minimal validated RPC functions via `contextBridge.exposeInMainWorld` (never expose raw `ipcRenderer.send` directly).
  - Validate `event.senderFrame.url` and input schemas inside every `ipcMain.handle` callback.
- **Tauri Security & Performance Baseline**:
  - Scope permissions strictly in `src-tauri/capabilities/*.json` (least-privilege FS paths, zero arbitrary shell execution).
  - Keep heavy I/O, SQLite, and crypto inside `async` Rust `#[tauri::command]` handlers on Tokio worker pools so the WebView main thread never stalls.
  - Sign auto-updater artifacts with asymmetric keys and verify signatures before applying updates.
