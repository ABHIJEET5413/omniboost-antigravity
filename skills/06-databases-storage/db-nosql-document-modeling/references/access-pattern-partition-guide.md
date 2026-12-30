# NoSQL Access-Pattern Design, Embedding Boundaries & Hot-Partition Playbook

## 1. Embedding vs. Referencing vs. Bucketing Decision Table

| Relationship Characteristic | Recommended Strategy | Engine Mechanics & Risk Mitigated |
| --- | --- | --- |
| 1-to-Few (`<= 50` children, immutable snapshot, always read with parent) | **Embed inside parent document/item** | 1 disk read / 1 `GetItem`; atomic single-document update without multi-doc transactions |
| 1-to-Many bounded (`50`–`500` items, accessed together or paged) | **DynamoDB Item Collection** (shared `PK`, sorted `SK`) or **MongoDB Subset + Overflow** | Keeps parent item small (`< 8 KB`); single `Query` returns parent + page of children |
| 1-to-Squillions (`> 1,000` unbounded children: comments, ledger events, IoT ticks) | **Reference by parent ID** or **MongoDB Bucket Pattern** (200–1,000 entries/bucket) | Prevents `16 MB` / `400 KB` size errors, prevents WiredTiger whole-doc rewrites, cuts index size 10x–100x |
| Many-to-Many (users <-> teams, products <-> categories) | **Adjacency List** in DynamoDB (`PK=USER#u, SK=TEAM#t` + inverted GSI `GSI1PK=TEAM#t, GSI1SK=USER#u`) | Single-query bidirectional traversal with zero application-side scatter joins |
| Frequently updated metadata joined to 100K children | **Reference** (or embed immutable subset + async Change Stream / DynamoDB Stream fan-out) | Avoids 100K-write amplification storm on a single profile rename |

## 2. MongoDB ESR (Equality -> Sort -> Range) Compound Index Formula

When designing a MongoDB compound index `{ a: 1, b: -1, c: 1 }`:

1. **Equality (`E`)**: Exact match predicates (`tenantId: "t_9"`, `status: "active"`). Order multiple equality fields with highest selectivity or broadest cross-query prefix reuse first.
2. **Sort (`S`)**: Exact `sort({ createdAt: -1 })` key matching direction (or exact inverse of all sort keys). Placing `S` before `R` eliminates in-memory blocking `SORT` stages that abort at 32 MB (`allowDiskUse` is a crutch, not a fix for OLTP).
3. **Range (`R`)**: `$gte`, `$lt`, `$in` (large lists), `$ne`, `$exists`. Only a range filter after `S` allows the index cursor to emit pre-sorted tuples directly.

### ExecutionStats Diagnostic Targets (`db.col.find(...).explain("executionStats")`)

| Field | Healthy OLTP Target | Red Flag Action |
| --- | --- | --- |
| `winningPlan.stage` | `FETCH` <- `IXSCAN` or `PROJECTION_COVERED` <- `IXSCAN` | `COLLSCAN` or blocking `SORT` -> rebuild compound index per ESR |
| `totalKeysExamined / nReturned` | `<= 2.0` | `> 10` -> range predicate placed ahead of equality/sort key |
| `totalDocsExamined / nReturned` | `<= 1.5` (`0` if covered) | `> 5` -> unindexed filter predicate; add field to index or partialFilterExpression |
| `executionTimeMillis` | `< 15 ms` warm | Inspect WiredTiger cache eviction & document size inflation |

## 3. DynamoDB Capacity & Hot-Partition Math

- **1 WCU** = 1 write/sec up to **1 KB** (transactional write = **2 WCU/KB**).
- **1 RCU** = 1 strongly consistent read/sec (or 2 eventually consistent reads/sec) up to **4 KB**.
- **Per-Partition Hard Ceiling**: `1,000 WCU/sec` and `3,000 RCU/sec` (Adaptive Capacity shifts unused throughput across partitions, but **cannot** split a single hot `PK` key above 1,000 WCU/sec).

### Write-Sharding (Salting) Formula for High-Velocity Partitions

When a single logical bucket (e.g., global status queue `OPEN` or flash-sale SKU `SKU#iphone`) expects peak write load `W_peak` WCU/sec:

```text
shard_count N = ceil(W_peak / 600)   -- targets <= 600 WCU per physical partition (40% safety margin)
Write PK      = "QUEUE#OPEN#" + (randomInt(0, N - 1)  OR  crc32(itemId) % N)
```

- Use **deterministic hash suffix** (`crc32(itemId) % N`) when point lookups by `itemId` need O(1) direct routing.
- Use **random suffix** (`0 .. N-1`) when writes are pure burst ingestion and readers execute bounded parallel scatter-gather `Query` across `N` shards (`N <= 16`) with `Promise.all`.

## 4. DynamoDB Overloaded GSI Sparsity & Projection Checklist

| GSI Design Principle | Why It Matters |
| --- | --- |
| **Sparse GSI keys** | Only write `GSI1PK` on items matching the query subset (e.g., `status = "PENDING"`). Remove `GSI1PK` upon completion -> GSI shrinks by 95% and stops billing storage/writes on archived items. |
| **Minimal `ProjectionType`** | Prefer `KEYS_ONLY` or `INCLUDE` (only list-view attributes) over `ALL` whenever main items exceed `4 KB` to cut GSI write WCU duplication. |
| **Prevent GSI Backpressure** | A throttled GSI blocks writes on the **base table**! Always provision GSI WCU >= base table write amplification factor (or use On-Demand billing for bursty sparse GSIs). |
| **Avoid LSIs on Growing Collections** | Local Secondary Indexes cap every single `PK` item collection at `10 GB` permanently and cannot be added/removed after table creation. Prefer GSIs unless strict strong-consistency secondary reads are mandatory. |
