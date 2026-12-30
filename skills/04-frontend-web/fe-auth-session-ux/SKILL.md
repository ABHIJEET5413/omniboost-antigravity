---
name: fe-auth-session-ux
category: 04-frontend-web
tags: [authentication, bff-cookies, csrf, broadcast-channel, session-ux]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Designs hardened frontend authentication and session lifecycles backed by
  HttpOnly BFF cookies, single-flight 401 refresh deduplication, cross-tab
  logout synchronization, safe redirect guards, and CSRF protection headers.
  Use when migrating browser sessions from localStorage JWTs to HttpOnly BFF
  cookies, implementing single-flight silent token refresh without infinite
  401 loops, synchronizing sign-out across tabs via BroadcastChannel,
  protecting client routes with validated relative returnTo URLs, or wiring
  CSRF headers on state-changing requests. Do not use when caching non-auth
  server queries with TanStack Query or SWR (use fe-server-state-caching),
  storing offline mutation outboxes in IndexedDB (use fe-pwa-offline-storage),
  managing general client UI stores (use fe-state-management), maintaining
  WebSocket or SSE reconnect sockets (use fe-realtime-ws-sse), or structuring
  Next.js App Router layouts unrelated to auth flows (use
  fe-nextjs-app-router).
---

# Frontend Authentication & Session Lifecycle UX

Keep credentials invisible to JavaScript (`HttpOnly` BFF cookies), deduplicate concurrent refresh storms into a single flight, and synchronize session termination instantaneously across every open browser tab.

## Pre-Flight Inspection Gate

Inspect the authentication boundary and cookie topology before writing fetch interceptors or route guards:

1. **Audit Token Storage Surface**: Search the workspace for `localStorage.setItem`, `sessionStorage.setItem`, and non-HttpOnly `document.cookie` calls persisting access or refresh tokens. Prefer a same-site Backend-for-Frontend (BFF) setting `HttpOnly; Secure; SameSite=Lax` (or `Strict`) session cookies.
2. **Map Auth Endpoint Contracts**: Verify exact paths and status codes for `/api/auth/session` (bootstrap check), `/api/auth/refresh` (rotation), `/api/auth/logout`, and the CSRF token mechanism (double-submit cookie `XSRF-TOKEN` -> `X-CSRF-Token` header, or custom header + `Origin`/`Fetch-Metadata` verification).
3. **Inspect Concurrent API Fan-Out**: Identify pages that fire `4–12` parallel requests on mount (dashboards, feeds) so an expired access cookie triggers exactly **one** refresh call rather than `N` racing rotations that revoke refresh token families.
4. **Trace Post-Login Redirect Paths**: Check how protected routes capture deep links (`?returnTo=...`) and verify open-redirect defenses against protocol-relative (`//evil.example`) or scheme (`javascript:`) payloads.

## Deterministic Execution Protocol

Construct the browser session layer sequentially following [bff-session-refresh-matrix.md](references/bff-session-refresh-matrix.md):

1. **Enforce Cookie-Based BFF Transport & CSRF Headers**:
   - Configure the shared HTTP client with `credentials: 'include'` (same-origin or tightly scoped CORS origin—never wildcard `*`).
   - Attach the anti-CSRF header (`X-CSRF-Token` read from the readable double-submit cookie or bootstrap meta tag, plus `X-Requested-With: fetch`) automatically on every `POST`, `PUT`, `PATCH`, and `DELETE` call.
2. **Build a Single-Flight Silent Refresh Coordinator**:
   - Maintain one module-scoped `refreshInFlight: Promise<boolean> | null`. When multiple requests receive `401 Unauthorized`, await the same in-flight promise instead of spawning parallel refresh calls.
   - Guard against infinite `401` recursion via two hard stops: never intercept `401` on the `/api/auth/refresh` or `/api/auth/login` endpoints themselves, and mark retried requests with `hasRetriedAuth = true` so each original request replays at most **once**.
   - On refresh failure (`401`/`403` from `/api/auth/refresh`), clear in-memory user/query caches, broadcast `SESSION_EXPIRED`, and redirect to `/login` preserving a sanitized relative `returnTo` path.
3. **Synchronize Multi-Tab Logout & Login via `BroadcastChannel`**:
   - Open a dedicated channel (e.g., `new BroadcastChannel('app-auth-sync')`) with a `storage` event fallback for Safari Private / legacy contexts.
   - On explicit logout or terminal session expiry, post `{ type: 'LOGOUT', issuedAt: Date.now() }`. Every sibling tab immediately purges sensitive TanStack Query/Redux state, clears user Service Worker caches, and navigates to `/login`.
   - On fresh sign-in in another tab, broadcast `{ type: 'LOGIN', userId }` so stale login tabs re-validate `/api/auth/session` rather than overwriting another user's work.
4. **Harden Protected Routes & Redirect Sanitization**:
   - Validate `returnTo` strictly: must begin with a single `/` (reject `//`, `http:`, `https:`, `javascript:`, backslashes `\` or encoded `%2f%2f`), defaulting to `/dashboard` on any mismatch.
   - Distinguish `401 Unauthenticated` (refresh -> redirect to `/login`) from `403 Forbidden` (keep session intact, render in-app "Access Denied" state without logging the user out).
   - Never flash protected PII skeleton content prior to resolving `authStatus === 'authenticated'`.

## Quantitative & Structural Guardrails

- **Refresh Deduplication**: Exactly `1` concurrent `POST /api/auth/refresh` request across `N` simultaneous `401` responses (`N >= 1`).
- **Retry Ceiling**: Maximum `1` automatic auth retry per original HTTP call (`0` infinite 401 loops).
- **Cross-Tab Propagation**: Logout propagation across open same-origin tabs completes in `<= 250ms` via `BroadcastChannel`.
- **XSS Token Exposure**: `0` access tokens or refresh tokens persisted in `localStorage`, `sessionStorage`, IndexedDB, or JS-readable cookies.
- **Open-Redirect Immunity**: `100%` of `returnTo` parameters validated against a single-slash same-origin relative path regex (`^\/(?!\/|\\)[^\r\n]*$`).

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Storing OAuth2 refresh tokens or long-lived JWTs in `localStorage` where any XSS payload or compromised third-party script can exfiltrate them globally.
- **Strictly Forbidden**: Intercepting `401` responses from `/api/auth/refresh` and re-invoking refresh recursively, locking browser tabs in an infinite network storm.
- **Strictly Forbidden**: Redirecting to raw `new URLSearchParams(location.search).get('next')` without validating same-origin relative path syntax (open-redirect phishing vulnerability).
- **Strictly Forbidden**: Treating `403 Forbidden` identically to `401 Unauthorized` by forcibly logging out authenticated users who merely lack a role permission.
- **Strictly Forbidden**: Leaving authenticated dashboard data visible in another open tab after the user signs out in tab A.

## Progressive References & Worked Example

- BFF cookie flags, single-flight refresh sequence & open-redirect test vectors: [references/bff-session-refresh-matrix.md](references/bff-session-refresh-matrix.md)
- Production single-flight BFF fetch client, `BroadcastChannel` sync & redirect guard: [examples/single-flight-bff-auth-client.md](examples/single-flight-bff-auth-client.md)
