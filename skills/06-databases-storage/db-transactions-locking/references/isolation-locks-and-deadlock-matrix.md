# ACID Isolation Levels, Row Locks & Deadlock Prevention Matrix

Engineering reference for PostgreSQL and MySQL InnoDB concurrency anomalies, row-lock strengths, advisory lock scoping, deadlock avoidance ordering, and `40001`/`40P01` retry contracts.

## 1. PostgreSQL Isolation Levels vs Concurrency Anomalies

| Isolation Level | Dirty Read | Non-Repeatable Read | Phantom Read | Lost Update | Write Skew | Retry on `40001` Required? |
| --- | --- | --- | --- | --- | --- | --- |
| `READ COMMITTED` (PG default) | Impossible | Possible | Possible | Possible on read-modify-write without `FOR [NO KEY] UPDATE` | Possible | No (only `40P01` deadlocks) |
| `REPEATABLE READ` (Snapshot) | Impossible | Impossible | Impossible (in PG MVCC) | Blocked (raises `40001` on concurrent update of same row) | **Still Possible** (disjoint rows) | **Yes** (`40001`) |
| `SERIALIZABLE` (SSI) | Impossible | Impossible | Impossible | Blocked (`40001`) | **Impossible** (SSI predicate locks raise `40001`) | **Yes** (`40001`) |

### Classic Write-Skew Example (Why `REPEATABLE READ` Is Not Enough)

Two on-call doctors check `SELECT COUNT(*) FROM shifts WHERE on_call = true` (both see `2` under `REPEATABLE READ`), then Doctor A updates row `A` to `false` and Doctor B updates row `B` to `false`. Both commit cleanly—leaving `0` doctors on call. Fix via **either**:

1. `BEGIN ISOLATION LEVEL SERIALIZABLE` + retry loop on `40001` (SSI detects `rw-antidependency` cycle and aborts the second committer), **OR**
2. Lock a shared parent row (`SELECT id FROM schedules WHERE date = $1 FOR NO KEY UPDATE`) or `SELECT pg_advisory_xact_lock(hashtextextended('schedule:2026-10-14', 0))`.

## 2. PostgreSQL Row-Level Lock Compatibility Matrix

| Requested \ Held | `FOR KEY SHARE` | `FOR SHARE` | `FOR NO KEY UPDATE` | `FOR UPDATE` |
| --- | --- | --- | --- | --- |
| `FOR KEY SHARE` (auto-acquired by child FK `INSERT`/`UPDATE`) | Compatible | Compatible | **Compatible** | **CONFLICT** |
| `FOR SHARE` | Compatible | Compatible | CONFLICT | CONFLICT |
| `FOR NO KEY UPDATE` (auto-acquired by non-PK `UPDATE`) | **Compatible** | CONFLICT | CONFLICT | CONFLICT |
| `FOR UPDATE` (blocks PK/UK updates & `DELETE`) | **CONFLICT** | CONFLICT | CONFLICT | CONFLICT |

**Key Insight**: Prefer `SELECT ... FOR NO KEY UPDATE` over `SELECT ... FOR UPDATE` when updating balance/status columns without altering primary/unique keys—it lets concurrent `INSERT INTO child_table (parent_id)` foreign-key checks proceed unblocked!

## 3. Queue Claiming & Lock Modifier Selection

| Clause | Behavior on Locked Row | Primary Use Case |
| --- | --- | --- |
| Default (blocking) | Waits up to `lock_timeout` for holder to commit/rollback | Account transfer, strict single-entity state machine |
| `NOWAIT` | Immediately fails with `SQLSTATE 55P03` (`lock_not_available`) | Interactive UI edit lock, fail-fast optimistic checkout |
| `SKIP LOCKED` | Omits locked rows and returns next unlocked matching rows | Multi-worker job queue leasing, inventory batch reservation |

## 4. Advisory Lock Scoping & Key Namespace Rules

| Function | Release Timing | PgBouncer `transaction` Mode Safe? | Blocking vs Non-Blocking |
| --- | --- | --- | --- |
| `pg_advisory_xact_lock(key)` | Auto-released on `COMMIT` / `ROLLBACK` | **Yes** | Blocks up to `lock_timeout` |
| `pg_try_advisory_xact_lock(key)` | Auto-released on `COMMIT` / `ROLLBACK` | **Yes** | Returns `boolean` immediately |
| `pg_advisory_lock(key)` | Persists until explicit unlock or session end | **NO (UNSAFE)** | Blocks indefinitely |

- Use `hashtextextended('domain:entity:' || resource_id, 0)` (returns `bigint`, 64-bit collision resistance) instead of 32-bit `hashtext()` which collides around `~65,000` distinct keys (birthday bound).

## 5. Deadlock Prevention & Timeout Hardening

1. **Canonical Single-Table Ordering**: Always lock multi-row sets with `WHERE id = ANY($1) ORDER BY id ASC FOR NO KEY UPDATE` before applying updates—guaranteed cycle-free lock graph across arbitrary concurrent transactions.
2. **Global Cross-Table Lock Hierarchy**: Document a repository-wide lock order (e.g., `organizations -> wallets -> ledger_entries -> invoices`). Never lock `invoices` then `wallets` in one handler and `wallets` then `invoices` in another.
3. **Timeout Guardrails**:
   - `SET LOCAL lock_timeout = '2s';` — abort blocked waiters before upstream HTTP timeouts cascade.
   - `SET LOCAL statement_timeout = '10s';` — bound runaway scans inside transactions.
   - Server `postgresql.conf`: `idle_in_transaction_session_timeout = '15s'`, `log_lock_waits = on`, `deadlock_timeout = '1s'`.
4. **Retryable SQLSTATE Classification**:
   - **Retryable**: PostgreSQL `40001` (`serialization_failure`), `40P01` (`deadlock_detected`); MySQL `1213` (deadlock), `1205` (lock wait timeout on short tx).
   - **Non-Retryable**: `23505` (unique violation), `23514` (check constraint), `22P02` (invalid syntax), `55P03` (handle explicitly as busy/409 or backoff at caller level).
