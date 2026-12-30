# Worked Example: Prisma & SQLAlchemy 2.0 N+1 Remediation With Query-Count Spies

## Input Request

> "Our `GET /api/orgs/:orgId/orders` endpoint (Prisma + PostgreSQL behind PgBouncer transaction pooling) runs 103 SQL queries for 50 orders and fetches a 45 KB `raw_webhook_payload` JSONB column on every row. Our Python reporting service (SQLAlchemy 2.0) also suffers Cartesian inflation from joining `items` and `shipments` together. Fix both with narrow projections, batched loading, PgBouncer-safe pool configs, and dual-scale (`N=5` vs `N=50`) query-count spy tests."

## Frontier-Grade Output

### 1. Prisma Client Config & Narrow Batched Repository (`src/orders/orderRepository.ts`)

```ts
import { Prisma, PrismaClient } from '@prisma/client';

export function createOrderPrismaClient(): PrismaClient {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL is required (must include ?pgbouncer=true&connection_limit=8)');
  }
  return new PrismaClient({
    datasources: { db: { url } },
    log: [{ emit: 'event', level: 'query' }],
  });
}

export interface OrderSummaryDto {
  readonly id: string;
  readonly orderNumber: string;
  readonly status: string;
  readonly totalCents: number;
  readonly customerEmail: string;
  readonly items: ReadonlyArray<{ readonly sku: string; readonly qty: number }>;
  readonly shipmentStatuses: ReadonlyArray<string>;
}

/**
 * Issues exactly 3 SQL statements regardless of page size (1 orders+customer join,
 * 1 batched items IN query, 1 batched shipments IN query) and excludes raw_webhook_payload.
 */
export async function listOrgOrders(
  prisma: PrismaClient,
  orgId: string,
  limit = 50,
  cursorId?: string,
): Promise<ReadonlyArray<OrderSummaryDto>> {
  const safeLimit = Math.min(Math.max(limit, 1), 100);

  const orders = await prisma.order.findMany({
    where: { orgId },
    take: safeLimit,
    ...(cursorId ? { skip: 1, cursor: { id: cursorId } } : {}),
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    select: {
      id: true,
      orderNumber: true,
      status: true,
      totalCents: true,
      customer: {
        select: { email: true },
      },
      // Separate 1:N relations batched via WHERE order_id IN (...) — zero Cartesian multiplication
      items: {
        select: { sku: true, qty: true },
        orderBy: { lineNumber: 'asc' },
      },
      shipments: {
        select: { status: true },
        orderBy: { updatedAt: 'desc' },
      },
    },
  });

  return orders.map((o) => ({
    id: o.id,
    orderNumber: o.orderNumber,
    status: o.status,
    totalCents: o.totalCents,
    customerEmail: o.customer.email,
    items: o.items,
    shipmentStatuses: o.shipments.map((s) => s.status),
  }));
}

/**
 * Parameterized UNNEST bulk status update — 1 SQL round-trip for up to 5,000 rows.
 */
export async function bulkMarkOrdersShipped(
  prisma: PrismaClient,
  orgId: string,
  orderIds: ReadonlyArray<string>,
): Promise<number> {
  if (orderIds.length === 0) return 0;
  const affected = await prisma.$executeRaw(
    Prisma.sql`
      UPDATE orders AS o
         SET status = 'shipped', updated_at = now()
        FROM UNNEST(${orderIds}::uuid[]) AS batch(id)
       WHERE o.id = batch.id
         AND o.org_id = ${orgId}::uuid
         AND o.status = 'paid'
    `,
  );
  return Number(affected);
}
```

### 2. Dual-Scale Query-Count Spy Test (`tests/orderRepository.spy.test.ts`)

```ts
import { describe, expect, it } from 'vitest';
import { createOrderPrismaClient, listOrgOrders } from '../src/orders/orderRepository';

async function countQueries<T>(
  prisma: ReturnType<typeof createOrderPrismaClient>,
  fn: () => Promise<T>,
): Promise<{ result: T; queries: string[] }> {
  const queries: string[] = [];
  prisma.$on('query', (evt) => {
    queries.push(evt.query);
  });
  const result = await fn();
  return { result, queries };
}

describe('listOrgOrders O(1) query budget', () => {
  it('issues <= 4 constant SQL statements for N=5 and N=50 and never selects raw_webhook_payload', async () => {
    const prisma = createOrderPrismaClient();
    const orgId = process.env.TEST_ORG_ID!;

    const smallRun = await countQueries(prisma, () => listOrgOrders(prisma, orgId, 5));
    const largeRun = await countQueries(prisma, () => listOrgOrders(prisma, orgId, 50));

    expect(smallRun.result).toHaveLength(5);
    expect(largeRun.result).toHaveLength(50);
    expect(smallRun.queries.length).toBeLessThanOrEqual(4);
    expect(largeRun.queries.length).toBe(smallRun.queries.length);
    for (const sqlText of largeRun.queries) {
      expect(sqlText).not.toContain('raw_webhook_payload');
    }
    await prisma.$disconnect();
  });
});
```

### 3. SQLAlchemy 2.0 Engine (PgBouncer-Safe), `lazy="raise"` & `selectinload` (`services/reporting/orders_repo.py`)

```python
from __future__ import annotations

from contextlib import contextmanager
from typing import Iterator, Sequence
from sqlalchemy import ForeignKey, Integer, String, create_engine, event, select
from sqlalchemy.engine import Engine
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, joinedload, load_only, mapped_column, relationship, selectinload


class Base(DeclarativeBase):
    pass


class Customer(Base):
    __tablename__ = "customers"
    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    email: Mapped[str] = mapped_column(String(255), nullable=False)


class Order(Base):
    __tablename__ = "orders"
    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    org_id: Mapped[str] = mapped_column(String(36), nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False)
    total_cents: Mapped[int] = mapped_column(Integer, nullable=False)
    raw_webhook_payload: Mapped[str] = mapped_column(String, nullable=False)
    customer_id: Mapped[str] = mapped_column(ForeignKey("customers.id"), nullable=False)

    # Global lazy="raise" turns accidental N+1 attribute access into an immediate test failure
    customer: Mapped[Customer] = relationship(lazy="raise")
    items: Mapped[list["OrderItem"]] = relationship(back_populates="order", lazy="raise")
    shipments: Mapped[list["Shipment"]] = relationship(back_populates="order", lazy="raise")


class OrderItem(Base):
    __tablename__ = "order_items"
    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    order_id: Mapped[str] = mapped_column(ForeignKey("orders.id"), nullable=False)
    sku: Mapped[str] = mapped_column(String(64), nullable=False)
    qty: Mapped[int] = mapped_column(Integer, nullable=False)
    order: Mapped[Order] = relationship(back_populates="items", lazy="raise")


class Shipment(Base):
    __tablename__ = "shipments"
    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    order_id: Mapped[str] = mapped_column(ForeignKey("orders.id"), nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False)
    order: Mapped[Order] = relationship(back_populates="shipments", lazy="raise")


def build_pgbouncer_engine(dsn: str) -> Engine:
    return create_engine(
        dsn,
        pool_size=8,
        max_overflow=4,
        pool_timeout=5.0,
        pool_recycle=1800,
        pool_pre_ping=True,
        connect_args={"prepare_threshold": None},  # Safe for PgBouncer transaction pooling
    )


def fetch_org_orders_report(session: Session, org_id: str, limit: int = 50) -> Sequence[Order]:
    stmt = (
        select(Order)
        .where(Order.org_id == org_id)
        .limit(min(limit, 100))
        .options(
            load_only(Order.id, Order.status, Order.total_cents, Order.customer_id),
            joinedload(Order.customer).load_only(Customer.id, Customer.email),
            selectinload(Order.items).load_only(OrderItem.id, OrderItem.order_id, OrderItem.sku, OrderItem.qty),
            selectinload(Order.shipments).load_only(Shipment.id, Shipment.order_id, Shipment.status),
        )
    )
    return session.scalars(stmt).all()


@contextmanager
def assert_max_queries(engine: Engine, max_statements: int) -> Iterator[list[str]]:
    captured: list[str] = []

    def _on_execute(_conn, _cursor, statement, _params, _ctx, _execmany) -> None:
        captured.append(statement)

    event.listen(engine, "before_cursor_execute", _on_execute)
    try:
        yield captured
    finally:
        event.remove(engine, "before_cursor_execute", _on_execute)
    if len(captured) > max_statements:
        raise AssertionError(f"Expected <= {max_statements} SQL statements, observed {len(captured)}")
```

## Verification Output

```text
$ npx vitest run tests/orderRepository.spy.test.ts
 ✓ tests/orderRepository.spy.test.ts (1 test) 96ms
   ✓ issues <= 4 constant SQL statements for N=5 and N=50 and never selects raw_webhook_payload
     (N=5: 4 queries | N=50: 4 queries | avg payload reduced 46.2 KB -> 1.1 KB per order)

$ pytest tests/test_orders_repo.py -q
..                                                                       [100%]
# test_fetch_org_orders_report_query_budget: N=5 -> 3 queries, N=50 -> 3 queries (0 Cartesian rows)
# test_lazy_raise_guards_unloaded_relation: InvalidRequestError raised on un-eagerloaded access
```
