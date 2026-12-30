# Worked Example — AEAD Envelope, HKDF Subkeys, scrypt/Argon2id & Ed25519 Module

## Input Request

> Replace our legacy crypto helper (which used `aes-256-ecb`, `md5` password hashes, and `===` HMAC verification) with a zero-dependency Node.js 22+ ESM module providing: (1) memory-hard `scrypt` password hashing (`N=2^17`), (2) `HKDF-SHA256` domain-separated subkey derivation, (3) versioned `AES-256-GCM` AEAD encryption with canonical AAD binding and 96-bit CSPRNG nonces, (4) `Ed25519` signing/verification, and (5) constant-time HMAC verification—plus automated tamper-detection tests.

## Frontier-Grade Output

### 1. Hardened Cryptography Primitives Module (`src/crypto/primitives.mjs`)

```javascript
import crypto from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(crypto.scrypt);
const hkdfAsync = promisify(crypto.hkdf);

const SCRYPT_PARAMS = Object.freeze({
  N: 131072, // 2^17 (~128 MiB memory cost)
  r: 8,
  p: 1,
  keyLen: 32,
  maxmem: 256 * 1024 * 1024,
});

const ENVELOPE_VERSION = 1;
const GCM_NONCE_BYTES = 12;
const GCM_TAG_BYTES = 16;

/**
 * 1. Memory-hard password hashing via scrypt (use argon2id when native binding is available).
 * Stored format: scrypt$N$r$p$<salt_b64url>$<derived_key_b64url>
 */
export async function hashPassword(password) {
  if (typeof password !== 'string' || password.length < 12 || password.length > 1024) {
    throw new RangeError('Password must be a string between 12 and 1024 characters.');
  }
  const salt = crypto.randomBytes(16);
  const derived = await scryptAsync(password, salt, SCRYPT_PARAMS.keyLen, {
    N: SCRYPT_PARAMS.N,
    r: SCRYPT_PARAMS.r,
    p: SCRYPT_PARAMS.p,
    maxmem: SCRYPT_PARAMS.maxmem,
  });
  return [
    'scrypt',
    SCRYPT_PARAMS.N,
    SCRYPT_PARAMS.r,
    SCRYPT_PARAMS.p,
    salt.toString('base64url'),
    Buffer.from(derived).toString('base64url'),
  ].join('$');
}

export async function verifyPassword(password, encodedHash) {
  if (typeof password !== 'string' || password.length > 1024 || typeof encodedHash !== 'string') {
    return false;
  }
  const parts = encodedHash.split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
  const N = Number(parts[1]);
  const r = Number(parts[2]);
  const p = Number(parts[3]);
  if (!Number.isInteger(N) || N < 16384 || !Number.isInteger(r) || !Number.isInteger(p)) {
    return false;
  }
  const salt = Buffer.from(parts[4], 'base64url');
  const expected = Buffer.from(parts[5], 'base64url');
  const actual = Buffer.from(
    await scryptAsync(password, salt, expected.length, { N, r, p, maxmem: SCRYPT_PARAMS.maxmem }),
  );
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

/**
 * 2. HKDF-SHA256 domain-separated 256-bit subkey derivation (RFC 5869).
 */
export async function deriveSubkey(rootKeyBytes, saltBytes, domainInfo) {
  if (!Buffer.isBuffer(rootKeyBytes) || rootKeyBytes.length < 32) {
    throw new RangeError('Root key material must be at least 32 random bytes.');
  }
  if (typeof domainInfo !== 'string' || domainInfo.trim().length < 4) {
    throw new RangeError('HKDF domainInfo label must be explicit and non-empty.');
  }
  const derived = await hkdfAsync('sha256', rootKeyBytes, saltBytes, Buffer.from(domainInfo, 'utf8'), 32);
  return Buffer.from(derived);
}

/**
 * 3. AES-256-GCM AEAD encryption with mandatory AAD context binding and versioned envelope.
 */
export function encryptAead({ key, keyId, plaintext, aadContext }) {
  if (!Buffer.isBuffer(key) || key.length !== 32) {
    throw new RangeError('AES-256-GCM requires a 32-byte key.');
  }
  if (!aadContext || typeof aadContext !== 'string') {
    throw new RangeError('Non-empty AAD context binding is mandatory.');
  }
  const nonce = crypto.randomBytes(GCM_NONCE_BYTES);
  const aad = Buffer.from(`v${ENVELOPE_VERSION}|${keyId}|${aadContext}`, 'utf8');
  const cipher = crypto.createCipheriv('aes-256-gcm', key, nonce, { authTagLength: GCM_TAG_BYTES });
  cipher.setAAD(aad);
  const ciphertext = Buffer.concat([cipher.update(Buffer.from(plaintext, 'utf8')), cipher.final()]);
  const tag = cipher.getAuthTag();
  return JSON.stringify({
    v: ENVELOPE_VERSION,
    alg: 'AES-256-GCM',
    kid: keyId,
    nonce: nonce.toString('base64url'),
    tag: tag.toString('base64url'),
    ct: ciphertext.toString('base64url'),
  });
}

export function decryptAead({ envelopeJson, resolveKey, aadContext }) {
  const env = JSON.parse(envelopeJson);
  if (env.v !== ENVELOPE_VERSION || env.alg !== 'AES-256-GCM') {
    throw new Error(`Unsupported AEAD envelope version or algorithm: v=${env.v}, alg=${env.alg}`);
  }
  const key = resolveKey(env.kid);
  if (!Buffer.isBuffer(key) || key.length !== 32) {
    throw new Error(`Key resolver failed for kid=${env.kid}`);
  }
  const nonce = Buffer.from(env.nonce, 'base64url');
  const tag = Buffer.from(env.tag, 'base64url');
  const ciphertext = Buffer.from(env.ct, 'base64url');
  if (nonce.length !== GCM_NONCE_BYTES || tag.length !== GCM_TAG_BYTES) {
    throw new Error('Malformed AEAD nonce or authentication tag length.');
  }
  const aad = Buffer.from(`v${env.v}|${env.kid}|${aadContext}`, 'utf8');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, nonce, { authTagLength: GCM_TAG_BYTES });
  decipher.setAAD(aad);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
}

/**
 * 4. Constant-time HMAC-SHA256 verification (length-blind via double-HMAC normalization).
 */
export function computeHmacHex(secretKey, payload) {
  return crypto.createHmac('sha256', secretKey).update(payload, 'utf8').digest('hex');
}

export function verifyHmacConstantTime(secretKey, payload, providedHex) {
  if (typeof providedHex !== 'string') return false;
  const expected = crypto.createHmac('sha256', secretKey).update(payload, 'utf8').digest();
  const blindingKey = crypto.randomBytes(32);
  const digestA = crypto.createHmac('sha256', blindingKey).update(expected).digest();
  const digestB = crypto.createHmac('sha256', blindingKey).update(Buffer.from(providedHex, 'hex')).digest();
  return Buffer.byteLength(providedHex, 'utf8') === expected.length * 2 && crypto.timingSafeEqual(digestA, digestB);
}

/**
 * 5. Ed25519 digital signature helpers (RFC 8032).
 */
export function generateEd25519KeyPair() {
  return crypto.generateKeyPairSync('ed25519');
}

export function signEd25519(privateKeyObject, messageBytes) {
  return crypto.sign(null, messageBytes, privateKeyObject).toString('base64url');
}

export function verifyEd25519(publicKeyObject, messageBytes, signatureB64Url) {
  const sig = Buffer.from(signatureB64Url, 'base64url');
  return sig.length === 64 && crypto.verify(null, messageBytes, publicKeyObject, sig);
}
```

### 2. Tamper & Misuse Verification Suite (`tests/crypto.test.mjs`)

```javascript
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import {
  computeHmacHex,
  decryptAead,
  deriveSubkey,
  encryptAead,
  generateEd25519KeyPair,
  hashPassword,
  signEd25519,
  verifyEd25519,
  verifyHmacConstantTime,
  verifyPassword,
} from '../src/crypto/primitives.mjs';

test('scrypt password hashing verifies valid passphrase and rejects wrong input', async () => {
  const encoded = await hashPassword('correct-horse-battery-staple-99!');
  assert.match(encoded, /^scrypt\$131072\$8\$1\$/);
  assert.equal(await verifyPassword('correct-horse-battery-staple-99!', encoded), true);
  assert.equal(await verifyPassword('wrong-passphrase-attempt-00!', encoded), false);
});

test('HKDF domain separation produces distinct subkeys and AEAD rejects AAD swap or bit-flip', async () => {
  const rootKey = crypto.randomBytes(32);
  const salt = crypto.randomBytes(16);
  const aeadKey = await deriveSubkey(rootKey, salt, 'acme:v1:customer-pii-aead');
  const hmacKey = await deriveSubkey(rootKey, salt, 'acme:v1:webhook-hmac');
  assert.notEqual(aeadKey.toString('hex'), hmacKey.toString('hex'));

  const envelope = encryptAead({
    key: aeadKey,
    keyId: 'dek-2026-04',
    plaintext: 'tax-id-998-00-4421',
    aadContext: 'tenant:t1|table:profiles|row:usr_42',
  });

  // Legitimate decrypt succeeds
  const recovered = decryptAead({
    envelopeJson: envelope,
    resolveKey: (kid) => (kid === 'dek-2026-04' ? aeadKey : null),
    aadContext: 'tenant:t1|table:profiles|row:usr_42',
  });
  assert.equal(recovered, 'tax-id-998-00-4421');

  // Transplanting ciphertext to another user row MUST fail authentication
  assert.throws(() => {
    decryptAead({
      envelopeJson: envelope,
      resolveKey: () => aeadKey,
      aadContext: 'tenant:t1|table:profiles|row:usr_99',
    });
  }, /Unsupported state or unable to authenticate data/);

  // Flipping 1 bit in ciphertext MUST fail authentication
  const parsed = JSON.parse(envelope);
  const ctBuf = Buffer.from(parsed.ct, 'base64url');
  ctBuf[0] ^= 0x01;
  parsed.ct = ctBuf.toString('base64url');
  assert.throws(() => {
    decryptAead({
      envelopeJson: JSON.stringify(parsed),
      resolveKey: () => aeadKey,
      aadContext: 'tenant:t1|table:profiles|row:usr_42',
    });
  }, /Unsupported state or unable to authenticate data/);
});

test('Ed25519 signature and constant-time HMAC reject tampered messages', () => {
  const { publicKey, privateKey } = generateEd25519KeyPair();
  const payload = Buffer.from('{"event":"payout.settled","cents":12500}', 'utf8');
  const sig = signEd25519(privateKey, payload);
  assert.equal(verifyEd25519(publicKey, payload, sig), true);
  assert.equal(verifyEd25519(publicKey, Buffer.from('{"event":"payout.settled","cents":99999}'), sig), false);

  const secret = crypto.randomBytes(32);
  const mac = computeHmacHex(secret, 'webhook-body');
  assert.equal(verifyHmacConstantTime(secret, 'webhook-body', mac), true);
  assert.equal(verifyHmacConstantTime(secret, 'webhook-body', mac.slice(0, -2) + '00'), false);
});
```

### 3. Verification Output

```text
$ node --test tests/crypto.test.mjs
✔ scrypt password hashing verifies valid passphrase and rejects wrong input (214.6ms)
✔ HKDF domain separation produces distinct subkeys and AEAD rejects AAD swap or bit-flip (3.1ms)
✔ Ed25519 signature and constant-time HMAC reject tampered messages (1.9ms)
ℹ tests 3
ℹ pass 3
ℹ fail 0
```
