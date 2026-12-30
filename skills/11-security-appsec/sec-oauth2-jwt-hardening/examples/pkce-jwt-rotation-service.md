# Worked Example: OAuth 2.1 PKCE, Hardened JWT Verifier & Refresh Reuse Detection

## Input Request

> Build a production-grade TypeScript module implementing (1) OAuth 2.1 Authorization Code + PKCE (`S256`) with `state`/`nonce` validation, (2) a hardened `jose` JWT verifier enforcing strict `ES256` allowlisting, `typ: at+jwt`, `iss`/`aud`, and rate-limited JWKS caching, and (3) a Refresh Token Family rotation store with instant full-family revocation on reuse. Include a sequence diagram and runnable security tests proving `alg: none`, HS256 confusion, and refresh-token replay are blocked.

---

## Frontier-Grade Output

### 1. Authorization Code + PKCE & Refresh Reuse Sequence

```mermaid
sequenceDiagram
    actor User as Browser Client
    participant BFF as Auth BFF Server
    participant IdP as OIDC Identity Provider
    participant Store as Refresh Family Store

    User->>BFF: GET /auth/login
    BFF->>BFF: Generate PKCE S256 verifier, state, nonce
    BFF-->>User: 302 to IdP + HttpOnly SameSite=Lax tx cookie (TTL 300s)
    User->>IdP: Authenticate & consent
    IdP-->>User: 302 /auth/callback?code=...&state=...
    User->>BFF: GET /auth/callback (with tx cookie)
    BFF->>BFF: Constant-time verify state hash & delete tx cookie
    BFF->>IdP: POST /token (code + code_verifier)
    IdP-->>BFF: id_token + access_token + refresh_token
    BFF->>BFF: Verify ES256 signature, iss, aud, nonce via cached JWKS
    BFF->>Store: Create family_id (gen=0, SHA-256 hash of refresh_token)
    BFF-->>User: 200 Session established

    alt Attacker replays already-rotated refresh_token
        User->>BFF: POST /auth/refresh (consumed rt_0)
        BFF->>Store: Atomic lock & check rt_0 status (USED)
        Store->>Store: Revoke entire family_id & all descendants
        BFF-->>User: 401 TOKEN_REUSE_REVOKED (alert emitted)
    end
```

### 2. Hardened PKCE, JWT Verifier & Refresh Rotation Implementation

```ts
// src/auth/oauthJwtHardening.ts
import crypto from 'node:crypto';
import { createRemoteJWKSet, jwtVerify, type JWTPayload, type KeyLike } from 'jose';

export interface PkceTransaction {
  codeVerifier: string;
  codeChallenge: string;
  state: string;
  nonce: string;
  stateHash: string;
  nonceHash: string;
  expiresAtMs: number;
}

export function sha256Base64Url(input: string): string {
  return crypto.createHash('sha256').update(input, 'utf8').digest('base64url');
}

export function timingSafeDigestEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function createPkceTransaction(nowMs = Date.now()): PkceTransaction {
  const codeVerifier = crypto.randomBytes(32).toString('base64url'); // 256-bit entropy (43 chars)
  const codeChallenge = sha256Base64Url(codeVerifier);
  const state = crypto.randomBytes(24).toString('base64url');        // 192-bit CSRF token
  const nonce = crypto.randomBytes(24).toString('base64url');        // 192-bit OIDC replay token
  return {
    codeVerifier,
    codeChallenge,
    state,
    nonce,
    stateHash: sha256Base64Url(state),
    nonceHash: sha256Base64Url(nonce),
    expiresAtMs: nowMs + 300_000, // Hard 5-minute callback ceiling
  };
}

export function buildResilientJwks(jwksUrl: string) {
  return createRemoteJWKSet(new URL(jwksUrl), {
    cacheMaxAge: 600_000,      // 10-minute normal cache TTL
    cooldownDuration: 30_000,  // >= 30s unknown-kid refresh cooldown (anti-DoS)
    timeoutDuration: 3_000,    // 3s strict upstream timeout
  });
}

export async function verifyHardenedAccessToken(
  token: string,
  keyOrJwks: KeyLike | ReturnType<typeof createRemoteJWKSet>,
  opts: { issuer: string; audience: string },
): Promise<JWTPayload> {
  const { payload, protectedHeader } = await jwtVerify(token, keyOrJwks, {
    algorithms: ['ES256'],      // Explicit asymmetric allowlist: bans alg:none & HS256 confusion
    issuer: opts.issuer,
    audience: opts.audience,
    typ: 'at+jwt',
    clockTolerance: 30,
    maxTokenAge: '15m',
  });

  if (protectedHeader.jku || protectedHeader.x5u || protectedHeader.jwk) {
    throw new Error('REJECTED_UNTRUSTED_KEY_HEADER');
  }
  if (typeof payload.sub !== 'string' || payload.sub.length === 0) {
    throw new Error('MISSING_SUBJECT_CLAIM');
  }
  return payload;
}

type TokenRecord = {
  familyId: string;
  userId: string;
  generation: number;
  status: 'ACTIVE' | 'USED' | 'REVOKED';
  expiresAtMs: number;
};

export class RefreshFamilyStore {
  private readonly tokens = new Map<string, TokenRecord>();
  private readonly revokedFamilies = new Set<string>();
  public readonly securityEvents: Array<{ event: string; familyId: string; userId: string }> = [];

  issueInitial(userId: string, nowMs = Date.now()): { familyId: string; refreshToken: string } {
    const familyId = crypto.randomUUID();
    const refreshToken = crypto.randomBytes(32).toString('base64url');
    this.tokens.set(sha256Base64Url(refreshToken), {
      familyId,
      userId,
      generation: 0,
      status: 'ACTIVE',
      expiresAtMs: nowMs + 7 * 86_400_000,
    });
    return { familyId, refreshToken };
  }

  rotate(presentedToken: string, nowMs = Date.now()): { familyId: string; refreshToken: string; generation: number } {
    const hash = sha256Base64Url(presentedToken);
    const rec = this.tokens.get(hash);
    if (!rec || this.revokedFamilies.has(rec.familyId) || rec.expiresAtMs <= nowMs) {
      throw new Error('INVALID_OR_REVOKED_REFRESH_TOKEN');
    }

    if (rec.status === 'USED') {
      // Reuse detected: atomically revoke entire family lineage
      this.revokedFamilies.add(rec.familyId);
      for (const entry of this.tokens.values()) {
        if (entry.familyId === rec.familyId) entry.status = 'REVOKED';
      }
      this.securityEvents.push({ event: 'auth.refresh_token_reuse', familyId: rec.familyId, userId: rec.userId });
      throw new Error('TOKEN_REUSE_FAMILY_REVOKED');
    }

    rec.status = 'USED';
    const nextToken = crypto.randomBytes(32).toString('base64url');
    const nextGen = rec.generation + 1;
    this.tokens.set(sha256Base64Url(nextToken), {
      familyId: rec.familyId,
      userId: rec.userId,
      generation: nextGen,
      status: 'ACTIVE',
      expiresAtMs: nowMs + 7 * 86_400_000,
    });
    return { familyId: rec.familyId, refreshToken: nextToken, generation: nextGen };
  }
}
```

### 3. Cryptographic Negative Security Tests & Verification Output

```ts
// tests/security/oauthJwtHardening.test.ts
import { exportSPKI, generateKeyPair, SignJWT } from 'jose';
import { describe, expect, it } from 'vitest';
import { RefreshFamilyStore, verifyHardenedAccessToken } from '../../src/auth/oauthJwtHardening.js';

describe('OAuth 2.1 / RFC 8725 JWT Hardening Suite', () => {
  const opts = { issuer: 'https://auth.acme.example', audience: 'https://api.acme.example' };

  it('rejects alg:none unsigned tokens and HS256 public-key confusion tokens', async () => {
    const { publicKey } = await generateKeyPair('ES256');
    const unsigned = `${Buffer.from(JSON.stringify({ alg: 'none', typ: 'at+jwt' })).toString('base64url')}.${Buffer.from(JSON.stringify({ sub: 'u_1', iss: opts.issuer, aud: opts.audience })).toString('base64url')}.`;
    await expect(verifyHardenedAccessToken(unsigned, publicKey, opts)).rejects.toThrow();

    const spkiPem = await exportSPKI(publicKey);
    const confusedToken = await new SignJWT({ sub: 'u_admin' })
      .setProtectedHeader({ alg: 'HS256', typ: 'at+jwt' })
      .setIssuer(opts.issuer)
      .setAudience(opts.audience)
      .setIssuedAt()
      .setExpirationTime('5m')
      .sign(Buffer.from(spkiPem, 'utf8'));
    await expect(verifyHardenedAccessToken(confusedToken, publicKey, opts)).rejects.toThrow();
  });

  it('revokes entire refresh family when an already-rotated refresh token is replayed', () => {
    const store = new RefreshFamilyStore();
    const initial = store.issueInitial('user_42');
    const rotated = store.rotate(initial.refreshToken);

    expect(() => store.rotate(initial.refreshToken)).toThrow('TOKEN_REUSE_FAMILY_REVOKED');
    expect(() => store.rotate(rotated.refreshToken)).toThrow('INVALID_OR_REVOKED_REFRESH_TOKEN');
    expect(store.securityEvents[0]?.event).toBe('auth.refresh_token_reuse');
  });
});
```

```text
$ npx vitest run tests/security/oauthJwtHardening.test.ts
 ✓ tests/security/oauthJwtHardening.test.ts (2 tests) 64ms
   ✓ OAuth 2.1 / RFC 8725 JWT Hardening Suite > rejects alg:none unsigned tokens and HS256 public-key confusion tokens
   ✓ OAuth 2.1 / RFC 8725 JWT Hardening Suite > revokes entire refresh family when an already-rotated refresh token is replayed
 Exit Code 0
```
