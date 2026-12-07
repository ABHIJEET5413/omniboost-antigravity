# Worked Example: Partition-Safe Revenue ETL & STRIDE Threat Model (`domain-data-security`)

## Input Request

> "Build an idempotent daily revenue ETL loader in Node.js + PostgreSQL for `mart_daily_revenue` that validates schema evolution, rejects null/duplicate keys, uses strictly parameterized SQL, and includes a STRIDE threat model + least-privilege IAM policy for exporting partner CSV reports to S3."

---

## Frontier-Grade Output

### 1. Idempotent Partition-Safe ETL Loader (`src/etl/loadDailyRevenue.mjs`)
```javascript
const EXPECTED_COLUMNS = Object.freeze([
  'order_id',
  'tenant_id',
  'currency_code',
  'gross_cents',
  'net_cents',
  'updated_at',
]);

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validates incoming batch schema and data quality BEFORE touching warehouse state.
 */
export function validateAndDedupeBatch(rows) {
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error('DQ_EMPTY_BATCH: Refusing to overwrite partition with an empty dataset.');
  }

  const firstKeys = Object.keys(rows[0]);
  const missingCols = EXPECTED_COLUMNS.filter((col) => !firstKeys.includes(col));
  if (missingCols.length > 0) {
    throw new Error(`DQ_SCHEMA_DRIFT: Missing required columns: ${missingCols.join(', ')}`);
  }

  const deduped = new Map();
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    if (!row.order_id || !row.tenant_id || !row.currency_code || !row.updated_at) {
      throw new Error(`DQ_NULL_KEY: Row ${i} has null or empty required key field.`);
    }
    if (!Number.isInteger(row.gross_cents) || !Number.isInteger(row.net_cents) || row.net_cents < 0 || row.net_cents > row.gross_cents) {
      throw new Error(`DQ_INVALID_AMOUNT: Row ${i} (${row.order_id}) failed amount invariant.`);
    }

    const existing = deduped.get(row.order_id);
    if (!existing || Date.parse(row.updated_at) >= Date.parse(existing.updated_at)) {
      deduped.set(row.order_id, row);
    }
  }

  return [...deduped.values()];
}

/**
 * Atomically replaces a single UTC date partition inside one SQL transaction.
 * Re-running 1x or 10x yields identical row counts and revenue sums.
 */
export async function loadRevenuePartition(db, { partitionDate, rawRows }) {
  if (!ISO_DATE_RE.test(partitionDate)) {
    throw new TypeError('partitionDate must be an ISO UTC date (YYYY-MM-DD).');
  }

  const cleanRows = validateAndDedupeBatch(rawRows);

  return db.transaction(async (tx) => {
    await tx.query('DELETE FROM mart_daily_revenue WHERE partition_date = $1::date', [partitionDate]);

    const orderIds = cleanRows.map((r) => r.order_id);
    const tenantIds = cleanRows.map((r) => r.tenant_id);
    const currencies = cleanRows.map((r) => r.currency_code);
    const grossList = cleanRows.map((r) => r.gross_cents);
    const netList = cleanRows.map((r) => r.net_cents);
    const updatedList = cleanRows.map((r) => r.updated_at);

    const inserted = await tx.query(
      `INSERT INTO mart_daily_revenue
         (partition_date, order_id, tenant_id, currency_code, gross_cents, net_cents, updated_at)
       SELECT
         $1::date, u.order_id, u.tenant_id, u.currency_code, u.gross_cents, u.net_cents, u.updated_at
       FROM UNNEST(
         $2::uuid[], $3::uuid[], $4::varchar[], $5::bigint[], $6::bigint[], $7::timestamptz[]
       ) AS u(order_id, tenant_id, currency_code, gross_cents, net_cents, updated_at)
       RETURNING order_id`,
      [partitionDate, orderIds, tenantIds, currencies, grossList, netList, updatedList],
    );

    if (inserted.rows.length !== cleanRows.length) {
      throw new Error(`DQ_ROW_MISMATCH: Expected ${cleanRows.length} inserted rows, got ${inserted.rows.length}`);
    }

    return {
      partitionDate,
      rawCount: rawRows.length,
      loadedCount: inserted.rows.length,
      dedupedCount: rawRows.length - cleanRows.length,
    };
  });
}
```

### 2. Lightweight STRIDE Threat Model (Partner S3 CSV Export Surface)

| Threat | Concrete Scenario | Mandatory Control | Verification |
| --- | --- | --- | --- |
| **Spoofing** | External actor requests another partner's signed CSV URL | Authenticate caller via JWT + bind export job strictly to `req.user.tenantId` | Cross-tenant download returns `403` |
| **Tampering** | Formula injection (`=CMD|...`) inside CSV cell executes in Excel | Prefix cells starting with `=`, `+`, `-`, `@` with a single quote `'` during CSV serialization | Unit test verifies formula-prefix escaping |
| **Repudiation** | Dispute over who exported revenue data and when | Write immutable `export_audit_logs` record (`actor_id`, `tenant_id`, `partition_date`, `sha256`) | Integration test asserts audit entry exists |
| **Info Disclosure** | Overly broad S3 URL or public bucket exposes all tenants | Private bucket (`BlockPublicAcls: true`), tenant-prefixed key `exports/<tenantId>/...`, 15-min presigned URL | Bucket ACL audit + expired URL returns `403` |
| **Denial of Service** | Caller requests 10-year unbounded date range export | Cap export range to `<= 90 days` per request + per-tenant rate limit (5 exports/hour) | 91-day request returns `400` |
| **Elevation of Privilege** | ETL worker IAM role has `s3:*` on `*` | Scoped least-privilege IAM policy restricted exclusively to `s3:PutObject` on `exports/*` | Policy simulator denies `s3:DeleteBucket` and other buckets |

### 3. Least-Privilege IAM Policy Snippet (JSON)
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "WriteTenantRevenueExportsOnly",
      "Effect": "Allow",
      "Action": ["s3:PutObject"],
      "Resource": "arn:aws:s3:::prod-revenue-exports/exports/*"
    }
  ]
}
```
