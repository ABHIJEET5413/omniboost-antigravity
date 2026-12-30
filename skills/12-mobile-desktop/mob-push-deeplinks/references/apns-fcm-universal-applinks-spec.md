# APNs, FCM HTTP v1, Universal Links & App Links Technical Specification

## 1. APNs HTTP/2 & FCM HTTP v1 Error-Code Action Matrix

| Provider | HTTP Status / Error Code | Root Cause | Mandatory Backend Worker Action |
| --- | --- | --- | --- |
| **APNs** | `410 Unregistered` | App uninstalled or device token invalidated at `timestamp` | Immediately set `active = false` if `token.updated_at <= apns.timestamp`; never retry |
| **APNs** | `400 BadDeviceToken` | Malformed token or sandbox/production environment mismatch | Mark token invalid (`active = false`), log env mismatch metric (`aps-environment` check) |
| **APNs** | `400 DeviceTokenNotForTopic` | `apns-topic` header does not match app bundle ID | Do NOT delete token; fix server `apns-topic` config and alert on-call |
| **APNs** | `413 PayloadTooLarge` | JSON payload exceeds `4,096 bytes` (`5,120` for VoIP) | Reject/truncate at serialization gate; move rich body behind fetch-on-open ID |
| **APNs** | `429 TooManyRequests` / `503` | Per-token throttle or APNs transient overload | Retry with exponential backoff + jitter (max 5 attempts); respect `apns-expiration` |
| **FCM v1** | `404 UNREGISTERED` | Instance deleted, app uninstalled, or token rotated | Immediately deactivate token (`active = false`); never retry |
| **FCM v1** | `400 INVALID_ARGUMENT` | Malformed token string or illegal payload field/size (`> 4,000 B`) | If token format invalid, deactivate token; otherwise dead-letter payload bug |
| **FCM v1** | `403 SENDER_ID_MISMATCH` | Token registered to different Firebase project sender ID | Deactivate mismatched token; audit client `google-services.json` flavor |
| **FCM v1** | `429 QUOTA_EXCEEDED` / `503 UNAVAILABLE` | Upstream rate limit or temporary FCM outage | Honor `Retry-After` header or exponential backoff with full jitter |

## 2. Domain Verification Schemas & CLI Diagnostics

### iOS `apple-app-site-association` (AASA v2) Requirements
- **Endpoint**: `https://<host>/.well-known/apple-app-site-association` (Apple CDN caches via `https://app-site-association.cdn-apple.com/a/v1/<host>`).
- **HTTP Rules**: Must return `200 OK` with **zero** `301`/`302`/`308` redirects, `Content-Type: application/json`, uncompressed size `<= 128 KiB`, and valid TLS certificate chain.
- **Entitlement**: `applinks:<host>` (for staging behind VPN/intranet, append `?mode=developer` only in debug entitlements).
- **CLI Verification**:
  ```bash
  curl -i --max-redirs 0 https://app.acmecare.example/.well-known/apple-app-site-association
  curl -sI https://app-site-association.cdn-apple.com/a/v1/app.acmecare.example
  sudo swcutil dl -d app.acmecare.example
  ```

### Android `assetlinks.json` Requirements
- **Endpoint**: `https://<host>/.well-known/assetlinks.json` (`200 OK`, zero redirects, `Content-Type: application/json`).
- **Certificate Fingerprint Trap**: Google Play App Signing re-signs release `.aab` installs with the **App Signing Key**, NOT the developer upload keystore. Extract the Play Console SHA-256 fingerprint under *Setup -> App signing* and include it in `sha256_cert_fingerprints`.
- **CLI Verification (Android 12+ / API 31+)**:
  ```bash
  adb shell pm verify-app-links --re-verify com.acmecare.mobile
  adb shell pm get-app-links com.acmecare.mobile
  # Expected output: app.acmecare.example: verified
  adb shell am start -W -a android.intent.action.VIEW -d "https://app.acmecare.example/invoices/550e8400-e29b-41d4-a716-446655440000" com.acmecare.mobile
  ```

## 3. Cold-Start, Warm-Start & Foreground Routing Lifecycle Matrix

| App State at Tap / Click | iOS Entrypoint | Android Entrypoint | Routing Pitfall | Mandatory Guard |
| --- | --- | --- | --- | --- |
| **Cold Start (Terminated)** | `scene(_:willConnectTo:options:)` -> `connectionOptions.userActivities` / `notificationResponse` | `Activity.onCreate` -> `intent.data` / notification `intent.extras` | Navigator unmounted when URL arrives; route dropped silently | Buffer typed `PendingRoute` until `isNavigationReady == true` |
| **Warm Start (Backgrounded)** | `scene(_:continue:)` / `UNUserNotificationCenterDelegate.didReceive` | `Activity.onNewIntent(intent)` (`launchMode="singleTask"` or `singleTop`) | Calling `setIntent(intent)` omitted -> stale launch intent replayed | Always invoke `setIntent(intent)` and emit new URI into unified stream |
| **Foreground Active** | `userNotificationCenter(_:willPresent:)` | `FirebaseMessagingService.onMessageReceived` | OS suppresses banner by default on Android; sudden route hijack disrupts active form | Render non-destructive in-app banner; route only upon explicit user tap |

## 4. Deep-Link Security Threat Model & Mitigations

| Threat Vector | Attack Scenario | Concrete Defense |
| --- | --- | --- |
| **Custom Scheme Hijacking** | Malicious app registers `acmecare://` and intercepts OAuth callbacks or invite links | Use verified HTTPS Universal/App Links for all external/OAuth links; never carry bearer secrets in custom schemes |
| **Open Redirect / WebView XSS** | Attacker crafts `https://app.acmecare.example/open?next=https://evil.example` or `javascript:alert(1)` | Reject external redirect params; map routes strictly to closed TypeScript/Swift/Kotlin enum variants with regex-validated IDs |
| **Path Traversal & Encoding Smuggling** | `https://app.acmecare.example/invoices/..%2fadmin%2fexport` forwarded into REST API path | Decode once, reject `..`, `%2f`, `%5c`, and enforce exact UUIDv4/numeric ID regex before constructing API URLs |
| **Cross-Tenant IDOR After Account Switch** | User A taps link while logged out, signs in as User B, client opens User A's resource without server check | Re-verify resource ownership server-side (HTTP 403/404 handling) and clear `PendingRoute` on account mismatch |
| **Lock-Screen PII Exposure** | Push alert body displays `"Your HIV test result is positive"` or `"OTP 482910 for $9,400 transfer"` | Send generic alert text (`"You have a new secure message"`) + opaque `resourceId` in `data`; fetch detail after unlock |
