# App Store & Google Play Release Engineering Reference

## 1. Apple Required Reason API Codes (`PrivacyInfo.xcprivacy`)

Apple App Store Connect rejects builds (`ITMS-91053`) if the app binary or any embedded third-party framework invokes a Required Reason API without declaring an approved reason code inside `PrivacyInfo.xcprivacy`.

| API Category Constant | Triggering Apple APIs | Common Approved Reason Code | Permissible Use Scope |
| --- | --- | --- | --- |
| `NSPrivacyAccessedAPICategoryUserDefaults` | `UserDefaults`, `NSUserDefaults` | `CA92.1` | Reading/writing preferences accessible exclusively to the app itself |
| `NSPrivacyAccessedAPICategoryUserDefaults` | App Group shared `UserDefaults(suiteName:)` | `1C8F.1` | Sharing state strictly between apps/extensions in the same App Group |
| `NSPrivacyAccessedAPICategoryFileTimestamp` | `creationDate`, `modificationDate`, `stat()` | `C617.1` | Reading timestamps of files inside the app's own sandbox container |
| `NSPrivacyAccessedAPICategorySystemBootTime` | `systemUptime`, `mach_absolute_time()` | `35F9.1` | Measuring elapsed intervals inside the app (e.g., performance traces, cache TTL) |
| `NSPrivacyAccessedAPICategoryDiskSpace` | `volumeAvailableCapacityForImportantUsageKey` | `E174.1` | Checking free disk capacity before downloading media or database writes |
| `NSPrivacyAccessedAPICategoryActiveKeyboards` | `UITextInputMode.activeInputModes` | `54BD.1` | Adapting UI layout exclusively for custom keyboard apps |

- Always verify the aggregated report in Xcode via **Product -> Archive -> Right-Click Archive -> Generate Privacy Report** before uploading to App Store Connect.

## 2. Top 12 App Review & Google Play Automated Rejection Firewall

| # | Store & Policy / Guideline | Common Rejection Cause | Mechanical Pre-Submission Check |
| --- | --- | --- | --- |
| 1 | Apple 2.1 (App Completeness) | Reviewer hits broken demo login, expired OTP, or staging backend 500 | Run automated smoke login against the exact production reviewer account 1 h before submission |
| 2 | Apple 5.1.1(v) & Play Account Deletion | App supports sign-up without self-service account deletion | Verify in-app deletion route + public web deletion URL listed in Play Console |
| 3 | Apple 3.1.1 (In-App Purchase) | Linking digital subscription checkout to external Stripe web flow | Scan UI strings/URLs for external checkout routes on digital entitlements |
| 4 | Apple `ITMS-90683` | Missing/generic `Info.plist` purpose string (`"We need camera"`) | Assert every referenced framework permission has a concrete feature-specific string |
| 5 | Apple Export Compliance | Missing `ITSAppUsesNonExemptEncryption` causes TestFlight hold | Explicitly set `<key>ITSAppUsesNonExemptEncryption</key><false/>` (if HTTPS-only standard TLS) |
| 6 | Apple `ITMS-91053` | Bundled SDK invokes Required Reason API without privacy manifest | Audit `PrivacyInfo.xcprivacy` presence across all `.xcframework` dependencies |
| 7 | Play Target API Floor | `targetSdkVersion` below annual August policy cutoff (API 35+) | Enforce `targetSdk = 35` in `build.gradle.kts` CI assertion |
| 8 | Play Android 14/15 FGS Policy | Foreground service missing `android:foregroundServiceType` or justification | Parse merged `AndroidManifest.xml`; fail build if `<service>` lacks explicit FGS type |
| 9 | Play 16 KB Page Size (Android 15+) | Native `.so` libraries aligned only to 4 KB ELF segments | Run `llvm-objdump -p lib*.so \| grep LOAD` and verify `align 2**14` (`16384`) |
| 10 | Play Data Safety Mismatch | SDK collects Advertising ID or crash logs while Data Safety claims "No data collected" | Diff merged dependency tree + `AD_ID` permission against Play Data Safety CSV |
| 11 | Play Dangerous Permissions | Unused `REQUEST_INSTALL_PACKAGES`, `QUERY_ALL_PACKAGES`, or `READ_MEDIA_IMAGES` | Inspect merged `manifest-merger-release-report.txt`; strip transitive permissions with `tools:node="remove"` |
| 12 | Apple 4.2 / Play Metadata | Screenshots show wrong device bezels, placeholder text, or unimplemented features | Lock automated screenshot generation (`fastlane snapshot` / Paparazzi) against release build |

## 3. Staged Rollout Schedule & Vitals Promotion Gate Matrix

| Rollout Tier | Audience Share | Minimum Soak Window | Promotion Criteria (ALL Must Hold) | Immediate Halt Trigger (ANY Fires) |
| --- | --- | --- | --- | --- |
| Tier 0 — Internal / TestFlight | Internal QA + Dogfood | `24 h` | `0` P0 crashes, `100%` symbolicated stack traces, smoke E2E green | Any crash on launch, broken IAP/auth, or missing dSYM/mapping |
| Tier 1 — Canary | `1%` (Play) / Day 1 Phased (iOS) | `24 h` (`>= 1,000` sessions) | Crash-free sessions `>= 99.5%`, crash-free users `>= 99.8%`, ANR `< 0.47%` | Crash-free sessions `< 99.5%` OR new fatal signature `> 0.1%` sessions |
| Tier 2 — Early Access | `5%` (Play) / Day 2–3 (iOS) | `24 h` (`>= 5,000` sessions) | Crash-free sessions `>= 99.6%`, Play user-perceived crash `< 1.09%`, ANR `< 0.47%` | Support ticket spike `> 2x` baseline OR payment/login error rate `> 1%` |
| Tier 3 — Broad | `20%` -> `50%` | `24 h` per step | Stable P95 cold start (`<= +10%` vs prior version), zero metric regressions | Any bad-behavior threshold breach in Play Vitals or Xcode Organizer |
| Tier 4 — GA | `100%` | Ongoing monitoring | Tag final release commit and archive signed build artifacts + symbols | Expedited hotfix branch from release tag with incremented `versionCode`/`CFBundleVersion` |

## 4. Reproducible Signing & Symbol Upload Verification Commands

- **Verify zero secrets in Git**:
  ```bash
  git ls-files '*.p12' '*.p8' '*.mobileprovision' '*.jks' '*.keystore'
  ```
  Must return empty output (`0` lines).
- **Verify iOS dSYM UUID matches archived Mach-O binary**:
  ```bash
  dwarfdump --uuid build/LedgerPulse.xcarchive/Products/Applications/LedgerPulse.app/LedgerPulse
  dwarfdump --uuid build/LedgerPulse.xcarchive/dSYMs/LedgerPulse.app.dSYM
  ```
  Both commands must print identical UUIDs for `arm64`.
- **Verify Android AAB splits, R8 mapping, and native symbols**:
  ```bash
  ./gradlew :app:bundleRelease :app:uploadCrashlyticsMappingFileRelease
  unzip -l app/build/outputs/native-debug-symbols/release/native-debug-symbols.zip
  ```
  Confirm `arm64-v8a/` and `armeabi-v7a/` `.so.dbg` files are present alongside `mapping.txt`.
