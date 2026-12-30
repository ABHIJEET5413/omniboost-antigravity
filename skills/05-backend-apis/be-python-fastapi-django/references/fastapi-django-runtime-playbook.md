# FastAPI & Django Production Runtime, ORM & Worker Tuning Playbook

## 1. FastAPI `def` vs `async def` Execution Decision Table

| Workload Inside Route | Correct Signature | Execution Context | Why |
| --- | --- | --- | --- |
| `await session.execute(...)` (`asyncpg`), `await httpx_client.get(...)` | `async def` | Single-threaded `uvloop`/`asyncio` loop | Maximal concurrency (`1,000+` concurrent I/O waits, low RAM) |
| Sync `psycopg2`, `requests`, `boto3`, sync SQLAlchemy `Session` | `def` (sync) | Starlette AnyIO worker threadpool (`40` threads default) | Keeps asyncio loop responsive while blocking threads wait on sockets |
| Mixed: mostly async + one unavoidable sync SDK call | `async def` + `await anyio.to_thread.run_sync(fn)` | Async loop + bounded threadpool offload | Avoids blocking the loop without sacrificing async pooling elsewhere |
| Pure Python CPU (`> 10ms`: crypto, Pandas, PDF rendering) | `async def` + `ProcessPoolExecutor` or queue | Separate OS process (escapes Python GIL) | Threadpool still contends on GIL and degrades latency for all routes |

### Mandatory Ruff Lint Rules for Async Safety (`pyproject.toml`)
```toml
[tool.ruff.lint]
select = ["E", "F", "I", "UP", "B", "ASYNC", "S"]
# ASYNC109 (timeout param), ASYNC210 (sync http), ASYNC220-222 (sync subprocess),
# ASYNC230 (blocking open()), ASYNC251 (time.sleep inside async def)
```

## 2. SQLAlchemy 2.0 Async vs Django 5.x ORM Integrity Checklist

| Concern | SQLAlchemy 2.0 (`AsyncSession`) | Django 5.x ORM |
| --- | --- | --- |
| N+1 prevention | `selectinload(Parent.children)` / `joinedload(Child.parent)` | `select_related("parent")` (JOIN) / `prefetch_related("children")` (`IN`) |
| Hard N+1 guard in tests | `relationship(..., lazy="raise")` on every model | `with self.assertNumQueries(2):` in Django `TestCase` |
| Stale connection recovery | `create_async_engine(..., pool_pre_ping=True, pool_recycle=1800)` | `CONN_MAX_AGE = 60` + `CONN_HEALTH_CHECKS = True` |
| Post-commit attribute reads | `async_sessionmaker(expire_on_commit=False)` | Explicit `.refresh_from_db()` only when triggers mutate columns |
| Transaction boundary | Request dependency yields session; explicit `async with session.begin():` for writes | `ATOMIC_REQUESTS = False`; explicit `with transaction.atomic():` around multi-step writes |
| Bulk inserts / updates | `session.execute(insert(Model), rows)` (`<= 1000` rows/chunk) | `Model.objects.bulk_create(objs, batch_size=500)` |

### Django `Prefetch` Safe Filtering Pattern
```python
from django.db.models import Prefetch

active_items = OrderItem.objects.filter(cancelled=False).only("id", "order_id", "sku", "qty")
orders = (
    Order.objects.select_related("customer")
    .prefetch_related(Prefetch("items", queryset=active_items, to_attr="active_items"))
    .only("id", "status", "created_at", "customer__id", "customer__email")
    .order_by("-created_at")[:50]
)
```
This executes exactly `2` SQL queries regardless of whether `50` orders have `50` or `500` items.

## 3. Pydantic v2 Performance & Strictness Patterns

- **Avoid v1 migration traps**: Replace `.dict()` with `.model_dump()`, `.parse_obj()` with `.model_validate()`, `class Config:` with `model_config = ConfigDict(...)`, and `@validator` with `@field_validator` / `@model_validator`.
- **Serialize fast**: Use `model.model_dump_json()` (Rust `pydantic-core` JSON serializer, `5x–10x` faster than Python `json.dumps(model.model_dump())`).
- **Forbid mass assignment**: Set `ConfigDict(extra="forbid")` on every request body schema so unexpected client fields (`is_admin`, `tenant_id`) fail immediately with HTTP `422`.
- **Validate lists & pagination tightly**: Always cap collection limits (`Annotated[int, Field(ge=1, le=100)]`) and string sizes (`max_length=255`).

## 4. Uvicorn & Gunicorn Worker Sizing Formulas

| Deployment Target | Server Command | Worker Formula | Critical Flags |
| --- | --- | --- | --- |
| Kubernetes Pod (`1 vCPU`, ASGI FastAPI) | `uvicorn app.main:app` | `1` worker/pod (scale via HPA replicas) | `--loop uvloop --http httptools --timeout-keep-alive 65 --limit-concurrency 256` |
| Multi-core VM (`N` vCPUs, ASGI FastAPI) | `gunicorn app.main:app -k uvicorn.workers.UvicornWorker` | `workers = N` (up to `2 * N` if pure I/O) | `--graceful-timeout 30 --keep-alive 65 --max-requests 20000 --max-requests-jitter 2000` |
| Multi-core VM (`N` vCPUs, WSGI Django sync) | `gunicorn config.wsgi:application` | `workers = 2 * N + 1` (or `gthread`: `workers = N`, `threads = 4`) | `--timeout 30 --graceful-timeout 30 --keep-alive 65 --worker-tmp-dir /dev/shm` |

### Why `--worker-tmp-dir /dev/shm` Matters in Docker
Gunicorn's worker heartbeat writes to `/tmp` on disk; inside Docker overlay filesystems, disk I/O jitter can stall heartbeats and trigger spurious worker SIGKILLs. Pointing `--worker-tmp-dir /dev/shm` places heartbeat files in RAM.

## 5. Production Readiness & Pool Budget Formula

Verify before deploying that total worst-case DB connections stay below PostgreSQL limits:
```text
totalDbConns = maxReplicas * workersPerReplica * (pool_size + max_overflow)
invariant    : totalDbConns <= floor(pgMaxConnections * 0.80)
```
Example: `10` pods * `1` Uvicorn worker * `(pool_size=10 + max_overflow=5)` = `150` max connections (safely under `80%` of a `250`-connection Postgres instance, or routed through PgBouncer transaction pooling with `statement_cache_size=0` for `asyncpg`).
