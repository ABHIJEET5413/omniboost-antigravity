# Frame Budget, Memory Leak, Battery & Bundle Profiling Reference

## 1. Cross-Platform Profiler & Benchmark Matrix

| Platform | Frame Jank & Startup Tool | Memory & Leak Detection Tool | Energy / Wakeup Profiler | Size Analysis Command |
| --- | --- | --- | --- | --- |
| **Android (Kotlin/Compose)** | Perfetto (`system_trace`) + Jetpack Macrobenchmark (`FrameTimingMetric`, `StartupTimingMetric`) | LeakCanary (debug/staging) + Android Profiler HPROF dump | `adb shell dumpsys batterystats --reset` + Battery Historian | `bundletool get-size total --apks=app.apks` |
| **iOS (Swift/SwiftUI/UIKit)** | Instruments: Core Animation FPS + Time Profiler + App Launch | Instruments: Allocations (Mark Generation) + Leaks + Memory Graph Debugger | Instruments: Energy Log + MetricKit `MXMetricPayload` | `xcodebuild -exportArchive` -> `App Thinning Size Report.txt` |
| **Flutter** | `flutter run --profile` + DevTools Performance (UI vs Raster flamegraph) | DevTools Memory: Diff Snapshots + Allocation Tracing | Xcode Energy Log / `dumpsys batterystats` | `flutter build appbundle --analyze-size` |
| **React Native / Expo** | Flashlight (`flashlight measure`) + Hermes CPU Profiler + Perfetto | Flipper/DevTools Hermes Heap Snapshot + LeakCanary / Instruments | `dumpsys batterystats` / Instruments Energy Log | `npx react-native-bundle-visualizer` + `bundletool` |
| **Desktop (Tauri / Electron)** | Chromium DevTools Performance (`60/120 Hz` trace) + `cargo flamegraph` | DevTools Memory 3-Snapshot Comparison + `heaptrack` / Instruments | macOS `powermetrics --samplers tasks` / Windows `powercfg /energy` | `cargo bloat --release --crates` + `rollup-plugin-visualizer` |

## 2. Frame-Time Budget & Stutter Classification

| Display Refresh | Total Frame Budget | UI/Layout Ceiling | Raster/GPU Ceiling | User-Perceived Impact |
| --- | --- | --- | --- | --- |
| `60 Hz` | `16.67 ms` | `<= 8.0 ms` | `<= 6.5 ms` | Frame `> 16.67 ms` drops to `30 FPS` (visible hitch) |
| `90 Hz` | `11.11 ms` | `<= 5.5 ms` | `<= 4.5 ms` | Frame `> 11.11 ms` drops to `45 FPS` |
| `120 Hz` (ProMotion/LTPO) | `8.33 ms` | `<= 4.0 ms` | `<= 3.5 ms` | Frame `> 8.33 ms` drops to `60 FPS` (scroll shimmer) |
| Any Refresh (Frozen Frame) | `> 700 ms` | N/A | N/A | Flagged by Google Play Vitals (`frozen frames` metric) |

## 3. Decoded Bitmap Footprint Math & Downsampling APIs

File size on disk (JPEG/WebP compression) is irrelevant once decoded in RAM. Uncompressed pixel memory is strictly:

$$\text{Decoded Bytes} = W_{\text{px}} \times H_{\text{px}} \times B_{\text{pixel}}$$

- `RGBA_8888` / `ARGB_8888`: $B_{\text{pixel}} = 4\text{ bytes}$ (`4032 x 3024` iPhone photo = `48.77 MiB` RAM even if the JPEG is `1.8 MB`).
- `RGB_565` (opaque photos without alpha): $B_{\text{pixel}} = 2\text{ bytes}$ (50% RAM savings).
- Downsampling a `4032 x 3024` image to a `360 x 270 px` (`120x90 dp` @ `3x`) thumbnail shrinks RAM from **`48.77 MiB` to `0.39 MiB`** (`125x` reduction).

| Platform | Native Subsampling Primitive | Memory-Warning Eviction Hook |
| --- | --- | --- |
| Android (Coil / Native) | `ImageRequest.Builder(ctx).size(widthPx, heightPx).precision(Precision.INEXACT)` / `ImageDecoder.setTargetSize` | `ComponentCallbacks2.onTrimMemory(level)` (`TRIM_MEMORY_RUNNING_LOW` -> evict LRU) |
| iOS (ImageIO) | `CGImageSourceCreateThumbnailAtIndex` with `kCGImageSourceThumbnailMaxPixelSize` + `kCGImageSourceCreateThumbnailFromImageAlways: true` | `UIApplication.didReceiveMemoryWarningNotification` -> `NSCache.removeAllObjects()` |
| Flutter | `ResizeImage(NetworkImage(url), width: targetPx)` + `PaintingBinding.instance.imageCache.maximumSizeBytes = 64 << 20` | `WidgetsBindingObserver.didHaveMemoryPressure()` -> `imageCache.clear()` |
| Web / Tauri / Electron | Server/CDN resize query + `<img decoding="async" loading="lazy">` + `createImageBitmap(blob, { resizeWidth })` | Revoke `URL.createObjectURL` immediately after load/unmount |

## 4. Deterministic 20-Cycle Leak Detection Protocol

1. Boot release/profile app to root screen (`Home`), wait 3 s for initial caches to settle, force GC, and record **Generation 0 (`H0`)**.
2. Push target screen (`Detail`), scroll 5 viewports, interact with media/subscriptions, pop back to `Home`. Repeat **20 times**.
3. Wait 2 s for exit animations to complete, force GC twice, and record **Generation 20 (`H20`)**.
4. Compute $\Delta H = H_{20} - H_{0}$:
   - **Pass**: $\Delta H \le 1.0\text{ MiB}$, `0` live instances of `DetailActivity`/`DetailViewController`/`DetailViewModel`, and `0` growing listener/observer counts.
   - **Fail**: Linear staircase memory slope (`+k MiB` per navigation) -> inspect shortest GC root path in HPROF / Instruments Retain Cycle Graph.

## 5. Battery & Cellular Radio Tail-Energy Rules

Every independent cellular HTTP request transitions the modem from `RRC_IDLE` to `RRC_CONNECTED` (`~200-400 mA`) and holds a tail state for `5-15 seconds` after the last packet. Polling every `10 s` keeps the radio permanently pinned in high-power mode.

| Energy Drain Vector | Diagnostic Signature | Required Remediation |
| --- | --- | --- |
| Tight background polling (`< 60 s`) | `dumpsys batterystats` shows `> 20` radio wakeups/hour | Push wakeups (APNs/FCM) or `WorkManager` `PeriodicWorkRequest` (`>= 15 min` + `setRequiresBatteryNotLow(true)`) |
| Orphaned partial wake lock | `Wake lock ... held for > 60s` in Battery Historian | Always specify timeout (`wakeLock.acquire(30_000L)`) and release in `finally` |
| Continuous high-accuracy GPS | Instruments Energy Log shows constant `Location` bar | Switch to `CLLocationManager.startMonitoringSignificantLocationChanges()` or geofences off active navigation |
| Unbatched analytics/telemetry | Bursts of tiny POSTs every 2-5 s | Buffer locally in ring buffer; flush every `>= 30 s`, at `>= 25` events, or on `onStop`/`sceneDidEnterBackground` |

## 6. Binary & Bundle Shrinking Flags

- **Android Gradle**: `isMinifyEnabled = true`, `isShrinkResources = true`, `proguard-android-optimize.txt`, `bundle { abi { enableSplit = true }; density { enableSplit = true }; language { enableSplit = true } }`, convert raster PNGs to lossy/lossless WebP (`cwebp -q 82`), strip unused `META-INF/*` license duplicates.
- **iOS Xcode**: `DEAD_CODE_STRIPPING = YES`, `STRIP_INSTALLED_PRODUCT = YES`, `SWIFT_OPTIMIZATION_LEVEL = -Osize` (size-constrained extensions) or `-O`, Asset Catalogs (`.xcassets`) for App Thinning by `@2x`/`@3x` scale, `ENABLE_BITCODE = NO`.
- **Rust / Tauri (`Cargo.toml`)**: `[profile.release] opt-level = "z"`, `lto = true`, `codegen-units = 1`, `panic = "abort"`, `strip = true`.
