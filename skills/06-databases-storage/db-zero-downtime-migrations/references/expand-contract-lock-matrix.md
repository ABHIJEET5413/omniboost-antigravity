# Expand-and-Contract DDL Lock Matrix & Backfill Throttling Playbook

## 1. PostgreSQL DDL Lock Hazard Matrix (PG 12–17)

| DDL Operation | Lock Acquired | Blocks Reads (`SELECT`)? | Blocks Writes (`INSERT/UPDATE/DELETE`)? | Zero-Downtime Safe Pattern |
| --- | --- | --- | --- | --- |
| `ADD COLUMN col text` (nullable) | `ACCESS EXCLUSIVE` (ms) | Brief queue | Brief queue | Safe with `SET LOCAL lock_timeout = '2s'` + retry loop |
| `ADD COLUMN col int NOT NULL DEFAULT 0` (PG 11+, non-volatile) | `ACCESS EXCLUSIVE` (ms) | Brief queue | Brief queue | Metadata-only fast default in PG 11+; safe with `lock_timeout = '2s'` |
| `ADD COLUMN col uuid DEFAULT gen_random_uuid()` (volatile) | `ACCESS EXCLUSIVE` (full rewrite!) | **YES (minutes)** | **YES (minutes)** | Add nullable column -> app/trigger write -> batch backfill -> `CHECK NOT VALID` |
| `ALTER COLUMN col TYPE bigint` (from `int`) | `ACCESS EXCLUSIVE` (full rewrite!) | **YES (minutes)** | **YES (minutes)** | Expand new `bigint` column -> dual-write -> backfill -> swap reads -> contract |
| `ALTER COLUMN col TYPE varchar(255)` (widening `varchar(50)`) | `ACCESS EXCLUSIVE` (ms) | Brief queue | Brief queue | Metadata-only when widening `varchar` or switching `varchar(N)` -> `text` (no rewrite) |
| `CREATE INDEX idx ON t (col)` | `SHARE` (full build) | No | **YES (minutes)** | Use `CREATE INDEX CONCURRENTLY` outside transaction block (`SHARE UPDATE EXCLUSIVE`) |
| `ADD CONSTRAINT fk FOREIGN KEY (...)` | `SHARE ROW EXCLUSIVE` (full scan) | No | **YES (both tables)** | `ADD CONSTRAINT fk ... NOT VALID` (`lock_timeout='2s'`) -> `VALIDATE CONSTRAINT fk` |
| `ADD CONSTRAINT chk CHECK (...)` | `ACCESS EXCLUSIVE` (full scan) | **YES (minutes)** | **YES (minutes)** | `ADD CONSTRAINT chk ... NOT VALID` -> `VALIDATE CONSTRAINT chk` (`SHARE UPDATE EXCLUSIVE`) |
| `ALTER COLUMN col SET NOT NULL` (without prior valid `CHECK`) | `ACCESS EXCLUSIVE` (full scan) | **YES (minutes)** | **YES (minutes)** | First validate `CHECK (col IS NOT NULL) NOT VALID`, then `SET NOT NULL` (metadata-only PG 12+) |
| `DROP COLUMN old_col` | `ACCESS EXCLUSIVE` (ms) | Brief queue | Brief queue | Only after >= 1 full release stopped reading & writing `old_col`; `lock_timeout = '2s'` |

## 2. Lock-Queue Cascade Prevention Diagram

```mermaid
sequenceDiagram
    participant LongQ as "Long Analytics SELECT (10m)"
    participant DDL as "ALTER TABLE (no lock_timeout)"
    participant App as "Incoming OLTP SELECT/INSERT"
    LongQ->>DDL: "Holds ACCESS SHARE on users"
    DDL-->>LongQ: "Queues waiting for ACCESS EXCLUSIVE"
    App-->>DDL: "Blocked behind DDL in FIFO lock queue (outage)"
```

Enforcing `SET LOCAL lock_timeout = '2s'` aborts `ALTER TABLE` after 2 seconds so queued `App` traffic resumes immediately, then retries on the next backoff slot once `LongQ` clears.

## 3. Runner Directives for Non-Transactional Concurrent Builds

| Migration Tool | Disable Implicit Transaction Block |
| --- | --- |
| **PostgreSQL `psql`** | Run statement outside `BEGIN ... COMMIT` (`--single-transaction` must be OFF) |
| **Prisma Migrate** | Place `CREATE INDEX CONCURRENTLY` in its own migration or split via custom runner; note Prisma wraps migrations unless `--no-tx` / manual deploy script |
| **Flyway** | Set `executeInTransaction=false` in `<migration>.sql.conf` |
| **Atlas** | Add `-- atlas:txmode none` directive at top of migration SQL file |
| **Alembic (Python)** | Use `with op.get_context().autocommit_block(): op.execute(...)` |
| **Rails ActiveRecord** | Declare `disable_ddl_transaction!` at top of migration class |
| **golang-migrate** | Top-level statements run outside explicit `BEGIN` unless file includes `BEGIN;` |

## 4. Pre- and Post-Migration Verification Queries

### Detect Invalid Concurrent Indexes Left by Interrupted Builds

```sql
SELECT
  c.oid::regclass AS index_name,
  i.indrelid::regclass AS table_name,
  i.indisvalid,
  i.indisready
FROM pg_index i
JOIN pg_class c ON c.oid = i.indexrelid
WHERE NOT i.indisvalid OR NOT i.indisready;
```

### Monitor Live Streaming Replication Lag During Backfills

```sql
SELECT
  application_name,
  client_addr,
  state,
  EXTRACT(EPOCH FROM COALESCE(replay_lag, interval '0 seconds'))::numeric(10, 3) AS replay_lag_sec,
  pg_wal_lsn_diff(pg_current_wal_lsn(), replay_lsn) AS replay_lag_bytes
FROM pg_stat_replication;
```

### Verify Zero Remaining Unbackfilled Rows Before Constraint Validation

```sql
-- Check progress without locking; use a partial index on (id) WHERE new_col IS NULL if table > 50M rows
SELECT count(*) AS remaining_nulls
FROM users
WHERE email_normalized IS NULL;
```

## 5. Expand-and-Contract Release Gate Checklist

- [ ] Phase 1 Expand DDL tested on production-sized staging restore; peak lock hold time `< 50 ms`.
- [ ] Application `vN` (old) and `vN+1` (dual-write) both pass integration suite against Phase 1 schema.
- [ ] Backfill script uses deterministic keyset pagination (`id > $cursor`), idempotent `WHERE new_col IS NULL`, batch size `<= 5,000`, and pauses automatically when `replay_lag_sec > 2.0`.
- [ ] All constraints attached with `NOT VALID`, validated separately with `VALIDATE CONSTRAINT`, and verified `convalidated = true` in `pg_constraint`.
- [ ] Rollback procedure documented per phase (feature flag read fallback before Phase 4 contraction).
