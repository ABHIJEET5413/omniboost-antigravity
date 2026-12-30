---
name: mob-swiftui-ios-native
category: 12-mobile-desktop
tags: [swift6, swiftui, ios, actors, swiftdata, keychain]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces modern Swift 6 and native SwiftUI iOS architecture with strict data-race
  concurrency, @MainActor UI isolation vs off-main actors, structured .task(id:)
  cancellation, [weak self] cycle prevention, Security.framework Keychain vaulting,
  and background SwiftData/CoreData contexts.
  Use when writing native iOS or iPadOS features in Swift 6 and SwiftUI,
  @MainActor view models, SwiftData ModelActor contexts, structured .task(id:)
  cancellation, or Apple Security.framework Keychain wrappers.
  Do not use when building Kotlin Jetpack Compose Android apps (use mob-kotlin-jetpack-compose),
  authoring React Native or Expo screens (use mob-react-native-expo), structuring
  Flutter widget trees (use mob-flutter-dart-arch), designing cross-platform offline
  outbox engines (use mob-offline-first-sync), wiring APNs/Universal Links routing
  (use mob-push-deeplinks), or auditing App Store privacy manifests
  (use mob-store-release-readiness).
---

# Modern Swift 6 & SwiftUI Native iOS Engineering

Ship data-race-free iOS 17+/18+ apps compiled under Swift 6 strict concurrency where `@MainActor` owns exclusively UI state, heavy storage and decoding execute inside isolated Swift actors, SwiftUI `.task(id:)` cancels stale work automatically, and credentials live inside Apple's Keychain enclave.

## Pre-Flight Inspection Gate

Inspect the Xcode/SwiftPM project configuration before editing SwiftUI views, persistence models, or networking actors:

1. **Check Swift Language Mode & Deployment Target**: Read `Package.swift` or `.xcodeproj/project.pbxproj` to verify `SWIFT_VERSION = 6.0` (or `SWIFT_STRICT_CONCURRENCY = complete`), minimum iOS target (`iOS 17.0`+ for `@Observable` and SwiftData vs `iOS 16.0` `ObservableObject`), and enabled entitlements (`keychain-access-groups`, App Groups).
2. **Audit Concurrency & Actor Boundaries**: Identify existing `@MainActor` `@Observable` stores, custom `actor` services, `Sendable` DTOs, and any legacy `@unchecked Sendable` or `DispatchQueue` bridges that need actor migration.
3. **Inspect Persistence & Secret Surfaces**: Verify whether the workspace uses SwiftData (`ModelContainer`/`@ModelActor`) or CoreData (`NSPersistentContainer.newBackgroundContext()`), and confirm zero auth tokens reside in `UserDefaults` or `@AppStorage`.

## Deterministic Execution Protocol

Follow these six native Apple engineering rules on every iOS implementation cycle (consult [references/swift6-concurrency-swiftdata-keychain-spec.md](references/swift6-concurrency-swiftdata-keychain-spec.md)):

1. **Separate `@MainActor` View Models from Off-Main `actor` Workers**:
   - Annotate `@Observable` presentation models with `@MainActor` so SwiftUI mutations never publish off-main.
   - Move JSON decoding, image downsampling (`CGImageSourceCreateThumbnailAtIndex`), cryptography (`CryptoKit`), and disk persistence into non-main `actor` types returning immutable `Sendable` value structs—never pass `NSManagedObject` or non-`Sendable` `@Model` instances across actor hops.
2. **Bind View-Scoped Async Work to `.task(id:)` Structured Cancellation**:
   - Launch screen fetches, search queries, and stream observations via `.task(id: query)` rather than detached `Task {}` inside `onAppear`.
   - Call `try Task.checkCancellation()` before expensive transforms or state writes, and propagate `CancellationError` without showing false error alerts when the user navigates back or types a newer query.
3. **Eliminate Reference Cycles with `[weak self]` & Value Semantics**:
   - Capture `[weak self]` in every escaping closure (`Timer.scheduledTimer`, `NotificationCenter.addObserver`, Combine `sink`, `URLSession` delegates) stored beyond the current call frame, and declare delegate protocols as `weak var delegate: SomeDelegate?`.
   - Prefer `struct` value types for immutable models and view props so ARC retain/release overhead and cycle risk drop to zero.
4. **Vault Credentials Strictly in Keychain (`kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly`)**:
   - Store OAuth tokens, refresh secrets, and symmetric keys via `Security.framework` (`SecItemAdd`, `SecItemUpdate`, `SecItemCopyMatching`, `SecItemDelete`) with `kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly` (or `kSecAttrAccessibleWhenUnlockedThisDeviceOnly` for foreground-only secrets).
   - Never persist tokens or keys in `UserDefaults.standard`, `@AppStorage`, `.plist` caches, or unencrypted SwiftData fields.
5. **Isolate SwiftData & CoreData Writes on Background Contexts**:
   - Perform batch imports, sync merges, and large queries inside a `@ModelActor` (SwiftData) or `container.newBackgroundContext()` (`context.perform { ... }` in CoreData), passing only `PersistentIdentifier` / `NSManagedObjectID` or `Sendable` DTOs back to `@MainActor`.
   - Keep `@Query` / `NSFetchedResultsController` predicates indexed and bounded so scrolling `LazyVStack` / `List` stays at 120 Hz.
6. **Keep SwiftUI Bodies Pure & Verify Under Strict Concurrency**:
   - Never allocate `DateFormatter`, `NumberFormatter`, or `JSONDecoder` inside `var body: some View` (use modern `.formatted()` APIs or static cached instances).
   - Verify every change compiles with zero concurrency warnings under `-strict-concurrency=complete` / Swift 6 mode and passes `XCTest` / Swift Testing (`@Test`) suites.

## Quantitative & Structural Guardrails

- **Strict Concurrency Warnings**: `0` Swift 6 data-race diagnostics; `0` undocumented `@unchecked Sendable` escape hatches.
- **Main-Actor Frame Ceiling**: Main thread stays `<= 8.3 ms` per frame on 120 Hz ProMotion (`<= 16.6 ms` on 60 Hz); `0` synchronous `Data(contentsOf:)` or CoreData `viewContext.save()` bulk writes on `@MainActor`.
- **Keychain Accessibility**: 100% of stored credentials use `*ThisDeviceOnly` accessibility attributes (`0` plaintext tokens in `UserDefaults` or `@AppStorage`).
- **Task Cancellation Coverage**: 100% of view-driven network/search tasks use `.task(id:)` or store and cancel `Task` handles in `deinit` / `.onDisappear`.
- **ARC Leak Hygiene**: `0` retained ViewModels or `actor` observers detected in Xcode Memory Graph / `addTeardownBlock { [weak sut] in XCTAssertNil(sut) }`.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Saving JWTs, refresh tokens, API secrets, or encryption keys in `UserDefaults`, `@AppStorage`, or unencrypted SwiftData/CoreData stores.
- **Strictly Forbidden**: Passing SwiftData `@Model` or CoreData `NSManagedObject` instances across actor boundaries instead of `PersistentIdentifier` / `Sendable` DTOs.
- **Strictly Forbidden**: Spawning untracked `Task.detached` calls from SwiftUI views without cooperative cancellation or calling `DispatchQueue.main.sync` from background actors (deadlock risk).
- **Strictly Forbidden**: Performing bulk JSON parsing, SQLite imports, or `UIImage` full-res decoding directly inside `@MainActor` methods or `var body: some View`.
- **Strictly Forbidden**: Silencing Swift 6 concurrency errors with blanket `nonisolated(unsafe)` or `@unchecked Sendable` on mutable unsynchronized classes.
- **Strictly Forbidden**: Strong-capturing `self` inside long-lived Combine `.sink`, `NotificationCenter`, or `Timer` closures attached to reference types.

## Progressive References & Worked Example

- Swift 6 actor isolation, `.task(id:)` cancellation, Keychain `OSStatus` & SwiftData `@ModelActor` reference: [references/swift6-concurrency-swiftdata-keychain-spec.md](references/swift6-concurrency-swiftdata-keychain-spec.md)
- Complete worked example (`@MainActor` `@Observable` VM, `@ModelActor` background writer, Keychain vault, `.task(id:)` SwiftUI view & Swift Testing suite): [examples/swiftui-actor-keychain-swiftdata-example.md](examples/swiftui-actor-keychain-swiftdata-example.md)
