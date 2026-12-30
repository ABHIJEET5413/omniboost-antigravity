---
name: mob-store-release-readiness
category: 12-mobile-desktop
tags: [app-store-review, google-play-release, privacy-manifest, code-signing, staged-rollout]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Automates App Store and Google Play release engineering with reproducible CI code
  signing, Apple PrivacyInfo.xcprivacy and Play Data Safety compliance, ABI-split
  artifacts, staged rollout crash-free gates, and store review rejection prevention.
  Use when authoring iOS PrivacyInfo.xcprivacy manifests, auditing Play Console Data
  Safety disclosures, automating Fastlane Match or Gradle Play App Signing lanes,
  gating staged rollouts on Crashlytics or Sentry crash-free rates (>= 99.5%),
  configuring AAB ABI splits and dSYM/ProGuard symbol uploads, or checking App Review
  and Play Policy compliance before submission.
  Do not use when profiling runtime frame jank or battery drain (use
  mob-perf-battery-memory), implementing APNs/FCM push routing or universal links
  (use mob-push-deeplinks), designing offline SQLite mutation sync (use
  mob-offline-first-sync), configuring Tauri desktop updaters (use
  desk-tauri-rust-web), or building non-mobile GitHub Actions workflows (use
  gh-actions-cicd).
---

# App Store & Google Play Release Readiness

Ship predictable, rejection-free mobile store releases using ephemeral CI code signing, verified privacy manifests and Data Safety disclosures, complete crash symbolication, ABI-split bundles, and telemetry-gated staged rollouts.

## Pre-Flight Inspection Gate

Inspect store manifests, signing pipelines, and SDK inventories before building release candidates:

1. **Inspect Platform SDK & Policy Floors**: Read `ios/*/Info.plist`, `PrivacyInfo.xcprivacy`, `*.entitlements`, `android/app/build.gradle.kts`, and `AndroidManifest.xml` to verify current Apple Xcode SDK minimum, Google Play `targetSdkVersion` requirement (API 35+ floor), and Android 15+ 16 KB ELF page alignment for native `.so` libraries.
2. **Audit Third-Party SDK Privacy Footprints**: Enumerate every SPM/CocoaPods XCFramework and Gradle dependency; confirm every required-reason iOS SDK bundles its own `PrivacyInfo.xcprivacy` and matches Play Data Safety collection answers.
3. **Verify Signing & Symbolication Plumbing**: Confirm `fastlane/Fastfile`, `ExportOptions.plist`, Play App Signing keystore wiring, and automated dSYM / R8 `mapping.txt` / native debug-symbol uploads to Crashlytics or Sentry.

## Deterministic Execution Protocol

Follow these five release-engineering stages on every production candidate (see [references/app-store-play-release-checklist.md](references/app-store-play-release-checklist.md)):

1. **Automate Ephemeral, Zero-Repo-Secret Code Signing**:
   - Configure iOS signing in CI using Fastlane `match(readonly: true)` authenticated with an App Store Connect API key from secret env vars inside a temporary keychain wiped in an `ensure` block.
   - Sign Android App Bundles (`.aab`) with an upload keystore decoded into a temporary runner directory (`chmod 600` + `trap` deletion), delegating final release signing to Google Play App Signing.
2. **Guarantee `PrivacyInfo.xcprivacy` & Play Data Safety Parity**:
   - Declare every Required Reason API category (`UserDefaults` `CA92.1`, `FileTimestamp` `C617.1`, `SystemBootTime` `35F9.1`, `DiskSpace` `E174.1`), `NSPrivacyTracking`, and `NSPrivacyCollectedDataTypes` in `PrivacyInfo.xcprivacy`, and generate the aggregated Xcode Privacy Report to verify SDK coverage.
   - Reconcile collected identifiers, crash diagnostics, and third-party SDK sharing 1:1 with the Google Play Data Safety CSV; verify in-app + web account deletion flows satisfy App Store Guideline 5.1.1(v) and Play Account Deletion rules.
3. **Build ABI-Split Bundles & Verify 100% Crash Symbolication**:
   - Package Android strictly as `.aab` with `abi`, `density`, and `language` splits enabled plus `ndk { debugSymbolLevel = "FULL" }`; upload R8 `mapping.txt` and `native-debug-symbols.zip` to Play Console and Sentry/Crashlytics.
   - Archive iOS with `ENABLE_BITCODE = NO` and `DEBUG_INFORMATION_FORMAT = dwarf-with-dsym`; cross-check `dwarfdump --uuid` between the `.ipa` Mach-O binary and uploaded `.dSYM` bundle before promoting to TestFlight.
4. **Run the Automated Pre-Submission Review Firewall**:
   - Verify non-empty, action-specific `Info.plist` purpose strings (`NSCameraUsageDescription`, `NSPhotoLibraryUsageDescription`, `NSLocationWhenInUseUsageDescription`), explicit `ITSAppUsesNonExemptEncryption`, zero private API selector calls, valid reviewer demo credentials (with 2FA bypass for test account), and zero external digital-goods payment links violating Guideline 3.1.1.
   - On Android, validate every `<service>` declares an exact `android:foregroundServiceType` (Android 14+), remove unused dangerous permissions (`REQUEST_INSTALL_PACKAGES`, `MANAGE_EXTERNAL_STORAGE`), and confirm `android:exported` is set explicitly on all intent-filter components.
5. **Execute Staged Rollouts with Automated Crash-Free Promotion Gates**:
   - Roll out in bounded phases (`1% -> 5% -> 20% -> 50% -> 100%` on Google Play; 7-day Phased Release on App Store Connect) with a minimum 24-hour soak per tier.
   - Query Crashlytics/Sentry and Play Vitals programmatically before each expansion; automatically halt rollout if crash-free sessions dip below `99.5%`, crash-free users drop below `99.8%`, or Android user-perceived ANRs reach `>= 0.47%`.

## Quantitative & Structural Guardrails

- **Staged Rollout Vitals Gate**: Promote only when crash-free sessions `>= 99.5%`, crash-free users `>= 99.8%`, Android user-perceived ANR rate `< 0.47%`, and user-perceived crash rate `< 1.09%` over `>= 24 h` and `>= 1,000` active sessions.
- **100% Symbolication Parity**: Every release archive uploads matching dSYM UUIDs, R8 `mapping.txt`, and native `.so` symbols; `0` unsymbolicated `<unknown>` release crash frames allowed at promotion.
- **Zero Signing Credentials in Git**: `0` `.p12`, `.p8`, `.mobileprovision`, `.jks`, or `.keystore` files tracked in repository history; `100%` CI jobs run readonly signing profiles in ephemeral keychains.
- **100% Privacy & Manifest Accuracy**: `0` undeclared Required Reason APIs (`ITMS-91053` / `ITMS-91056` clean), `0` missing permission purpose strings, and `100%` parity between SDK telemetry and Play Data Safety declarations.
- **Strict Monotonic Build Numbers**: Every candidate increments `CFBundleVersion` and `versionCode` monotonically above the highest uploaded build from an annotated release tag.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Promoting a mobile release straight to `100%` of users without a `1%`/`5%` soak tier and automated Crashlytics/Sentry crash-free verification.
- **Strictly Forbidden**: Committing signing certificates, `.p8` App Store Connect keys, `.mobileprovision` files, or Android release `.keystore` files into Git or shared Slack/Drive folders.
- **Strictly Forbidden**: Submitting iOS builds missing `PrivacyInfo.xcprivacy` Required Reason codes or shipping apps with account creation that lack an accessible in-app account deletion workflow.
- **Strictly Forbidden**: Uploading obfuscated R8/ProGuard or stripped iOS binaries without automated `mapping.txt` and `.dSYM` symbol uploads verified by UUID match.
- **Strictly Forbidden**: Leaving `ENABLE_BITCODE = YES` on modern Xcode toolchains, shipping fat monolithic APKs instead of ABI-split `.aab` bundles, or using placeholder demo login credentials for App Review.

## Progressive References & Worked Example

- Apple Required Reason API codes, top 12 store rejection pre-checks, rollout promotion matrix & signing reference: [references/app-store-play-release-checklist.md](references/app-store-play-release-checklist.md)
- Complete worked example (`PrivacyInfo.xcprivacy`, Fastlane Match CI lane, Android AAB/symbol Gradle config & automated Sentry/Vitals rollout gate script): [examples/ios-android-release-pipeline-example.md](examples/ios-android-release-pipeline-example.md)
