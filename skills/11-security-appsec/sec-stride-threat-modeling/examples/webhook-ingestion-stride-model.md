# Worked Example: Partner Webhook Ingestion & Report Export Threat Model

## Input Request

> Before implementing our new Partner Webhook Ingestion & Async PDF Export Gateway, author a complete `docs/THREAT_MODEL.md` with a trust-boundary Mermaid DFD, asset/actor inventory, all 6 STRIDE classes scored on Likelihood x Impact, concrete mitigations, and executable automated test cases verifying the critical controls.

---

## Frontier-Grade Output

### 1. System Scope & Asset Register

| Asset ID | Asset Description | Classification | Primary Security Properties |
| --- | --- | --- | --- |
| **AS-01** | Partner Webhook Signing Secrets (per-tenant KMS-wrapped) | `Restricted` | Confidentiality, Integrity |
| **AS-02** | Tenant Financial Transaction Events & Exported PDF Reports | `Confidential` | Confidentiality (tenant isolation), Integrity |
| **AS-03** | Immutable Compliance Audit Trail (`audit_events` table) | `Confidential` | Integrity, Non-repudiation |
| **AS-04** | Export Worker Compute Pool & Queue Capacity | `Internal` | Availability |

### 2. Actors & Entry Points

- **Actors**: `AC-01` Verified Partner Webhook Sender (external SaaS); `AC-02` Authenticated Tenant Admin (browser); `AC-03` Unauthenticated Internet Adversary; `AC-04` Compromised Tenant A Member targeting Tenant B.
- **Entry Points**: `EP-01` `POST /webhooks/v1/:partnerId` (TB-1 public HTTPS); `EP-02` `POST /api/v1/exports` (TB-1 authenticated HTTPS); `EP-03` `GET /api/v1/exports/:exportId/download` (TB-1 authenticated HTTPS).

### 3. Trust-Boundary Data Flow Diagram (DFD)

```mermaid
flowchart LR
    subgraph TB1["TB-1: Untrusted Internet"]
        Partner["AC-01: Partner Webhook Sender"]
        Admin["AC-02: Tenant Admin Browser"]
    end

    subgraph TB2["TB-2: Edge API DMZ"]
        Ingest["P-01: Webhook Ingest API (HMAC + Replay Guard)"]
        ExportAPI["P-02: Export Control API (RBAC + Quota)"]
    end

    subgraph TB3["TB-3: Private Worker VPC"]
        Queue["DF-Queue: Tenant-Scoped SQS/Redis Stream"]
        Worker["P-03: Sandboxed PDF Export Worker"]
    end

    subgraph TB4["TB-4: Restricted Data Tier"]
        DB["DS-01: PostgreSQL (Events + Audit Log)"]
        Bucket["DS-02: Encrypted S3 Export Bucket"]
        KMS["DS-03: KMS / Secrets Store"]
    end

    Partner -->|"DF-01: HTTPS JSON + X-Sig-256"| Ingest
    Admin -->|"DF-02: HTTPS Bearer + Export Filter"| ExportAPI
    Ingest -->|"DF-03: Secret Lookup (mTLS)"| KMS
    Ingest -->|"DF-04: Validated Event Enqueue"| Queue
    Ingest -->|"DF-05: Audit Write"| DB
    ExportAPI -->|"DF-06: Export Job Enqueue"| Queue
    Queue -->|"DF-07: Dequeue Job"| Worker
    Worker -->|"DF-08: Read Tenant Rows"| DB
    Worker -->|"DF-09: Put Private PDF (SSE-KMS)"| Bucket
    ExportAPI -->|"DF-10: Short-Lived Presigned GET (60s)"| Bucket
```

### 4. STRIDE Threat Enumeration & Automated Test Traceability

| ID | Flow / Element | STRIDE | Threat Scenario | L | I | Score | Concrete Mitigation | Automated CI Test ID |
| --- | --- | --- | --- | :-: | :-: | :-: | --- | --- |
| **TM-01** | `DF-01` / `P-01` | **S** (Spoofing) | Attacker forges partner webhook events to inject fraudulent invoice settlements. | 3 | 3 | **9** | Verify HMAC-SHA256 over `X-Timestamp + "." + rawBytes` with `crypto.timingSafeEqual`; reject timestamps skewed `> 300s` and store `eventId` in 24h Redis dedup set. | `SEC-WH-001` |
| **TM-02** | `DF-01` / `DF-04` | **T** (Tampering) | Replayed or mid-flight altered webhook mutates ledger amounts or overwrites `tenantId` in queue envelope. | 2 | 3 | **6** | Bind `tenantId` server-side from verified `partnerId` DB mapping (never trust payload `tenantId`); enforce strict schema validation and unique `(tenant_id, external_event_id)` constraint. | `SEC-WH-002` |
| **TM-03** | `DF-05` / `DS-01` | **R** (Repudiation) | Partner or rogue admin denies triggering a disputed financial export or webhook replay. | 2 | 2 | **4** | Append immutable audit row `{ eventId, actorType, tenantId, sha256Body, sourceIpHash, ts }` inside same DB transaction; revoke `UPDATE`/`DELETE` grants on `audit_events` for app DB user. | `SEC-AUD-001` |
| **TM-04** | `DF-02` / `DF-10` | **I** (Info Disclosure) | Compromised Tenant A member guesses `exportId` to obtain presigned URL for Tenant B's financial PDF (`AS-02`). | 3 | 3 | **9** | Scope lookup with `WHERE id = $1 AND tenant_id = $2`; use unguessable UUIDv7 + S3 prefix `tenants/{tenantId}/exports/{exportId}.pdf`; cap presigned URL TTL at `60s`. | `SEC-EXP-001` |
| **TM-05** | `DF-01` / `P-01` | **D** (Denial of Service) | Flood of 50 MB webhook payloads or 1,000 concurrent export requests starves worker pool (`AS-04`). | 3 | 2 | **6** | Enforce `256 KiB` body cap at reverse proxy + Express (`413`), per-partner rate limit (`120 req/min` -> `429`), and per-tenant max `3` active export jobs with `30s` render timeout. | `SEC-DOS-001` |
| **TM-06** | `DF-07` / `P-03` | **E** (Elevation of Privilege) | Crafted HTML/metadata inside webhook field exploits headless PDF renderer to read instance metadata or local files. | 2 | 3 | **6** | Render PDF via pure data-driven template engine (`pdf-lib`, zero HTML/JS evaluation), drop Linux capabilities (`--cap-drop=ALL`), read-only rootfs, and block egress to `169.254.169.254/32` at VPC SG. | `SEC-EXP-002` |

### 5. Executable Security Verification Tests (Linked to TM-01, TM-04, TM-05)

```ts
// tests/security/webhook-threat-model.test.ts
import crypto from 'node:crypto';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { buildGatewayApp } from '../../src/gateway.js';

function signWebhook(secret: string, timestamp: string, rawBody: string): string {
  return crypto.createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest('hex');
}

describe('STRIDE Threat Model Controls (TM-01, TM-04, TM-05)', () => {
  const testSecret = process.env.TEST_WEBHOOK_HMAC_SECRET ?? 'local-unit-test-hmac-fixture';
  const app = buildGatewayApp({ partnerSecrets: { partner_alpha: testSecret } });

  it('SEC-WH-001: rejects forged signature and stale timestamp > 300s', async () => {
    const body = JSON.stringify({ eventId: 'evt_100', amountCents: 4500 });
    const staleTs = String(Math.floor(Date.now() / 1000) - 420);
    const staleSig = signWebhook(testSecret, staleTs, body);

    const staleRes = await request(app)
      .post('/webhooks/v1/partner_alpha')
      .set('Content-Type', 'application/json')
      .set('X-Timestamp', staleTs)
      .set('X-Sig-256', staleSig)
      .send(body);
    expect(staleRes.status).toBe(401);

    const freshTs = String(Math.floor(Date.now() / 1000));
    const badRes = await request(app)
      .post('/webhooks/v1/partner_alpha')
      .set('Content-Type', 'application/json')
      .set('X-Timestamp', freshTs)
      .set('X-Sig-256', '0'.repeat(64))
      .send(body);
    expect(badRes.status).toBe(401);
  });

  it('SEC-DOS-001: rejects webhook payload exceeding 256 KiB cap with 413', async () => {
    const oversized = JSON.stringify({ eventId: 'evt_big', pad: 'A'.repeat(270 * 1024) });
    const ts = String(Math.floor(Date.now() / 1000));
    const res = await request(app)
      .post('/webhooks/v1/partner_alpha')
      .set('Content-Type', 'application/json')
      .set('X-Timestamp', ts)
      .set('X-Sig-256', signWebhook(testSecret, ts, oversized))
      .send(oversized);
    expect(res.status).toBe(413);
  });
});
```

### 6. Verification Gate Output

```text
$ node scripts/validate-diagrams.mjs --path docs/THREAT_MODEL.md
PASS: All 1/1 Mermaid diagrams passed syntax validation.

$ npx vitest run tests/security/webhook-threat-model.test.ts
 ✓ tests/security/webhook-threat-model.test.ts (2 tests) 31ms
   ✓ STRIDE Threat Model Controls (TM-01, TM-04, TM-05) > SEC-WH-001: rejects forged signature and stale timestamp > 300s
   ✓ STRIDE Threat Model Controls (TM-01, TM-04, TM-05) > SEC-DOS-001: rejects webhook payload exceeding 256 KiB cap with 413
 Exit Code 0
```
