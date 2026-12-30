# Swift 6 & SwiftUI Native iOS Reference — Concurrency, SwiftData & Keychain

Authoritative engineering guide for iOS 17+/18+ compiled in Swift 6 language mode.

---

## 1. Concurrency Isolation Decision Matrix

| Component | Isolation Domain | Cross-Boundary Payload | Notes |
| --- | --- | --- | --- |
| SwiftUI `View` | `@MainActor` (implicit in Swift 6 `View`) | Value props / `@Bindable` | Keep `body` side-effect free; zero I/O |
| Presentation Store (`@Observable`) | `@MainActor final class` | Immutable `Sendable` structs | Owns view state; awaits off-main actors |
| HTTP / Decoding Client | Custom `actor` or `nonisolated` async | `Sendable` DTOs (`struct`) | `URLSession.data(for:)` suspends off-main automatically |
| SwiftData Batch Writer | `@ModelActor actor` | `PersistentIdentifier` / `Sendable` DTO | Initializes its own background `ModelContext` |
| CoreData Batch Writer | `container.newBackgroundContext()` | `NSManagedObjectID` / `Sendable` DTO | Wrap all touches in `await bgContext.perform { ... }` |
| Image Thumbnailing / Crypto | `actor` / `nonisolated` helper | `CGImage` / `Data` | Use `ImageIO` `CGImageSourceCreateThumbnailAtIndex` |

### Cooperative Cancellation Rules
- `.task(id: searchText)` cancels the previous task automatically whenever `searchText` changes or the view disappears.
- Debounce inside `.task(id:)` with `try await Task.sleep(for: .milliseconds(250))`; if a newer keystroke arrives within 250 ms, `Task.sleep` throws `CancellationError` immediately and skips the network call.
- Never catch `CancellationError` as a generic user-facing error banner: inspect `catch is CancellationError { return }` first.

---

## 2. Keychain Accessibility & `OSStatus` Handling Matrix

| Accessibility Constant | When Readable | Backup / Migration | Recommended Use |
| --- | --- | --- | --- |
| `kSecAttrAccessibleWhenUnlockedThisDeviceOnly` | Device unlocked only | Never leaves device | High-sensitivity foreground session tokens, PIN-gated secrets |
| `kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly` | Unlocked or background after first boot unlock | Never leaves device | OAuth refresh tokens required by background fetch / `BGAppRefreshTask` |
| `kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly` | Unlocked + device passcode required | Never leaves device; wiped if passcode removed | Biometric/FaceID-protected signing keys |
| `kSecAttrAccessibleAlways` (DEPRECATED) | Even before first unlock | Forbidden | **Never use** |

### Mandatory Keychain Operations
- **Upsert Pattern**: Attempt `SecItemUpdate` first (or `SecItemAdd` and branch on `errSecDuplicateItem` -> `SecItemUpdate`) so updates stay atomic without leaving an unprotected window between delete and re-add.
- **Explicit `OSStatus` Mapping**: Handle `errSecSuccess`, `errSecItemNotFound`, `errSecDuplicateItem`, `errSecInteractionNotAllowed` (locked before first unlock), and `errSecAuthFailed` explicitly as typed Swift `Error` cases.
- **Fresh Install Hygiene**: Because iOS Keychain items survive app uninstall/reinstall, record a non-sensitive boolean sentinel in `UserDefaults` (`hasInitializedKeychainV1`) and clear stale Keychain tokens on first clean launch if required by your auth threat model.

---

## 3. SwiftData (`@ModelActor`) & CoreData Thread-Safety Rules

1. **Never Share `ModelContext` Across Actors**: Each `@ModelActor` creates a dedicated `ModelExecutor` and `ModelContext` bound to its serial executor.
2. **Batch Commit Hygiene**: Disable `modelContext.autosaveEnabled = false` inside large batch imports (`> 200` rows), insert/upsert in chunks of `250–500`, and call `try modelContext.save()` per chunk to cap peak RAM footprint.
3. **Predicate & Index Discipline**: Annotate queried columns with `#Index<NoteModel>([\.updatedAt], [\.remoteID])` (iOS 18+) or CoreData entity indexes; avoid Swift closures or `.lowercased()` inside `#Predicate` where SQLite cannot use an index.
4. **Relationship Delete Rules**: Declare explicit `@Relationship(deleteRule: .cascade)` or `.nullify` on every SwiftData relationship to avoid orphaned records or unexpected cascade wipes.

---

## 4. Memory Leak & ARC Verification Checklist

- **Unit-Test Deallocation**: In every ViewModel or coordinator test, assert deallocation after scope exit:
  ```swift
  weak var weakVM: NoteListViewModel?
  do {
      let vm = NoteListViewModel(store: mockStore, vault: mockVault)
      weakVM = vm
      await vm.refresh()
  }
  #expect(weakVM == nil)
  ```
- **Observation vs Combine**: Prefer `@Observable` (iOS 17+) over `ObservableObject`/`@Published`—`@Observable` tracks per-property reads inside `body` so mutating unrelated properties does not trigger `View` re-evaluation.
- **Instruments Gate**: Profile with **Allocations**, **Leaks**, and **SwiftUI View Body** instruments before release; verify persistent heap growth returns to baseline after 10 push/pop navigation cycles.
