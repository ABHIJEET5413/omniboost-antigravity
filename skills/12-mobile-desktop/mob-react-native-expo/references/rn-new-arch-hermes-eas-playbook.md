# React Native & Expo Production Engineering Reference

Deep technical playbook covering New Architecture flags, Hermes bytecode tuning, Reanimated UI-thread worklets, FlashList recycling mechanics, hardware-backed SecureStore/Keychain rules, and EAS build & OTA release matrices.

---

## 1. New Architecture & Hermes Bytecode Verification Matrix

| Layer | Configuration File | Required Production Setting | Verification Command |
| --- | --- | --- | --- |
| Expo New Arch | `app.config.ts` | `newArchEnabled: true` | `npx expo config --type introspect` |
| JS Runtime | `app.config.ts` | `jsEngine: "hermes"` | Confirm `global.HermesInternal != null` at runtime |
| Android Hermes | `android/gradle.properties` | `hermesEnabled=true`, `newArchEnabled=true` | `./gradlew :app:bundleRelease` (verify `.hbc` bytecode) |
| iOS Hermes & Fabric | `ios/Podfile.properties.json` | `"expo.jsEngine": "hermes"`, `"newArchEnabled": "true"` | `RCT_NEW_ARCH_ENABLED=1 pod install` |
| Dependency Audit | `package.json` | All native packages support New Architecture or interop | `npx expo-doctor` (exit code `0`) |

### Startup & Bundle Hygiene
- **Inline Requires**: Metro enables `inlineRequires: true` by default in modern Expo presets; verify custom `metro.config.js` preserves `transformer.getTransformOptions` so lazy screen chunks do not parse at TTI.
- **No `EXPO_PUBLIC_` Secrets**: Expo statically replaces `process.env.EXPO_PUBLIC_*` at bundle time. Never place secret API keys, signing secrets, or service-role tokens under `EXPO_PUBLIC_*`; proxy sensitive calls through a backend BFF endpoint.
- **Splash Screen Control**: Call `SplashScreen.preventAutoHideAsync()` at module scope before root render, hydrate session pointer from `expo-secure-store`, and call `SplashScreen.hideAsync()` inside `onLayout` of the first ready root view to eliminate white flashes.

---

## 2. Reanimated UI-Thread Worklets & Gesture Rules

| Operation | Thread Target | Required API Pattern | Avoided Failure Mode |
| --- | --- | --- | --- |
| Scroll-linked opacity/scale | UI Thread (120 Hz) | `useAnimatedScrollHandler` + `useSharedValue` + `useAnimatedStyle` | Dropped frames from JS bridge serialization |
| Pan/swipe sheet physics | UI Thread (120 Hz) | `Gesture.Pan()` + `withSpring` / `withDecay` | Input lag exceeding 16.6 ms |
| Discrete commit (open detail, analytics) | JS Thread (1x on end) | `runOnJS(onSnapCommit)(index)` inside `.onEnd()` | Flooding JS queue with 120 calls/sec |
| Shared value reads in render | N/A | Never read `.value` during React render phase | Stale UI and Reanimated strict-mode warnings |

### Worklet Closure Capture Limits
- Capturing large React objects or arrays inside a `'worklet'` copies the entire graph into the UI runtime on every render. Destructure primitive scalars (`const maxHeight = headerHeight`) before referencing them inside `useAnimatedStyle`.
- Always cancel running animations (`cancelAnimation(offsetY)`) when a sheet unmounts or gesture interrupts an in-flight spring.

---

## 3. FlashList Virtualization & Cell Recycling Checklist

1. **Calibrated `estimatedItemSize`**: Measure the median rendered row height in pixels on an actual device (e.g., `88` px for a 2-line media card) rather than guessing `100`.
2. **Heterogeneous Layouts (`getItemType`)**: Return distinct string tokens (`"header" | "compact" | "media"`) from `getItemType={(item) => item.kind}` so FlashList maintains separate native view recycling pools and avoids layout thrash.
3. **Zero Unreset Cell State**: Because FlashList reuses mounted component instances across different `item` objects without unmounting, reset internal cell state whenever `item.id` changes (`const lastId = useRef(item.id)` pattern) instead of relying on `useEffect(..., [])`.
4. **Never Attach `key` Props Inside `renderItem` Children**: Using `key={item.id}` on child views inside `renderItem` destroys FlashList view recycling and spikes memory allocation; pass `keyExtractor={(item) => item.id}` on `<FlashList>` instead.
5. **Image Memory Control**: Pair `FlashList` with `expo-image` (`recyclingKey={item.id}`, `cachePolicy="memory-disk"`, explicit `width`/`height`) so recycled cells immediately clear stale bitmaps before decoding the next row's image.

---

## 4. Credential Vaulting: `expo-secure-store` vs `react-native-keychain`

| Capability | `expo-secure-store` | `react-native-keychain` | Rule |
| --- | --- | --- | --- |
| iOS Backing | iOS Keychain Services | iOS Keychain Services | Use `AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY` for background refresh tokens |
| Android Backing | Android Keystore (AES-GCM via Tink/Jetpack) | Android Keystore / StrongBox | Verify hardware security module fallback behavior on API 23+ |
| Size Limit | Strict ~2048 bytes per key | Keychain practical limit (~4 KB recommended) | Store opaque tokens or a 32-byte DEK; never dump full user JSON profiles |
| Biometric Gate | `requireAuthentication: true` | `ACCESS_CONTROL.BIOMETRY_CURRENT_SET` | Catch user-cancel & lockout errors distinctly (`ERR_SECURESTORE_AUTHENTICATION_FAILED`) |

---

## 5. `AppState` Lifecycle & `AbortController` Teardown Matrix

| Lifecycle Event | Mandatory Action |
| --- | --- |
| `AppState` -> `background` / `inactive` | Pause polling intervals, unsubscribe live WebSocket streams, flush telemetry buffers, mask sensitive views if handling financial/PII data |
| `AppState` -> `active` (from `background`) | Re-check access token expiry, trigger silent refresh if `< 60 s` left, restart foreground subscriptions once |
| Screen unmount / Blur (`useFocusEffect`) | Call `abortController.abort()`, clear `setTimeout`/`setInterval`, call `.remove()` on every native `EventSubscription` |
| `fetch` / Axios abort error | Branch on `err.name === 'AbortError'` so intentional cancellation does not emit fake crash telemetry or red-screen alerts |

---

## 6. EAS Build & `expo-updates` Profile Contract

- **`development`**: `developmentClient: true`, `distribution: "internal"`, debug symbols enabled, targets local Metro dev server.
- **`preview`**: `distribution: "internal"`, release Hermes bundle, staging API URL via EAS Environment Variables, `channel: "preview"`.
- **`production`**: `autoIncrement: true`, App Store / Play Console release signing, `channel: "production"`, `runtimeVersion: { policy: "fingerprint" }` (auto-hashes native directories & plugins so incompatible JS OTA updates never crash older binaries).
- **Pre-Publish Gate**: Run `npx tsc --noEmit`, `npx expo-doctor`, and `eas build --profile preview --local` (or cloud dry check) before cutting a production binary.
