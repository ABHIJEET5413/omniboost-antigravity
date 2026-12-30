---
name: mob-perf-battery-memory
category: 12-mobile-desktop
tags: [frame-profiling, memory-leaks, battery-drain, image-downsampling, bundle-budget]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Diagnoses and eliminates mobile and desktop frame drops, memory leaks, excessive
  battery drain, uncompressed bitmap bloat, and oversized binary/APK/IPA bundles
  using profiler-verified budgets.
  Use when analyzing 16.6ms or 8.3ms frame-drop flamegraphs, downsampling decoded
  images and capping memory caches, hunting retain cycles or leaked listeners across
  navigation loops, replacing tight background polling with push or OS schedulers,
  or shrinking APK/AAB/IPA/desktop binary footprints.
  Do not use when building offline mutation outboxes and conflict sync (use
  mob-offline-first-sync), configuring App Store privacy manifests or staged rollouts
  (use mob-store-release-readiness), implementing APNs/FCM push routing or universal
  links (use mob-push-deeplinks), authoring Tauri v2 capability ACLs (use
  desk-tauri-rust-web), or profiling Linux server backend CPUs (use sys-perf-flamegraphs).
---

# Mobile & Desktop Performance, Battery & Memory Profiling

Eliminate jank, out-of-memory crashes, runaway battery drain, and bloated binaries by measuring first on mid-tier hardware, applying platform-native downsampling and cache caps, proving zero heap growth across repeated navigation loops, and enforcing strict release artifact budgets.

## Pre-Flight Inspection Gate

Capture quantitative baselines on a release/profile build running on physical mid-tier hardware before editing code:

1. **Collect Frame & Startup Traces**: Record a 15-second scroll/transition trace and cold-start TTID trace via Xcode Instruments (Core Animation + Time Profiler), Android Perfetto / Jetpack Macrobenchmark, Flutter DevTools (`--profile`), or Electron/WebView Performance tab. Never optimize from debug-mode frame timings.
2. **Inspect Heap & Leak Baseline**: Measure resident PSS/footprint memory at idle and after 20 push-pop navigation cycles using Instruments Allocations/Leaks, Android Studio Memory Profiler + LeakCanary, or Chromium Heap Snapshots.
3. **Audit Energy & Artifact Breakdown**: Capture Energy Log / `adb shell dumpsys batterystats` wakeup counts and inspect binary composition via `bundletool get-size total`, Xcode App Thinning Size Report, or `cargo-bloat` / `source-map-explorer`.

## Deterministic Execution Protocol

Follow this five-phase profiling and remediation sequence (see [references/frame-budget-memory-battery-profiling.md](references/frame-budget-memory-battery-profiling.md)):

1. **Eliminate Frame Drops via Flamegraph Attribution (`16.6 ms` / `8.3 ms`)**:
   - Rank UI/main-thread frames exceeding `16.67 ms` (`60 Hz`) or `8.33 ms` (`120 Hz`) by self-time.
   - Remove synchronous JSON parsing, regex compilation, layout-pass thrashing, nested non-virtualized scroll containers, and expensive offscreen alpha/blur layers (`shouldRasterize` misuse, unbounded `saveLayer`) from scroll/animation hot paths.
   - Stabilize list item identities (`key` / `DiffUtil` / `Identifiable`) and hoist immutable props so scrolling triggers minimal recomposition or diff work.
2. **Downsample Decoded Bitmaps & Cap In-Memory Image Caches**:
   - Decode every remote or local image strictly to its rendered pixel size (`ceil(dp * scaleFactor)`) using native subsampling (`ImageDecoder.setTargetSize`, Coil `Size`, `CGImageSourceCreateThumbnailAtIndex`, Flutter `ResizeImage`).
   - Account for RGBA_8888 memory (`width * height * 4` bytes; e.g., a 4000x3000 photo costs `48 MiB` uncompressed), cap the LRU bitmap cache at `<= 15%` of available app heap (`<= 64 MiB` on mobile), and register OS memory-pressure eviction callbacks (`onTrimMemory`, `didReceiveMemoryWarning`).
3. **Prove Zero Leaks Across 20 Navigation Cycles**:
   - Execute a deterministic 20-iteration open/scroll/close navigation loop, force GC, and diff heap generations (`Gen B - Gen A` retained objects).
   - Break closure retain cycles (`[weak self]` in Swift), bind coroutines/streams strictly to lifecycle scopes (`viewLifecycleOwner.lifecycleScope`, `DisposableEffect`), remove static `Context`/`Activity` references, and unregister native/IPC event listeners on teardown.
4. **Eliminate Tight Background Polling & Radio Wake-Locks**:
   - Audit every timer, WebSocket heartbeat, location stream, and network loop.
   - Replace sub-minute background polling with server push or coalesced OS work schedulers (`WorkManager` with `NetworkType.CONNECTED` + `setRequiresBatteryNotLow`, iOS `BGAppRefreshTask` / `NSURLSession` background transfers).
   - Downgrade continuous high-accuracy GPS (`kCLLocationAccuracyBest` / `PRIORITY_HIGH_ACCURACY`) to geofencing or significant-change listeners whenever active turn-by-turn tracking stops; batch telemetry flushes (`>= 30 s` or on backgrounding).
5. **Enforce Binary, APK/AAB, IPA & Asset Size Budgets**:
   - Enable R8 code + resource shrinking (`isMinifyEnabled = true`, `isShrinkResources = true`), AAB ABI/density splits, iOS `DEAD_CODE_STRIPPING = YES`, vector/WebP/AVIF asset compression, JS tree-shaking + lazy route splitting, and Rust `lto = true`, `strip = true`, `opt-level = "z"`.
   - Re-measure after every change and record the before/after delta table.

## Quantitative & Structural Guardrails

- **Frame Budget Compliance**: P95 frame time `<= 16.6 ms` (`60 Hz`) or `<= 8.3 ms` (`120 Hz`); frozen frames (`> 700 ms`) `= 0%`; janky frames `< 1.0%` across a 15-second scroll trace.
- **Cold-Start TTID Ceiling**: `<= 1,500 ms` on mid-tier Android hardware and `<= 1,000 ms` on iOS; `0` synchronous disk/network calls inside `Application.onCreate` or `didFinishLaunchingWithOptions`.
- **Navigation Memory-Leak Gate**: Net retained heap delta after 20 navigation open/close cycles + forced GC `<= 1.0 MiB` and `0` retained `Activity`, `Fragment`, `UIViewController`, or listener instances.
- **Decoded Bitmap Cache Ceiling**: Decoded pixel dimensions `<= 1.25x` rendered container size; image memory cache capped at `<= 15%` of heap (`<= 64 MiB` mobile / `<= 192 MiB` desktop) with active memory-warning eviction.
- **Battery & Radio Hygiene**: Idle background CPU duty cycle `< 1.0%` over 60 minutes, `0` partial wake locks held `> 60 s`, and `0` polling timers active while the app is suspended.
- **Compressed Install Size Budget**: Mobile download footprint `<= 40 MB` per ABI (or explicit on-demand asset pack delivery); desktop Tauri installer `<= 15 MB`.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Decoding full-resolution camera or CDN images (`3000x4000+`) into 120 px thumbnails without subsampling, exhausting heap with `48 MiB+` RGBA bitmaps.
- **Strictly Forbidden**: Running `setInterval`, `Timer.scheduledTimer`, or `while (isActive) { delay(5_000) }` background polling loops that prevent cellular RRC idle states and drain battery.
- **Strictly Forbidden**: Profiling in debug/unoptimized builds (`flutter run`, Xcode Debug, Android non-R8 debuggable) and declaring performance regressions fixed without release/profile traces.
- **Strictly Forbidden**: Holding strong `self` captures inside escaping notification/observer closures or storing Android `Activity`/`View` references inside singletons or static fields.
- **Strictly Forbidden**: Shipping unstripped universal fat binaries, raw multi-megabyte PNGs, or unused locale/ABI slices inside production store packages.

## Progressive References & Worked Example

- Profiler CLI matrix, bitmap downsampling math, 3-snapshot leak protocol, radio tail-energy budgets & size-shrinking flags: [references/frame-budget-memory-battery-profiling.md](references/frame-budget-memory-battery-profiling.md)
- Complete worked example (Android/iOS photo-feed jank, 20-cycle heap leak, 5s polling battery drain & 68 MB APK remediation with benchmark diff): [examples/feed-jank-leak-battery-remediation-example.md](examples/feed-jank-leak-battery-remediation-example.md)
