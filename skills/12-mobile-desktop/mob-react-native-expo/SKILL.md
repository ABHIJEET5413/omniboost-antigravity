---
name: mob-react-native-expo
category: 12-mobile-desktop
tags: [react-native, expo, hermes, reanimated, flashlist, eas]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces production React Native and Expo architecture on the New Architecture
  (Fabric, TurboModules, JSI) with Hermes bytecode, UI-thread Reanimated worklets,
  recycled FlashList virtualization, hardware-backed SecureStore/Keychain vaulting,
  and EAS release profiles.
  Use when authoring Expo or React Native screens, Hermes bytecode builds,
  Reanimated UI-thread worklets, FlashList feeds, Expo SecureStore vaults,
  or EAS build profiles.
  Do not use when building Flutter widget trees (use mob-flutter-dart-arch),
  writing SwiftUI iOS apps (use mob-swiftui-ios-native), coding Jetpack Compose
  Android UIs (use mob-kotlin-jetpack-compose), designing SQLite outbox sync
  engines (use mob-offline-first-sync), tuning cross-platform battery profiles
  (use mob-perf-battery-memory), or auditing App Store/Play Store checklists
  (use mob-store-release-readiness).
---

# React Native & Expo Production Engineering

Build 60/120 Hz React Native and Expo apps running on Hermes bytecode and the New Architecture (Fabric + TurboModules) with zero JS-thread animation drops, deterministic recycled scrolling, hardware-vaulted tokens, and reproducible EAS binary pipelines.

## Pre-Flight Inspection Gate

Inspect the repository manifests before editing screen components, native config plugins, or build profiles:

1. **Verify Runtime & Architecture Flags**: Read `app.json` / `app.config.ts`, `package.json`, `ios/Podfile.properties.json`, and `android/gradle.properties` to confirm `newArchEnabled: true`, `jsEngine: "hermes"`, Expo SDK version, and React Native patch level.
2. **Audit Native Modules & Config Plugins**: Confirm every native library supports TurboModules or Fabric interop (`npx expo-doctor`), and inspect `plugins` entries in `app.config.ts` so managed prebuild (`npx expo prebuild --clean`) stays deterministic.
3. **Check Credential, Navigation & EAS Topology**: Inspect `eas.json` profiles (`development`, `preview`, `production`), `expo-updates` `runtimeVersion` policy, Expo Router or React Navigation deep-link prefixes, and current secret storage modules (`expo-secure-store` or `react-native-keychain`).

## Deterministic Execution Protocol

Execute these six rules across every React Native / Expo implementation cycle (see [references/rn-new-arch-hermes-eas-playbook.md](references/rn-new-arch-hermes-eas-playbook.md) for exact configs and flags):

1. **Lock Hermes Bytecode & New Architecture Compatibility**:
   - Keep `jsEngine: "hermes"` and `newArchEnabled: true` enabled on both iOS and Android; avoid legacy bridge `NativeModules` proxies when a JSI TurboModule exists.
   - Measure JS bundle parse time and avoid heavy synchronous polyfills (`crypto-js`, `moment`) on cold startup; prefer native JSI modules (`expo-crypto`, `react-native-mmkv` for non-secret cache).
2. **Drive Gestures & Transitions Exclusively on the UI Thread via Reanimated Worklets**:
   - Bind gesture physics (`react-native-gesture-handler`) to Reanimated `useSharedValue` and `useAnimatedStyle` worklets (`'worklet'`) so scroll-linked headers, sheets, and springs update at 120 Hz without crossing the JS thread.
   - Keep `runOnJS` callbacks strictly bounded to discrete state commits (gesture end, snap index change) rather than per-frame drag updates.
3. **Virtualize Dynamic Lists with Recycled `FlashList` Viewports**:
   - Use `@shopify/flash-list` (`FlashList`) for every list exceeding 20 items; supply an accurate `estimatedItemSize`, stable `keyExtractor`, and `getItemType` whenever rows have heterogeneous layouts.
   - Keep row subtrees pure (`React.memo` on leaf cards), never hold unreset local `useState` inside recycled cells without keying against `item.id`, and avoid inline anonymous arrow props that defeat memoization.
4. **Vault Sensitive Credentials in Hardware-Backed Secure Storage**:
   - Store OAuth access/refresh tokens and session keys strictly via `expo-secure-store` (`keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY`) or `react-native-keychain`.
   - Enforce the iOS Keychain / Android Keystore 2048-byte practical `SecureStore` value ceiling by storing only compact opaque tokens or a 32-byte symmetric key while encrypting larger payloads outside plaintext `AsyncStorage`.
5. **Tear Down `AppState`, Network Requests & Native Listeners Deterministically**:
   - Attach an `AbortController` to every `useEffect` fetch and abort on unmount or dependency change; pause WebSocket heartbeats, location watchers, and timers when `AppState` transitions to `background` or `inactive`.
   - Return cleanup functions that call `.remove()` on `AppState.addEventListener`, `Linking.addEventListener`, `Keyboard.addEventListener`, and `NetInfo.addEventListener` subscriptions.
6. **Isolate EAS Build Profiles & OTA Runtime Compatibility**:
   - Separate `eas.json` into `development` (`developmentClient: true`), `preview` (internal distribution), and `production` (`autoIncrement: true`, signed release credentials).
   - Pin `runtimeVersion: { policy: "appVersion" }` or `"fingerprint"` so `expo-updates` OTA JS bundles never load against incompatible native TurboModule binaries.

## Quantitative & Structural Guardrails

- **Frame Budget**: UI-thread worklet frames stay `<= 8.3 ms` on 120 Hz ProMotion/LTPO displays (`<= 16.6 ms` on 60 Hz); JS thread stalls during scrolling stay `< 50 ms`.
- **Cold Start TTI**: Hermes bytecode bundle evaluation completes within `<= 400 ms` on mid-tier Android hardware; zero synchronous `AsyncStorage` reads blocking initial splash hide (`SplashScreen.preventAutoHideAsync()`).
- **SecureStore Payload Cap**: Single `expo-secure-store` entries stay `<= 2048 bytes`; `0` bearer tokens or refresh keys written to `AsyncStorage` or `MMKV` unencrypted instances.
- **List Recycling Budget**: `FlashList` blank-area ratio stays `< 1.0%` during fast fling scrolls; `estimatedItemSize` is calibrated within `+-15%` of measured median row height.
- **Cleanup Ratio**: 100% of `AppState`, `NetInfo`, `Linking`, and `fetch` hooks pair subscription creation with `.remove()` / `controller.abort()` teardown.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Driving per-frame scroll, drag, or spring animations through React `useState` or JS-driven `Animated` (`useNativeDriver: false`) across the bridge.
- **Strictly Forbidden**: Persisting JWTs, OAuth refresh tokens, PIN hashes, or private keys in `@react-native-async-storage/async-storage`, unencrypted MMKV, or `expo-constants` `extra` fields bundled into the APK/IPA.
- **Strictly Forbidden**: Rendering unbounded arrays via `.map()` inside `<ScrollView>` instead of `FlashList` or `FlatList` virtualization.
- **Strictly Forbidden**: Calling `runOnJS` inside `useAnimatedScrollHandler` on every scroll pixel or allocating new `StyleSheet` objects on every render inside recycled list cells.
- **Strictly Forbidden**: Shipping `expo-updates` OTA JavaScript bundles without a `runtimeVersion` fingerprint/appVersion guard after adding or upgrading native TurboModules.
- **Strictly Forbidden**: Embedding backend secrets in `EXPO_PUBLIC_*` environment variables (every `EXPO_PUBLIC_` value is inlined in plaintext inside the shipped Hermes bundle).

## Progressive References & Worked Example

- New Architecture, Hermes flags, Reanimated worklets, FlashList tuning & EAS config reference: [references/rn-new-arch-hermes-eas-playbook.md](references/rn-new-arch-hermes-eas-playbook.md)
- End-to-end worked example (recycled FlashList feed, Reanimated header, SecureStore vault, AppState/AbortController hook & `eas.json`): [examples/expo-feed-secure-session-example.md](examples/expo-feed-secure-session-example.md)
