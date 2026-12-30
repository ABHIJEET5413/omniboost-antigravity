# Electron Sandbox, IPC, CSP & Packaging Security Reference

Checklist and threat-mitigation matrix aligned with the official Electron Security Guidelines and Chromium multi-process sandbox model.

---

## 1. Mandatory `BrowserWindow` `webPreferences` Matrix

| Option | Required Value | Attack Mitigated |
| --- | --- | --- |
| `contextIsolation` | `true` | Blocks renderer prototype pollution from hijacking preload/Electron internals |
| `nodeIntegration` | `false` | Prevents XSS in renderer from invoking `require('child_process')` |
| `nodeIntegrationInWorker` | `false` | Prevents Web Workers from escaping into Node.js |
| `nodeIntegrationInSubFrames` | `false` | Prevents embedded iframes from accessing Node APIs |
| `sandbox` | `true` | Enforces OS-level Chromium renderer sandbox (preload receives only sandboxed APIs) |
| `webSecurity` | `true` | Preserves Same-Origin Policy and blocks cross-origin credential theft |
| `allowRunningInsecureContent` | `false` | Blocks MITM HTTP script injection inside HTTPS/app pages |
| `webviewTag` | `false` | Disables legacy `<webview>` tag privilege escalation surface |
| `experimentalFeatures` | `false` | Reduces Chromium 0-day attack surface |

---

## 2. `ipcMain.handle` Sender Verification & Schema Validation Rules

1. **Validate `event.senderFrame` Strictly**:
   - In Electron, an embedded `<iframe>` inside an allowed top-level window can dispatch IPC if `senderFrame` is not checked. Always inspect `event.senderFrame?.url` (NOT merely `event.sender.getURL()`).
   - Parse with `new URL(event.senderFrame.url)` and compare exact `origin` (`url.origin === ALLOWED_ORIGIN`)—never use naive `.startsWith('https://app.example.com')` which `https://app.example.com.attacker.test` bypasses!
2. **Validate Every Argument Runtime Shape**:
   - TypeScript types vanish at runtime. Enforce strict runtime validation (Zod or explicit guard functions) checking primitive types, finite numbers, string byte limits (`<= 64 KB`), and enum allowlists.
3. **Never Trust Renderer File Paths**:
   - For user file opens/saves, show `dialog.showOpenDialog` / `dialog.showSaveDialog` in the main process and retain the approved path (or opaque handle ID) inside a main-process `Map<string, string>` rather than accepting arbitrary filesystem paths from renderer IPC arguments.
4. **Prevent Preload Listener Leaks**:
   - When bridging `ipcRenderer.on(channel, listener)` to renderer callbacks, strip the raw Electron `IpcRendererEvent` object (pass only validated data) and return an explicit `() => ipcRenderer.removeListener(channel, wrapped)` unsubscribe function.

---

## 3. OS Credential Storage (`electron.safeStorage`) Matrix

| OS | Underlying Native Vault | Key Operational Rule |
| --- | --- | --- |
| macOS | macOS Keychain | Prompts or unlocks via user login keychain; cache decrypted value in main memory if read frequently to avoid repeated keychain prompts |
| Windows | Windows DPAPI (`CryptProtectData`) | Bound to current Windows user profile |
| Linux | `gnome-libsecret` / `kwallet` / `basic_text` fallback | Check `safeStorage.getSelectedStorageBackend()`; refuse silent plaintext `basic_text` fallback for high-sensitivity tokens without explicit user warning |

- **Gate**: Always check `safeStorage.isEncryptionAvailable()` after `app.whenReady()`. Write ciphertext buffers to `path.join(app.getPath('userData'), 'vault.bin')` with file mode `0o600`.

---

## 4. Strict CSP, Navigation & External Link Defense

| Surface | Electron Hook | Required Policy |
| --- | --- | --- |
| HTTP / Custom Protocol CSP | `session.defaultSession.webRequest.onHeadersReceived` | `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: https:; connect-src 'self' https://api.example.com; object-src 'none'; base-uri 'none'; frame-ancestors 'none';` |
| Page Navigations | `contents.on('will-navigate', ...)` & `will-redirect` | `event.preventDefault()` if `new URL(navUrl).origin !== ALLOWED_ORIGIN` |
| `window.open` / `target="_blank"` | `contents.setWindowOpenHandler(({ url }) => ...)` | Return `{ action: 'deny' }`; open externally ONLY if `parsed.protocol === 'https:'` AND host matches allowlist |
| OS Permissions (cam, mic, geo) | `session.defaultSession.setPermissionRequestHandler` | Default `callback(false)` unless `(permission, requestingOrigin)` is explicitly allowlisted |

---

## 5. Release Packaging `@electron/fuses` Hardening Checklist

Apply fuses during packaging (`electron-forge` `FusesPlugin` or `@electron/fuses` CLI):

- `FuseV1Options.RunAsNode`: `false` (blocks `ELECTRON_RUN_AS_NODE=1` arbitrary JS execution bypassing macOS TCC / code-signing)
- `FuseV1Options.EnableCookieEncryption`: `true` (encrypts Chromium cookie DB via OS keystore)
- `FuseV1Options.EnableNodeOptionsEnvironmentVariable`: `false` (blocks `NODE_OPTIONS=--inspect` / `--require` injection)
- `FuseV1Options.EnableNodeCliInspectArguments`: `false` (disables `--inspect` flags in packaged builds)
- `FuseV1Options.EnableEmbeddedAsarIntegrityValidation`: `true` (verifies ASAR hash integrity before boot)
- `FuseV1Options.OnlyLoadAppFromAsar`: `true` (prevents tampering via loose files next to `app.asar`)
