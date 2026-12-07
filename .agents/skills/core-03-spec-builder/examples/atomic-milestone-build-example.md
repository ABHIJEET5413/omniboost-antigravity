# Worked Example: Atomic Milestone Implementation (`core-03-spec-builder`)

## Input Context

- **Active Milestone**: M3 from `docs/SPEC.md` — *Webhook HMAC-SHA256 Signer & Constant-Time Verifier*
- **Verified Manifest**: Node.js `22.17.x`, zero external crypto packages needed (`node:crypto` built-in), Vitest `2.1` installed.
- **Cycle Scope**: 2 files (`src/webhooks/signer.mjs`, `tests/webhooks/signer.test.mjs`) — strictly within the 3-file atomic cap.

---

## Frontier-Grade Output

### File 1: `src/webhooks/signer.mjs`
```javascript
import { createHmac, timingSafeEqual } from 'node:crypto';

const SIGNATURE_PREFIX = 'sha256=';
const DEFAULT_TOLERANCE_SECONDS = 300;

/**
 * Generates an HMAC-SHA256 webhook signature over `${timestamp}.${rawBody}`.
 */
export function signWebhookPayload({ secret, timestampSeconds, rawBody }) {
  if (typeof secret !== 'string' || secret.length < 16) {
    throw new TypeError('Webhook signing secret must be a string of at least 16 characters.');
  }
  if (!Number.isInteger(timestampSeconds) || timestampSeconds <= 0) {
    throw new TypeError('timestampSeconds must be a positive integer Unix timestamp.');
  }
  if (typeof rawBody !== 'string') {
    throw new TypeError('rawBody must be a UTF-8 string.');
  }

  const signingInput = `${timestampSeconds}.${rawBody}`;
  const digestHex = createHmac('sha256', secret).update(signingInput, 'utf8').digest('hex');
  return `${SIGNATURE_PREFIX}${digestHex}`;
}

/**
 * Verifies a webhook signature using constant-time comparison and replay window checks.
 */
export function verifyWebhookSignature({
  secret,
  timestampSeconds,
  rawBody,
  signatureHeader,
  nowSeconds = Math.floor(Date.now() / 1000),
  toleranceSeconds = DEFAULT_TOLERANCE_SECONDS,
}) {
  if (typeof signatureHeader !== 'string' || !signatureHeader.startsWith(SIGNATURE_PREFIX)) {
    return { valid: false, reason: 'malformed_header' };
  }
  if (!Number.isInteger(timestampSeconds) || Math.abs(nowSeconds - timestampSeconds) > toleranceSeconds) {
    return { valid: false, reason: 'timestamp_out_of_range' };
  }

  const expected = signWebhookPayload({ secret, timestampSeconds, rawBody });
  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(signatureHeader, 'utf8');

  if (expectedBuf.length !== providedBuf.length) {
    return { valid: false, reason: 'signature_mismatch' };
  }
  if (!timingSafeEqual(expectedBuf, providedBuf)) {
    return { valid: false, reason: 'signature_mismatch' };
  }
  return { valid: true, reason: 'ok' };
}
```

### File 2: `tests/webhooks/signer.test.mjs`
```javascript
import { describe, expect, it } from 'vitest';
import { signWebhookPayload, verifyWebhookSignature } from '../../src/webhooks/signer.mjs';

const TEST_SECRET = 'test-signing-secret-32-chars-min';
const NOW = 1_760_000_000;

describe('webhook HMAC-SHA256 signer', () => {
  it('signs and verifies a valid payload within the replay window', () => {
    const rawBody = JSON.stringify({ event: 'invoice.paid', amountCents: 4900 });
    const sig = signWebhookPayload({ secret: TEST_SECRET, timestampSeconds: NOW, rawBody });
    const result = verifyWebhookSignature({
      secret: TEST_SECRET,
      timestampSeconds: NOW,
      rawBody,
      signatureHeader: sig,
      nowSeconds: NOW + 60,
    });
    expect(result).toEqual({ valid: true, reason: 'ok' });
  });

  it('rejects tampered payloads and stale replay timestamps', () => {
    const rawBody = JSON.stringify({ event: 'invoice.paid', amountCents: 4900 });
    const sig = signWebhookPayload({ secret: TEST_SECRET, timestampSeconds: NOW, rawBody });

    const tampered = verifyWebhookSignature({
      secret: TEST_SECRET,
      timestampSeconds: NOW,
      rawBody: rawBody.replace('4900', '100'),
      signatureHeader: sig,
      nowSeconds: NOW + 10,
    });
    expect(tampered).toEqual({ valid: false, reason: 'signature_mismatch' });

    const replayed = verifyWebhookSignature({
      secret: TEST_SECRET,
      timestampSeconds: NOW - 400,
      rawBody,
      signatureHeader: sig,
      nowSeconds: NOW,
    });
    expect(replayed).toEqual({ valid: false, reason: 'timestamp_out_of_range' });
  });

  it('rejects weak signing secrets at call time', () => {
    expect(() =>
      signWebhookPayload({ secret: 'short', timestampSeconds: NOW, rawBody: '{}' })
    ).toThrow(TypeError);
  });
});
```

### Cycle Verification Output
- `node --check src/webhooks/signer.mjs` -> Exit `0`
- `npx vitest run tests/webhooks/signer.test.mjs` -> `3 passed (3)` (Exit `0`)
- `node scripts/check-stubs.mjs --path src/webhooks` -> `0 violations` (Exit `0`)
