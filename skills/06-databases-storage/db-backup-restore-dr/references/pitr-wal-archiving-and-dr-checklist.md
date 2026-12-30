# WAL Archiving, PITR & Automated Disaster Recovery Checklist

Operational reference for RPO/RTO tier calibration, physical vs logical backup tradeoffs, ransomware-resistant WORM repositories, PostgreSQL recovery target parameters, and automated restore drills.

## 1. RPO / RTO Tier Calibration Matrix

| Tier | Workload Profile | Target RPO | Target RTO | `archive_timeout` | Backup Cadence | Offsite & Immutability | Drill Frequency |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Tier 0** | Ledger, payments, core auth | `<= 60 s` | `<= 15 min` | `30 s` | Weekly Full + Daily Diff + Continuous WAL + Warm Standby | Cross-region S3 Object Lock (`30d` Compliance) | Weekly automated |
| **Tier 1** | Multi-tenant SaaS OLTP | `<= 5 min` | `<= 60 min` | `60 s` | Weekly Full + Daily Diff + Continuous WAL | Cross-region S3 Object Lock (`30d` Governance/Compliance) | Bi-weekly / Monthly |
| **Tier 2** | Internal analytics / staging | `<= 24 h` | `<= 4 h` | `300 s` or daily snapshot | Daily Full or Logical Dump (`-Fc`) | Encrypted offsite bucket (`14d`) | Quarterly |

## 2. Physical PITR (`pgBackRest`/`WAL-G`) vs Logical (`pg_dump`/`pg_restore`)

| Dimension | Physical PITR (`pgBackRest` / `WAL-G`) | Logical Custom Format (`pg_dump -Fc` / `-Fd`) |
| --- | --- | --- |
| Point-in-time recovery (to exact second/XID) | **Yes** (WAL replay to any timestamp/LSN/XID) | No (snapshot at dump start only) |
| Parallel restore throughput (500 GB+ DB) | High (`process-max=8`, multi-hundred MB/s) | Moderate (`-Fd -j 8` rebuilds all indexes from scratch) |
| Single-table extraction without full cluster | Requires isolated PITR clone + `pg_dump --table` | **Direct** (`pg_restore -t table_name`) |
| Cross-major-version portability (PG 15 -> 17) | No (binary page layout tied to major version) | **Yes** |
| Detects silent storage/page corruption | **Yes** (with `data_checksums=on` + `pgBackRest` page check) | Partially (reads all heap rows, skips dead pages) |

**Production Standard**: Run **Physical PITR (`pgBackRest` / managed PITR)** as the primary continuous DR backbone, paired with **surgical `pg_dump -Fc`** on an isolated PITR restore whenever recovering a single dropped/corrupted table.

## 3. Ransomware-Resistant Backup Architecture Checklist

1. **Separate Cloud Account Boundary**: Primary DB runs in `prod-app-acct`; offsite repo lives in `backup-vault-acct`. Even a compromised root shell on the DB host cannot modify bucket policies or delete vaulted objects.
2. **WORM Immutability**: Enable S3 Object Lock (minimum `14–30 days`) or GCS Bucket Lock; disable bucket versioning suspension.
3. **Least-Privilege Archiver Role**: Primary DB IAM role allows `s3:PutObject`, `s3:GetObject`, `s3:ListBucket` on `arn:aws:s3:::prod-pg-vault/repo2/*` and explicitly **denies** `s3:DeleteObject`, `s3:DeleteObjectVersion`, and `s3:PutBucketPolicy`. Dedicated retention-expiry job runs from the isolated vault account.
4. **Encryption Separation**: Use repository encryption (`repo2-cipher-type=aes-256-cbc` via `PGBACKREST_REPO2_CIPHER_PASS` injected from Vault/Secrets Manager) + bucket-level SSE-KMS with separate key administration policies.

## 4. PostgreSQL PITR Recovery Targets & Safe Promotion Flags

| `pgBackRest` Restore Flag | PostgreSQL `postgresql.auto.conf` Equivalent | When to Use |
| --- | --- | --- |
| `--type=time --target="2026-10-14 14:21:59+00"` | `recovery_target_time = '2026-10-14 14:21:59+00'` | Accidental `DELETE`/`TRUNCATE` at known wall-clock time |
| `--type=xid --target="48192044"` | `recovery_target_xid = '48192044'` | Exact transaction ID identified via `pg_waldump` |
| `--type=lsn --target="0/5A0012F0"` | `recovery_target_lsn = '0/5A0012F0'` | Surgical recovery before a specific LSN boundary |
| `--target-action=pause` | `recovery_target_action = 'pause'` | **Mandatory default**: halts replay in read-only mode so engineers verify data before calling `pg_promote()` |
| `--delta` | Checksums existing `$PGDATA` files | Accelerates restoring into a pre-existing stale standby directory |

## 5. Archiver Monitoring Alerts (Zero Silent Gaps)

Query `pg_stat_archiver` every `60 seconds`:

```sql
SELECT
  archived_count,
  failed_count,
  EXTRACT(EPOCH FROM (now() - last_archived_time))::int AS seconds_since_last_archive,
  last_failed_wal,
  last_failed_time
FROM pg_stat_archiver;
```

- **Page Severity Warning**: `seconds_since_last_archive > 300` (5 minutes) OR `failed_count` increases by `>= 1` within 5 minutes.
- **Page Severity Critical**: `seconds_since_last_archive > 900` (15 minutes) OR unarchived WAL queue in `pg_wal/archive_status/*.ready` exceeds `50` files (disk exhaustion risk).
- **Restore Drill Verification Gates**:
  1. Restore exits `0` within `<= 0.80 × SLA_RTO`.
  2. `pg_checksums --check -D "$RESTORE_DIR"` exits `0` (`0` corrupt blocks) and `SELECT bt_index_check(oid)` passes on critical indexes.
  3. Freshness query confirms `now() - max(created_at) <= SLA_RPO` against production heartbeat table `dr_heartbeat`.
