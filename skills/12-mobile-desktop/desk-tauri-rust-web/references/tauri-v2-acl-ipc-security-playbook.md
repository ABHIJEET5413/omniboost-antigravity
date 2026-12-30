# Tauri v2 Capability ACL, Async IPC & Updater Security Playbook

## 1. Capability ACL Least-Privilege Matrix (`src-tauri/capabilities/*.json`)

Tauri v2 replaced the monolithic v1 `allowlist` with fine-grained, window-bound capability JSON files validated at build time against `src-tauri/gen/schemas/desktop-schema.json`.

| Plugin / Surface | Least-Privilege Configuration | High-Risk Anti-Pattern (Reject in Review) |
| --- | --- | --- |
| `core:window` | Bind explicit window labels (`["main"]`), grant only `core:window:allow-set-title`, `core:window:allow-close` | `windows: ["*"]` or `core:default` applied to secondary OAuth/preview windows |
| `fs` (`tauri-plugin-fs`) | Explicit allow object `{ "identifier": "fs:allow-write-text-file", "allow": [{ "path": "$APPDATA/exports/*.json" }], "deny": [{ "path": "$APPDATA/exports/../*" }] }` | `$HOME/**`, `$DOCUMENT/**` write access, or granting `fs:read-all` globally |
| `shell` (`tauri-plugin-shell`) | Sidecar-only execution (`shell:allow-execute` bound to named binary + strict regex `validator` per argument) | Passing unsanitized WebView strings to `sh -c`, `cmd /C`, or `powershell` |
| `http` (`tauri-plugin-http`) | Allow exact HTTPS API hosts (`https://api.acme.example/v2/*`) | `http://*` or `https://*` wildcard origin grants |
| `opener` (`tauri-plugin-opener`) | Allow `https://docs.acme.example/**` only | Opening arbitrary `file://`, `smb://`, or unvalidated schemes from renderer clicks |
| `updater` (`tauri-plugin-updater`) | `updater:allow-check`, `updater:allow-download-and-install` restricted to `"main"` window | Auto-installing without signature check or exposing updater to child WebViews |

### Mandatory Capability Verification Checklist
- Confirm every JSON file in `src-tauri/capabilities/` lists an explicit `"platforms": ["macOS", "windows", "linux"]` (or mobile subset) rather than implicit all-platform inheritance.
- Confirm remote URLs (`"remote": { "urls": [...] }`) are NEVER attached to capabilities that include `fs`, `shell`, `stronghold`, or `updater`.
- Confirm `src-tauri/tauri.conf.json` sets `"withGlobalTauri": false` so third-party scripts in the WebView cannot probe `window.__TAURI__`.

## 2. Async Rust Command Threading & Concurrency Rules

Tauri dispatches synchronous `#[tauri::command]` functions directly on the main thread on macOS/Windows WebView runtimes, whereas `async fn` commands run on Tauri's Tokio async runtime.

| Workload Profile | Correct Rust Execution Primitive | Failure Mode If Misused |
| --- | --- | --- |
| Async network I/O (`reqwest`, `tokio-tungstenite`) | `pub async fn cmd(...)` awaiting directly on Tokio | `reqwest::blocking` inside async fn starves Tokio worker threads |
| Synchronous SQLite (`rusqlite`), ZIP/Zstd, image decode, OS keyring | `tokio::task::spawn_blocking(move \|\| { ... }).await` | Blocking main thread freezes window dragging/rendering (`> 16.6 ms`) |
| Shared mutable state accessed only synchronously | `std::sync::Mutex<T>` locked briefly inside non-await block (dropped before `.await`) | Holding `std::sync::MutexGuard` across `.await` causes deadlocks or `!Send` compile errors |
| Shared state held across async calls | `tokio::sync::RwLock<T>` or message-passing `tokio::sync::mpsc::Sender<Req>` | Contended mutex stalls unrelated IPC commands |
| Streaming progress / large logs | `tauri::ipc::Channel<ProgressEvent>` passed as command parameter | Polling a Rust state command every 50 ms wastes CPU and serializes full buffers |

### Path Canonicalization Rule (Defense Against Path Traversal)
Even when `fs` capabilities are absent and Rust performs file I/O directly inside custom commands, Rust code bypasses capability ACLs. Always validate user-provided filenames:
1. Reject any filename containing `/`, `\`, `..`, or NUL bytes (`\0`).
2. Resolve the application root via `app.path().app_data_dir()?` and create the subdirectory if missing.
3. Join only a sanitized basename (`Path::file_name()`), canonicalize the parent directory, and assert `canonical_parent.starts_with(&canonical_root)` before opening the file.

## 3. Credential Vault Decision Matrix

| Storage Mechanism | Encryption & OS Integration | Appropriate Data | Forbidden Data |
| --- | --- | --- | --- |
| Native OS Keyring (`keyring` crate) | macOS Keychain, Windows Credential Manager, Linux Secret Service (`libsecret`/KWallet) | OAuth refresh tokens, API tokens, SQLCipher passphrase | Large blobs (`> 2 KiB` hits Windows Credential Manager `CRED_MAX_CREDENTIAL_BLOB_SIZE` limit of 2,560 bytes) |
| `tauri-plugin-stronghold` | IOTA Stronghold encrypted binary snapshot (XChaCha20-Poly1305 + Argon2id `m_cost >= 65536`, `t_cost >= 3`) | High-value local key material, multi-secret offline vaults, seed phrases | Unencrypted cache dumps needing SQL querying |
| `tauri-plugin-store` | Plaintext JSON file inside `$APPDATA` | Theme choice, window geometry, last-opened workspace slug | Any bearer token, refresh token, API key, or PII secret |

## 4. Signed Auto-Updater Specification (`tauri-plugin-updater`)

1. **Keypair Generation (Offline/HSM)**:
   ```bash
   npx tauri signer generate -w ~/.tauri/release-signing.key
   ```
   Commit ONLY the public key string into `src-tauri/tauri.conf.json` under `plugins.updater.pubkey`. Store the private key and password strictly in CI secret variables (`TAURI_SIGNING_PRIVATE_KEY`, `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`).
2. **Release Manifest Schema (`latest.json`)**:
   - Served over HTTPS (`TLS >= 1.2`, HSTS enabled) with `Cache-Control: max-age=300`.
   - Must include `version` (strict SemVer), `pub_date` (RFC 3339), and `platforms` keyed by exact target triple (`darwin-aarch64`, `darwin-x86_64`, `windows-x86_64`, `linux-x86_64`), each carrying an HTTPS `url` and base64 Minisign `signature`.
3. **Code Signing Parity**:
   - macOS: Apple Developer ID Application certificate + `notarytool` notarization + Hardened Runtime (`--options runtime`).
   - Windows: EV or cloud HSM Authenticode signing (`signtool` / Azure Trusted Signing) applied to both `.msi`/NSIS installer and inner binary.
4. **Rollback & Failure Handling**:
   - If signature verification fails, abort immediately with `IpcError::UpdateSignatureInvalid` — never fall back to an unsigned installer URL.

## 5. WebView Content Security Policy (CSP) Baseline

```json
{
  "app": {
    "withGlobalTauri": false,
    "security": {
      "csp": "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' asset: http://asset.localhost data:; connect-src ipc: http://ipc.localhost https://api.acme.example; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
      "assetProtocol": {
        "enable": true,
        "scope": ["$APPDATA/thumbnails/*"]
      }
    }
  }
}
```
- Never add `'unsafe-inline'` or `'unsafe-eval'` to `script-src`.
- Audit Vite/esbuild output to confirm zero inline `<script>` tags remain in `dist/index.html`.
