# Database Migrations, Query Performance & Accessible UI Checklist

## 1. Zero-Downtime Transactional Migrations

- **Additive First (Expand-and-Contract)**:
  1. Add new columns as nullable or with lightweight default values.
  2. Backfill data in bounded batches (e.g., 1,000–5,000 rows per transaction) so table locks do not stall live requests.
  3. Deploy application code reading/writing the new column.
  4. Apply `NOT NULL` (`NOT VALID` -> `VALIDATE CONSTRAINT` in PostgreSQL) and drop legacy columns only in a later release.
- **Reversible Scripts**: Every migration pairs an `.up.sql` and `.down.sql` tested via `migrate -> rollback -> migrate` in CI.
- **Concurrent Index Builds**: On large live PostgreSQL tables, use `CREATE INDEX CONCURRENTLY` outside a transaction block to avoid blocking writes.

## 2. N+1 Query Detection & Prevention

Common N+1 traps in ORMs (Prisma, Drizzle, SQLAlchemy, TypeORM, Django):
- Accessing lazy-loaded relations (`invoice.items`, `user.roles`) inside a `for` loop or template serializer.
- Calling `await repo.findById(id)` inside `Promise.all(rows.map(...))` — firing `N` parallel DB connections simultaneously exhausts the connection pool even faster than sequential loops!

**Fix Patterns**:
- SQL: Fetch parents first, collect IDs, fetch children in a single batched query (`WHERE parent_id = ANY($1)`), and group in an in-memory `Map`.
- ORM: Explicitly declare eager loading (`include`, `joinedload` / `selectinload`, `with: { items: true }`).
- Test Gate: Attach a query counter spy in integration tests and assert `queries.length <= 3` when rendering 50 parent records.

## 3. Frontend Performance, State & Accessibility Checklist

Every production web component or page must pass these checks:
- **Four Explicit Async States**:
  - *Loading*: Skeleton placeholders preserving layout height (preventing Cumulative Layout Shift / CLS) with `aria-busy="true"`.
  - *Empty*: Friendly explanation + primary next action button.
  - *Error*: Human-readable message + Retry action; never expose raw JSON/stack traces.
  - *Success*: Complete responsive view tested across mobile (`375px`), tablet (`768px`), and desktop (`1280px`).
- **Accessibility (WCAG 2.1 AA Baseline)**:
  - Semantic landmarks (`<main>`, `<nav>`, `<header>`), real `<button>`/`<a>` elements (no `<div onClick>`), visible focus rings, `<label htmlFor>` on every form field, and `aria-live="polite"` for async toast/error banners.
- **Mutation UX Safety**:
  - Disable submit buttons while an async mutation is in flight (`isSubmitting`) to prevent accidental double-clicks.
  - Cancel stale search/filter fetches with `AbortController` so out-of-order responses never overwrite newer state.
- **Bundle & Asset Discipline**:
  - Lazy-load heavy charts/editors, specify explicit `width`/`height` on images, and avoid shipping server-only secrets or full icon packs to the browser bundle.
