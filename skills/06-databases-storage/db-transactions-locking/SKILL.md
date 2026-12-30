---
name: db-transactions-locking
category: 06-databases-storage
tags: [acid, isolation-levels, locking, skip-locked, deadlocks]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces ACID concurrency control across relational databases with calibrated isolation
  levels, SQLSTATE 40001/40P01 retry loops, SELECT FOR UPDATE SKIP LOCKED work queues,
  transaction-scoped advisory locks, lexicographic lock ordering, and short I/O-free
  transaction boundaries.
  Use when choosing between Read Committed, Repeatable Read, and Serializable isolation
  levels, writing SQLSTATE 40001 serialization retry loops, implementing SELECT FOR UPDATE
  SKIP LOCKED worker leases, coordinating transaction-scoped advisory locks, eliminating
  deadlocks (40P01) via lexicographic lock ordering, or enforcing lock_timeout and short
  transaction boundaries.
  Do not use when eliminating ORM N+1 queries or sizing connection pools
  (use db-orm-hygiene-n-plus-one), planning online DDL expand-and-contract migrations
  (use db-zero-downtime-migrations), building append-only event streams with
  expected_version checks (use db-timeseries-event-sourcing), tuning slow EXPLAIN plans
  (use db-query-plan-optimization), configuring WAL PITR backups
  (use db-backup-restore-dr), or designing double-entry Stripe billing API workflows
  (use be-payments-billing-ledger).
---

# Transactions, Isolation Levels & Concurrency Locking

Prevent lost updates, write skew, lock-queue pileups, and production deadlocks by choosing the exact ACID isolation tier required by the invariant, acquiring locks in deterministic canonical order, and keeping every transaction strictly free of external network I/O.

## Pre-Flight Inspection Gate

Before writing transactional SQL, lock clauses, or retry wrappers:

1. **Classify the Concurrency Invariant**: Determine whether the operation protects a single-row counter (conditional `UPDATE` / `READ COMMITTED`), a cross-row snapshot read (`REPEATABLE READ`), or a multi-row predicate invariant vulnerable to write skew (`SERIALIZABLE` or parent/advisory lock).
2. **Inspect Engine Isolation Semantics**: Confirm PostgreSQL vs MySQL InnoDB behavior (PostgreSQL `REPEATABLE READ` blocks lost updates with `40001` and does not use gap locks; InnoDB uses next-key locking and auto-commits differently).
3. **Audit Session Timeouts & Pooler Mode**: Check `lock_timeout`, `statement_timeout`, `idle_in_transaction_session_timeout`, and whether PgBouncer operates in `transaction` mode (which forbids session-level `pg_advisory_lock`).
4. **Trace Side Effects Inside Transaction Blocks**: Scan the call graph to guarantee zero outbound HTTP, gRPC, email, S3, or webhook calls execute while a database transaction holds locks or a snapshot.

## Deterministic Execution Protocol

Apply these six concurrency rules across transactional code paths (consult [references/isolation-locks-and-deadlock-matrix.md](references/isolation-locks-and-deadlock-matrix.md)):

1. **Match Isolation Level & Row Lock Strength to the Invariant**:
   - **Single-Row Atomic Guard (`READ COMMITTED`)**: Use atomic conditional mutations (`UPDATE accounts SET balance = balance - $1 WHERE id = $2 AND balance >= $1 RETURNING balance`) or `SELECT ... FOR NO KEY UPDATE` (prefer `FOR NO KEY UPDATE` over `FOR UPDATE` whenever primary/unique key columns are not modified so concurrent child `INSERT` FK checks are not blocked).
   - **Multi-Row Cross-Check / Write-Skew Invariants**: Elevate the transaction to `BEGIN ISOLATION LEVEL SERIALIZABLE` (or lock a canonical parent row / transaction-scoped advisory key) and wrap execution in a bounded retry loop.
2. **Implement Bounded `40001` & `40P01` Retry Loops With Full Jitter**:
   - Catch PostgreSQL `40001` (`serialization_failure`) and `40P01` (`deadlock_detected`) — or MySQL `1213`/`1205` — **outside** the transaction boundary after `ROLLBACK`.
   - Retry at most `5` attempts using capped exponential backoff with full jitter (`rand(0, min(500ms, 20ms * 2^attempt))`), keeping the transaction callback 100% pure of non-transactional external side effects.
3. **Enforce Lexicographic Lock Ordering Across Multi-Row Mutations**:
   - Whenever a transaction locks or updates `>= 2` rows in the same table (e.g., debiting account `A` and crediting account `B`, or bulk-updating order lines), sort target IDs in deterministic ascending order (`ORDER BY id ASC` / `ids.sort()`) before issuing `SELECT ... FOR NO KEY UPDATE` or `UPDATE`.
   - Across multiple tables, lock parent tables before child tables consistently across every service.
4. **Use `FOR UPDATE SKIP LOCKED` for Concurrent Queue Consumers**:
   - Claim pending work items atomically via `SELECT id FROM jobs WHERE status = 'queued' AND run_at <= now() ORDER BY priority DESC, run_at ASC FOR UPDATE SKIP LOCKED LIMIT $1`, transition them to `status = 'leased'` with a `lease_expires_at` timestamp, and **`COMMIT` immediately** before running external work.
   - Reclaim abandoned leases safely using a separate sweep query targeting `status = 'leased' AND lease_expires_at < now()`.
5. **Prefer Transaction-Scoped Advisory Locks (`pg_advisory_xact_lock`)**:
   - Use 64-bit namespaced keys (`pg_advisory_xact_lock(hashtextextended($1, 0))` or two-int `(namespace_id, resource_hash)`) when serializing operations on resources that do not yet have a physical row (e.g., first-time tenant provisioning or idempotency key creation).
   - Never rely on session-level `pg_advisory_lock` behind transaction-pooled PgBouncer connections.
6. **Bound Every Transaction Duration & Lock Wait**:
   - Set per-transaction `SET LOCAL lock_timeout = '2s'` and `SET LOCAL statement_timeout = '10s'` so lock contention fails fast with `55P03` instead of piling up all worker connections.
   - Enforce database-wide `idle_in_transaction_session_timeout = '15s'` to prevent abandoned transactions from blocking `VACUUM` horizon advancement and causing table bloat.

## Quantitative & Structural Guardrails

- **Zero External I/O Inside Open Transactions**: `0` HTTP/gRPC/SMTP/queue-broker network calls while a DB transaction holds locks or snapshots; use transactional outbox or two-phase claim-commit-execute.
- **Deterministic Multi-Row Lock Order**: `100%` of multi-row `FOR UPDATE` / `UPDATE` transactions acquire locks in strictly sorted canonical key order (`0` cyclic AB/BA deadlock pairs under concurrent stress tests).
- **Bounded Retry Loop**: `SERIALIZABLE` and high-contention retry wrappers cap attempts at `<= 5` with full jitter and strictly retry only transient concurrency codes (`40001`, `40P01`).
- **Explicit Lock & Idle Timeouts**: `100%` of high-contention transactions set `SET LOCAL lock_timeout <= 5s`; server enforces `idle_in_transaction_session_timeout <= 30s`.
- **Zero Session Advisory Locks on Pooled Connections**: `100%` of advisory locks under PgBouncer transaction pooling use `pg_advisory_xact_lock` / `pg_try_advisory_xact_lock`.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Calling Stripe, SendGrid, LLM APIs, or internal HTTP microservices inside `BEGIN ... COMMIT`, holding row locks and snapshots open for seconds and cascading into connection-pool exhaustion.
- **Strictly Forbidden**: Using `BEGIN ISOLATION LEVEL SERIALIZABLE` without a client-side `40001` retry handler, causing sporadic user-visible HTTP 500 errors under routine concurrency.
- **Strictly Forbidden**: Locking two peer rows in caller-supplied order (`lock(fromId); lock(toId)`) without sorting keys ascending first, guaranteeing `40P01` deadlocks when opposing transfers run simultaneously.
- **Strictly Forbidden**: Building a database job queue with `SELECT ... FOR UPDATE` without `SKIP LOCKED`, serializing all workers behind a single head-of-line row lock.
- **Strictly Forbidden**: Acquiring session-level `pg_advisory_lock()` over PgBouncer transaction-mode pools where connection checkout can swap backends mid-session and leak locks indefinitely.

## Progressive References & Worked Example

- Isolation anomaly matrix, row-lock compatibility table, advisory lock hashing & retry specs: [references/isolation-locks-and-deadlock-matrix.md](references/isolation-locks-and-deadlock-matrix.md)
- Complete worked example (deadlock-free Serializable wallet transfer + `SKIP LOCKED` two-phase job lease worker): [examples/serializable-ledger-and-skip-locked-queue.md](examples/serializable-ledger-and-skip-locked-queue.md)
