---
name: desk-electron-ipc-security
category: 12-mobile-desktop
tags: [electron, desktop, ipc-security, context-bridge, sandbox, csp]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Hardens Electron desktop applications against renderer-to-host RCE via sandboxed
  BrowserWindow webPreferences, minimal typed contextBridge preload APIs,
  ipcMain.handle senderFrame origin checks, OS safeStorage credential vaulting,
  strict Content-Security-Policy headers, and navigation/window blocking.
  Use when hardening Electron BrowserWindow webPreferences, contextBridge preload
  APIs, ipcMain.handle senderFrame origin checks, safeStorage credential vaults,
  CSP headers, or will-navigate allowlists.
  Do not use when building Rust-backed Tauri desktop apps (use desk-tauri-rust-web),
  designing cross-platform offline SQLite sync engines (use mob-offline-first-sync),
  authoring React Native mobile apps (use mob-react-native-expo), profiling client
  battery/memory overhead (use mob-perf-battery-memory), or preparing mobile store
  submissions (use mob-store-release-readiness).
---

# Hardened Electron Desktop IPC & Sandbox Security

Treat every Electron renderer process as untrusted Chromium web content: isolate Node.js completely inside the main process, constrain cross-process surface to an explicit typed preload bridge, authenticate every IPC sender frame, vault secrets with OS-native `safeStorage`, and lock down CSP and navigation hooks.

## Pre-Flight Inspection Gate

Audit the Electron codebase before adding BrowserWindows, preload bridges, or IPC handlers:

1. **Inspect `BrowserWindow` & `BrowserView`/`WebContentsView` Constructors**: Check every `webPreferences` block for `contextIsolation`, `nodeIntegration`, `sandbox`, `webSecurity`, `allowRunningInsecureContent`, `webviewTag`, and `preload` path resolution.
2. **Audit Preload & IPC Surface**: List every `contextBridge.exposeInMainWorld` export, every `ipcMain.handle` / `ipcMain.on` channel name, and verify whether any raw `ipcRenderer`, `fs`, `child_process`, or `shell.openExternal` primitives leak into `window`.
3. **Check Packaging & Fuse Posture**: Read `package.json`, `forge.config.ts` / `electron-builder.yml`, and `@electron/fuses` settings (`RunAsNode: false`, `EnableNodeOptionsEnvironmentVariable: false`, `EnableCookieEncryption: true`, `OnlyLoadAppFromAsar: true`).

## Deterministic Execution Protocol

Apply these six hardening controls across every Electron main, preload, and renderer change (consult [references/electron-sandbox-ipc-csp-hardening.md](references/electron-sandbox-ipc-csp-hardening.md)):

1. **Enforce Zero-Trust `BrowserWindow` `webPreferences` Defaults**:
   - Explicitly set `contextIsolation: true`, `nodeIntegration: false`, `nodeIntegrationInWorker: false`, `nodeIntegrationInSubFrames: false`, `sandbox: true`, `webSecurity: true`, `allowRunningInsecureContent: false`, and `webviewTag: false` on every window.
   - Load packaged UI strictly from a locked custom protocol (`app://-`) registered via `protocol.registerSchemesAsPrivileged` or verified `file://` ASAR entrypoint—never `http://` in production.
2. **Expose Only Minimal, Typed `contextBridge` Preload Contracts**:
   - Expose narrow domain verbs (`window.vaultApi.getSessionStatus()`, `window.filesApi.openApprovedDocument()`) backed by `ipcRenderer.invoke('channel:action', payload)` instead of forwarding generic `ipcRenderer.invoke(channel, ...args)` or `ipcRenderer.on` directly.
   - Never expose arbitrary path-based `fs.readFile(path)` IPCs; require user-initiated native `dialog.showOpenDialog()` in the main process or canonicalize against an app-owned directory with `path.resolve` prefix checks.
3. **Verify `event.senderFrame` Origin & Validate Payloads in Every `ipcMain.handle`**:
   - Assert `event.senderFrame` is non-null and its parsed `URL` matches the exact allowlisted app origin (`app://renderer` or `http://127.0.0.1:<devPort>` in dev) before executing any privileged main-process work.
   - Validate all IPC arguments with strict runtime schema checks (types, bounds, string lengths, enum allowlists) and reject malformed calls with structured error codes rather than raw OS stack traces.
4. **Encrypt Secrets Exclusively via Electron `safeStorage`**:
   - Check `safeStorage.isEncryptionAvailable()` before storing OAuth refresh tokens or API keys; encrypt UTF-8 strings with `safeStorage.encryptString(secret)` (DPAPI on Windows, Keychain on macOS, libsecret/kwallet on Linux) and persist only the encrypted buffer.
   - Never pass raw plaintext refresh tokens back to renderer JavaScript if main-process HTTP proxying can attach `Authorization` headers directly.
5. **Enforce Strict Content-Security-Policy & Permission Denials**:
   - Inject response headers via `session.defaultSession.webRequest.onHeadersReceived` enforcing `default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; connect-src 'self' https://api.example.com;`—zero `'unsafe-inline'` or `'unsafe-eval'` in production.
   - Register `session.defaultSession.setPermissionRequestHandler` and `setPermissionCheckHandler` with default-deny (`callback(false)`), allowlisting only explicitly audited capabilities.
6. **Lock Down Navigation, External Links & New Windows**:
   - Intercept `webContents.on('will-navigate')` and `will-redirect` to `event.preventDefault()` on any URL outside the trusted app origin.
   - Intercept `webContents.setWindowOpenHandler(({ url }) => ...)` to always return `{ action: 'deny' }` and route strictly `https:` allowlisted URLs through `shell.openExternal(parsed.toString())`—never passing unvalidated `file:`, `smb:`, `ms-msdt:`, or `javascript:` schemes to `shell.openExternal`.

## Quantitative & Structural Guardrails

- **Sandbox & Isolation Compliance**: 100% of `BrowserWindow` instances enforce `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, `webSecurity: true`, and `webviewTag: false`.
- **IPC Origin Gate**: 100% of `ipcMain.handle` and `ipcMain.on` listeners validate `event.senderFrame.url` against an explicit origin allowlist and validate input schemas before side effects.
- **Preload Exposure Cap**: `0` raw Electron/Node modules (`ipcRenderer`, `fs`, `child_process`, `shell`) exposed via `contextBridge.exposeInMainWorld`.
- **External URL Protocol Allowlist**: `shell.openExternal` accepts strictly `https:` (and optionally `mailto:`), rejecting `file:`, `smb:`, `javascript:`, `data:`, and custom OS handlers (`0` arbitrary protocol execution paths).
- **Production CSP Strictness**: `0` occurrences of `'unsafe-eval'`, `'unsafe-inline'` in `script-src`, or wildcard `*` hosts in `connect-src`.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Setting `nodeIntegration: true`, `contextIsolation: false`, `sandbox: false`, or `webSecurity: false` to bypass CORS or quick-fix preload errors.
- **Strictly Forbidden**: Exposing raw `ipcRenderer` (`invoke`, `send`, `on`) or a pass-through `invoke(channel, ...args)` wrapper on `window` via `contextBridge`.
- **Strictly Forbidden**: Calling `shell.openExternal(untrustedUrl)` without parsing via `new URL()` and checking `parsed.protocol === 'https:'` (direct Windows/macOS RCE vector via `file://` or `smb://`).
- **Strictly Forbidden**: Persisting unencrypted OAuth tokens or secrets in `localStorage`, `electron-store` plaintext JSON, or renderer Redux/Zustand persistence instead of `safeStorage`.
- **Strictly Forbidden**: Shipping packaged binaries with `ELECTRON_RUN_AS_NODE` or `NODE_OPTIONS` Electron Fuses left enabled or omitting `will-navigate` / `setWindowOpenHandler` locks.
- **Strictly Forbidden**: Executing `child_process.exec` with string-interpolated renderer arguments instead of fixed allowlisted `execFile` binaries with `shell: false`.

## Progressive References & Worked Example

- Electron sandbox matrix, senderFrame validation, `safeStorage` behavior, CSP rules & `@electron/fuses` checklist: [references/electron-sandbox-ipc-csp-hardening.md](references/electron-sandbox-ipc-csp-hardening.md)
- Complete worked example (hardened `main.ts` with CSP/navigation locks, `safeStorage` vault, sender-verified `ipcMain.handle`, typed `preload.ts` & security test output): [examples/electron-hardened-preload-ipc-vault-example.md](examples/electron-hardened-preload-ipc-vault-example.md)
