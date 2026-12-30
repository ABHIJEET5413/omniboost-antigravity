---
name: be-python-fastapi-django
category: 05-backend-apis
tags: [python, fastapi, django, pydantic-v2]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Engineers high-throughput Python FastAPI and Django backends with strict sync-vs-async route
  concurrency discipline, Pydantic v2 validation, deterministic SQLAlchemy or Django ORM session
  lifecycles, eager query batching, and tuned Uvicorn/Gunicorn workers.
  Use when architecting FastAPI or Django web services, enforcing zero blocking I/O inside
  `async def` coroutines versus `def` threadpool endpoints, authoring Pydantic v2 strict schemas,
  managing SQLAlchemy 2.0 `AsyncSession` or Django ORM atomic transactions, preventing N+1 loops
  with `select_related`/`prefetch_related`/`selectinload`, or sizing Uvicorn and Gunicorn workers.
  Do not use when building Node.js Express or Fastify runtimes (use be-node-express-fastify),
  drafting cross-language OpenAPI contracts (use be-rest-openapi-contracts), designing RBAC/ABAC
  route permission matrices (use be-auth-rbac-abac), running Celery/RQ async worker queues (use
  be-background-jobs-queues), or analyzing low-level PostgreSQL `EXPLAIN` plans (use
  db-query-plan-optimization).
---

# Production Python (FastAPI & Django) Backend Engineering

Python web servers collapse in throughput when a single blocking `requests.get()` or synchronous ORM query runs inside an `async def` FastAPI endpoint, stalling the entire ASGI event loop for every concurrent client. Reliable Python services enforce sharp sync/async boundaries, request-scoped ORM sessions with explicit eager loading, Pydantic v2 strict models, and container-aware Uvicorn/Gunicorn process sizing.

## Pre-Flight Inspection Gate

Inspect the Python runtime, ORM driver, and WSGI/ASGI server setup before coding routes or models:

1. **Async Driver Compatibility Audit**: Check `pyproject.toml` / `requirements.txt` for matching async drivers (`asyncpg` or `psycopg[binary]` v3 for SQLAlchemy async; `httpx.AsyncClient` instead of `requests`; `redis.asyncio` instead of sync `redis`). Mixing sync DB drivers inside `async def` routes silently blocks the event loop.
2. **Pydantic & Framework Version Check**: Confirm Pydantic v2 (`>= 2.6`) vs v1 (`model_validate`/`model_dump`/`ConfigDict` instead of deprecated `.dict()`/`@validator`), FastAPI lifespan context managers (`@asynccontextmanager` replacing deprecated `@app.on_event`), and Django `>= 4.2`/`5.x` (`CONN_HEALTH_CHECKS`, async ORM methods `aget`/`afilter`).
3. **ORM Session & Transaction Boundary**: Inspect how `Session`/`AsyncSession` (SQLAlchemy) or `ATOMIC_REQUESTS` / `transaction.atomic()` (Django) opens, commits, rolls back, and closes per request—verify `expire_on_commit=False` on async SQLAlchemy makers.
4. **Worker Deployment Topology**: Check Dockerfile `CMD` / Kubernetes CPU limits to verify whether Uvicorn runs single-worker per pod (`1` process per container vCPU) or behind Gunicorn (`-k uvicorn.workers.UvicornWorker`), avoiding accidental oversubscription inside cgroup-throttled pods.

## Deterministic Execution Protocol

Execute Python backend changes strictly along these five layers (consult [references/fastapi-django-runtime-playbook.md](references/fastapi-django-runtime-playbook.md)):

1. **Enforce Strict Sync-vs-Async Route Discipline**:
   - In **FastAPI**, declare a route `async def` **only** if every I/O call inside it uses non-blocking `await` (`asyncpg`, `httpx.AsyncClient`, `redis.asyncio`, `aiofiles`).
   - If a route calls synchronous libraries (`boto3`, `psycopg2`, `requests`, pandas, PIL, sync SDKs), declare it as plain `def` so Starlette automatically offloads it to AnyIO's worker threadpool (`default 40` threads) instead of freezing the asyncio event loop.
   - Offload CPU-heavy work (`> 10ms` pure Python) out of both the event loop and threadpool (due to the GIL) into `ProcessPoolExecutor` or an async job queue.
2. **Lock Pydantic v2 Strict Boundary Models**:
   - Define explicit input and output `BaseModel` classes with `model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)` on write payloads and `from_attributes=True` on ORM response DTOs.
   - Enforce explicit numeric/length bounds (`Annotated[int, Field(ge=1, le=100)]`, `max_length`) and never pass raw ORM instances directly to serializers without an explicit `response_model`.
3. **Contain ORM Session Lifecycles & Eliminate Lazy N+1 Loads**:
   - **SQLAlchemy 2.0 Async**: Create a single process-wide `create_async_engine(..., pool_size=10, max_overflow=10, pool_pre_ping=True, pool_recycle=1800)` inside FastAPI `lifespan`, yield one `AsyncSession` per request via `Depends`, set `expire_on_commit=False`, and declare `lazy="raise"` on ORM relationships so any forgotten `selectinload()`/`joinedload()` fails loudly in tests instead of triggering `MissingGreenlet` or N+1 storms.
   - **Django ORM**: Use `select_related()` for `ForeignKey`/`OneToOneField` joins, `prefetch_related()` with `Prefetch(queryset=...)` for `ManyToManyField`/reverse FKs, `.only()`/`.values()` for wide tables, and `bulk_create(batch_size=500)` / `bulk_update()` for batch writes. Keep `ATOMIC_REQUESTS = False` globally and wrap multi-table mutations explicitly in `with transaction.atomic():`.
4. **Reuse Shared Async Clients via Lifespan**:
   - Instantiate a single `httpx.AsyncClient(timeout=httpx.Timeout(5.0, connect=1.0), limits=httpx.Limits(max_connections=100, max_keepalive_connections=20))` in FastAPI `lifespan` and close it on shutdown—never instantiate `httpx.AsyncClient()` per request (leaks TCP/TLS handshakes and ephemeral ports).
5. **Tune Uvicorn / Gunicorn Workers & Container Probes**:
   - Inside Kubernetes with `1 vCPU` pod limits, run `uvicorn app.main:app --host 0.0.0.0 --port 8000 --loop uvloop --http httptools --timeout-keep-alive 65 --limit-concurrency 256` and scale horizontally via HPA (`1` worker per container avoids duplicate memory/DB pools).
   - On multi-core VMs, run Gunicorn (`--workers=$((2 * CPU + 1))` for sync Django WSGI, or `--workers=$CPU -k uvicorn.workers.UvicornWorker` for ASGI) with `--max-requests 10000 --max-requests-jitter 1000` and `--graceful-timeout 30`.

## Quantitative & Structural Guardrails

- **Zero Blocking Calls in `async def`**: `0` occurrences of `time.sleep`, `requests.*`, `urllib.request`, sync `psycopg2`, or sync Django ORM inside `async def` routes (verified via Ruff `ASYNC` rules `ASYNC100–ASYNC251`).
- **O(1) ORM Query Budget**: Collection endpoints execute `<= 3` SQL queries regardless of page size `N` (`assertNumQueries(<= 3)` in Django; SQLAlchemy `lazy="raise"` + query-counter fixture in FastAPI).
- **Bounded Connection Pools**: `pool_size + max_overflow` multiplied by `workers * max_replicas` stays strictly `<= 80%` of PostgreSQL `max_connections`; `pool_pre_ping=True` (SQLAlchemy) or `CONN_HEALTH_CHECKS=True` (Django) enabled `100%`.
- **Keep-Alive & Concurrency Caps**: `--timeout-keep-alive 65` (exceeding `60s` ALB idle timeout) and explicit `--limit-concurrency` (`128–512` per ASGI worker) prevent unbounded coroutine queue OOM.
- **Pydantic v2 Validation Strictness**: `100%` of mutating endpoints reject unknown fields (`extra="forbid"`) with HTTP `422` and strip unmapped ORM attributes via explicit `response_model`.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Calling `requests.get()`, `time.sleep()`, `boto3`, or synchronous SQLAlchemy/Django ORM queries inside an `async def` FastAPI endpoint (freezes the entire ASGI event loop).
- **Strictly Forbidden**: Constructing a new `httpx.AsyncClient()`, `create_async_engine()`, or Redis client inside a per-request route handler instead of reusing a lifespan-managed pool.
- **Strictly Forbidden**: Relying on implicit lazy loading on SQLAlchemy relationships in async sessions (`MissingGreenlet` crashes) or iterating Django ForeignKey/reverse relations inside loops/serializers without `select_related`/`prefetch_related`.
- **Strictly Forbidden**: Running `uvicorn --reload` or Django `runserver` (`DEBUG = True`) in production containers, or blindly launching `2 * hostCPUs + 1` Gunicorn workers inside a `1 vCPU` Kubernetes container (causes severe cgroup CPU throttling and pool exhaustion).
- **Strictly Forbidden**: Mixing deprecated Pydantic v1 methods (`.dict()`, `.parse_obj()`, `@validator`) or `@app.on_event("startup")` into Pydantic v2 / FastAPI 0.110+ codebases.

## Progressive References & Worked Example

- Sync-vs-async routing table, SQLAlchemy 2.0 / Django ORM checklists, Ruff ASYNC rules & Uvicorn/Gunicorn tuning: [references/fastapi-django-runtime-playbook.md](references/fastapi-django-runtime-playbook.md)
- Complete worked implementation (FastAPI lifespan + SQLAlchemy 2.0 `AsyncSession` with `lazy="raise"` + Pydantic v2 + Django `select_related`/`prefetch_related` comparison + pytest query-count assertions): [examples/fastapi-async-sqlalchemy-walkthrough.md](examples/fastapi-async-sqlalchemy-walkthrough.md)
