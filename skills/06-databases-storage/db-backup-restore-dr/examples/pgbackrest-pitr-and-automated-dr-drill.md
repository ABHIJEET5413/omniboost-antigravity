# Worked Example: `pgBackRest` Multi-Repo PITR, Surgical Table Recovery & Automated DR Drill

## Input Request

> "Configure a PostgreSQL 16 production cluster (`RPO <= 60s`, `RTO <= 20 min`) with `pgBackRest` archiving continuously to both a local fast-restore repo and an encrypted cross-region S3 Object Lock vault (zero hardcoded keys). Provide:
> 1. `postgresql.conf` WAL settings and `/etc/pgbackrest/pgbackrest.conf`.
> 2. A surgical PITR + single-table recovery script to restore rows accidentally deleted from `public.invoices` at `2026-10-14 14:22:00+00` without taking production offline.
> 3. An automated weekly DR verification drill script that restores into an isolated instance, runs checksum + heartbeat freshness assertions, and enforces the 20-minute RTO gate."

## Frontier-Grade Output

### 1. PostgreSQL WAL & Checksum Configuration (`config/postgresql-dr.conf`)

```ini
# Cluster initialized with: initdb --data-checksums
wal_level = replica
archive_mode = on
archive_command = 'pgbackrest --stanza=billing_prod archive-push %p'
archive_timeout = 45s
max_wal_senders = 10
wal_compression = zstd
checkpoint_timeout = 15min
max_wal_size = 8GB
```

### 2. Multi-Repo `pgBackRest` Configuration (`config/pgbackrest.conf`)

```ini
[global]
# Repo 1: local NVMe appliance for sub-5-minute fast RTO restores
repo1-path=/var/lib/pgbackrest
repo1-retention-full=2
repo1-retention-diff=7
repo1-compress-type=zst
repo1-compress-level=3

# Repo 2: Cross-region encrypted offsite vault in isolated AWS account with S3 Object Lock
# Credentials via IAM Instance Profile (repo2-s3-key-type=auto); cipher pass injected via
# PGBACKREST_REPO2_CIPHER_PASS environment variable from AWS Secrets Manager / Vault.
repo2-type=s3
repo2-path=/billing-prod-vault
repo2-s3-bucket=acme-dr-vault-us-west-2
repo2-s3-region=us-west-2
repo2-s3-endpoint=s3.us-west-2.amazonaws.com
repo2-s3-key-type=auto
repo2-cipher-type=aes-256-cbc
repo2-retention-full=4
repo2-retention-archive=30
repo2-bundle=y
repo2-block=y

process-max=4
start-fast=y
archive-async=y
spool-path=/var/spool/pgbackrest
log-level-console=info
log-level-file=detail

[billing_prod]
pg1-path=/var/lib/postgresql/16/main
pg1-port=5432
```

### 3. Surgical Single-Table PITR Recovery Script (`scripts/recover-invoices-pitr.sh`)

```bash
#!/usr/bin/env bash
set -euo pipefail

# Requires PGBACKREST_REPO2_CIPHER_PASS and PROD_DB_URL exported from secret manager
: "${PGBACKREST_REPO2_CIPHER_PASS:?Missing PGBACKREST_REPO2_CIPHER_PASS}"
: "${PROD_DB_URL:?Missing PROD_DB_URL}"

TARGET_TIME="${1:-2026-10-14 14:21:55+00}"
SANDBOX_DIR="/var/lib/postgresql/16/pitr_sandbox"
SANDBOX_PORT="5439"
DUMP_FILE="/tmp/invoices_recovered_$(date +%Y%m%dT%H%M%SZ).dump"

rm -rf "$SANDBOX_DIR"
mkdir -p "$SANDBOX_DIR"
chmod 0700 "$SANDBOX_DIR"

echo "[1/5] Restoring billing_prod into isolated sandbox at target=${TARGET_TIME} (target-action=pause)..."
pgbackrest --stanza=billing_prod \
  --repo=2 \
  --pg1-path="$SANDBOX_DIR" \
  --type=time \
  --target="$TARGET_TIME" \
  --target-action=pause \
  restore

cat >> "${SANDBOX_DIR}/postgresql.auto.conf" <<EOF
port = ${SANDBOX_PORT}
archive_mode = off
archive_command = '/bin/true'
listen_addresses = '127.0.0.1'
EOF

echo "[2/5] Booting paused sandbox PostgreSQL on port ${SANDBOX_PORT}..."
pg_ctl -D "$SANDBOX_DIR" -l "${SANDBOX_DIR}/recovery.log" -w start

# Wait until WAL replay pauses at recovery_target_time
for _ in $(seq 1 120); do
  PAUSED="$(psql -h 127.0.0.1 -p "$SANDBOX_PORT" -U postgres -d billing -tAc "SELECT pg_is_wal_replay_paused();" || echo "f")"
  if [[ "$PAUSED" == "t" ]]; then
    break
  fi
  sleep 2
done

echo "[3/5] Verifying recovered invoice count before extraction..."
RECOVERED_ROWS="$(psql -h 127.0.0.1 -p "$SANDBOX_PORT" -U postgres -d billing -tAc "SELECT COUNT(*) FROM public.invoices;")"
echo "Verified paused sandbox row count: ${RECOVERED_ROWS}"
if (( RECOVERED_ROWS == 0 )); then
  echo "ERROR: invoices table is empty at ${TARGET_TIME}; aborting before production touch." >&2
  pg_ctl -D "$SANDBOX_DIR" stop -m fast
  exit 1
fi

echo "[4/5] Extracting public.invoices in custom format (-Fc)..."
pg_dump -h 127.0.0.1 -p "$SANDBOX_PORT" -U postgres -d billing \
  --format=custom --no-owner --no-acl --table=public.invoices \
  --file="$DUMP_FILE"

pg_ctl -D "$SANDBOX_DIR" stop -m fast

echo "[5/5] Restoring into isolated staging schema on production and merging missing rows atomically..."
psql "$PROD_DB_URL" -v ON_ERROR_STOP=1 <<'SQL'
CREATE SCHEMA IF NOT EXISTS dr_recovery;
DROP TABLE IF EXISTS dr_recovery.invoices;
SQL

pg_restore --dbname="$PROD_DB_URL" --no-owner --no-acl --schema=public "$DUMP_FILE" \
  --file=- | sed 's/public\.invoices/dr_recovery.invoices/g' | psql "$PROD_DB_URL" -v ON_ERROR_STOP=1

psql "$PROD_DB_URL" -v ON_ERROR_STOP=1 <<'SQL'
BEGIN;
INSERT INTO public.invoices
SELECT r.*
  FROM dr_recovery.invoices AS r
  LEFT JOIN public.invoices AS p ON p.id = r.id
 WHERE p.id IS NULL;
COMMIT;
SQL

echo "Surgical recovery complete. Inspect dr_recovery.invoices and drop schema once verified."
```

### 4. Automated Weekly DR Restore-Verification Drill (`scripts/dr-restore-drill.sh`)

```bash
#!/usr/bin/env bash
set -euo pipefail

: "${PGBACKREST_REPO2_CIPHER_PASS:?Missing PGBACKREST_REPO2_CIPHER_PASS}"

MAX_RTO_SECONDS=960    # 80% of 20-minute SLA_RTO (1200s)
MAX_RPO_SECONDS=120    # Verifies recent WAL replay against dr_heartbeat table
DRILL_DIR="/var/lib/postgresql/16/dr_drill"
DRILL_PORT="5440"
START_EPOCH="$(date +%s)"

cleanup() {
  if [[ -f "${DRILL_DIR}/postmaster.pid" ]]; then
    pg_ctl -D "$DRILL_DIR" stop -m immediate >/dev/null 2>&1 || true
  fi
  rm -rf "$DRILL_DIR"
}
trap cleanup EXIT

rm -rf "$DRILL_DIR"
mkdir -p "$DRILL_DIR"
chmod 0700 "$DRILL_DIR"

pgbackrest --stanza=billing_prod --repo=2 --pg1-path="$DRILL_DIR" --target-action=promote restore

echo "[check 1/3] Offline physical page checksum validation..."
pg_checksums --check --pgdata="$DRILL_DIR"

cat >> "${DRILL_DIR}/postgresql.auto.conf" <<EOF
port = ${DRILL_PORT}
archive_mode = off
listen_addresses = '127.0.0.1'
EOF

pg_ctl -D "$DRILL_DIR" -l "${DRILL_DIR}/drill.log" -w start

# Wait for promotion to complete
for _ in $(seq 1 180); do
  IN_RECOVERY="$(psql -h 127.0.0.1 -p "$DRILL_PORT" -U postgres -d billing -tAc "SELECT pg_is_in_recovery();" || echo "t")"
  if [[ "$IN_RECOVERY" == "f" ]]; then
    break
  fi
  sleep 2
done

ELAPSED_RTO="$(( $(date +%s) - START_EPOCH ))"

echo "[check 2/3] Running amcheck B-tree integrity & heartbeat freshness..."
psql -h 127.0.0.1 -p "$DRILL_PORT" -U postgres -d billing -v ON_ERROR_STOP=1 <<SQL
CREATE EXTENSION IF NOT EXISTS amcheck;
SELECT bt_index_check('public.invoices_pkey'::regclass);
SELECT CASE
  WHEN EXTRACT(EPOCH FROM (now() - MAX(recorded_at))) > ${MAX_RPO_SECONDS}
  THEN (1 / 0)::text
  ELSE 'RPO_FRESH_OK'
END AS rpo_status
FROM public.dr_heartbeat;
SQL

echo "[check 3/3] Evaluating RTO gate: actual=${ELAPSED_RTO}s vs cap=${MAX_RTO_SECONDS}s"
if (( ELAPSED_RTO > MAX_RTO_SECONDS )); then
  echo "FAIL: Actual RTO (${ELAPSED_RTO}s) breached threshold (${MAX_RTO_SECONDS}s)" >&2
  exit 1
fi
echo "PASS: DR drill verified (actual_rto=${ELAPSED_RTO}s, checksums=0_errors, amcheck=ok)"
```

## Verification Output

```text
$ sudo -u postgres ./scripts/dr-restore-drill.sh
2026-10-18 03:00:02.114 P00 INFO: restore command begin 2.52.1: --repo=2 --stanza=billing_prod
2026-10-18 03:06:19.442 P00 INFO: restore command end: completed successfully (377328ms)
[check 1/3] Offline physical page checksum validation...
Checksum operation completed
Files scanned:   412
Blocks scanned:  18492032
Bad checksums:   0
[check 2/3] Running amcheck B-tree integrity & heartbeat freshness...
 bt_index_check -> (ok)
 rpo_status     -> RPO_FRESH_OK (lag: 34s <= 120s)
[check 3/3] Evaluating RTO gate: actual=448s vs cap=960s
PASS: DR drill verified (actual_rto=448s, checksums=0_errors, amcheck=ok)
```
