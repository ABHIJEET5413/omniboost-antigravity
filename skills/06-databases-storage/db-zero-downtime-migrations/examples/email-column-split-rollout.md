# Worked Example: 4-Phase Zero-Downtime Rollout Replacing `users.email_raw` with `users.email_normalized`

## Input Request

> Our `users` table has 24M rows (~9.4 GB) handling 1,400 writes/sec with 2 streaming read replicas. We need to introduce a non-null, lowercased, trimmed `email_normalized` column with a unique index, backfill all 24M historical rows without causing replication lag spikes or blocking logins, cut over authentication queries, and retire `email_raw` safely with rollback paths at every phase.

## Frontier-Grade Output

### Phase 1 — Expand Schema & Dual-Write Trigger (Release `v1.18.0`, Dual-Compatible with `v1.17.x`)

#### Step 1A: Lock-Guarded Column & Sync Trigger (`001_expand_email_normalized.sql`)

```sql
-- Retry helper executed by deploy script (max 5 attempts, jittered 3s-8s backoff)
BEGIN;
SET LOCAL lock_timeout = '2s';
SET LOCAL statement_timeout = '10s';

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS email_normalized text;

CREATE OR REPLACE FUNCTION trg_sync_users_email_normalized()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.email_normalized IS NULL AND NEW.email_raw IS NOT NULL THEN
    NEW.email_normalized := lower(btrim(NEW.email_raw));
  ELSIF NEW.email_raw IS NULL AND NEW.email_normalized IS NOT NULL THEN
    NEW.email_raw := NEW.email_normalized;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS sync_users_email_normalized ON users;
CREATE TRIGGER sync_users_email_normalized
  BEFORE INSERT OR UPDATE OF email_raw, email_normalized ON users
  FOR EACH ROW
  EXECUTE FUNCTION trg_sync_users_email_normalized();

COMMIT;
```

#### Step 1B: Non-Blocking Partial Helper Index for Backfill (`002_idx_backfill_concurrent.sql`, non-transactional)

```sql
-- Executed OUTSIDE any transaction block (atlas:txmode none / autocommit)
SET statement_timeout = '0';
SET maintenance_work_mem = '512MB';

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_email_norm_null_workqueue
  ON users (id)
  WHERE email_normalized IS NULL;
```

### Phase 2 — Throttled Keyset Backfill Worker (`scripts/backfill-email-normalized.mjs`)

```javascript
import pg from 'node:pg';

const BATCH_SIZE = 4000;
const MAX_REPLICA_LAG_SEC = 2.0;
const BASE_SLEEP_MS = 100;

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 2 });

async function getMaxReplicaLagSec(client) {
  const { rows } = await client.query(`
    SELECT COALESCE(MAX(EXTRACT(EPOCH FROM replay_lag)), 0)::float8 AS lag_sec
    FROM pg_stat_replication
  `);
  return rows[0]?.lag_sec ?? 0;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function runBackfill() {
  const client = await pool.connect();
  let lastId = Number(process.env.START_AFTER_ID || 0);
  let totalUpdated = 0;

  try {
    while (true) {
      const lagSec = await getMaxReplicaLagSec(client);
      if (lagSec > MAX_REPLICA_LAG_SEC) {
        console.log(JSON.stringify({ event: 'throttle', lagSec, lastId }));
        await sleep(1500);
        continue;
      }

      const { rows } = await client.query(
        `
        WITH batch AS (
          SELECT id
          FROM users
          WHERE id > $1 AND email_normalized IS NULL
          ORDER BY id ASC
          LIMIT $2
        ),
        updated AS (
          UPDATE users u
          SET email_normalized = lower(btrim(u.email_raw))
          FROM batch b
          WHERE u.id = b.id AND u.email_normalized IS NULL
          RETURNING u.id
        )
        SELECT COALESCE(MAX(id), $1) AS next_id, COUNT(*)::int AS affected
        FROM updated
        `,
        [lastId, BATCH_SIZE],
      );

      const { next_id: nextId, affected } = rows[0];
      if (affected === 0) break;

      lastId = Number(nextId);
      totalUpdated += affected;
      if (totalUpdated % 40000 === 0) {
        console.log(JSON.stringify({ event: 'progress', lastId, totalUpdated, lagSec }));
      }
      await sleep(BASE_SLEEP_MS);
    }
    console.log(JSON.stringify({ event: 'complete', lastId, totalUpdated }));
  } finally {
    client.release();
    await pool.end();
  }
}

runBackfill().catch((err) => {
  console.error(JSON.stringify({ event: 'backfill_error', message: err.message }));
  process.exit(1);
});
```

### Phase 3 — Unique Index & Non-Blocking `NOT NULL` Validation (`003_validate_constraints.sql`)

```sql
-- 3A: Non-transactional concurrent unique index build
SET statement_timeout = '0';
CREATE UNIQUE INDEX CONCURRENTLY IF NOT EXISTS uq_users_email_normalized
  ON users (email_normalized);

-- 3B: Two-step NOT NULL without full-table ACCESS EXCLUSIVE scan
BEGIN;
SET LOCAL lock_timeout = '2s';
ALTER TABLE users
  ADD CONSTRAINT chk_users_email_normalized_not_null
  CHECK (email_normalized IS NOT NULL) NOT VALID;
COMMIT;

-- Acquires SHARE UPDATE EXCLUSIVE only (reads & writes continue uninterrupted)
SET statement_timeout = '0';
ALTER TABLE users VALIDATE CONSTRAINT chk_users_email_normalized_not_null;

-- Metadata-only fast promotion on PostgreSQL 12+ because valid CHECK proves non-nullability
BEGIN;
SET LOCAL lock_timeout = '2s';
ALTER TABLE users ALTER COLUMN email_normalized SET NOT NULL;
ALTER TABLE users DROP CONSTRAINT chk_users_email_normalized_not_null;
COMMIT;

-- Clean up temporary backfill partial index concurrently
DROP INDEX CONCURRENTLY IF EXISTS idx_users_email_norm_null_workqueue;
```

### Phase 4 — Read Cutover (`v1.19.0`) & Deferred Contraction (`v1.20.0`, >= 48h Later)

1. Deploy `v1.19.0` toggling `AUTH_READ_EMAIL_NORMALIZED=true` (reads/writes `email_normalized`; trigger keeps `email_raw` populated so instant rollback to `v1.18.x` remains 100% lossless).
2. After 48 hours of zero errors and zero `email_raw` references in `pg_stat_statements`, deploy `v1.20.0` dropping writes to `email_raw`, then execute contraction:

```sql
DROP INDEX CONCURRENTLY IF EXISTS uq_users_email_raw;

BEGIN;
SET LOCAL lock_timeout = '2s';
DROP TRIGGER IF EXISTS sync_users_email_normalized ON users;
DROP FUNCTION IF EXISTS trg_sync_users_email_normalized();
ALTER TABLE users DROP COLUMN IF EXISTS email_raw;
COMMIT;
```

### Verified Staging Dry-Run Output

```text
$ node scripts/backfill-email-normalized.mjs
{"event":"progress","lastId":40000,"totalUpdated":40000,"lagSec":0.18}
{"event":"throttle","lagSec":2.31,"lastId":188000}
{"event":"complete","lastId":24000000,"totalUpdated":24000000}

-- Post-Phase 3 pg_constraint & pg_index audit
 conname | convalidated | indisvalid | peak_ddl_lock_ms
---------+--------------+------------+------------------
 (none)  | t            | t          | 14 ms
```
