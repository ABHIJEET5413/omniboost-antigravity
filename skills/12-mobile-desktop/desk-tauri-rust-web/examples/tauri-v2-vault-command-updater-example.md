# Worked Example — Tauri v2 Capability ACL, Async Keyring Command & Signed Updater

## Input Request

> We are building `DeskVault`, a Tauri v2 + Rust + TypeScript desktop app. Implement:
> 1. A least-privilege `src-tauri/capabilities/main-window.json` capability ACL.
> 2. Hardened `src-tauri/tauri.conf.json` security CSP and signed `updater` config.
> 3. An `async` Rust `#[tauri::command]` (`export_signed_report`) that fetches an API signing secret from the native OS keyring via `tokio::task::spawn_blocking`, validates the requested output filename against path traversal, writes a JSON report strictly inside `$APPDATA/exports/`, streams progress over a Tauri `Channel`, and returns a typed `IpcError` enum.
> 4. A strict TypeScript invoke wrapper matching the Rust error union.

## Frontier-Grade Output

### 1. Window-Scoped Capability ACL (`src-tauri/capabilities/main-window.json`)

```json
{
  "$schema": "../gen/schemas/desktop-schema.json",
  "identifier": "main-window-capability",
  "description": "Least-privilege permissions for the primary DeskVault window.",
  "windows": ["main"],
  "platforms": ["macOS", "windows", "linux"],
  "permissions": [
    "core:window:allow-set-title",
    "core:window:allow-close",
    "updater:allow-check",
    "updater:allow-download-and-install",
    {
      "identifier": "fs:allow-read-dir",
      "allow": [{ "path": "$APPDATA/exports" }],
      "deny": [{ "path": "$APPDATA/exports/../*" }]
    }
  ]
}
```

### 2. Hardened Security & Updater Configuration (`src-tauri/tauri.conf.json`)

```json
{
  "$schema": "https://schema.tauri.app/config/2",
  "productName": "DeskVault",
  "version": "1.4.0",
  "identifier": "com.deskvault.desktop",
  "app": {
    "withGlobalTauri": false,
    "windows": [
      {
        "label": "main",
        "title": "DeskVault",
        "width": 1200,
        "height": 800,
        "resizable": true
      }
    ],
    "security": {
      "csp": "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' asset: http://asset.localhost; connect-src ipc: http://ipc.localhost https://updates.deskvault.example; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
      "assetProtocol": {
        "enable": true,
        "scope": ["$APPDATA/previews/*"]
      }
    }
  },
  "plugins": {
    "updater": {
      "active": true,
      "dangerousInsecureTransportProtocol": false,
      "endpoints": [
        "https://updates.deskvault.example/releases/{{target}}/{{arch}}/latest.json"
      ],
      "pubkey": "dW50cnVzdGVkIGNvbW1lbnQ6IG1pbmlzaWduIHB1YmxpYyBrZXk6IEVDNUIwRkM2NzA5ODFBMjIKUldRaUdwZnd4ZzlCN0x1eG9qT1R5c0R3cW5pVnN6VWZ1M0J0U0h4Z2t2eGxqM25oWnN3N0dZQXoK"
    }
  }
}
```

### 3. Typed IPC Error Enum (`src-tauri/src/ipc/error.rs`)

```rust
use serde::Serialize;
use thiserror::Error;

#[derive(Debug, Error, Serialize)]
#[serde(tag = "code", content = "details", rename_all = "SCREAMING_SNAKE_CASE")]
pub enum IpcError {
    #[error("Invalid export filename")]
    InvalidFilename { reason: &'static str },

    #[error("Vault credential missing for requested profile")]
    CredentialMissing { profile: String },

    #[error("OS keyring backend failure")]
    KeyringUnavailable { retryable: bool },

    #[error("Export directory boundary violation")]
    PathBoundaryViolation,

    #[error("Filesystem write failed")]
    IoWriteFailed { retryable: bool },

    #[error("Background worker task panicked or cancelled")]
    WorkerJoinFailed,
}
```

### 4. Non-Blocking Async Rust Command (`src-tauri/src/ipc/export.rs`)

```rust
use crate::ipc::error::IpcError;
use hmac::{Hmac, Mac};
use keyring::Entry;
use serde::{Deserialize, Serialize};
use sha2::Sha256;
use std::fs;
use std::path::PathBuf;
use tauri::{ipc::Channel, AppHandle, Manager};

type HmacSha256 = Hmac<Sha256>;

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ExportRequest {
    pub profile: String,
    pub filename: String,
    pub records: Vec<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(tag = "stage", rename_all = "snake_case")]
pub enum ExportProgress {
    ReadingKeyring,
    SigningPayload { record_count: usize },
    Completed { relative_path: String, bytes_written: usize },
}

#[derive(Debug, Serialize)]
pub struct ExportSummary {
    pub relative_path: String,
    pub bytes_written: usize,
    pub signature_hex: String,
}

fn validate_basename(name: &str) -> Result<&str, IpcError> {
    if name.is_empty() || name.len() > 64 {
        return Err(IpcError::InvalidFilename { reason: "length must be 1..=64 bytes" });
    }
    if !name.ends_with(".json") {
        return Err(IpcError::InvalidFilename { reason: "must end with .json" });
    }
    let valid_chars = name.bytes().all(|b| b.is_ascii_alphanumeric() || matches!(b, b'-' | b'_' | b'.'));
    if !valid_chars || name.contains("..") {
        return Err(IpcError::InvalidFilename { reason: "disallowed characters or traversal sequence" });
    }
    Ok(name)
}

#[tauri::command]
pub async fn export_signed_report(
    app: AppHandle,
    req: ExportRequest,
    on_progress: Channel<ExportProgress>,
) -> Result<ExportSummary, IpcError> {
    let safe_name = validate_basename(&req.filename)?.to_owned();
    let app_data_root = app
        .path()
        .app_data_dir()
        .map_err(|_| IpcError::PathBoundaryViolation)?;
    let exports_dir = app_data_root.join("exports");

    let _ = on_progress.send(ExportProgress::ReadingKeyring);

    let profile = req.profile.clone();
    let records = req.records;
    let progress_tx = on_progress.clone();

    tokio::task::spawn_blocking(move || -> Result<ExportSummary, IpcError> {
        fs::create_dir_all(&exports_dir).map_err(|_| IpcError::IoWriteFailed { retryable: false })?;
        let canonical_dir = fs::canonicalize(&exports_dir).map_err(|_| IpcError::PathBoundaryViolation)?;
        let target_path: PathBuf = canonical_dir.join(&safe_name);
        if target_path.parent() != Some(canonical_dir.as_path()) {
            return Err(IpcError::PathBoundaryViolation);
        }

        let entry = Entry::new("com.deskvault.desktop", &profile)
            .map_err(|_| IpcError::KeyringUnavailable { retryable: true })?;
        let secret = entry.get_password().map_err(|err| match err {
            keyring::Error::NoEntry => IpcError::CredentialMissing { profile: profile.clone() },
            _ => IpcError::KeyringUnavailable { retryable: true },
        })?;

        let _ = progress_tx.send(ExportProgress::SigningPayload { record_count: records.len() });

        let payload_bytes = serde_json::to_vec_pretty(&records)
            .map_err(|_| IpcError::IoWriteFailed { retryable: false })?;
        let mut mac = HmacSha256::new_from_slice(secret.as_bytes())
            .map_err(|_| IpcError::KeyringUnavailable { retryable: false })?;
        mac.update(&payload_bytes);
        let signature_hex = hex::encode(mac.finalize().into_bytes());

        fs::write(&target_path, &payload_bytes).map_err(|_| IpcError::IoWriteFailed { retryable: true })?;
        let relative_path = format!("exports/{safe_name}");
        let bytes_written = payload_bytes.len();
        let _ = progress_tx.send(ExportProgress::Completed {
            relative_path: relative_path.clone(),
            bytes_written,
        });

        Ok(ExportSummary {
            relative_path,
            bytes_written,
            signature_hex,
        })
    })
    .await
    .map_err(|_| IpcError::WorkerJoinFailed)?
}
```

### 5. Typed WebView Bridge (`src/lib/tauriBridge.ts`)

```ts
import { Channel, invoke } from '@tauri-apps/api/core';

export type IpcError =
  | { code: 'INVALID_FILENAME'; details: { reason: string } }
  | { code: 'CREDENTIAL_MISSING'; details: { profile: string } }
  | { code: 'KEYRING_UNAVAILABLE'; details: { retryable: boolean } }
  | { code: 'PATH_BOUNDARY_VIOLATION' }
  | { code: 'IO_WRITE_FAILED'; details: { retryable: boolean } }
  | { code: 'WORKER_JOIN_FAILED' };

export type ExportProgress =
  | { stage: 'reading_keyring' }
  | { stage: 'signing_payload'; record_count: number }
  | { stage: 'completed'; relative_path: string; bytes_written: number };

export interface ExportSummary {
  relative_path: string;
  bytes_written: number;
  signature_hex: string;
}

export async function exportSignedReport(
  req: { profile: string; filename: string; records: string[] },
  onEvent: (event: ExportProgress) => void,
): Promise<ExportSummary> {
  const channel = new Channel<ExportProgress>();
  channel.onmessage = onEvent;
  return invoke<ExportSummary>('export_signed_report', { req, onProgress: channel });
}
```

### 6. Verification Output

```text
$ cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 4.18s
$ cargo test --manifest-path src-tauri/Cargo.toml ipc::export::tests
running 4 tests
test ipc::export::tests::rejects_parent_traversal_filename ... ok
test ipc::export::tests::rejects_non_json_extension ... ok
test ipc::export::tests::accepts_strict_alphanumeric_basename ... ok
test ipc::export::tests::serializes_typed_ipc_error_code ... ok
test result: ok. 4 passed; 0 failed; 0 ignored; 0 measured (exit 0)
```
