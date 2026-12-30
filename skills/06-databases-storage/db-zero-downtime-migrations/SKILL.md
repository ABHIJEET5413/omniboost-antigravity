---
name: db-zero-downtime-migrations
category: 06-databases-storage
tags: [migrations, expand-contract, zero-downtime, ddl-locks, backfill]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Orchestrates lock-safe expand-and-contract online schema migrations with
  timeout guards, concurrent index builds, two-step constraint validation,
  batched keyset backfills, and reversible rollbacks. Use when planning
  multi-phase expand-and-contract online schema rollouts, enforcing lock_timeout
  and statement_timeout DDL guards, adding CREATE INDEX CONCURRENTLY, attaching
  NOT VALID constraints prior to VALIDATE CONSTRAINT, running chunked keyset
  backfills, or authoring reversible rollback scripts for live traffic. Do not
  use when selecting B-Tree column ordering or JSONB operator classes (use
  db-postgres-schema-indexing), analyzing EXPLAIN (ANALYZE, BUFFERS) operator
  costs (use db-query-plan-optimization), mitigating application row-locking
  deadlocks (use db-transactions-locking), automating point-in-time recovery
  backups (use db-backup-restore-dr), or designing append-only event ledgers
  (use db-timeseries-event-sourcing).
---

# Zero-Downtime Expand-and-Contract Migrations

Ship breaking relational schema changes against active production traffic without queuing `ACCESS EXCLUSIVE` lock pileups, saturating replication lag, or breaking rolling N-1 application pods.

## Pre-Flight Inspection Gate

Inspect live lock exposure and deployment compatibility before authoring any DDL script:

1. **Map Rolling Deployment Window**: Confirm that old (`vN`) and new (`vN+1`) application binaries run simultaneously against the same database schema during blue/green or canary rollouts; every intermediate migration must remain dual-version compatible.
2. **Audit Table Size & Active Long Transactions**: Check `pg_total_relation_size` and `pg_stat_activity` for open queries/idle-in-transaction sessions exceeding 30 seconds—an `ACCESS EXCLUSIVE` request waiting behind a 10-minute analytical query blocks every incoming `SELECT` and `INSERT` behind it in the lock queue.
3. **Verify Migration Runner Transaction Wrapping**: Determine whether the runner (Flyway, Prisma, Atlas, golang-migrate, Alembic, Rails) wraps each SQL file in an implicit `BEGIN ... COMMIT` block; `CREATE INDEX CONCURRENTLY` and `DROP INDEX CONCURRENTLY` fail inside transaction blocks and require explicit non-transactional directives.
4. **Measure Replica Lag & WAL Headroom**: Record baseline streaming replication delay (`pg_stat_replication.replay_lag`) and disk WAL headroom before scheduling any table-wide backfill.

## Deterministic Execution Protocol

Execute breaking schema changes strictly across four decoupled deployment phases:

1. **Phase 1 — Expand (Additive, Dual-Compatible DDL)**:
   - Prefix every lock-acquiring DDL transaction with `SET LOCAL lock_timeout = '2s';` and `SET LOCAL statement_timeout = '15s';` wrapped in an exponential backoff retry loop (up to 5 attempts with jitter) so a blocked DDL yields immediately instead of stalling user traffic.
   - Add new nullable columns (or PG 11+ non-volatile constant `DEFAULT` columns without rewrite), dual-write triggers or app-level dual-write paths, and supporting indexes via `CREATE INDEX CONCURRENTLY` (with `statement_timeout = '0'` solely for the non-blocking build phase).
2. **Phase 2 — Backfill in Throttled Keyset Batches**:
   - Migrate historical rows in deterministic primary-key slices (`WHERE id > $last_id AND id <= $last_id + 5000 AND new_col IS NULL`), committing each slice separately.
   - Pace between slices (50–250 ms sleep or dynamic pause whenever replica `replay_lag > 2s` or `pg_stat_user_tables.n_dead_tup` exceeds 5% of table size) and issue periodic `VACUUM` between large waves.
3. **Phase 3 — Validate Constraints Without Blocking Writes**:
   - Attach `CHECK`, `FOREIGN KEY`, or `NOT NULL` equivalents using `ALTER TABLE ... ADD CONSTRAINT ... NOT VALID;` (brief metadata `ACCESS EXCLUSIVE` lock under `lock_timeout = '2s'`).
   - Run `ALTER TABLE ... VALIDATE CONSTRAINT ...;` in a separate step (acquires `SHARE UPDATE EXCLUSIVE`, allowing concurrent reads and writes while scanning). On PG 12+, once a `CHECK (col IS NOT NULL)` constraint is `VALID`, `ALTER COLUMN col SET NOT NULL` completes instantaneously without a table scan.
4. **Phase 4 — Cut Over Reads & Contract Legacy Schema**:
   - Deploy `vN+1` reading exclusively from the new column/table and verify zero production reads/writes against legacy columns over a full release bake window (>= 24 hours).
   - Stop writing legacy columns (`vN+2`), then drop old indexes via `DROP INDEX CONCURRENTLY` and drop unused columns/tables only after the rollback window closes.
5. **Ship Tested Rollback & Idempotency Guards**:
   - Pair every expand/backfill/validate release with a verified down-path (feature-flag read revert + reversible DDL or `IF EXISTS`/`IF NOT EXISTS` recovery checks) tested against a staging snapshot before production execution.

## Quantitative & Structural Guardrails

- **Hard Lock Timeout Ceiling**: Every metadata DDL (`ALTER TABLE`, `ADD CONSTRAINT NOT VALID`, `DROP COLUMN`) must enforce `lock_timeout <= 3s` (`2s` default); abort and retry rather than queuing behind long transactions.
- **Chunk Size & Replication Lag Cap**: Backfill batches must stay within `1,000`–`10,000` rows (<= 200 ms per commit) and auto-throttle whenever streaming replica `replay_lag > 2s`.
- **Two-Deploy Minimum for Renames/Type Changes**: Never rename a live column (`ALTER TABLE ... RENAME COLUMN`) or narrow a column type (`ALTER COLUMN ... TYPE`) directly in one deploy; always expand -> dual-write -> backfill -> switch reads -> contract across >= 2 separate releases.
- **Invalid Index Cleanup Gate**: After any failed or canceled `CREATE INDEX CONCURRENTLY`, query `pg_index WHERE NOT indisvalid` and drop invalid shells (`DROP INDEX CONCURRENTLY`) before retrying.
- **Zero Single-Transaction Backfills**: Never execute `UPDATE large_table SET ...` without a primary-key batch range on tables exceeding `50,000` rows.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Running `CREATE INDEX` (without `CONCURRENTLY`) on a live table larger than 10 MB, locking out all concurrent `INSERT`/`UPDATE`/`DELETE` traffic for minutes.
- **Strictly Forbidden**: Executing `ALTER TABLE ... ADD COLUMN ... DEFAULT random()` or volatile defaults (or `ALTER COLUMN TYPE` changing binary representation) that rewrite the entire heap under `ACCESS EXCLUSIVE`.
- **Strictly Forbidden**: Combining schema expansion, backfill, read cutover, and old-column `DROP` inside a single migration file or release.
- **Strictly Forbidden**: Running DDL without `SET lock_timeout`, allowing a queued `ACCESS EXCLUSIVE` lock to cascade-block all subsequent `SELECT` queries until the app connection pool exhausts.
- **Strictly Forbidden**: Adding a `FOREIGN KEY` or `CHECK` constraint directly without `NOT VALID` on multi-million-row tables, forcing a full-table validation scan under `SHARE ROW EXCLUSIVE` or `ACCESS EXCLUSIVE`.

## Progressive References & Worked Example

- PostgreSQL DDL lock-level matrix, safe-rewrite catalog, and backfill throttling checklist: [references/expand-contract-lock-matrix.md](references/expand-contract-lock-matrix.md)
- Complete 4-phase expand-and-contract rollout splitting `users.full_contact` into verified `email_normalized` with runnable Node.js throttled keyset backfiller and rollback protocol: [examples/email-column-split-rollout.md](examples/email-column-split-rollout.md)
