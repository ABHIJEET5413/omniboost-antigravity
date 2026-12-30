---
name: db-nosql-document-modeling
category: 06-databases-storage
tags: [mongodb, dynamodb, single-table, document-modeling, partitioning]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Designs access-pattern-first MongoDB document schemas and DynamoDB
  single-table partition architectures with bounded embedding, GSI projections,
  and hot-partition mitigation. Use when modeling MongoDB collections or
  DynamoDB single-table schemas from access patterns, deciding bounded document
  embedding versus foreign referencing under 16 MB or 400 KB item ceilings,
  designing composite partition/sort keys and GSI projections, or eliminating
  write hot-partitions via shard key salting. Do not use when creating
  relational PostgreSQL tables or B-Tree/GIN indexes (use
  db-postgres-schema-indexing), profiling SQL EXPLAIN execution plans (use
  db-query-plan-optimization), running live SQL expand-and-contract migrations
  (use db-zero-downtime-migrations), architecting append-only time-series
  hypertables (use db-timeseries-event-sourcing), or tuning ANN HNSW vector
  collections (use db-vector-hybrid-search).
---

# NoSQL Document & Wide-Column Partition Modeling

Model MongoDB document stores and DynamoDB single-table key-value/wide-column layouts strictly from concrete read/write access patterns rather than normalized ER diagrams.

## Pre-Flight Inspection Gate

Lock down exact access patterns and storage physics before drafting any collection schema or partition key template:

1. **Enumerate Every Access Pattern Up Front**: Build a numbered table (`AP-01`, `AP-02`, ...) stating operation (`GetItem`, `Query`, `PutItem`, `find`, `aggregate`), filter keys, sort order, projected fields, expected RPS, and p95 latency target. Refuse to design keys until read/write frequencies are known.
2. **Quantify Item Growth & Cardinality Bounds**: Estimate average item size, peak child-array cardinality over 3 years, and read-vs-write mutability ratios. Identify any 1-to-many relationship whose child count can exceed `100`–`500` items (unbounded).
3. **Confirm Target Engine Hard Limits**:
   - **MongoDB**: `16 MB` max BSON document size, `100` nesting depth, `<= 64` indexes/collection, WiredTiger cache working-set ratio.
   - **DynamoDB**: `400 KB` max item size, `1 MB` max `Query`/`Scan` page payload, `1,000 WCU` / `3,000 RCU` per physical partition, `10 GB` max item collection size per partition key when Local Secondary Indexes (LSIs) exist, max `20` GSIs.
4. **Identify Consistency & Contention Profiles**: Flag celebrity keys (global counters, single-tenant burst queues, date-bucketed logs) that concentrate `> 500 WCU/sec` or `> 1,500 RCU/sec` on one partition key.

## Deterministic Execution Protocol

1. **Apply the Bounded Embedding vs. Referencing Rule**:
   - **Embed** when child entities are strictly bounded (`<= 100` items, total document `< 25%` of engine cap), always fetched alongside the parent, and mutated infrequently as independent records (e.g., order line items, shipping address snapshot).
   - **Reference / Separate Item Collection** when child cardinality is unbounded (comments, audit events, telemetry, followers), child records are queried independently, or updating a child would repeatedly rewrite a multi-hundred-KB parent document.
   - **Bucket Pattern** for medium-to-high-volume streams in MongoDB: pack fixed windows of `200`–`1,000` events per bucket document with `count` and `min_ts`/`max_ts` metadata instead of one unbounded array or millions of tiny documents.
2. **Design Keys & Indexes Around Queries (ESR & Single-Table Prefixes)**:
   - **DynamoDB Single-Table**: Use typed entity prefixes (`PK = "TENANT#<tid>#ORDER#<oid>"`, `SK = "ITEM#<sku>"` or `"META"`) so one `Query` fetches heterogeneous parent + children in a single network round-trip. Overloaded sparse GSIs (`GSI1PK`, `GSI1SK`) serve secondary access patterns; omit GSI keys on non-participating entities so GSIs stay sparse and cheap.
   - **MongoDB Compound Indexes**: Follow **Equality -> Sort -> Range (ESR)** order strictly; confirm `winningPlan.stage` uses `IXSCAN` (and `PROJECTION_COVERED` when covered) with zero `COLLSCAN` or in-memory blocking `SORT` stages (`> 32 MB` memory abort).
3. **Control Projection & Denormalization Fan-Out**:
   - Project only required fields into DynamoDB GSIs (`KEYS_ONLY` or `INCLUDE` specific attributes instead of `ALL`) when source items exceed `4 KB` to cut write amplification and storage duplication.
   - Denormalize immutable or low-churn attributes (`productNameSnapshot`, `currency`); avoid duplicating high-churn fields (`userAvatarUrl`) across `> 10,000` child items without an async reconciliation stream (DynamoDB Streams / Change Streams).
4. **Eliminate Hot Partitions & Monotonic Key Skew**:
   - Never use raw `date` (`2026-04-12`), `status = "PENDING"`, or low-cardinality booleans as a top-level partition/shard key.
   - Apply **write sharding (salting)**: append deterministic suffix `#0`..`#N-1` (e.g., `hash(entityId) % 16` or random `0..15` for scatter-gather reads) to spread burst writes linearly across `N` physical partitions.
   - In sharded MongoDB clusters, select high-cardinality, evenly distributed compound or hashed shard keys aligned with primary query predicates to avoid scatter-gather queries and jumbo chunks.
5. **Enforce Schema Evolution & Validation Gates**:
   - Attach an explicit `schemaVersion` integer to every document/item so readers migrate lazily on read without downtime rewrites.
   - Configure MongoDB `$jsonSchema` collection validators (`validationLevel: "moderate"`, `validationAction: "error"`) or DynamoDB conditional expressions (`attribute_not_exists(PK)`, `ConditionExpression` optimistic lock on `version`).

## Quantitative & Structural Guardrails

- **Document Size Margin**: Keep p99 MongoDB documents `<= 1 MB` (strictly `< 4 MB` warning ceiling, well below the `16 MB` hard crash limit) and DynamoDB items `<= 100 KB` (well below `400 KB`).
- **Array Cardinality Ceiling**: Embedded arrays must have an enforced hard cap (`<= 200` elements in MongoDB; `<= 50` elements in DynamoDB) via application guard + `$jsonSchema` `maxItems` or bucket rollover.
- **Zero Production Table Scans**: `100%` of DynamoDB runtime read paths must use `GetItem`, `BatchGetItem`, or `Query` (zero `Scan` API calls in request handlers); MongoDB `explain("executionStats")` must report `totalDocsExamined / nReturned <= 5` and zero `COLLSCAN`.
- **Partition Throughput Headroom**: Design partition keys so peak load stays `<= 600 WCU/sec` and `<= 2,000 RCU/sec` per single logical partition key (leaving 40% burst headroom below DynamoDB's 1,000 WCU / 3,000 RCU partition limits).
- **Index Sparsity & Ceiling**: Keep `<= 5` compound indexes per high-write MongoDB collection and `<= 5` overloaded GSIs per DynamoDB single table.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Pushing unbounded logs, comments, or activity arrays into a single MongoDB document (`$push` without `$slice` cap or bucket rollover), guaranteeing eventual `16 MB` write crashes and WiredTiger O(N) rewrite stalls.
- **Strictly Forbidden**: Executing DynamoDB `Scan` or `FilterExpression` over an unselective partition expecting reduced RCU billing (`FilterExpression` runs *after* reading and billing full partition data).
- **Strictly Forbidden**: Modeling DynamoDB as 15 normalized tables joined in application memory with N+1 `GetItem` loops when a single-table item collection resolves the access pattern in 1 `Query`.
- **Strictly Forbidden**: Using low-cardinality status (`PK = "STATUS#OPEN"`) or monotonic timestamps (`PK = "2026-04-12"`) as a write-heavy partition/shard key without write-sharding suffixes.
- **Strictly Forbidden**: Omitting `ConditionExpression` / optimistic `version` checks on concurrent read-modify-write mutations, causing silent lost updates under retries.

## Progressive References & Worked Example

- Access-pattern matrix, embedding vs. referencing rubric, ESR index rules, and hot-partition salting formulas: [references/access-pattern-partition-guide.md](references/access-pattern-partition-guide.md)
- Complete e-commerce order & review design covering DynamoDB single-table key schema + salted GSI and MongoDB bucketed `$jsonSchema` with `explain("executionStats")` proof: [examples/ecommerce-single-table-and-mongo.md](examples/ecommerce-single-table-and-mongo.md)
