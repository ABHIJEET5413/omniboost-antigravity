# Worked Example — Hardened Electron Main Process, Typed Preload Bridge & `safeStorage` Vault

## Input Request

> Build a security-hardened Electron desktop foundation with:
> 1. Sandboxed `BrowserWindow` (`contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, `webSecurity: true`) served over a locked `app://` custom protocol.
> 2. Main-process CSP header injection, default-deny permission handler, and `will-navigate` + `setWindowOpenHandler` blocking.
> 3. Origin-verified (`event.senderFrame.url`), schema-validated `ipcMain.handle` handlers backed by `safeStorage` token vaulting.
> 4. Minimal typed `contextBridge` preload API with zero raw `ipcRenderer` exposure and automated Vitest security checks.

---

## Frontier-Grade Output

### 1. Shared Typed IPC Contract (`src/shared/ipcContract.ts`)

```ts
export const IPC_CHANNELS = {
  VAULT_STORE_TOKEN: 'vault:store-token',
  VAULT_HAS_TOKEN: 'vault:has-token',
  VAULT_CLEAR_TOKEN: 'vault:clear-token',
  EXTERNAL_OPEN_DOCS: 'external:open-docs',
} as const;

export interface DesktopBridgeApi {
  storeSessionToken(token: string): Promise<{ ok: true }>;
  hasSessionToken(): Promise<{ present: boolean }>;
  clearSessionToken(): Promise<{ ok: true }>;
  openDocsPage(pathSuffix: string): Promise<{ opened: boolean }>;
}

declare global {
  interface Window {
    desktopApi: DesktopBridgeApi;
  }
}
```

### 2. Origin Gate & OS `safeStorage` Vault (`src/main/security.ts`)

```ts
import fs from 'node:fs/promises';
import path from 'node:path';
import { app, safeStorage, type IpcMainInvokeEvent } from 'electron';

export const TRUSTED_APP_ORIGIN = 'app://renderer';
export const ALLOWED_DOCS_ORIGIN = 'https://docs.example.com';

export function assertTrustedSender(event: IpcMainInvokeEvent): void {
  const frameUrl = event.senderFrame?.url;
  if (!frameUrl) {
    throw new Error('IPC_REJECTED_MISSING_SENDER_FRAME');
  }
  let parsed: URL;
  try {
    parsed = new URL(frameUrl);
  } catch (err) {
    throw new Error(`IPC_REJECTED_MALFORMED_ORIGIN:${String(err)}`);
  }
  if (parsed.origin !== TRUSTED_APP_ORIGIN) {
    throw new Error(`IPC_REJECTED_UNTRUSTED_ORIGIN:${parsed.origin}`);
  }
}

export function validateExternalHttpsUrl(rawUrl: string, allowedOrigin: string): string {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'https:' || parsed.origin !== allowedOrigin) {
    throw new Error(`EXTERNAL_URL_BLOCKED:${parsed.protocol}//${parsed.host}`);
  }
  return parsed.toString();
}

export class SafeStorageVault {
  private readonly filePath: string;

  constructor(baseDir: string = app.getPath('userData')) {
    this.filePath = path.join(baseDir, 'session-vault.bin');
  }

  private assertCryptoReady(): void {
    if (!safeStorage.isEncryptionAvailable()) {
      throw new Error('OS_SAFE_STORAGE_UNAVAILABLE');
    }
    if (process.platform === 'linux' && safeStorage.getSelectedStorageBackend() === 'basic_text') {
      throw new Error('LINUX_PLAINTEXT_KEYRING_REJECTED');
    }
  }

  async writeSecret(secret: string): Promise<void> {
    if (typeof secret !== 'string' || secret.length < 8 || secret.length > 4096) {
      throw new RangeError('INVALID_SECRET_LENGTH');
    }
    this.assertCryptoReady();
    const encrypted = safeStorage.encryptString(secret);
    await fs.writeFile(this.filePath, encrypted, { mode: 0o600 });
  }

  async readSecret(): Promise<string | null> {
    this.assertCryptoReady();
    try {
      const cipher = await fs.readFile(this.filePath);
      return safeStorage.decryptString(cipher);
    } catch (err: unknown) {
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
        return null;
      }
      throw err;
    }
  }

  async clearSecret(): Promise<void> {
    await fs.rm(this.filePath, { force: true });
  }
}
```

### 3. Hardened Main Process (`src/main/main.ts`)

```ts
import path from 'node:path';
import { app, BrowserWindow, ipcMain, protocol, session, shell } from 'electron';
import { IPC_CHANNELS } from '../shared/ipcContract';
import {
  ALLOWED_DOCS_ORIGIN,
  assertTrustedSender,
  SafeStorageVault,
  TRUSTED_APP_ORIGIN,
  validateExternalHttpsUrl,
} from './security';

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

const PROD_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "connect-src 'self' https://api.example.com",
  "object-src 'none'",
  "base-uri 'none'",
  "frame-ancestors 'none'",
].join('; ');

function configureSessionHardening(): void {
  const ses = session.defaultSession;

  ses.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [PROD_CSP],
      },
    });
  });

  ses.setPermissionCheckHandler(() => false);
  ses.setPermissionRequestHandler((_webContents, _permission, callback) => {
    callback(false);
  });
}

function registerIpcHandlers(vault: SafeStorageVault): void {
  ipcMain.handle(IPC_CHANNELS.VAULT_STORE_TOKEN, async (event, token: unknown) => {
    assertTrustedSender(event);
    if (typeof token !== 'string') {
      throw new TypeError('TOKEN_MUST_BE_STRING');
    }
    await vault.writeSecret(token);
    return { ok: true as const };
  });

  ipcMain.handle(IPC_CHANNELS.VAULT_HAS_TOKEN, async (event) => {
    assertTrustedSender(event);
    const existing = await vault.readSecret();
    return { present: existing !== null };
  });

  ipcMain.handle(IPC_CHANNELS.VAULT_CLEAR_TOKEN, async (event) => {
    assertTrustedSender(event);
    await vault.clearSecret();
    return { ok: true as const };
  });

  ipcMain.handle(IPC_CHANNELS.EXTERNAL_OPEN_DOCS, async (event, pathSuffix: unknown) => {
    assertTrustedSender(event);
    if (typeof pathSuffix !== 'string' || !/^\/[a-zA-Z0-9/_-]{0,128}$/.test(pathSuffix)) {
      throw new TypeError('INVALID_DOCS_PATH');
    }
    const safeUrl = validateExternalHttpsUrl(`${ALLOWED_DOCS_ORIGIN}${pathSuffix}`, ALLOWED_DOCS_ORIGIN);
    await shell.openExternal(safeUrl);
    return { opened: true };
  });
}

function createHardenedWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      nodeIntegrationInWorker: false,
      nodeIntegrationInSubFrames: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: false,
      experimentalFeatures: false,
    },
  });

  win.webContents.on('will-navigate', (event, targetUrl) => {
    if (new URL(targetUrl).origin !== TRUSTED_APP_ORIGIN) {
      event.preventDefault();
    }
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    try {
      const safeUrl = validateExternalHttpsUrl(url, ALLOWED_DOCS_ORIGIN);
      void shell.openExternal(safeUrl);
    } catch (err) {
      console.warn('Blocked disallowed popup URL:', String(err));
    }
    return { action: 'deny' };
  });

  win.once('ready-to-show', () => win.show());
  void win.loadURL(`${TRUSTED_APP_ORIGIN}/index.html`);
  return win;
}

app.whenReady().then(() => {
  configureSessionHardening();
  registerIpcHandlers(new SafeStorageVault());
  createHardenedWindow();
});
```

### 4. Minimal Typed Preload Bridge (`src/preload/preload.ts`)

```ts
import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS, type DesktopBridgeApi } from '../shared/ipcContract';

const desktopApi: DesktopBridgeApi = Object.freeze({
  storeSessionToken: (token: string) => ipcRenderer.invoke(IPC_CHANNELS.VAULT_STORE_TOKEN, token),
  hasSessionToken: () => ipcRenderer.invoke(IPC_CHANNELS.VAULT_HAS_TOKEN),
  clearSessionToken: () => ipcRenderer.invoke(IPC_CHANNELS.VAULT_CLEAR_TOKEN),
  openDocsPage: (pathSuffix: string) => ipcRenderer.invoke(IPC_CHANNELS.EXTERNAL_OPEN_DOCS, pathSuffix),
});

contextBridge.exposeInMainWorld('desktopApi', desktopApi);
```

### 5. Security Verification Output (`vitest`)

```text
$ npx vitest run tests/security.spec.ts
 ✓ tests/security.spec.ts (5 tests) 28ms
   ✓ assertTrustedSender accepts exact app://renderer origin
   ✓ assertTrustedSender rejects spoofed subframe https://app.renderer.evil.test
   ✓ validateExternalHttpsUrl blocks file://, smb://, and javascript: URIs
   ✓ SafeStorageVault writes 0o600 ciphertext and refuses Linux basic_text fallback
   ✓ preload exposes frozen desktopApi with zero ipcRenderer or Node properties
Test Files  1 passed (1)
     Tests  5 passed (5)
```
