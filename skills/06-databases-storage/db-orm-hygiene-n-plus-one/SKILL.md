---
name: db-orm-hygiene-n-plus-one
category: 06-databases-storage
tags: [orm, n-plus-one, prisma, sqlalchemy, connection-pooling]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces strict ORM query hygiene across Prisma, Drizzle, SQLAlchemy, TypeORM, and
  Django ORM via automated query-count spies, batched IN/ANY eager loading, narrow
  column select projections, calibrated connection-pool budgets, and parameterized raw
  SQL escape hatches.
  Use when auditing Prisma, Drizzle, SQLAlchemy, TypeORM, or Django ORM repositories,
  eliminating N+1 lazy-loading storms, writing query-count regression spies, narrowing
  ORM select projections, sizing application connection pools behind PgBouncer, or
  dropping down to parameterized raw SQL escape hatches for bulk operations.
  Do not use when designing raw PostgreSQL table schemas and composite B-tree indexes
  (use db-postgres-schema-indexing), tuning EXPLAIN ANALYZE execution plans directly
  (use db-query-plan-optimization), configuring ACID isolation levels or row-level locks
  (use db-transactions-locking), orchestrating zero-downtime DDL migrations
  (use db-zero-downtime-migrations), tuning full-text search ranking
  (use db-fulltext-search-tuning), or authoring OpenAPI HTTP route contracts
  (use be-rest-openapi-contracts).
---

# ORM Query Hygiene & N+1 Elimination

Keep ORM convenience from turning into silent database meltdowns by proving `O(1)` statement budgets with automated spies, separating multi-collection batched loads from Cartesian joins, pruning wide column fetches, and sizing pools for real concurrency.

## Pre-Flight Inspection Gate

Before modifying ORM models, repositories, or resolvers:

1. **Identify ORM Version, Driver & Pooler Topology**: Inspect `package.json`, `pyproject.toml`, `prisma/schema.prisma`, or `settings.py` for exact ORM major version (Prisma v5/v6, Drizzle, SQLAlchemy 2.0, TypeORM, Django ORM) and whether connections pass through PgBouncer (`transaction` vs `session` mode) or RDS Proxy.
2. **Audit Implicit Lazy-Loading Defaults**: Check SQLAlchemy `relationship(..., lazy=...)`, TypeORM `Promise<Entity[]>` relations, and Django foreign-key/reverse-relation accesses inside templates or serializers.
3. **Locate SQL Spy Hook**: Confirm the exact instrumentation mechanism (`prisma.$on('query')`, Drizzle custom logger, SQLAlchemy `event.listen(engine, "before_cursor_execute")`, Django `assertNumQueries`).
4. **Measure Row Width & Cardinality**: Identify tables carrying wide `TEXT`, `JSONB`, `BYTEA`, or `VECTOR` columns (> 4 KB avg) that must be omitted from list queries.

## Deterministic Execution Protocol

Follow this five-step discipline across every ORM data-access layer (consult [references/orm-query-budget-and-pool-guide.md](references/orm-query-budget-and-pool-guide.md)):

1. **Gate Collection Queries With Dual-Scale Query-Count Spies**:
   - Write an integration test executing the repository/endpoint against `N = 5` parent records and again against `N = 50` parent records.
   - Assert that total issued SQL statements remain **identical and `<= 3`** (or `<= 1 + M` where `M` is the fixed number of independent child collections) across both `N = 5` and `N = 50`.
2. **Choose Between Join-Eager and Batched `IN`/`ANY` Loading Deliberately**:
   - **Many-to-One / One-to-One**: Use SQL `JOIN` eager loading (`joinedload` in SQLAlchemy, `select_related` in Django, Prisma `relationLoadStrategy: 'join'`, Drizzle `leftJoin`) so parent and single child arrive in 1 round-trip.
   - **One-to-Many / Many-to-Many (especially 2+ sibling collections)**: Use batched `WHERE parent_id = ANY($1)` loading (`selectinload` in SQLAlchemy, `prefetch_related` in Django, Prisma default two-query `include`, Drizzle relational queries or manual `inArray`) to prevent `A × B` Cartesian row multiplication.
   - **GraphQL / Heterogeneous Trees**: Request-scoped `DataLoader` batching (`new DataLoader(...)` per HTTP request, never global singleton).
3. **Restrict Column Projections Explicitly (`select` / `only` / `load_only`)**:
   - Enumerate exact columns needed by the DTO on every list query, background worker scan, and existence check (`SELECT 1 ... LIMIT 1` instead of hydrating full entities).
   - Ban implicit full-row hydration on tables holding audit blobs, HTML bodies, embeddings, or encrypted payloads.
4. **Size Connection Pools & Pooler Flags Explicitly**:
   - Compute per-instance pool size from database capacity: `pool_size = floor((max_connections - admin_reserve) / max_app_replicas)`.
   - Set finite acquire timeout (`<= 5,000 ms`), idle eviction (`<= 60 s`), and `max_lifetime` (`<= 30 min`). When using PgBouncer in `transaction` mode, disable client-side prepared statement caching (`?pgbouncer=true` in Prisma, `prepare_threshold=None` / `statement_cache_size=0` in psycopg/asyncpg).
5. **Drop to Parameterized Raw SQL Escape Hatches When ORM Abstractions Leak**:
   - Replace ORM loops for bulk upserts (`INSERT ... SELECT * FROM UNNEST($1::uuid[], ...)`), top-K-per-group (`LATERAL JOIN`), recursive hierarchies (`WITH RECURSIVE`), and complex window analytics with typed parameterized raw SQL (`Prisma.sql`, Drizzle `sql`, SQLAlchemy `text().bindparams()`).
   - Enforce SQLAlchemy `lazy="raise"` globally on relationships so accidental lazy loads fail loudly in CI instead of issuing silent queries in production.

## Quantitative & Structural Guardrails

- **Invariant `O(1)` Query Ceiling**: List/collection endpoints execute `<= 3` SQL statements (or `1 + M` fixed child batches) invariant between `N = 5` and `N = 50` rows.
- **Zero Cartesian Join Blowups**: `0` queries joining two or more independent `1:N` child tables in a single SQL `SELECT`.
- **Narrow Payload Projection**: `100%` of list endpoints over tables with wide columns (`> 12` columns or `JSONB`/`TEXT`/`BYTEA` blobs) specify explicit `select` / `load_only` / `only` field lists.
- **Bounded Connection Budget**: `max_replicas * (pool_size + max_overflow) <= 0.80 * db_max_connections`; acquire timeout `<= 5,000 ms`; PgBouncer transaction poolers explicitly disable prepared statement caches.
- **100% Parameterized Raw Escape Hatches**: `0` calls to `$queryRawUnsafe`, string-concatenated `raw()`, or unescaped f-strings in ORM raw-SQL blocks.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Executing `await prisma.item.findMany(...)`, `session.get(...)`, or `obj.related_set.all()` inside a `for`/`map`/`Promise.all` loop over parent rows.
- **Strictly Forbidden**: Eager-joining multiple sibling `one-to-many` collections (`joinedload(Order.items), joinedload(Order.shipments)`) in a single query, causing quadratic network serialization and duplicate memory hydration.
- **Strictly Forbidden**: Using `findMany()` without `take`/`limit` or counting rows via `(await repo.findAll()).length` instead of database-side `COUNT(*)` or cursor pagination.
- **Strictly Forbidden**: Leaving default SQLAlchemy `lazy="select"` or Django implicit FK traversals active without CI query-count assertions (`assertNumQueries` / query spy).
- **Strictly Forbidden**: Sharing a single module-level `DataLoader` instance across HTTP requests, leaking cached tenant records between users and serving stale data indefinitely.

## Progressive References & Worked Example

- Cross-ORM loading strategy matrix, Cartesian math, pool sizing formulas & PgBouncer flags: [references/orm-query-budget-and-pool-guide.md](references/orm-query-budget-and-pool-guide.md)
- Complete worked example (Prisma + SQLAlchemy 2.0 N+1 remediation with dual-scale query-count spy tests): [examples/prisma-sqlalchemy-n-plus-one-remediation.md](examples/prisma-sqlalchemy-n-plus-one-remediation.md)
