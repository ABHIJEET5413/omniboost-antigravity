---
name: mob-kotlin-jetpack-compose
category: 12-mobile-desktop
tags: [kotlin, jetpack-compose, android, coroutines, workmanager, keystore]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces modern Kotlin and Jetpack Compose Android architecture using unidirectional
  UDF StateFlow models with @Immutable stability, lifecycle-aware collection, injected
  CoroutineDispatchers, keyed LazyColumn lists, WorkManager CoroutineWorker tasks,
  and Android Keystore/Tink AEAD encryption.
  Use when implementing Android Jetpack Compose composables, unidirectional StateFlow
  view models, LazyColumn keyed feeds, CoroutineWorker WorkManager tasks, or Android
  Keystore Tink AEAD persistence.
  Do not use when writing SwiftUI native iOS code (use mob-swiftui-ios-native),
  authoring React Native or Expo apps (use mob-react-native-expo), building Flutter
  Dart trees (use mob-flutter-dart-arch), designing cross-platform SQLite outbox
  sync engines (use mob-offline-first-sync), tuning cross-platform battery profiles
  (use mob-perf-battery-memory), or wiring FCM/App Links deep links
  (use mob-push-deeplinks).
---

# Modern Kotlin & Jetpack Compose Android Engineering

Build responsive 60/120 Hz native Android applications with skippable Jetpack Compose layouts, structured coroutine concurrency, Doze-compliant `WorkManager` jobs, and hardware-backed Android Keystore + Tink AEAD cryptography.

## Pre-Flight Inspection Gate

Inspect the Gradle and Android manifest surface before authoring composables, repositories, or background workers:

1. **Inspect Gradle & Compose Compiler Configuration**: Read `build.gradle.kts`, `libs.versions.toml`, and `app/build.gradle.kts` to verify `minSdk` / `targetSdk`, Kotlin 2.x Compose Compiler plugin (`kotlin.plugin.compose`), Strong Skipping status, `compose-bom` version, and `kotlinx-collections-immutable` presence.
2. **Audit Concurrency & DI Wiring**: Check whether Hilt/Koin/manual DI provides `@IoDispatcher`, `@DefaultDispatcher`, and `WorkManager` `HiltWorkerFactory` so unit tests can substitute `StandardTestDispatcher`.
3. **Verify Persistence & Cryptography Modules**: Inspect Room/DataStore schemas and check whether credentials use Google Tink (`tink-android` `AndroidKeysetManager`) backed by Android Keystore rather than plaintext `SharedPreferences` or unencrypted Proto/Preferences DataStore.

## Deterministic Execution Protocol

Follow these six Android engineering rules across every Kotlin/Compose delivery (see [references/compose-udf-coroutines-workmanager-tink.md](references/compose-udf-coroutines-workmanager-tink.md)):

1. **Model Unidirectional Data Flow (UDF) with `@Immutable` UI State**:
   - Expose a single immutable `StateFlow<UiState>` from each `ViewModel` (`stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), initial)`), with events flowing up via lambdas (`onToggleItem: (String) -> Unit`).
   - Annotate UI data classes with `@Immutable` and use `kotlinx.collections.immutable.ImmutableList` (never mutable `ArrayList` or unstable domain entities with `var` fields) so the Compose Compiler marks leaf composables skippable.
2. **Collect Flows Lifecycle-Aware via `collectAsStateWithLifecycle()`**:
   - Always import `androidx.lifecycle.compose.collectAsStateWithLifecycle` in screen composables so upstream sensors, Room queries, and network flows stop emitting when the Activity/Fragment reaches `ON_STOP`.
   - Keep `LaunchedEffect(key)` strictly tied to deterministic keys and never trigger `viewModel.load()` directly inside composable bodies.
3. **Inject `CoroutineDispatcher` & Respect Structured Cancellation**:
   - Inject `ioDispatcher: CoroutineDispatcher` (`Dispatchers.IO`) for disk/Room/network I/O and `defaultDispatcher` (`Dispatchers.Default`) for sorting, diffing, or JSON parsing—never hardcode `Dispatchers.IO` inside repositories or spawn `GlobalScope.launch`.
   - Inside `catch (e: Exception)` blocks within coroutines, rethrow `CancellationException` (`if (e is CancellationException) throw e`) so structured cancellation is never swallowed.
4. **Keep `LazyColumn` / `LazyRow` Recomposition Minimal & Keyed**:
   - Pass stable unique `key = { item -> item.id }` and `contentType = { item -> item.rowType }` to every `items(...)` block so Compose reuses item slots and preserves scroll/focus across list diffs.
   - Read rapidly changing scroll offsets (`LazyListState.firstVisibleItemIndex`) inside `derivedStateOf { ... }` or deferred `Modifier.graphicsLayer { ... }` lambdas so scroll gestures skip composition entirely.
5. **Delegate Deferrable Background Tasks to `WorkManager` (`CoroutineWorker`)**:
   - Schedule guaranteed deferrable uploads, periodic cache refreshes, and log flushes via `WorkManager.enqueueUniqueWork(..., ExistingWorkPolicy.KEEP, request)` with explicit `Constraints(requiredNetworkType = NetworkType.CONNECTED)` and `BackoffPolicy.EXPONENTIAL`.
   - Never rely on `AlarmManager` polling loops or unguarded `Service` threads that Doze mode or Android 14+ foreground-service quotas terminate.
6. **Encrypt Secrets Using Android Keystore + Google Tink AEAD**:
   - Encrypt OAuth tokens, refresh secrets, and session envelopes with `Aead` (`AES256_GCM`) whose master key URI lives in `android-keystore://app_master_key_v1` via `AndroidKeysetManager`, persisting only ciphertext bytes in Jetpack DataStore.
   - Avoid deprecated `androidx.security:security-crypto` (`EncryptedSharedPreferences`) for new features; keep `android:allowBackup="false"` or explicit `dataExtractionRules` excluding keyset prefs and encrypted token stores.

## Quantitative & Structural Guardrails

- **Compose Frame & Jank Budget**: P99 frame duration stays `<= 8.3 ms` on 120 Hz displays (`<= 16.6 ms` on 60 Hz); `0` frozen frames (`> 700 ms`) in Macrobenchmark `FrameTimingMetric`.
- **Stability Coverage**: 100% of screen UI state classes and list row parameters report `stable` / `skippable` in Compose Compiler metrics (`-P plugin:androidx.compose.compiler.plugins.kotlin:reportsDestination=...`).
- **Dispatcher Determinism**: `0` occurrences of `GlobalScope` and `0` hardcoded `Dispatchers.IO`/`Dispatchers.Main` inside testable repositories or use cases.
- **Secret Protection**: `0` plaintext JWTs, refresh tokens, or API secrets written to `SharedPreferences`, plain DataStore, Room tables, or `Log.d` statements.
- **WorkManager Retry Cap**: Every `CoroutineWorker` caps `runAttemptCount` (e.g., `<= 5`) before returning `Result.failure()` to avoid infinite battery wake loops.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Collecting `StateFlow` in Compose via plain `.collectAsState()` instead of `.collectAsStateWithLifecycle()`, keeping upstream flows hot while backgrounded.
- **Strictly Forbidden**: Passing raw Kotlin `List<T>` backed by mutable collections or `var`-mutable Room entities directly into composable row signatures without `@Immutable` wrappers.
- **Strictly Forbidden**: Swallowing `CancellationException` inside generic `catch (e: Throwable)` blocks or launching untracked work with `GlobalScope.launch`.
- **Strictly Forbidden**: Omitting `key = { ... }` in `LazyColumn` `items()` blocks or nesting vertically scrollable `LazyColumn` inside a `Modifier.verticalScroll()` `Column`.
- **Strictly Forbidden**: Storing auth tokens in plaintext `SharedPreferences`, unencrypted DataStore, or logging `Authorization` headers via `HttpLoggingInterceptor.Level.BODY` in release builds.
- **Strictly Forbidden**: Hardcoding `Dispatchers.IO` directly in repositories, preventing deterministic `runTest(StandardTestDispatcher())` verification.

## Progressive References & Worked Example

- Compose Compiler stability, UDF `StateFlow`, `WorkManager` constraints & Tink AEAD Keystore reference: [references/compose-udf-coroutines-workmanager-tink.md](references/compose-udf-coroutines-workmanager-tink.md)
- Complete worked example (UDF `@Immutable` ViewModel, keyed `LazyColumn`, `CoroutineWorker` with backoff, Tink AEAD DataStore vault & `runTest` suite): [examples/compose-udf-workmanager-keystore-example.md](examples/compose-udf-workmanager-keystore-example.md)
