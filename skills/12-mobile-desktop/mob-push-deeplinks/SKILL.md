---
name: mob-push-deeplinks
category: 12-mobile-desktop
tags: [apns-fcm, universal-links, app-links, deep-link-routing, token-rotation]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Engineers reliable push notification delivery and verified Universal/App Link routing
  across APNs, FCM, apple-app-site-association, and assetlinks.json with token rotation,
  cold/warm launch handling, auth-gated redirect preservation, and strict URL parameter validation.
  Use when implementing APNs or FCM push registration and token invalidation workers,
  serving apple-app-site-association (AASA) or Android assetlinks.json domain verification,
  routing cold-start vs warm-start Universal Links or App Links, preserving pending deep
  links across login flows, or validating deep-link parameters against open-redirect and
  injection attacks.
  Do not use when building offline SQLite sync engines or conflict UIs (use
  mob-offline-first-sync), profiling frame jank or battery drain (use
  mob-perf-battery-memory), configuring App Store privacy manifests or staged rollouts
  (use mob-store-release-readiness), hardening web OAuth2/JWT servers (use
  sec-oauth2-jwt-hardening), or scaffolding React Native or Flutter UI layouts unrelated
  to notifications or links (use mob-react-native-expo or mob-flutter-dart-arch).
---

# Push Notifications, Universal Links & App Links Engineering

Deliver zero-drop push notifications and cryptographically domain-verified Universal/App Links that survive token rotations, cold launches, and authentication walls without exposing open redirects, scheme hijacking, or cross-tenant IDOR leaks.

## Pre-Flight Inspection Gate

Audit native entitlements, domain verification files, and push dispatch plumbing before editing routing or backend senders:

1. **Verify Native Entitlements & Manifests**: Inspect `*.entitlements` (`aps-environment`, `com.apple.developer.associated-domains`), `Info.plist` (`CFBundleURLTypes`), and `AndroidManifest.xml` (`<intent-filter android:autoVerify="true">`, `android:launchMode`, `POST_NOTIFICATIONS` permission on API 33+).
2. **Probe Live Domain Verification Endpoints**: Fetch `https://<domain>/.well-known/apple-app-site-association` and `https://<domain>/.well-known/assetlinks.json` to confirm HTTP `200`, zero redirects, valid `application/json`, and exact Play App Signing SHA-256 certificate fingerprints.
3. **Audit Push Provider Protocol & Token Schema**: Verify backend uses APNs HTTP/2 token-based auth (`.p8` JWT) and FCM HTTP v1 API (never deprecated legacy FCM server keys) and inspect the device-token table for `(user_id, device_id, platform, token, active, updated_at)`.

## Deterministic Execution Protocol

Apply these five engineering stages across mobile clients and push backends (see [references/apns-fcm-universal-applinks-spec.md](references/apns-fcm-universal-applinks-spec.md)):

1. **Serve Compliant `apple-app-site-association` & `assetlinks.json` Files**:
   - Host `/.well-known/apple-app-site-association` over HTTPS (`200 OK`, zero `301/302` redirects, `Content-Type: application/json`, `<= 128 KiB`) using AASA v2 `components` allowlists and `<TEAM_ID>.<BUNDLE_ID>` `appIDs` (explicitly excluding `/auth/logout` or marketing paths via `"exclude": true`).
   - Host `/.well-known/assetlinks.json` declaring `delegate_permission/common.handle_all_urls` with the **Google Play App Signing** SHA-256 cert fingerprint (plus staging/debug certs only on staging domains) and verify via `adb shell pm get-app-links`.
2. **Manage Push Token Rotation, Invalidation & Logout Revocation**:
   - Upsert push tokens idempotently on every app launch and rotation callback (`didRegisterForRemoteNotificationsWithDeviceToken`, `FirebaseMessagingService.onNewToken`).
   - Revoke device registration immediately upon logout or account switch (`FirebaseMessaging.deleteToken()` + `DELETE /v1/devices/:deviceId`) so Account B never receives Account A's notifications.
   - In the push worker, immediately deactivate tokens on permanent provider errors (`APNs 410 Unregistered`, `400 BadDeviceToken`; `FCM UNREGISTERED`, `INVALID_ARGUMENT`) and retry transient `429`/`503` failures with exponential backoff + jitter.
3. **Unify Cold-Start, Warm-Start & Foreground Notification Routing**:
   - Funnel all three launch entrypoints—cold start (`launchOptions` / launch `Intent` / `getInitialNotification`), warm resume (`onContinueUserActivity` / `onNewIntent` / `onNotificationOpenedApp`), and foreground banner tap—into a single typed `DeepLinkQueue`.
   - Drain `DeepLinkQueue` strictly after the root navigator finishes mounting (`isNavigationReady === true`), deduplicate replays with `eventId`/`collapseKey`, and configure Android `singleTask` or `singleTop` launch mode to avoid duplicate activity stacks.
4. **Preserve Auth-Gated Deep Links Safely Across Login**:
   - When a validated link targets a protected screen while unauthenticated, store a typed `PendingRoute` enum (route name + validated IDs, never raw unparsed URLs) in volatile session memory with a `<= 600 s` TTL.
   - After login or biometric unlock, verify the authenticated user holds authorization for the target resource before navigating once and clearing `PendingRoute` immediately (also clear on user cancel or logout).
5. **Enforce Strict Deep-Link Parameter Validation & Security Firewall**:
   - Accept only allowlisted `https` hosts (Universal/App Links) and explicit internal route templates; treat custom URL schemes (`myapp://`) as untrusted third-party input vulnerable to scheme hijacking.
   - Validate every path segment and query param with strict bounded schemas (UUIDv4, bounded positive integers, enum slugs), reject `..`, `%2e%2e`, `javascript:`, `data:`, and external `next`/`redirect_url` parameters, and never load raw deep-link URLs inside a WebView.

## Quantitative & Structural Guardrails

- **Domain Verification Compliance**: `/.well-known/apple-app-site-association` and `/.well-known/assetlinks.json` return HTTP `200`, `0` redirects, valid JSON `<= 128 KiB`, and Android `pm get-app-links` status `verified`.
- **Push Payload & Privacy Limits**: APNs payload size `<= 4,096 bytes`; FCM HTTP v1 payload `<= 4,000 bytes`; `0` sensitive PII fields (account balances, diagnoses, OTPs, full names) placed in plaintext lock-screen notification alerts.
- **Zero-Lag Invalid Token Pruning**: `100%` of APNs `410`/`BadDeviceToken` and FCM `UNREGISTERED` responses mark tokens `active = false` within the same dispatch batch; `0` tokens remain bound to a user after logout.
- **Cold-Start & Auth-Redirect Determinism**: `10/10` cold-start deep links route within `<= 300 ms` of navigator hydration; pending auth redirects enforce single-consume semantics and expire after `<= 600 s`.
- **Zero Unvalidated Link Sinks**: `100%` of incoming URI parameters pass strict allowlist schema parsing before reaching navigation state, API calls, or WebViews.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Using the Android upload keystore SHA-256 fingerprint alone in `assetlinks.json` when Play App Signing signs production releases (breaks App Links verification for 100% of store users).
- **Strictly Forbidden**: Leaving a user's APNs/FCM token registered on the backend after logout or account switch, causing cross-user private notification leaks.
- **Strictly Forbidden**: Passing raw deep-link query parameters (`?url=...`, `?redirect=...`) directly into `WebView.loadUrl`, `WKWebView`, or `Linking.openURL` without strict host/route allowlisting.
- **Strictly Forbidden**: Using legacy FCM HTTP server keys (`fcm.googleapis.com/fcm/send`) or retrying permanent `410 Unregistered` / `UNREGISTERED` responses in infinite queue loops.
- **Strictly Forbidden**: Dispatching cold-start deep links immediately inside `onCreate`/`AppDelegate` before the navigation tree mounts (silently drops initial intents).

## Progressive References & Worked Example

- APNs/FCM error action matrix, AASA v2 & `assetlinks.json` verification CLI commands, lifecycle state matrix & threat model: [references/apns-fcm-universal-applinks-spec.md](references/apns-fcm-universal-applinks-spec.md)
- Complete worked example (AASA + `assetlinks.json`, cold/warm auth-gated `DeepLinkRouter` with strict validation, sequence diagram & APNs/FCM token-invalidation dispatch worker): [examples/push-token-rotation-deeplink-router-example.md](examples/push-token-rotation-deeplink-router-example.md)
