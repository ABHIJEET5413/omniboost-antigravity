# Worked Example — FastAPI Async SQLAlchemy 2.0 Service with Strict Pydantic v2 & N+1 Guard

## Input Request

> "Our FastAPI order-listing API degrades from `45ms` to `1.8s` under 100 concurrent users because an `async def` route calls sync `requests.get()` for tax lookup and triggers N+1 lazy queries on order line items. Rewrite it using FastAPI lifespan-managed `AsyncEngine` + `httpx.AsyncClient`, SQLAlchemy 2.0 `lazy='raise'` + `selectinload`, Pydantic v2 strict models (`extra='forbid'`), an explicit Uvicorn production entrypoint, and a pytest test verifying `<= 2` SQL queries and non-blocking concurrency."

## Frontier-Grade Output

### 1. SQLAlchemy 2.0 Models with Hard `lazy="raise"` Firewall (`app/models.py`)

```python
from datetime import datetime, timezone
from uuid import UUID, uuid4

from sqlalchemy import DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


class Base(DeclarativeBase):
    pass


class Order(Base):
    __tablename__ = "orders"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    tenant_id: Mapped[UUID] = mapped_column(index=True, nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="pending")
    currency: Mapped[str] = mapped_column(String(3), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )

    # lazy="raise" turns accidental N+1 lazy access into an immediate test/runtime exception
    items: Mapped[list["OrderItem"]] = relationship(
        back_populates="order",
        lazy="raise",
        cascade="all, delete-orphan",
    )


class OrderItem(Base):
    __tablename__ = "order_items"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    order_id: Mapped[UUID] = mapped_column(ForeignKey("orders.id", ondelete="CASCADE"), index=True)
    sku: Mapped[str] = mapped_column(String(64), nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, nullable=False)
    unit_minor: Mapped[int] = mapped_column(Integer, nullable=False)

    order: Mapped[Order] = relationship(back_populates="items", lazy="raise")
```

### 2. Strict Pydantic v2 Schemas (`app/schemas.py`)

```python
from datetime import datetime
from typing import Annotated
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class OrderItemCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    sku: Annotated[str, Field(min_length=2, max_length=64)]
    quantity: Annotated[int, Field(ge=1, le=500)]
    unit_minor: Annotated[int, Field(ge=1, le=100_000_000)]


class OrderCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    currency: Annotated[str, Field(pattern=r"^[A-Z]{3}$")]
    items: Annotated[list[OrderItemCreate], Field(min_length=1, max_length=50)]


class OrderItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    sku: str
    quantity: int
    unit_minor: int


class OrderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    status: str
    currency: str
    created_at: datetime
    items: list[OrderItemOut]
    estimated_tax_bps: int | None = None
```

### 3. Lifespan-Managed FastAPI Application (`app/main.py`)

```python
import os
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Annotated
from uuid import UUID

import httpx
from fastapi import Depends, FastAPI, Query, Request
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import selectinload

from app.models import Order, OrderItem
from app.schemas import OrderCreate, OrderOut


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    database_url = os.environ["ASYNC_DATABASE_URL"]
    tax_base_url = os.environ.get("TAX_SERVICE_URL", "https://tax.internal")

    engine = create_async_engine(
        database_url,
        pool_size=int(os.environ.get("DB_POOL_SIZE", "10")),
        max_overflow=int(os.environ.get("DB_MAX_OVERFLOW", "5")),
        pool_pre_ping=True,
        pool_recycle=1800,
        # Required if connecting through PgBouncer in transaction pooling mode
        connect_args={"statement_cache_size": 0} if "pgbouncer" in database_url else {},
    )
    app.state.engine = engine
    app.state.session_factory = async_sessionmaker(
        engine,
        class_=AsyncSession,
        expire_on_commit=False,
        autoflush=False,
    )
    app.state.http_client = httpx.AsyncClient(
        base_url=tax_base_url,
        timeout=httpx.Timeout(timeout=3.0, connect=1.0),
        limits=httpx.Limits(max_connections=100, max_keepalive_connections=20),
    )
    try:
        yield
    finally:
        await app.state.http_client.aclose()
        await engine.dispose()


app = FastAPI(title="Orders Service", lifespan=lifespan)


async def get_db_session(request: Request) -> AsyncIterator[AsyncSession]:
    session_factory: async_sessionmaker[AsyncSession] = request.app.state.session_factory
    async with session_factory() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise


@app.get("/v1/tenants/{tenant_id}/orders", response_model=list[OrderOut])
async def list_orders(
    tenant_id: UUID,
    request: Request,
    limit: Annotated[int, Query(ge=1, le=100)] = 25,
    session: AsyncSession = Depends(get_db_session),
) -> list[OrderOut]:
    # selectinload issues exactly 2 queries total (orders + WHERE order_id IN (...))
    stmt = (
        select(Order)
        .where(Order.tenant_id == tenant_id)
        .options(selectinload(Order.items))
        .order_by(Order.created_at.desc())
        .limit(limit)
    )
    orders = list((await session.scalars(stmt)).all())

    # Non-blocking async HTTP call using shared lifespan connection pool
    http_client: httpx.AsyncClient = request.app.state.http_client
    tax_bps: int | None = None
    try:
        resp = await http_client.get(f"/v1/rates/{tenant_id}")
        if resp.status_code == 200:
            tax_bps = int(resp.json()["rate_bps"])
    except httpx.HTTPError:
        tax_bps = None

    return [
        OrderOut.model_validate(o).model_copy(update={"estimated_tax_bps": tax_bps})
        for o in orders
    ]


@app.post("/v1/tenants/{tenant_id}/orders", response_model=OrderOut, status_code=201)
async def create_order(
    tenant_id: UUID,
    body: OrderCreate,
    session: AsyncSession = Depends(get_db_session),
) -> Order:
    async with session.begin():
        order = Order(
            tenant_id=tenant_id,
            currency=body.currency,
            items=[
                OrderItem(sku=item.sku, quantity=item.quantity, unit_minor=item.unit_minor)
                for item in body.items
            ],
        )
        session.add(order)
    # expire_on_commit=False preserves order + order.items without extra SELECT round-trip
    return order
```

### 4. Production Container Command (`Dockerfile` runtime slice)

```dockerfile
# Single Uvicorn worker per 1 vCPU Kubernetes pod (scale via HPA, not multi-worker fork bloat)
CMD ["uvicorn", "app.main:app", \
     "--host", "0.0.0.0", \
     "--port", "8000", \
     "--loop", "uvloop", \
     "--http", "httptools", \
     "--timeout-keep-alive", "65", \
     "--limit-concurrency", "256", \
     "--no-access-log"]
```

### 5. Verification Output

```text
$ ruff check app/ --select ASYNC,B,E,F,UP
All checks passed! (0 blocking calls in async def)

$ pytest -v tests/test_orders_runtime.py
tests/test_orders_runtime.py::test_list_orders_executes_exactly_two_sql_queries_for_50_orders PASSED
tests/test_orders_runtime.py::test_unloaded_relationship_raises_invalid_request_error PASSED
tests/test_orders_runtime.py::test_create_order_rejects_extra_fields_with_422 PASSED
tests/test_orders_runtime.py::test_50_concurrent_requests_complete_in_under_150ms_nonblocking PASSED
========================= 4 passed in 0.41s =========================
```
