# Worked Example: Active-Recall & Feynman Study Pack (Database Isolation Levels & MVCC)

## Input Request
> "Convert a dense university Distributed Databases lecture on PostgreSQL MVCC and SQL Isolation Levels (`Read Committed`, `Repeatable Read`, `Serializable`, phantom reads, write skew, `SELECT FOR UPDATE`) into an Anki-ready active-recall pack (strictly atomic cards, >= 50% contrast/failure cards), 2 interleaved diagnostic scenarios, and a 7-day pre-exam review schedule."

## Frontier-Grade Output

### 1. Concept Dependency Map
- **Tier 1 (Primitives)**: Snapshot visibility (`xmin`/`xmax`), MVCC tuple versioning, anomaly definitions (Dirty Read, Non-Repeatable Read, Phantom, Lost Update, Write Skew).
- **Tier 2 (Mechanisms)**: Per-statement snapshots (`Read Committed`) vs. per-transaction snapshots (`Repeatable Read`), `VACUUM` dead-tuple reclamation, Serializable Snapshot Isolation (`SSI` predicate locks).
- **Tier 3 (Applied Edge Cases)**: Why `Repeatable Read` prevents Lost Updates in Postgres yet STILL allows **Write Skew** (two on-call doctors going off-duty simultaneously), and how `SELECT FOR UPDATE` vs. `SERIALIZABLE` resolves it.

### 2. Atomic Anki-Ready Deck (`10` Cards — Importable Markdown / TSV Format)
| # | Level | Front (Prompt) | Back (`<= 35` Words, Atomic Answer) | Tag |
| --- | --- | --- | --- | --- |
| 1 | Mechanism | Under PostgreSQL MVCC, why do `SELECT` readers never block `UPDATE` writers (and vice versa)? | Writers append a new row version (`xmin`) instead of mutating in place; readers view the committed version visible to their snapshot. | `db::mvcc` |
| 2 | Contrast | How does snapshot timing differ between Postgres `Read Committed` and `Repeatable Read`? | `Read Committed` takes a fresh snapshot before **every statement**; `Repeatable Read` freezes one snapshot at the **first query of the transaction**. | `db::isolation` |
| 3 | Failure | What happens in Postgres `Read Committed` if T1 runs the same `SELECT COUNT(*)` twice while T2 commits a new matching row in between? | T1 observes two different counts (**Non-Repeatable / Phantom Read**) because each statement gets a new snapshot. | `db::anomalies` |
| 4 | Edge Trap | True or False: PostgreSQL's `Repeatable Read` permits **Phantom Reads** (as allowed in the ANSI SQL-92 standard). | **False.** Postgres implements `Repeatable Read` via Snapshot Isolation, which prevents phantom reads—though it still permits **Write Skew**. | `db::isolation` |
| 5 | Mechanism | Define **Write Skew** in one concrete condition. | Two concurrent transactions read an overlapping precondition set, then update **disjoint** rows, violating a global invariant neither broke alone. | `db::anomalies` |
| 6 | Failure | Why does `UPDATE accounts SET bal = bal - 10` prevent Lost Updates, whereas read-in-app -> write `SET bal = :new` fails under `Read Committed`? | Atomic `SET bal = bal - 10` re-evaluates against the latest committed row after waiting on row lock; app-side compute overwrites concurrent commits blindly. | `db::locking` |
| 7 | Contrast | When should you fix Write Skew with `SELECT ... FOR UPDATE` vs. `SET TRANSACTION ISOLATION LEVEL SERIALIZABLE`? | Use `FOR UPDATE` when locking an explicit existing parent/guard row suffices; use `SERIALIZABLE` (with retry loop!) when the invariant spans dynamic predicates/missing rows. | `db::isolation` |
| 8 | Failure | What MUST application code implement whenever using `REPEATABLE READ` or `SERIALIZABLE` transactions in PostgreSQL? | An idempotent retry loop catching SQLSTATE `40001` (`serialization_failure`) on concurrent conflict aborts. | `db::isolation` |
| 9 | Mechanism | Why do long-running idle-in-transaction `SELECT` sessions cause severe table bloat under MVCC? | Their old snapshot pins the global `xmin` horizon, blocking `VACUUM` from reclaiming dead tuples created after that transaction began. | `db::mvcc` |
| 10 | Cloze | In Postgres MVCC, `DELETE` does not erase bytes immediately; it stamps the tuple's `{{c1::xmax}}` field and waits for `{{c2::VACUUM}}` once no active snapshot needs it. | `xmax`; `VACUUM` | `db::mvcc` |

### 3. Two Interleaved Applied Diagnostic Prompts (Attempt Closed-Book!)
1. **Scenario A (Spot the Silent Bug)**: Two doctors (`Alice`, `Bob`) are on call; hospital rule requires `>= 1` doctor on call. Under `REPEATABLE READ`, both run `SELECT COUNT(*) FROM shifts WHERE on_call = true` (both read `2`), then Alice updates `WHERE doctor = 'Alice'` to `false` and Bob updates `WHERE doctor = 'Bob'` to `false`. Both commit! **Question**: Why did Postgres NOT raise `40001`, and what two distinct fixes eliminate this bug? *(Check: Disjoint rows -> zero row-lock collision -> classic Write Skew; Fix 1: `SERIALIZABLE` + retry on `40001`; Fix 2: lock shared `shift_day` parent row via `SELECT ... FOR UPDATE`.)*
2. **Scenario B (Feynman Blank-Sheet Prompt)**: Close your notes and explain in `<= 5` plain sentences how a 4-hour analytical query on a primary Postgres node can make an unrelated high-write `orders` table double in disk size.

### 4. Compressed 7-Day Exam Review Schedule
- **Day 1**: Learn Cards `1–10` closed-book + draw the 2-transaction timeline for Write Skew from memory.
- **Day 2**: Review missed cards + solve Scenario A & B timed (10 min total, zero notes).
- **Day 4**: Interleaved mixed quiz combining Isolation Levels + B-Tree Indexing + WAL Crash Recovery (forces selecting the right concept without chapter headings).
- **Day 6**: Full closed-book 15-min Feynman dump of all 3 tiers + final pass over any card missed even once.
- **Day 7 (Exam Eve)**: Light 10-minute recall review of contrast cards (`#2, #4, #7, #8`) only; zero late-night cramming.

### 5. Ready-to-Import Anki TSV Block (`Separator: Tab | Fields: Front, Back, Tags`)
```tsv
Under PostgreSQL MVCC, why do SELECT readers never block UPDATE writers?	Writers append a new row version (xmin) rather than mutating in place; readers inspect committed versions visible to their snapshot.	db::mvcc
How does snapshot timing differ between Postgres Read Committed and Repeatable Read?	Read Committed takes a fresh snapshot per statement; Repeatable Read freezes one snapshot at the first query of the transaction.	db::isolation
Define Write Skew in one concrete condition.	Two concurrent transactions read an overlapping precondition set and update disjoint rows, violating a global invariant neither broke alone.	db::anomalies
What MUST application code handle whenever running REPEATABLE READ or SERIALIZABLE transactions in Postgres?	An idempotent retry loop catching SQLSTATE 40001 (serialization_failure) on concurrent conflict aborts.	db::isolation
Why do long-running idle-in-transaction SELECT sessions cause severe table bloat under MVCC?	Their open snapshot pins the global xmin horizon, blocking VACUUM from reclaiming dead tuples created afterward.	db::mvcc
```

### 6. Self-Grading Calibration Note
Grade any card where you thought *"oh right, Write Skew!"* only after seeing the answer as **`Again`** (not `Good`) so FSRS/Anki re-tests true active retrieval within 24 hours rather than reinforcing passive recognition.
