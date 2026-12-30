---
name: mob-flutter-dart-arch
category: 12-mobile-desktop
tags: [flutter, dart, isolates, riverpod, slivers, secure-storage]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces production Flutter and Dart engineering with Isolate.run CPU offload,
  const widget trees, fine-grained Riverpod/Bloc selectors, lazy SliverList/ListView.builder
  viewports, deterministic controller disposal, and hardware-backed flutter_secure_storage.
  Use when structuring Flutter widget trees, Dart Isolate.run compute offloads,
  Riverpod or Bloc selectors, SliverList viewports, AnimationController disposal,
  or flutter_secure_storage adapters.
  Do not use when authoring React Native or Expo screens (use mob-react-native-expo),
  building SwiftUI native iOS views (use mob-swiftui-ios-native), coding Kotlin
  Jetpack Compose Android screens (use mob-kotlin-jetpack-compose), designing
  SQLite outbox sync engines (use mob-offline-first-sync), profiling cross-platform
  battery drain (use mob-perf-battery-memory), or preparing store submissions
  (use mob-store-release-readiness).
---

# Flutter & Dart Production Architecture

Deliver jank-free 60/120 Hz Flutter applications on Impeller/Skia by keeping the root Dart isolate dedicated to widget layout and raster submission, constraining rebuild scopes to leaf widgets, disposing every native resource deterministically, and vaulting credentials inside platform-encrypted storage.

## Pre-Flight Inspection Gate

Inspect the Flutter workspace configuration prior to writing widgets, providers, or platform repositories:

1. **Inspect `pubspec.yaml` & `analysis_options.yaml`**: Verify Dart SDK constraints (`>=3.4.0 <4.0.0`), strict lint rules (`prefer_const_constructors`, `cancel_subscriptions`, `close_sinks`, `avoid_unnecessary_containers`), and pinned state management (`flutter_riverpod` or `flutter_bloc`).
2. **Audit Build & Rendering Targets**: Check `android/app/build.gradle(.kts)`, `ios/Runner/Info.plist`, and Impeller enablement flags plus platform channels or FFI bindings in use.
3. **Inspect Existing Persistence & Credential Packages**: Confirm whether `flutter_secure_storage` is configured with explicit `IOSOptions` (`KeychainAccessibility.first_unlock_this_device`) and Android `EncryptedSharedPreferences` / AES cipher options, distinct from non-sensitive `shared_preferences`.

## Deterministic Execution Protocol

Apply these six rules during every Flutter/Dart engineering pass (consult [references/flutter-isolates-riverpod-slivers-guide.md](references/flutter-isolates-riverpod-slivers-guide.md) for decision tables and lints):

1. **Offload CPU-Bound Parsing, Cryptography & Image Work via `Isolate.run`**:
   - Execute JSON decoding of responses `> 50 KB`, PBKDF2/Argon2/AES routines, compression, and image resizing inside `Isolate.run(() => ...)` (or a long-lived worker `Isolate` + `SendPort` for high-frequency streams).
   - Return immutable value objects (`@immutable` / `freezed` DTOs) across isolate boundaries rather than closures capturing `BuildContext` or widget state.
2. **Constrain Rebuilds with `const` Constructors & Fine-Grained Selectors**:
   - Mark every static leaf widget and style literal `const` so Flutter short-circuits `Element.update` via pointer equality.
   - Subscribe only to the exact scalar or sub-model needed via Riverpod `ref.watch(catalogProvider.select((s) => s.itemCount))` or `BlocSelector<CartBloc, CartState, int>`, isolating volatile animations or counters inside dedicated child `ConsumerWidget` / `StatelessWidget` classes rather than helper methods (`Widget _buildRow()`).
3. **Virtualize Scrollable Viewports with `ListView.builder` / `SliverList.builder`**:
   - Render dynamic feeds lazily with `ListView.builder`, `ListView.separated`, or `CustomScrollView` + `SliverList.builder`.
   - Supply `itemExtent` or `prototypeItem` for fixed-height rows to keep scroll-offset calculation `O(1)`, assign `ValueKey(item.id)` to stateful list items, and wrap complex custom-painted cards in `RepaintBoundary` when profiling confirms overdraw.
4. **Enforce Exhaustive `dispose()` & Mounted-Check Hygiene**:
   - Pair every `TextEditingController`, `ScrollController`, `FocusNode`, `TabController`, `AnimationController`, `Timer`, and `StreamSubscription` allocated in `initState()` with `.dispose()` / `.cancel()` inside `dispose()` before `super.dispose()`.
   - Guard every post-`await` call to `setState`, `Navigator`, or `ScaffoldMessenger` with `if (!context.mounted) return;` (or `if (!mounted) return;`).
5. **Vault Secrets Exclusively in `flutter_secure_storage`**:
   - Store OAuth access tokens, refresh tokens, and local DB passphrases solely via `FlutterSecureStorage` configured with `IOSOptions(accessibility: KeychainAccessibility.first_unlock_this_device)` and `AndroidOptions(encryptedSharedPreferences: true)`.
   - Never persist auth tokens in `shared_preferences`, Hive unencrypted boxes, or plaintext SQLite tables.
6. **Keep Business Logic Out of `build()` & Verify via Widget + Unit Tests**:
   - Keep `build(BuildContext)` pure and idempotent: zero network calls, zero controller allocations, zero `Future` instantiations inside `build()`.
   - Gate every feature with `dart analyze --fatal-infos` and `flutter test` verifying rebuild counts, isolate parsing, and disposal paths.

## Quantitative & Structural Guardrails

- **UI + Raster Frame Time**: 99th-percentile build + raster phase stays `<= 8.3 ms` on 120 Hz devices (`<= 16.6 ms` on 60 Hz); `0` main-isolate synchronous operations exceeding `4 ms`.
- **Isolate Offload Cutoff**: 100% of JSON payloads `>= 50 KB`, image transcodes, and cryptographic derivations run inside `Isolate.run` or a dedicated background isolate.
- **Rebuild Containment**: Changing a single item or counter triggers `<= 2` leaf widget rebuilds—never an entire `Scaffold` or root `MaterialApp`.
- **Static Analysis Bar**: `dart analyze --fatal-infos` exits `0` with `cancel_subscriptions`, `close_sinks`, and `prefer_const_constructors` enabled.
- **Resource Leak Budget**: 0 active `StreamSubscription`, `AnimationController`, or `FocusNode` instances surviving widget unmount across repeated push/pop navigation cycles.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Calling `jsonDecode()` on large multi-hundred-KB API payloads, resizing images, or hashing passwords directly on Flutter's root UI isolate.
- **Strictly Forbidden**: Watching an entire top-level `StateNotifier` / `Bloc` state object inside a root `Scaffold` `build()` method, forcing full-screen rebuilds on every minor field tick.
- **Strictly Forbidden**: Constructing unbounded `Column(children: items.map(...).toList())` inside `SingleChildScrollView` or setting `shrinkWrap: true` on large nested `ListView`s.
- **Strictly Forbidden**: Instantiating `TextEditingController`, `ScrollController`, `AnimationController`, or `Future` calls inside `build()`, or omitting `.dispose()` / `.cancel()` in `State.dispose()`.
- **Strictly Forbidden**: Storing bearer tokens, refresh tokens, or encryption keys in `shared_preferences` or plaintext local files instead of `flutter_secure_storage`.
- **Strictly Forbidden**: Building reusable UI subtrees as `_buildCard()` methods on a parent `State` class instead of separate `const` `StatelessWidget` / `ConsumerWidget` classes.

## Progressive References & Worked Example

- Isolates, Riverpod/Bloc selector scoping, Sliver performance, disposal lints & secure storage options: [references/flutter-isolates-riverpod-slivers-guide.md](references/flutter-isolates-riverpod-slivers-guide.md)
- Complete worked example (Isolate JSON decoder, Riverpod `.select` scoped UI, `SliverList.builder`, `flutter_secure_storage` adapter & widget test): [examples/flutter-catalog-isolate-riverpod-example.md](examples/flutter-catalog-isolate-riverpod-example.md)
