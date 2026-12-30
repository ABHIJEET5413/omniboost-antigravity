# Test Data Factory Design, Anonymization Standards & Parallel Isolation

## 1. Factory vs. Shared Fixture vs. Seed Decision Matrix

| Approach | Ideal Use Case | Maintenance Cost | Parallel Safety | When to Avoid |
| --- | --- | --- | --- | --- |
| **Builder Factory (`build()`)** | Unit tests, domain logic, serializer/snapshot tests | Low (single schema definition + traits) | High (fresh immutable object per test) | Static 500-row lookup catalogs |
| **Persisted Factory (`create()`)** | Repository, API integration, and E2E setup against real DB | Low–Medium (auto-creates parent FK graph) | High when sequences are worker-namespaced | Pure business logic unit specs (too slow) |
| **Immutable Golden JSON/CSV** | Reference catalogs (ISO currency codes, tax brackets, parser corpora) | Low (rarely changes) | High (`Object.freeze` / read-only file) | Mutable user/order entities across tests |
| **Global Mutable SQL Seed** | Never recommended for automated test suites | Very High (breaks unrelated tests on edit) | Broken (workers race on shared rows) | Always replace with per-test factories |

## 2. Deterministic PRNG Seeding & Reference Dates

Unseeded generators create flaky snapshots (e.g., `faker.date.recent()` shifts every midnight) and unrepeatable edge-case failures:

| Ecosystem | Deterministic Seed Setup | Reference Clock Pinning | Reset Hook |
| --- | --- | --- | --- |
| **TypeScript (`@faker-js/faker` v9+)** | `faker.seed(20260101)` | `faker.setDefaultRefDate('2026-01-15T12:00:00.000Z')` | Re-seed in `beforeEach` for snapshot specs |
| **TypeScript (`fishery`)** | Monotonic `sequence` per factory + seeded Faker | Explicit ISO string default (`'2026-01-15T12:00:00.000Z'`) | `factory.rewindSequence()` in `beforeEach` (unit) or worker offset (parallel DB) |
| **Python (`factory_boy` + `Faker`)** | `factory.random.reseed_random(20260101)` | `freezegun` or fixed `datetime(2026, 1, 15, 12, 0, tzinfo=timezone.utc)` | Autouse pytest fixture resetting `Sequence` only in unit tests |
| **Go (`gofakeit` / builder funcs)** | `gofakeit.New(20260101)` per test instance | Explicit `time.Date(2026, 1, 15, 12, 0, 0, 0, time.UTC)` | Avoid global `rand` singleton; pass seeded `*rand.Rand` |

## 3. Zero-PII Synthetic Data Standards (RFC-Safe Substitutions)

| Sensitive Attribute | Mandatory Safe Synthetic Standard | Specification / Authority |
| --- | --- | --- |
| **Email Addresses** | `user-w1-42@example.test`, `billing@example.org` | RFC 2606 / RFC 6761 reserved domains (`.test`, `.example`, `example.com`) |
| **IPv4 / IPv6 Addresses** | `192.0.2.0/24`, `198.51.100.0/24`, `203.0.113.0/24`, `2001:db8::/32` | RFC 5737 (TEST-NET-1/2/3) & RFC 3849 documentation prefix |
| **Phone Numbers** | `+1-555-0100` through `+1-555-0199` | NANPA reserved fictional range (never routable) |
| **Payment Cards** | Processor-documented sandbox PANs (e.g., Luhn-valid `4242...` test range) | Payment gateway test-mode specification only |
| **Secrets / Tokens** | `process.env.TEST_SIGNING_SECRET` or inert mock string `test-token-not-a-secret` | Never embed strings matching live provider key prefixes |
| **Government IDs** | Invalid area groups (`900-00-0001` or `000-00-0000`) | Explicitly excluded from real SSA issuance |

## 4. Parallel Worker Isolation Strategies for Persisted Factories

1. **Worker-Namespaced Sequences**: Compose unique columns with `(workerId, processPid, atomicCounter)`—for example `tenant-w${workerId}-${seq}`—eliminating `23505 unique_violation` across Vitest threads, Playwright workers, or `pytest-xdist`.
2. **Transactional Rollback Wrapper**: Begin a DB transaction (`BEGIN`) before each integration test, create rows via factories on that connection, run assertions, and execute `ROLLBACK` in `afterEach` (`< 5ms` cleanup, zero cross-test leakage).
3. **Per-Test Tenant Scoping (for multi-connection HTTP tests)**: When the app server opens its own pool connection (cannot share a test transaction), create a fresh `organization` via `orgFactory.create()` per test and delete by `CASCADE` on `organization_id` in `afterEach`.

## 5. Trait Architecture Checklist

- **Default Factory = Happy-Path Minimal Valid Record**: Satisfies all `NOT NULL`, `UNIQUE`, and FK constraints with no extraneous child records.
- **Traits Encode Business States, Not Random Permutations**: Prefer `.overdue()`, `.archived()`, `.withTwoFactorEnabled()`, `.withLineItems(3)` over deeply nested boolean flags.
- **Transient Params for Graph Control**: Use Fishery `transientParams` (or Factory Boy `Params`) to pass non-column helpers like `{ itemCount: 3, parentOrg }` without polluting the final entity type.

## 6. Snapshot Normalization & Canonicalization Rules

When asserting serialized API responses, GraphQL payloads, or rendered receipts against snapshots:

1. **Deterministic Identifiers First**: Prefer seeded sequence UUIDs (`00000000-0000-4000-8000-000000000001`) over random `crypto.randomUUID()` when factories control ID generation.
2. **Property Matchers for Server-Generated Fields**: When the system under test generates timestamps or opaque tokens, pass explicit asymmetric matchers (`expect(payload).toMatchSnapshot({ id: expect.any(String), createdAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/) })`) instead of disabling snapshot assertions.
3. **Canonical Array Ordering**: Sort nondeterministic collections (SQL rows without explicit order, object key maps) in the snapshot serializer before diffing.
4. **Compact Snapshot Cap**: Keep inline/file snapshots focused (`<= 60` lines per test); extract structural assertions when comparing large multi-entity payloads.

## 7. Automated CI Hygiene Checks for Test Fixtures

Run lightweight static checks in CI against `tests/` and `fixtures/` to stop fixture rot before merge:

| CI Check | What It Flags | Pass Rule |
| --- | --- | --- |
| **Non-RFC2606 Email Scan** | Any email literal in `tests/` not ending in `@example.com`, `@example.org`, `@example.net`, or `.test` | `0` unapproved domains |
| **SQL Dump Signature Scan** | `pg_dump` / `mysqldump` headers (`-- PostgreSQL database dump`, `COPY public.users`) committed under `tests/` | `0` production dump files |
| **Fixture File Size Gate** | Single JSON/CSV fixture exceeding `100 KB` outside approved parser benchmark corpora | `0` oversized shared blobs |
| **Parallel Smoke Matrix** | Integration factory suite executed with `--workers=4` and `--sequence.shuffle` | `0` `23505` unique or FK errors |

