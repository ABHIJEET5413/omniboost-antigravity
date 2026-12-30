---
name: db-backup-restore-dr
category: 06-databases-storage
tags: [pitr, pgbackrest, wal-archiving, disaster-recovery, backups]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Engineers verifiable database backup, WAL-based point-in-time recovery (PITR), and
  automated disaster recovery drills with numeric RPO/RTO budgets, encrypted offsite
  immutable storage, and surgical table-level logical restoration.
  Use when configuring PostgreSQL WAL archiving via pgBackRest or WAL-G, defining RPO
  and RTO targets, hardening encrypted cross-region immutable backup buckets (WORM),
  building automated staging restore-verification drills, or executing surgical
  pg_dump/pg_restore table recovery after accidental data loss.
  Do not use when authoring zero-downtime DDL schema migrations
  (use db-zero-downtime-migrations), configuring ACID isolation levels or row locks
  (use db-transactions-locking), building TimescaleDB or ClickHouse retention policies
  (use db-timeseries-event-sourcing), designing B-tree indexes
  (use db-postgres-schema-indexing), optimizing slow EXPLAIN plans
  (use db-query-plan-optimization), or writing general SRE paging runbooks
  (use ops-incident-response-runbooks).
---

# Database Backup, PITR & Disaster Recovery Drills

Treat untested backups as non-existent: combine continuous WAL archiving, encrypted immutable offsite repositories, automated staging restore verification, and measured RPO/RTO drills so data-loss incidents recover cleanly under pressure.

## Pre-Flight Inspection Gate

Before modifying archive commands, retention schedules, or recovery runbooks:

1. **Lock Quantitative RPO & RTO SLAs**: Document explicit numeric targets per database tier (e.g., `RPO <= 60 seconds`, `RTO <= 30 minutes` for transactional primaries) before choosing `archive_timeout`, backup frequency, and parallel thread counts.
2. **Audit Existing WAL & Storage Topology**: Inspect `archive_mode`, `archive_command`, `archive_timeout`, `wal_level`, `data_checksums` (`SHOW data_checksums`), total database size, and daily WAL generation rate (GB/hour).
3. **Inspect Credential & Blast-Radius Isolation**: Confirm backup object storage lives in a **separate cloud account/project** with Object Lock (WORM) enabled and that the primary database IAM role has `PutObject` + `GetObject` only—never `DeleteObject` or `BypassGovernanceRetention`.
4. **Verify Ephemeral Restore Sandbox**: Confirm an isolated staging host or container with matching major PostgreSQL version (`pg_controldata` version parity) exists for automated restore drills.

## Deterministic Execution Protocol

Follow this six-stage resilience lifecycle (consult [references/pitr-wal-archiving-and-dr-checklist.md](references/pitr-wal-archiving-and-dr-checklist.md)):

1. **Configure Continuous Physical Base Backups + WAL Archiving**:
   - Use `pgBackRest` or `WAL-G` (or managed cloud PITR) with `wal_level = replica`, `archive_mode = on`, and `archive_timeout = 60` (matching RPO ceiling so low-traffic clusters still flush WAL segments every 60s).
   - Schedule weekly Full + daily Differential (or Hourly Incremental) backups with parallel async archiving (`archive-async=y`, `process-max=4`) and verify every completed stanza via `pgbackrest check`.
2. **Harden Encryption, Offsite Replication & Ransomware Immutability**:
   - Encrypt backup repositories at rest using AES-256 (`repo2-cipher-type=aes-256-cbc` sourced exclusively from secret manager / env var, plus KMS bucket encryption) and TLS in transit.
   - Replicate backups to a secondary geographic region in a dedicated security-isolated account with S3 Object Lock / GCS Bucket Lock (`COMPLIANCE` or `GOVERNANCE` mode) matching the minimum retention window (`>= 30 days`).
3. **Never Promote Blindly During PITR — Pause & Verify First**:
   - Execute point-in-time restores with `--target-action=pause` (PostgreSQL `recovery_target_action = 'pause'`) and an explicit target (`--type=time`, `--type=xid`, or `--type=lsn`), restoring into a **separate recovery instance** rather than overwriting the running primary.
   - Connect read-only to the paused cluster, verify the exact pre-incident rows/totals, and only call `SELECT pg_wal_replay_resume()` / `pg_promote()` once data integrity is confirmed.
4. **Use Surgical Logical Extraction for Single-Table Mistakes**:
   - When an accidental `DELETE` or `UPDATE` hits one table while the rest of production kept transacting, restore the PITR cluster into an isolated sandbox at `T - 1s`, extract the damaged table via `pg_dump -Fc --table=public.target_table`, restore into a staging table (`target_table_recovered`) on production, diff missing rows, and merge atomically inside a transaction.
5. **Automate Scheduled Restore-Verification Drills**:
   - Run an unattended CI/cron job (weekly for Tier 0, monthly for Tier 1) that restores the latest backup + WAL chain into an ephemeral instance, validates physical page checksums (`pg_checksums --check` or `amcheck` B-tree verification), executes domain row-count/freshness assertions, records exact wall-clock **actual RTO**, and pages on failure or SLA breach.
6. **Maintain Versioned Restore Artifacts & Checksums**:
   - Export logical schema-only snapshots (`pg_dump --schema-only`) alongside physical backups and monitor `pg_stat_archiver.failed_count` + `age(now(), last_archived_time)` in Prometheus/alerting so stalled WAL archiving triggers an alert within `5 minutes`.

## Quantitative & Structural Guardrails

- **Numeric RPO Enforcement**: `archive_timeout` and managed WAL flush intervals stay `<= 0.5 × RPO` (e.g., `archive_timeout = 60s` for `RPO <= 2 min`); alerting fires if `last_archived_time` lags `> 5 min` or `failed_count` increments.
- **Measured RTO Verification**: Every production database passes an automated full restore drill at least once every `30 days` with measured wall-clock RTO `<= 0.80 × SLA_RTO`.
- **Zero Single-Region / Mutable-Only Backups**: Tier 0/1 databases retain encrypted offsite copies in a secondary region with WORM Object Lock `>= 14–30 days` and zero delete permissions granted to the primary DB host.
- **Zero Blind Primary Overwrites**: `100%` of PITR procedures restore into an isolated target with `recovery_target_action = 'pause'` and verification SQL before traffic cutover or promotion.
- **Zero Hardcoded Cipher Passphrases**: `100%` of backup encryption passphrases and bucket credentials load from IAM roles / KMS / secret-manager environment injection.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Relying solely on nightly `pg_dump` cron scripts for transactional production databases where losing up to 24 hours of committed customer writes violates RPO.
- **Strictly Forbidden**: Storing database backups exclusively on the same disk volume, VPC account, or mutable bucket where a compromised primary credential can execute `s3:DeleteObject` against history.
- **Strictly Forbidden**: Running `pg_restore` or PITR directly over the live production `$PGDATA` directory before cloning/verifying the recovered state in an isolated instance.
- **Strictly Forbidden**: Leaving `archive_command` returning exit code `0` on failure (`|| true`), which silently discards unarchived WAL segments and permanently breaks PITR continuity.
- **Strictly Forbidden**: Declaring disaster recovery "compliant" when zero end-to-end restore drills have executed and passed checksum/query verification in the past 30 days.

## Progressive References & Worked Example

- RPO/RTO tier matrix, physical vs logical matrix, WORM security rules & PITR target flags: [references/pitr-wal-archiving-and-dr-checklist.md](references/pitr-wal-archiving-and-dr-checklist.md)
- Complete worked example (`pgBackRest` multi-repo config + surgical PITR table restore + automated RTO drill script): [examples/pgbackrest-pitr-and-automated-dr-drill.md](examples/pgbackrest-pitr-and-automated-dr-drill.md)
