# Kotlin & Jetpack Compose Reference — UDF Stability, Coroutines, WorkManager & Tink

Production engineering specifications for native Android built on Kotlin 2.x, Compose BOM, Coroutines, WorkManager, and Android Keystore + Tink.

---

## 1. Compose Compiler Stability & Recomposition Audit

| Parameter Type | Default Compose Stability | Recomposition Effect | Required Fix |
| --- | --- | --- | --- |
| Primitives, `String`, `Enum`, `Function` | Stable | Skippable | None |
| `data class` with all `val` stable fields | Stable | Skippable | None |
| `kotlin.collections.List<T>` / `Map<K, V>` | Unstable (interface may be mutable) | Forces recomposition unless Strong Skipping matches reference identity | Use `kotlinx.collections.immutable.ImmutableList<T>` + `@Immutable` wrapper |
| `java.time.Instant` / external module DTO | Unstable (compiled without Compose plugin) | Blocks skipping across module boundary | Map to `@Immutable` UI model or declare in `compose_compiler_config.conf` |
| `Modifier.offset(x = scrollDp)` | Re-reads state during composition | Triggers recomposition every scroll frame | Switch to `Modifier.graphicsLayer { translationY = offsetProvider() }` |

### Enabling Compose Compiler Metrics (Gradle Kotlin DSL)
```kotlin
composeCompiler {
    reportsDestination = layout.buildDirectory.dir("compose_compiler")
    metricsDestination = layout.buildDirectory.dir("compose_compiler")
    stabilityConfigurationFiles.add(rootProject.layout.projectDirectory.file("compose_compiler_config.conf"))
}
```
Inspect `*-composables.txt` after `./gradlew :app:assembleRelease`: every list row composable must show `restartable skippable scheme(...)`.

---

## 2. Coroutine Dispatcher & Flow Lifecycle Contract

| Layer | Dispatcher | Scope Owner | Cancellation Rule |
| --- | --- | --- | --- |
| Compose UI | `Dispatchers.Main.immediate` | Composition (`rememberCoroutineScope` / `LaunchedEffect`) | Cancels automatically when composable leaves composition |
| `ViewModel` | `viewModelScope` (`Main.immediate`) | `ViewModel.onCleared()` | `SharingStarted.WhileSubscribed(5_000)` survives config rotation while halting backgrounded flows after 5 s |
| Repository I/O | Injected `@IoDispatcher` (`Dispatchers.IO`) | Caller coroutine (`withContext(ioDispatcher)`) | Always rethrow `CancellationException` before mapping errors |
| CPU Sorting / Crypto | Injected `@DefaultDispatcher` (`Dispatchers.Default`) | Caller coroutine (`withContext(defaultDispatcher)`) | Call `ensureActive()` inside tight loops over `> 1_000` elements |

---

## 3. `LazyColumn` High-Throughput Configuration Checklist

1. **Stable Identity Keys**: Pass `key = { it.id }` to `items(...)`; keys must be `Bundle`-saveable primitives (`String`, `Int`, `Long`) so `rememberSaveable` survives process death.
2. **Heterogeneous Slot Reuse**: Provide `contentType = { it.viewType }` whenever headers, banners, and content rows coexist in one `LazyColumn` so Compose recycles subcompositions per type instead of tearing them down.
3. **Scroll-Derived Triggers**: Wrap `listState.firstVisibleItemIndex > 2` inside `remember(listState) { derivedStateOf { ... } }` so a "Scroll to Top" FAB recomposes only when the boolean flips rather than on every pixel scrolled.
4. **Pagination Trigger**: Observe `snapshotFlow { listState.layoutInfo.visibleItemsInfo.lastOrNull()?.index }` inside `LaunchedEffect(listState)` with `.distinctUntilChanged()` to prefetch the next page cleanly.

---

## 4. `WorkManager` Deferrable Background Execution Matrix

| Requirement | `WorkManager` API | Production Default |
| --- | --- | --- |
| Deduplicate enqueued sync | `enqueueUniqueWork("telemetry_flush", ExistingWorkPolicy.KEEP, req)` | Prevents duplicate parallel workers after rapid reconnects |
| Network & battery guard | `Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).setRequiresBatteryNotLow(true).build()` | Respects Doze and low-battery states |
| Transient failure retry | `.setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 30, TimeUnit.SECONDS)` | Avoids thundering-herd retries |
| Max retry ceiling | Check `if (runAttemptCount >= 5) return Result.failure()` | Eliminates infinite background wake cycles |
| HTTP 4xx permanent error | Return `Result.failure(workDataOf("http_code" to code))` | Retries only 5xx / `IOException` |

---

## 5. Android Keystore + Google Tink AEAD Encryption Pattern

- **Why Tink AEAD over deprecated `EncryptedSharedPreferences`**: Jetpack `security-crypto` was deprecated; Google Tink (`com.google.crypto.tink:tink-android`) + Jetpack DataStore provides asynchronous I/O off the main thread, hardware-backed Keystore master key wrapping (`android-keystore://...`), authenticated `AES256_GCM` encryption, and explicit Associated Data (`aad`) binding ciphertext to a specific preference key.
- **Backup Exclusion**: In `res/xml/data_extraction_rules.xml`, exclude both the Tink keyset SharedPreferences file (`tink_master_keyset_prefs.xml`) and the encrypted DataStore file (`secure_session.pb`) from `<cloud-backup>` and `<device-transfer>` because Android Keystore keys cannot migrate across devices.
- **Keystore Invalidation Handling**: Catch `AEADBadTagException` / `GeneralSecurityException` if OS lock-screen or Keystore corruption invalidates the keyset—clear the corrupted ciphertext, reset auth state to signed-out, and prompt clean re-authentication rather than crashing on startup.
