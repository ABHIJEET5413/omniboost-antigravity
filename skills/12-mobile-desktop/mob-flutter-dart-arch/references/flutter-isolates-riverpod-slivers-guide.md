# Flutter & Dart Architecture Reference — Isolates, Selectors, Slivers & Secure Storage

Technical reference for zero-jank Flutter engineering on Dart 3.4+ and Impeller.

---

## 1. Dart Isolate Offloading Decision Matrix

| Workload | Typical Latency | Execution Strategy | Rationale |
| --- | --- | --- | --- |
| Small JSON (`< 16 KB`) | `< 1 ms` | Root isolate `jsonDecode` | Spawn overhead exceeds parse cost |
| Medium/Large JSON (`>= 50 KB`) | `5–80 ms` | `await Isolate.run(() => parsePayload(raw))` | Keeps UI frame `< 8.3 ms`; Dart 3 zero-copy exit transfer via `Isolate.exit` |
| Image decode / resize / BlurHash | `15–120 ms` | `Isolate.run` or `ResizeImage(provider, width: px)` | Prevents raster cache bloat and frame drops |
| PBKDF2 / Argon2 / AES-GCM bulk | `20–300 ms` | `Isolate.run` or native FFI worker | Guarantees zero touch latency stalls |
| Continuous BLE / sensor / audio stream | Ongoing | Persistent worker `Isolate.spawn` + `ReceivePort`/`SendPort` | Avoids per-packet isolate startup overhead |

### Rules for `Isolate.run`
- Pass only sendable primitives, typed data (`Uint8List`), or top-level/static functions into `Isolate.run`. Do not capture `BuildContext`, `WidgetRef`, `StreamController`, or non-sendable native handles in the closure.
- Handle `IsolateSpawnException` and `FormatException` cleanly inside the repository layer so corrupt payloads map to typed domain failures.

---

## 2. Rebuild Containment: Widget Classes vs Helper Methods & Selectors

| Pattern | Rebuild Scope | Verdict |
| --- | --- | --- |
| `ref.watch(storeProvider)` in screen root | Rebuilds entire `Scaffold`, `AppBar`, and list on any field mutation | Reject |
| `ref.watch(storeProvider.select((s) => s.selectedId == id))` inside leaf `ConsumerWidget` | Rebuilds only the 2 rows whose boolean flipped (`old` and `new`) | Mandatory |
| `BlocSelector<AuthBloc, AuthState, bool>(selector: (s) => s.isBusy, ...)` | Rebuilds only the submit button subtree | Mandatory |
| `Widget _buildHeader()` method inside `State` | Shares parent `Element`; cannot be `const`; rebuilds whenever parent rebuilds | Reject |
| `class _Header extends StatelessWidget { const _Header(...); }` | Independent `Element` boundary; skipped via `const` identity check | Mandatory |

---

## 3. Scrollable Viewport & Sliver Optimization Rules

1. **Prefer `SliverList.builder` inside `CustomScrollView`** when mixing collapsing headers (`SliverAppBar`), pinned filter bars (`SliverPersistentHeader`), and paginated feeds.
2. **Avoid `shrinkWrap: true`**: A shrink-wrapped `ListView` forces eager intrinsic layout measurement of every child (`O(N)` work on frame 1), negating virtualization. Replace nested scrollable lists with multiple slivers inside one `CustomScrollView`.
3. **Supply `itemExtent` / `prototypeItem`**: When every row shares uniform height, `SliverFixedExtentList.builder(itemExtent: 84, ...)` avoids measuring offscreen items during fast scrollbar drags or `jumpTo`.
4. **Control Image Cache Resolution**: Set `cacheWidth: (displayWidth * devicePixelRatio).round()` on `Image.network` / `CachedNetworkImage` so 4000x3000 photos do not consume 48 MB each in Flutter's image cache.
5. **Targeted `RepaintBoundary`**: Apply `RepaintBoundary` around animated progress indicators, charts, or map widgets—not blindly around trivial `Text` rows (excessive layers increase GPU texture memory).

---

## 4. Mandatory `analysis_options.yaml` Hygiene Rules

```yaml
analyzer:
  language:
    strict-casts: true
    strict-inference: true
    strict-raw-types: true
linter:
  rules:
    - always_declare_return_types
    - avoid_dynamic_calls
    - cancel_subscriptions
    - close_sinks
    - prefer_const_constructors
    - prefer_const_declarations
    - prefer_const_literals_to_create_immutables
    - use_build_context_synchronously
```

### Disposal Checklist (`State.dispose`)
- `TextEditingController.dispose()`
- `ScrollController.dispose()`
- `FocusNode.dispose()`
- `AnimationController.dispose()` (must dispose BEFORE `super.dispose()`)
- `StreamSubscription.cancel()`
- `Timer.cancel()`
- Riverpod auto-disposing providers (`ref.onDispose(() => timer.cancel())`)

---

## 5. `flutter_secure_storage` Platform Hardening Options

| Platform | Configuration | Security Property |
| --- | --- | --- |
| iOS | `IOSOptions(accessibility: KeychainAccessibility.first_unlock_this_device, synchronizable: false)` | Accessible after first device unlock; excluded from iCloud Keychain sync |
| Android | `AndroidOptions(encryptedSharedPreferences: true, resetOnError: false)` | AES-256-GCM value encryption backed by Android Keystore; avoid silently wiping vault without handling corruption explicitly |
| macOS / Linux / Windows | `MacOsOptions(accessibility: KeychainAccessibility.first_unlock_this_device)` | Uses OS Keychain / libsecret / DPAPI rather than plaintext JSON files |
