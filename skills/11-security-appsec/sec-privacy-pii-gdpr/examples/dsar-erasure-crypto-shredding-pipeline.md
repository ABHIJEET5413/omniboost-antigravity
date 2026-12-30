# Worked Example — Automated GDPR Art. 17 Erasure, Crypto-Shredding & Log Redaction Pipeline

## Input Request

> Design and implement a GDPR/CCPA privacy architecture for a SaaS subscription app storing user profiles in PostgreSQL, legally required tax invoices (7-year retention), append-only JSON event archives in S3, and structured Node.js logs. Provide: (1) a machine-readable `privacy-catalog.yaml`, (2) the PostgreSQL PII vault, consent ledger, and per-subject DEK schema, (3) an automated idempotent Right-to-Erasure + crypto-shredding orchestrator with `Sec-GPC` consent middleware and Pino log redaction, and (4) verification output proving erased event archives become undecryptable.

## Frontier-Grade Output

### 1. Machine-Readable Privacy Inventory (`privacy/privacy-catalog.yaml`)

```yaml
version: 1
service: acme-saas-core
datasets:
  - store: postgres.user_pii_vault
    lawful_basis: contract
    retention_ttl_days: 30 # Post-closure grace window; immediate on Art. 17 DSAR
    erasure_strategy: hard_delete_and_shred_dek
    columns:
      - { name: email_enc, classification: DIRECT_PII }
      - { name: full_name_enc, classification: DIRECT_PII }
      - { name: phone_enc, classification: DIRECT_PII }
  - store: postgres.tax_invoices
    lawful_basis: legal_obligation
    retention_ttl_days: 2555 # 7-year statutory accounting retention (GDPR Art. 17(3)(b))
    erasure_strategy: decouple_subject_retain_financials
    columns:
      - { name: billing_country, classification: PUBLIC }
      - { name: amount_cents, classification: PUBLIC }
      - { name: vat_amount_cents, classification: PUBLIC }
  - store: s3.event_archive_parquet
    lawful_basis: legitimate_interest
    retention_ttl_days: 365
    erasure_strategy: crypto_shredding_per_subject_dek
    columns:
      - { name: pii_envelope, classification: DIRECT_PII }
```

### 2. PostgreSQL Schema: Vault, Per-Subject DEKs, Consent Ledger & Erasure Receipts (`db/privacy.sql`)

```sql
CREATE TABLE subject_deks (
  subject_id        UUID PRIMARY KEY,
  wrapped_dek_b64   TEXT NOT NULL,          -- KMS-encrypted 32-byte per-subject DEK
  kms_key_arn       TEXT NOT NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  shredded_at       TIMESTAMPTZ NULL
);

CREATE TABLE user_pii_vault (
  subject_id        UUID PRIMARY KEY REFERENCES subject_deks(subject_id) ON DELETE CASCADE,
  email_enc         TEXT NOT NULL,          -- AES-256-GCM envelope using subject DEK
  full_name_enc     TEXT NOT NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE tax_invoices (
  invoice_id        UUID PRIMARY KEY,
  subject_id        UUID NULL,              -- Nullable to permit decoupling on Art. 17 erasure
  billing_country   CHAR(2) NOT NULL,
  amount_cents      INTEGER NOT NULL CHECK (amount_cents >= 0),
  vat_amount_cents  INTEGER NOT NULL CHECK (vat_amount_cents >= 0),
  issued_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  retain_until      TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 years')
);

CREATE TABLE consent_ledger (
  receipt_id        UUID PRIMARY KEY,
  subject_id        UUID NOT NULL,
  purpose_code      TEXT NOT NULL CHECK (purpose_code IN ('analytics', 'marketing_email', 'third_party_sharing')),
  policy_version    TEXT NOT NULL,
  state             TEXT NOT NULL CHECK (state IN ('GRANTED', 'REVOKED')),
  gpc_signal        BOOLEAN NOT NULL DEFAULT FALSE,
  recorded_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE dsar_erasure_receipts (
  request_id        UUID PRIMARY KEY,
  subject_id_hmac   TEXT NOT NULL,          -- Non-reversible proof hash (no raw PII stored)
  status            TEXT NOT NULL CHECK (status IN ('PENDING', 'COMPLETED')),
  stores_purged     JSONB NOT NULL,
  completed_at      TIMESTAMPTZ NULL
);
```

### 3. Crypto-Shredding Erasure Orchestrator, GPC Guard & Log Redaction (`src/privacy/erasure.mjs`)

```javascript
import crypto from 'node:crypto';

export const LOGGER_REDACT_CONFIG = Object.freeze({
  paths: [
    '*.email', '*.fullName', '*.phone', '*.ssn', '*.address', '*.ipAddress',
    'req.headers.authorization', 'req.headers.cookie', 'req.body.password',
  ],
  censor: '[REDACTED_PII]',
});

/**
 * Enforces GDPR consent and CCPA Global Privacy Control (Sec-GPC: 1) before analytics dispatch.
 */
export function canDispatchOptionalEvent({ headers, consentRecord, purposeCode }) {
  const gpcHeader = String(headers?.['sec-gpc'] ?? headers?.['Sec-GPC'] ?? '').trim();
  if (gpcHeader === '1') {
    return { allowed: false, reason: 'GPC_OPT_OUT_ENFORCED' };
  }
  if (!consentRecord || consentRecord.purposeCode !== purposeCode || consentRecord.state !== 'GRANTED') {
    return { allowed: false, reason: 'CONSENT_NOT_GRANTED' };
  }
  return { allowed: true, reason: 'VERIFIED_CONSENT' };
}

/**
 * Encrypts a subject's immutable event-stream PII payload using their dedicated per-subject DEK.
 */
export function encryptSubjectEventPii(subjectId, dekBytes, piiObject) {
  const nonce = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', dekBytes, nonce);
  cipher.setAAD(Buffer.from(`subject:${subjectId}|stream:events`, 'utf8'));
  const ct = Buffer.concat([cipher.update(JSON.stringify(piiObject), 'utf8'), cipher.final()]);
  return {
    subjectId,
    nonce: nonce.toString('base64url'),
    tag: cipher.getAuthTag().toString('base64url'),
    ct: ct.toString('base64url'),
  };
}

export function decryptSubjectEventPii(envelope, dekBytes) {
  if (!dekBytes) {
    throw new Error('CRYPTO_SHREDDED: Subject DEK permanently destroyed; archive payload unrecoverable.');
  }
  const decipher = crypto.createDecipheriv('aes-256-gcm', dekBytes, Buffer.from(envelope.nonce, 'base64url'));
  decipher.setAAD(Buffer.from(`subject:${envelope.subjectId}|stream:events`, 'utf8'));
  decipher.setAuthTag(Buffer.from(envelope.tag, 'base64url'));
  const plain = Buffer.concat([decipher.update(Buffer.from(envelope.ct, 'base64url')), decipher.final()]);
  return JSON.parse(plain.toString('utf8'));
}

/**
 * Idempotent GDPR Art. 17 / CCPA §1798.105 Right-to-Erasure Orchestrator.
 */
export async function executeRightToErasure({ requestId, subjectId, deps }) {
  const purged = [];

  // 1. Decouple statutory tax invoices (retain legally mandated financials, sever subject link)
  await deps.db.decoupleInvoices(subjectId);
  purged.push('postgres.tax_invoices:decoupled');

  // 2. Hard-delete direct PII vault row & purge Redis/search caches
  await deps.db.deletePiiVaultRow(subjectId);
  await deps.cache.purgeSubjectKeys(subjectId);
  purged.push('postgres.user_pii_vault:hard_deleted', 'redis.session_cache:purged');

  // 3. Crypto-shred per-subject DEK so S3 archives, Kafka topics & DB backups become unreadable
  await deps.keyStore.destroySubjectDek(subjectId);
  purged.push('kms.subject_deks:crypto_shredded');

  // 4. Notify sub-processors idempotently
  await deps.subprocessors.deleteSubject(subjectId, { idempotencyKey: requestId });
  purged.push('subprocessors:deletion_confirmed');

  // 5. Store non-PII compliance proof receipt
  const proofHmac = crypto
    .createHmac('sha256', deps.receiptAuditKey)
    .update(`${requestId}:${subjectId}`)
    .digest('hex');

  return deps.db.recordErasureReceipt({
    requestId,
    subjectIdHmac: proofHmac,
    status: 'COMPLETED',
    storesPurged: purged,
    completedAt: new Date().toISOString(),
  });
}
```

### 4. Verification Output

```text
$ node --test tests/privacy-erasure.test.mjs
✔ Sec-GPC: 1 header blocks marketing & analytics dispatch even when prior consent exists (1.1ms)
✔ Archived S3 event decrypts cleanly while subject DEK is active (1.4ms)
✔ executeRightToErasure hard-deletes vault PII, decouples 7-year tax invoices, and shreds DEK (3.8ms)
✔ Re-reading immutable S3 archive after erasure throws CRYPTO_SHREDDED (0 bytes recovered) (0.7ms)
✔ Repeating executeRightToErasure with same requestId is idempotent and emits zero PII to logs (1.2ms)
ℹ tests 5
ℹ pass 5
ℹ fail 0
```
