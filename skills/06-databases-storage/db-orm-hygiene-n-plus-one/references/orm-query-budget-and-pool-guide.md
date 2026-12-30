# ORM Query Budget, Loading Strategy & Connection Pool Reference

Cross-framework reference for eliminating N+1 queries, avoiding Cartesian join blowups, projecting narrow column sets, configuring connection pools behind PgBouncer, and deploying parameterized raw SQL escape hatches.

## 1. Cross-ORM Eager Loading & Spy Matrix

| ORM / Framework | Default N+1 Trap | Many-to-One (1 SQL `JOIN`) | One-to-Many (Batched `IN`/`ANY`) | Narrow Column Projection | Automated Query-Count Spy |
| --- | --- | --- | --- | --- | --- |
| **Prisma v5/v6** | Looping `findUnique` / `findMany` per parent | `include` + `relationLoadStrategy: 'join'` | Default `include: { items: true }` (batches `WHERE id IN (...)`) | `select: { id: true, totalCents: true }` | `prisma.$on('query', fn)` with `log: [{ emit: 'event', level: 'query' }]` |
| **Drizzle ORM** | `Promise.all(rows.map(r => db.select()...))` | `db.select({ ... }).from(a).innerJoin(b, ...)` | `db.query.orders.findMany({ with: { items: true } })` or `inArray(col, ids)` | Explicit column map in `db.select({ id: orders.id })` | Custom `logger: { logQuery(q) { counter++; } }` |
| **SQLAlchemy 2.0** | `relationship(lazy="select")` (default!) | `options(joinedload(Order.customer))` | `options(selectinload(Order.items))` + model default `lazy="raise"` | `options(load_only(Order.id, Order.status))` or `select(Order.id, ...)` | `event.listen(engine, "before_cursor_execute", counter)` |
| **Django ORM** | Accessing `order.customer` or `order.items.all()` in serializer | `select_related("customer")` | `prefetch_related(Prefetch("items", queryset=...))` | `.only("id", "status")` or `.values("id", "status")` | `self.assertNumQueries(2)` or `CaptureQueriesContext(connection)` |
| **TypeORM** | `relations` omitted + `Promise<T>` lazy properties | `leftJoinAndSelect` for single `ManyToOne` | Separate `In(parentIds)` batch query or `relationLoadStrategy: 'query'` | `.select(["o.id", "o.status"])` | Custom `Logger.logQuery` spy attached to `DataSource` |

## 2. Cartesian Explosion Math: Why Multiple `LEFT JOIN`s Fail

Consider fetching `50` orders, each with `20` line items and `15` shipment events:

| Strategy | SQL Statements | Rows Returned Over Wire | Memory / Deserialization Cost |
| --- | --- | --- | --- |
| Naive N+1 loop | `1 + 50 + 50 = 101` | `50 + 1,000 + 750 = 1,800` | `101` network RTTs (`> 100 ms` latency even at `1 ms` RTT) |
| Dual `LEFT JOIN` eager load | `1` | `50 × 20 × 15 = 15,000` | `8.3x` wire amplification; ORM deduplicates `15,000` tuples in CPU/RAM |
| Batched `IN` / `selectinload` | `3` (`orders`, `items`, `events`) | `50 + 1,000 + 750 = 1,800` | `3` RTTs, zero duplicate parent rows, linear `O(P + C1 + C2)` |

**Rule of thumb**: Use `JOIN` for `N:1` and `1:1` relations; use batched `IN` / `ANY` (`selectinload`, `prefetch_related`, manual `inArray`) for every `1:N` or `M:N` relation when `>= 2` sibling collections or `LIMIT`/`OFFSET` pagination on the parent table are involved.

## 3. Connection Pool Sizing & PgBouncer Compatibility

### Direct Connection Formula (No External Pooler)

```text
app_pool_max = floor((db_max_connections - reserved_super_and_repl) / max_autoscale_replicas)
```

- Example: `db_max_connections = 200`, `reserved = 20` (migrations, metrics, superuser), `max_autoscale_replicas = 15` -> `app_pool_max <= 12` per replica (`pool_size = 8`, `max_overflow = 4`).
- Never leave SQLAlchemy defaults (`pool_size=5, max_overflow=10` = `15` conns) or Prisma defaults (`num_cpus * 2 + 1`) unverified across `30` Kubernetes pods (`30 × 15 = 450` -> `FATAL: sorry, too many clients already`).

### PgBouncer Transaction-Mode Checklist

| Driver / ORM | Required Setting for PgBouncer `pool_mode = transaction` | Symptom If Missing |
| --- | --- | --- |
| **Prisma** | Append `?pgbouncer=true&connection_limit=10` to `DATABASE_URL`; keep separate `DIRECT_URL` for migrations | `ERROR: prepared statement "s0" already exists` |
| **SQLAlchemy + `psycopg` (v3)** | `connect_args={"prepare_threshold": None}` | Intermittent `DuplicatePreparedStatement` under load |
| **SQLAlchemy + `asyncpg`** | `connect_args={"statement_cache_size": 0, "prepared_statement_cache_size": 0}` | `InvalidSQLStatementNameError` on connection reuse |
| **Django** | `CONN_MAX_AGE = 0` or `DISABLE_SERVER_SIDE_CURSORS = True` | `cursor "_django_curs_..." does not exist` |
| **node-postgres (`pg`)** | Avoid named prepared statements (`query({ name: ... })`) on pooled connections | Prepared statement collision across tenants |

## 4. Parameterized Raw SQL Escape Hatch Criteria

Drop cleanly from ORM query builders to typed parameterized SQL whenever the workload matches any of these profiles:

1. **Bulk Upserts (`> 100` rows)**: Use `INSERT INTO table (col1, col2) SELECT * FROM UNNEST($1::uuid[], $2::int[]) ON CONFLICT (col1) DO UPDATE ...` (1 round-trip, constant plan cache entry regardless of batch size).
2. **Top-K Per Group**: Use `CROSS JOIN LATERAL (SELECT ... WHERE child.parent_id = parent.id ORDER BY created_at DESC LIMIT 3)` instead of loading all child rows and slicing in JS/Python.
3. **Recursive Trees / Bill of Materials**: Use `WITH RECURSIVE` with depth cap (`WHERE depth < 20`) instead of `D` sequential ORM round-trips.
4. **Existence & Count Probes**: Use `SELECT EXISTS(SELECT 1 FROM ... WHERE ...)` rather than `findFirst()` fetching 25 columns just to coerce to boolean.
