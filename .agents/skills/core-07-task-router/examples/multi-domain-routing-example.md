# Worked Example: Multi-Domain Task Routing (`core-07-task-router`)

## Input Request

> "Our repo has a Next.js App Router frontend, a FastAPI backend with PostgreSQL, and a background Python worker that embeds PDFs into pgvector for RAG search. Users report slow search responses (> 3s) and occasional cross-tenant document leaks when two organizations upload files with the same filename. Plan our workflow and pick the exact skills we should activate without bloating context."

---

## Frontier-Grade Output (`Routing Plan`)

### 1. Pre-Flight Repository Fingerprint
- **Detected Manifests**: `apps/web/package.json` (Next.js 15), `apps/api/pyproject.toml` (FastAPI + SQLAlchemy + pgvector), `docker-compose.yml` (Postgres 16 + Redis 7).
- **Blast Radius**: `5–7` files across SQL schema/indexes, pgvector query filter, FastAPI auth dependency, and integration tests. Contains a **P0 Security Defect** (cross-tenant document leak) AND a **Performance Defect** (p95 > 3s search).

### 2. Selected Execution Track
- **Hybrid Track B -> Track A Seam**:
  1. Treat the active cross-tenant leak and > 3s latency as **Track B (Scientific Bug Fast-Path)** first so both defects are reproduced with failing tests before touching production code (`core-04-root-debugger`).
  2. Because adding a composite tenant filter + HNSW/IVFFlat index requires a zero-downtime migration and contract check, lock the index/migration plan in `docs/SPEC.md` (`core-01-deep-architect`) before applying atomic patches (`core-03-spec-builder`) and an adversarial security audit (`core-05-adversarial-qa`).

### 3. Minimal Active Skill Set (10 Skills Total — Strictly <= 18 Ceiling)

| Role | Skill ID | Assigned File Scope | Why Activated |
| --- | --- | --- | --- |
| Core | `core-01-deep-architect` | `docs/SPEC.md` | Lock tenant-isolation invariant & index migration plan |
| Core | `core-03-spec-builder` | All code diffs (`<= 3` files/cycle) | Atomic patches + zero-stub guarantee |
| Core | `core-04-root-debugger` | Reproducer + `EXPLAIN ANALYZE` | Prove leak & 3s scan before editing source |
| Core | `core-05-adversarial-qa` | `docs/AUDIT_REPORT.md` | Verify IDOR/tenant isolation & query latency |
| Core | `core-06-state-keeper` | `PROJECT_STATE.md` | Checkpoint post-fix state (< 120 lines) |
| Domain | `be-multi-tenancy-isolation` | `apps/api/src/search/` | Enforce mandatory `tenant_id` scoping on every read/write |
| Domain | `ai-rag-chunking-retrieval` | `apps/worker/src/ingest.py` | Fix document key namespacing (`tenant_id/doc_id/chunk`) & hybrid retrieval |
| Domain | `db-vector-hybrid-search` | `db/migrations/` | Add filtered pgvector HNSW/BM25 index & inspect `EXPLAIN (ANALYZE, BUFFERS)` |
| Domain | `db-zero-downtime-migrations` | `db/migrations/` | `CREATE INDEX CONCURRENTLY` without table-locking live traffic |
| Domain | `qa-integration-contract-tests` | `apps/api/tests/` | Permanent cross-tenant isolation & p95 latency regression tests |

### 4. Exact CLI Command for Surgical Install
```bash
node cli/install.mjs install --workspace --bundle core
node cli/install.mjs add be-multi-tenancy-isolation ai-rag-chunking-retrieval db-vector-hybrid-search db-zero-downtime-migrations qa-integration-contract-tests --workspace
```

### 5. Lazy-Load Trigger & Conflict-Resolution Schedule
| Milestone | Files Modified (<= 3 per cycle) | Lazy-Loaded Reference Activated | Strictest Guardrail Applied |
| --- | --- | --- | --- |
| M1 — Reproducer | `apps/api/tests/test_tenant_search.py` | `core-04` failure taxonomy | Observed failing cross-tenant retrieval + `EXPLAIN ANALYZE` Seq Scan |
| M2 — Migration | `db/migrations/018_tenant_vector_idx.sql` | `db-zero-downtime-migrations` | `CREATE INDEX CONCURRENTLY` outside tx block; zero live table lock |
| M3 — Ingest & Query | `apps/worker/src/ingest.py`, `apps/api/src/search/repo.py` | `be-multi-tenancy-isolation` | Mandatory `WHERE tenant_id = :ctx_tenant_id` derived from verified JWT |
| M4 — Audit & State | `docs/AUDIT_REPORT.md`, `PROJECT_STATE.md` | `core-05` adversarial checklist | `0` leaked chunks, p95 `< 150 ms`, `node cli/verify.mjs` exit `0` |

### 6. Immediate Next Step & Verification Gate
- **Next Mode**: Activate `core-04-root-debugger` + `be-multi-tenancy-isolation` to run a failing integration test reproducing cross-tenant retrieval when Tenant A and Tenant B upload `report.pdf`, plus `EXPLAIN (ANALYZE, BUFFERS)` on the slow vector query.
- **Exit Gate**: Cross-tenant test returns `0` leaked chunks, vector query p95 `< 150 ms`, `pytest` exits `0`, and `node cli/verify.mjs` exits `0`.
