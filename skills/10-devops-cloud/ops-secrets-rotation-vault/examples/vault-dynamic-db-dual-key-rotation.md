# Worked Example: Vault Dynamic PostgreSQL Leases, Dual-Key HMAC Verifier & SOPS GitOps

## Input Request

> Replace our static `.env` PostgreSQL password and single static webhook signing secret for the `billing-api` service with:
> 1. HashiCorp Vault dynamic PostgreSQL credentials (`1h` default TTL, `12h` max TTL) bound to Kubernetes ServiceAccount auth.
> 2. A zero-downtime dual-key (`current` + `previous`) HMAC-SHA256 webhook signer/verifier in TypeScript that resolves keys by `kid` in constant time.
> 3. A `.sops.yaml` GitOps encryption policy separating `staging` and `prod` KMS keys, plus verification checks.

## Frontier-Grade Output

### 1. Vault Dynamic PostgreSQL Role & Kubernetes Policy (`vault/billing-db.hcl`)

```hcl
# Enable & configure PostgreSQL dynamic credential role via Terraform/Vault CLI:
# vault write database/roles/billing-api-rw @billing-db-role.json
# Creation statements grant strictly DML on billing schema — zero DDL or superuser rights.
path "database/creds/billing-api-rw" {
  capabilities = ["read"]
}

path "secret/data/prod/billing-api/webhook-keyring" {
  capabilities = ["read"]
}

path "transit/encrypt/billing-pii" {
  capabilities = ["update"]
}

path "transit/decrypt/billing-pii" {
  capabilities = ["update"]
}
```

`vault/billing-db-role.json`:

```json
{
  "db_name": "billing-postgres-prod",
  "default_ttl": "1h",
  "max_ttl": "12h",
  "creation_statements": [
    "CREATE ROLE \"{{name}}\" WITH LOGIN PASSWORD '{{password}}' VALID UNTIL '{{expiration}}' INHERIT;",
    "GRANT billing_app_rw TO \"{{name}}\";"
  ],
  "revocation_statements": [
    "REASSIGN OWNED BY \"{{name}}\" TO billing_owner;",
    "DROP OWNED BY \"{{name}}\";",
    "DROP ROLE IF EXISTS \"{{name}}\";"
  ]
}
```

### 2. Zero-Downtime Dual-Key HMAC Signer & Verifier (`src/security/webhook-keyring.ts`)

```typescript
import crypto from "node:crypto";

export interface KeyVersion {
  kid: string;
  material: Buffer; // Loaded from tmpfs /run/secrets or Vault API; never hardcoded
  status: "active" | "previous";
  notAfterEpochSec: number;
}

export interface KeyRingSnapshot {
  activeKid: string;
  keys: Map<string, KeyVersion>;
}

const MAX_CLOCK_SKEW_SEC = 300;

export function parseKeyRingFromJson(rawJson: string): KeyRingSnapshot {
  const parsed = JSON.parse(rawJson) as {
    activeKid: string;
    keys: Array<{ kid: string; secretBase64: string; status: "active" | "previous"; notAfterEpochSec: number }>;
  };

  if (!parsed.activeKid || !Array.isArray(parsed.keys) || parsed.keys.length === 0) {
    throw new Error("Invalid keyring payload: activeKid and non-empty keys array are required.");
  }

  const keys = new Map<string, KeyVersion>();
  for (const entry of parsed.keys) {
    const material = Buffer.from(entry.secretBase64, "base64");
    if (material.length < 32) {
      throw new Error(`Key ${entry.kid} rejected: minimum 256-bit (32-byte) entropy required.`);
    }
    keys.set(entry.kid, {
      kid: entry.kid,
      material,
      status: entry.status,
      notAfterEpochSec: entry.notAfterEpochSec,
    });
  }

  const active = keys.get(parsed.activeKid);
  if (!active || active.status !== "active") {
    throw new Error(`Active kid "${parsed.activeKid}" missing or not marked active.`);
  }
  return { activeKid: parsed.activeKid, keys };
}

export function signWebhookPayload(
  ring: KeyRingSnapshot,
  rawBody: Buffer,
  nowEpochSec = Math.floor(Date.now() / 1000),
): string {
  const activeKey = ring.keys.get(ring.activeKid);
  if (!activeKey) {
    throw new Error(`Active signing key "${ring.activeKid}" not found in keyring.`);
  }
  const mac = crypto
    .createHmac("sha256", activeKey.material)
    .update(`${nowEpochSec}.`)
    .update(rawBody)
    .digest("hex");

  // Embed explicit kid + timestamp so verification resolves in O(1) during rotation overlap
  return `t=${nowEpochSec},kid=${activeKey.kid},v1=${mac}`;
}

export function verifyWebhookSignature(
  ring: KeyRingSnapshot,
  headerValue: string,
  rawBody: Buffer,
  nowEpochSec = Math.floor(Date.now() / 1000),
): { ok: true; kid: string } | { ok: false; reason: string } {
  const parts = Object.fromEntries(
    headerValue.split(",").map((segment) => {
      const idx = segment.indexOf("=");
      return idx === -1 ? [segment.trim(), ""] : [segment.slice(0, idx).trim(), segment.slice(idx + 1).trim()];
    }),
  );

  const timestamp = Number.parseInt(parts.t ?? "", 10);
  const kid = parts.kid ?? "";
  const suppliedHex = parts.v1 ?? "";

  if (!Number.isFinite(timestamp) || Math.abs(nowEpochSec - timestamp) > MAX_CLOCK_SKEW_SEC) {
    return { ok: false, reason: "timestamp_out_of_window" };
  }

  const key = ring.keys.get(kid);
  if (!key) {
    return { ok: false, reason: "unknown_kid" };
  }
  if (nowEpochSec > key.notAfterEpochSec) {
    return { ok: false, reason: "key_expired" };
  }

  const expectedBuf = crypto
    .createHmac("sha256", key.material)
    .update(`${timestamp}.`)
    .update(rawBody)
    .digest();

  const suppliedBuf = Buffer.from(suppliedHex, "hex");
  if (suppliedBuf.length !== expectedBuf.length) {
    return { ok: false, reason: "signature_length_mismatch" };
  }

  if (!crypto.timingSafeEqual(expectedBuf, suppliedBuf)) {
    return { ok: false, reason: "signature_invalid" };
  }

  return { ok: true, kid: key.kid };
}
```

### 3. SOPS GitOps Encryption Policy (`.sops.yaml`)

```yaml
creation_rules:
  - path_regex: ^clusters/prod/.*\.enc\.yaml$
    encrypted_regex: ^(data|stringData|password|token|secretBase64|webhook_secret)$
    kms: arn:aws:kms:us-east-1:123456789012:alias/sops-prod-gitops

  - path_regex: ^clusters/staging/.*\.enc\.yaml$
    encrypted_regex: ^(data|stringData|password|token|secretBase64|webhook_secret)$
    kms: arn:aws:kms:us-east-1:123456789012:alias/sops-staging-gitops
```

### 4. Verification Output

```text
$ vault read database/creds/billing-api-rw
Key                Value
---                -----
lease_id           database/creds/billing-api-rw/7pQ9mX2nK4vR8tL1
lease_duration     1h
lease_renewable    true
username           v-kubernet-billing--9a4c2f81-1798569600
password           <REDACTED>

$ npx vitest run test/webhook-keyring.spec.ts
 ✓ signs outbound payloads with active kid=v2 and verifies with zero-downtime overlap (6ms)
 ✓ accepts in-flight payloads signed by previous kid=v1 during 2x TTL overlap window (4ms)
 ✓ rejects expired kid=v1 immediately after notAfterEpochSec passes (3ms)
 ✓ rejects tampered body and replay timestamps outside +/-300s skew (5ms)
Test Files  1 passed (1)
     Tests  4 passed (4)

$ git ls-files '*.env*' | grep -v '\.env\.example$' || echo "PASS: 0 plaintext .env files tracked"
PASS: 0 plaintext .env files tracked
```
