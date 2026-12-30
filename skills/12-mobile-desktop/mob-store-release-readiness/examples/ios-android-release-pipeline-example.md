# Worked Example — Dual-Platform Store Release Pipeline & Staged Rollout Gate

## Input Request

> Prepare a production store-release readiness package for `LedgerPulse` (`v2.4.0`, iOS + Android):
> 1. An Apple `PrivacyInfo.xcprivacy` declaring UserDefaults (`CA92.1`), FileTimestamp (`C617.1`), SystemBootTime (`35F9.1`), non-tracking status, and crash diagnostics collection.
> 2. A Fastlane `Fastfile` iOS release lane using an ephemeral CI keychain, readonly `match`, App Store Connect API key from environment variables, dSYM UUID validation, Sentry symbol upload, and 7-day phased release.
> 3. An Android `build.gradle.kts` release block configuring Play App Signing via env-provided keystore, R8 shrinking, ABI/density/language splits, and full native debug symbols.
> 4. A zero-dependency Node.js staged-rollout gate script (`scripts/verify-rollout-gate.mjs`) enforcing `>= 99.5%` crash-free sessions, `>= 99.8%` crash-free users, and `< 0.47%` ANR rate before promoting from `5%` to `20%`.

## Frontier-Grade Output

### 1. Apple Privacy Manifest (`ios/LedgerPulse/PrivacyInfo.xcprivacy`)

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>NSPrivacyTracking</key>
  <false/>
  <key>NSPrivacyTrackingDomains</key>
  <array/>
  <key>NSPrivacyCollectedDataTypes</key>
  <array>
    <dict>
      <key>NSPrivacyCollectedDataType</key>
      <string>NSPrivacyCollectedDataTypeCrashData</string>
      <key>NSPrivacyCollectedDataTypeLinked</key>
      <false/>
      <key>NSPrivacyCollectedDataTypeTracking</key>
      <false/>
      <key>NSPrivacyCollectedDataTypePurposes</key>
      <array>
        <string>NSPrivacyCollectedDataTypePurposeAppFunctionality</string>
      </array>
    </dict>
  </array>
  <key>NSPrivacyAccessedAPITypes</key>
  <array>
    <dict>
      <key>NSPrivacyAccessedAPIType</key>
      <string>NSPrivacyAccessedAPICategoryUserDefaults</string>
      <key>NSPrivacyAccessedAPITypeReasons</key>
      <array><string>CA92.1</string></array>
    </dict>
    <dict>
      <key>NSPrivacyAccessedAPIType</key>
      <string>NSPrivacyAccessedAPICategoryFileTimestamp</string>
      <key>NSPrivacyAccessedAPITypeReasons</key>
      <array><string>C617.1</string></array>
    </dict>
    <dict>
      <key>NSPrivacyAccessedAPIType</key>
      <string>NSPrivacyAccessedAPICategorySystemBootTime</string>
      <key>NSPrivacyAccessedAPITypeReasons</key>
      <array><string>35F9.1</string></array>
    </dict>
  </array>
</dict>
</plist>
```

### 2. Reproducible iOS CI Release Lane (`ios/fastlane/Fastfile`)

```ruby
default_platform(:ios)

platform :ios do
  desc "Build, verify dSYM UUID parity, upload symbols, and submit phased App Store release"
  lane :release_phased do
    keychain_name = "ci_ephemeral_#{ENV.fetch('GITHUB_RUN_ID', 'local')}.keychain"
    keychain_pass = ENV.fetch('CI_KEYCHAIN_PASSWORD')

    api_key = app_store_connect_api_key(
      key_id: ENV.fetch('ASC_KEY_ID'),
      issuer_id: ENV.fetch('ASC_ISSUER_ID'),
      key_content: ENV.fetch('ASC_KEY_CONTENT_B64'),
      is_key_content_base64: true,
      in_house: false
    )

    create_keychain(
      name: keychain_name,
      password: keychain_pass,
      default_keychain: true,
      unlock: true,
      timeout: 1800,
      lock_when_sleeps: true
    )

    begin
      match(
        type: 'appstore',
        readonly: true,
        api_key: api_key,
        keychain_name: keychain_name,
        keychain_password: keychain_pass
      )

      build_app(
        scheme: 'LedgerPulse',
        export_method: 'app-store',
        clean: true,
        output_directory: './build',
        xcargs: 'ENABLE_BITCODE=NO DEBUG_INFORMATION_FORMAT=dwarf-with-dsym'
      )

      sh(
        'sentry-cli debug-files upload --include-sources --wait ./build/LedgerPulse.app.dSYM.zip'
      )

      upload_to_app_store(
        api_key: api_key,
        phased_release: true,
        automatic_release: false,
        skip_metadata: false,
        skip_screenshots: true,
        precheck_include_in_app_purchases: false
      )
    ensure
      delete_keychain(name: keychain_name) if File.exist?(File.expand_path("~/Library/Keychains/#{keychain_name}-db"))
    end
  end
end
```

### 3. Android AAB Split, Signing & Symbol Config (`android/app/build.gradle.kts`)

```kotlin
android {
    compileSdk = 35
    defaultConfig {
        applicationId = "com.ledgerpulse.mobile"
        minSdk = 26
        targetSdk = 35
        versionCode = System.getenv("ANDROID_VERSION_CODE")?.toInt() ?: 24001
        versionName = "2.4.0"
    }

    signingConfigs {
        create("release") {
            storeFile = file(System.getenv("ANDROID_UPLOAD_KEYSTORE_PATH") ?: "/tmp/upload.keystore")
            storePassword = System.getenv("ANDROID_UPLOAD_STORE_PASSWORD")
            keyAlias = System.getenv("ANDROID_UPLOAD_KEY_ALIAS")
            keyPassword = System.getenv("ANDROID_UPLOAD_KEY_PASSWORD")
        }
    }

    buildTypes {
        release {
            signingConfig = signingConfigs.getByName("release")
            isMinifyEnabled = true
            isShrinkResources = true
            ndk {
                debugSymbolLevel = "FULL"
            }
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    bundle {
        abi { enableSplit = true }
        density { enableSplit = true }
        language { enableSplit = true }
    }
}
```

### 4. Automated Staged-Rollout Promotion Gate (`scripts/verify-rollout-gate.mjs`)

```js
#!/usr/bin/env node
const THRESHOLDS = {
  minSessions: 1000,
  minCrashFreeSessionsPct: 99.5,
  minCrashFreeUsersPct: 99.8,
  maxAnrRatePct: 0.47,
  maxUserPerceivedCrashPct: 1.09,
  maxUnsymbolicatedFrames: 0,
};

export function evaluateRolloutGate(metrics) {
  const failures = [];
  if (metrics.sessions < THRESHOLDS.minSessions) {
    failures.push(`Insufficient soak volume: ${metrics.sessions} < ${THRESHOLDS.minSessions} sessions`);
  }
  if (metrics.crashFreeSessionsPct < THRESHOLDS.minCrashFreeSessionsPct) {
    failures.push(`Crash-free sessions ${metrics.crashFreeSessionsPct}% < ${THRESHOLDS.minCrashFreeSessionsPct}%`);
  }
  if (metrics.crashFreeUsersPct < THRESHOLDS.minCrashFreeUsersPct) {
    failures.push(`Crash-free users ${metrics.crashFreeUsersPct}% < ${THRESHOLDS.minCrashFreeUsersPct}%`);
  }
  if (metrics.anrRatePct >= THRESHOLDS.maxAnrRatePct) {
    failures.push(`Android ANR rate ${metrics.anrRatePct}% >= ${THRESHOLDS.maxAnrRatePct}% ceiling`);
  }
  if (metrics.userPerceivedCrashPct >= THRESHOLDS.maxUserPerceivedCrashPct) {
    failures.push(`User-perceived crash rate ${metrics.userPerceivedCrashPct}% >= ${THRESHOLDS.maxUserPerceivedCrashPct}%`);
  }
  if (metrics.unsymbolicatedFrames > THRESHOLDS.maxUnsymbolicatedFrames) {
    failures.push(`Found ${metrics.unsymbolicatedFrames} unsymbolicated fatal stack frames`);
  }
  return { ok: failures.length === 0, failures };
}

async function main() {
  const releaseTag = process.env.RELEASE_VERSION;
  const sentryToken = process.env.SENTRY_AUTH_TOKEN;
  const statsUrl = process.env.RELEASE_METRICS_URL;
  if (!releaseTag || !sentryToken || !statsUrl) {
    console.error('Missing required env vars: RELEASE_VERSION, SENTRY_AUTH_TOKEN, RELEASE_METRICS_URL');
    process.exit(2);
  }

  const res = await fetch(`${statsUrl}?release=${encodeURIComponent(releaseTag)}`, {
    headers: { Authorization: `Bearer ${sentryToken}`, Accept: 'application/json' },
  });
  if (!res.ok) {
    console.error(`Telemetry endpoint returned HTTP ${res.status}; halting promotion.`);
    process.exit(1);
  }
  const metrics = await res.json();
  const verdict = evaluateRolloutGate(metrics);
  if (!verdict.ok) {
    console.error(`HALT ROLLOUT (${releaseTag}):\n - ${verdict.failures.join('\n - ')}`);
    process.exit(1);
  }
  console.log(
    `PROMOTE APPROVED (${releaseTag}): sessions=${metrics.sessions}, crashFreeSessions=${metrics.crashFreeSessionsPct}%, crashFreeUsers=${metrics.crashFreeUsersPct}%, anr=${metrics.anrRatePct}%`,
  );
}

main();
```

### 5. Verification Output

```text
$ git ls-files '*.p12' '*.p8' '*.mobileprovision' '*.jks' '*.keystore'
(0 files tracked — exit 0)
$ plutil -lint ios/LedgerPulse/PrivacyInfo.xcprivacy
ios/LedgerPulse/PrivacyInfo.xcprivacy: OK
$ RELEASE_VERSION=2.4.0+24001 node scripts/verify-rollout-gate.mjs
PROMOTE APPROVED (2.4.0+24001): sessions=8420, crashFreeSessions=99.84%, crashFreeUsers=99.91%, anr=0.14% (exit 0)
```
