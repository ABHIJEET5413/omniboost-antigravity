---
name: desk-tauri-rust-web
category: 12-mobile-desktop
tags: [tauri-v2, rust-ipc, capability-acl, stronghold, desktop-updater]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces Tauri v2 desktop architecture with least-privilege capability ACL files,
  non-blocking async Rust Tokio command handlers, typed IPC error enums, OS keyring
  or Stronghold secret vaults, and Ed25519-signed auto-updater manifests.
  Use when authoring Tauri v2 src-tauri/capabilities/*.json permissions, Rust
  #[tauri::command] handlers, tauri-plugin-stronghold or native OS keyring storage,
  tauri-plugin-updater signature verification, or typed Rust-to-WebView IPC error contracts.
  Do not use when hardening Electron preload bridges or BrowserWindows (use
  desk-electron-ipc-security), building mobile offline SQLite sync engines (use
  mob-offline-first-sync), profiling client frame drops or battery drain (use
  mob-perf-battery-memory), or preparing iOS/Android store submissions (use
  mob-store-release-readiness).
---

# Tauri v2 & Rust Desktop Engineering

Build small-footprint, memory-safe Tauri v2 desktop apps where the WebView operates as an untrusted UI sandbox, Rust commands never block the UI event loop, capability ACLs follow strict least privilege, credentials stay in native vaults, and auto-updates verify cryptographic signatures before execution.

## Pre-Flight Inspection Gate

Inspect the repository before modifying Rust backends, capabilities, or WebView IPC wrappers:

1. **Verify Tauri v2 Manifests**: Read `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`, and `package.json` to confirm Tauri v2 (`tauri = "2.*"`, `@tauri-apps/api` v2) and ensure legacy v1 `allowlist` blocks are absent.
2. **Audit Capability ACL Surface**: Inspect every file under `src-tauri/capabilities/*.json` and map which window labels (`windows: [...]`) and OS targets (`platforms: [...]`) hold filesystem, shell, HTTP, or opener permissions.
3. **Check Security & Updater Posture**: Inspect `app.security.csp`, `app.withGlobalTauri`, `plugins.updater.endpoints`, `plugins.updater.pubkey`, and any `tauri-plugin-store` usage for plaintext secrets.

## Deterministic Execution Protocol

Execute these six stages for every Tauri v2 desktop feature (see [references/tauri-v2-acl-ipc-security-playbook.md](references/tauri-v2-acl-ipc-security-playbook.md)):

1. **Author Window-Scoped Capability ACLs (`src-tauri/capabilities/*.json`)**:
   - Create separate capability files per window role (`main-window.json`, `settings-window.json`) binding explicit `windows` identifiers and `platforms`.
   - Scope `fs` rules strictly to application directories (`$APPDATA/exports/**`) with explicit `deny` entries for dot-directories and symlinks; restrict `http` and `opener` to exact HTTPS origin patterns.
2. **Isolate Blocking Work on Tokio Pools Inside `async` Commands**:
   - Declare every I/O-bound, filesystem, database, or cryptographic `#[tauri::command]` as `pub async fn`.
   - Dispatch synchronous SQLite, compression, or OS keyring calls via `tokio::task::spawn_blocking` so neither the WebView IPC dispatcher nor Tokio worker threads stall.
   - Store shared state in `tauri::State<'_, AppState>` using `tokio::sync::RwLock` or lock-free atomics; never hold a `std::sync::MutexGuard` across an `.await` suspension point.
3. **Enforce Strict Input Deserialization & Typed IPC Error Enums**:
   - Annotate every command input struct with `#[derive(Deserialize)]` and `#[serde(deny_unknown_fields)]`; canonicalize file paths and verify containment under the permitted base directory before touching disk.
   - Return `Result<T, IpcError>` where `IpcError` derives `thiserror::Error` and `serde::Serialize` with tagged variants (`#[serde(tag = "code", content = "details", rename_all = "SCREAMING_SNAKE_CASE")]`), mirrored by a discriminated TypeScript union in the WebView bridge.
4. **Persist Secrets Exclusively in OS Keyring or Stronghold**:
   - Store OAuth refresh tokens, API credentials, and local database encryption keys in `tauri-plugin-stronghold` (Argon2id snapshot encryption) or the native OS vault (`keyring` crate: macOS Keychain, Windows Credential Manager, Linux Secret Service).
   - Keep non-sensitive preferences in `tauri-plugin-store`; never serialize secrets into JSON preferences, SQLite plaintext columns, or WebView `localStorage`.
5. **Enforce Cryptographically Signed Auto-Updates (`tauri-plugin-updater`)**:
   - Configure HTTPS-only endpoints in `plugins.updater.endpoints`, embed the Minisign/Ed25519 `pubkey` in `tauri.conf.json`, keep `dangerousInsecureTransportProtocol: false`, and inject `TAURI_SIGNING_PRIVATE_KEY` strictly inside ephemeral CI release runners.
   - Stream download progress to the UI via `tauri::ipc::Channel<DownloadEvent>` and require explicit user confirmation before restarting into the staged update.
6. **Harden WebView CSP & Custom Protocols**:
   - Set `app.withGlobalTauri: false`, enforce a strict `app.security.csp` (`default-src 'self'; script-src 'self'; object-src 'none'`), and narrow `assetProtocol.scope` to exact media subdirectories.

## Quantitative & Structural Guardrails

- **Zero UI-Blocking Commands**: `0` synchronous `#[tauri::command]` handlers performing disk I/O, network requests, or CPU work `> 5 ms` on the main event loop.
- **Zero Wildcard Capability Grants**: `0` occurrences of `fs:allow-read-file` on `$HOME/**`, `**` root globs, or unconstrained `shell:allow-execute` in `src-tauri/capabilities/*.json`.
- **100% Typed IPC Contracts**: Every command accepts a `#[serde(deny_unknown_fields)]` struct and returns `Result<T, IpcError>` with `0` reachable `.unwrap()` or `.expect()` panics on user-supplied arguments.
- **Stronghold / Keyring Crypto Floor**: `0` credentials written to `tauri-plugin-store` or `localStorage`; Argon2id key derivation enforces `m_cost >= 65536` (`64 MiB`) and `t_cost >= 3`.
- **100% Verified Update Artifacts**: Updater manifests (`latest.json`) served exclusively over TLS 1.2+/HTTPS with valid Ed25519 signatures checked against the compiled `pubkey`.
- **Compile & Clippy Gate**: `cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings` and `cargo test` exit `0`.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Granting `shell:default`, `fs:default` with `$HOME/**` write scopes, or sharing one permissive capability file across untrusted external-URL WebView windows.
- **Strictly Forbidden**: Calling `std::fs::read`, synchronous `reqwest::blocking`, or heavy compression inside a non-`async` `#[tauri::command]` (freezes the desktop UI).
- **Strictly Forbidden**: Returning raw `Result<T, String>` from `.map_err(|e| e.to_string())` that leaks absolute host paths, SQL fragments, or stack traces to the WebView.
- **Strictly Forbidden**: Storing bearer tokens, license keys, or encryption seeds inside `tauri-plugin-store` JSON files, `localStorage`, or hardcoded Rust string literals.
- **Strictly Forbidden**: Shipping `tauri-plugin-updater` with HTTP endpoints, `dangerousInsecureTransportProtocol: true`, or committing private signing keys into the repository.

## Progressive References & Worked Example

- Capability ACL tables, Tokio concurrency matrix, vault tradeoffs & updater verification playbook: [references/tauri-v2-acl-ipc-security-playbook.md](references/tauri-v2-acl-ipc-security-playbook.md)
- Complete worked example (per-window capability JSON, async Rust export & keyring command, typed IPC error enum, TypeScript bridge & updater config): [examples/tauri-v2-vault-command-updater-example.md](examples/tauri-v2-vault-command-updater-example.md)
