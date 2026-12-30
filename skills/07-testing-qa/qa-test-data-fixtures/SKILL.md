---
name: qa-test-data-fixtures
category: 07-testing-qa
tags: [test-data, factories, faker, fixtures]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Architects maintainable, parallel-safe test data factories and anonymized synthetic
  fixtures using seeded Faker, Fishery, and Factory Boy so each test overrides only
  behavior-relevant fields with zero production PII and deterministic snapshot output.
  Use when engineering maintainable test data factories, traits, and anonymized synthetic
  datasets with seeded Faker, Fishery, or Factory Boy, isolating per-test entity
  identifiers for parallel worker safety, stripping production PII from fixtures,
  or stabilizing deterministic snapshot payloads.
  Do not use when writing in-memory mocks, spies, or stubs for service boundaries
  (use qa-unit-testing-doubles), generating randomized shrinking inputs for property-based
  fuzzing (use qa-property-mutation-testing), validating cross-service Pact or OpenAPI
  contracts (use qa-integration-contract-tests), debugging shared-state CI flakiness in
  existing suites (use qa-flaky-test-forensics), or anonymizing live production database
  exports for GDPR compliance (use sec-privacy-pii-gdpr).
---

# QA — Test Data Factories & Anonymized Fixtures

Replace brittle 500-line JSON fixtures and raw production dumps with composable, seeded builder factories. Each test should express *only* the attributes that matter to its assertion while inheriting schema-valid defaults, worker-isolated unique identifiers, zero real customer PII, and deterministic timestamps for snapshots.

## Pre-Flight Inspection Gate

Before creating or refactoring test fixtures and database seeds:

1. **Audit Existing Fixture Smells**: Scan `tests/fixtures/`, SQL seed files, and test helpers for hardcoded shared IDs (`user_id = 1`), real customer emails/phones/addresses, giant shared JSON blobs edited by 20+ specs, or unseeded `Math.random()` / `faker` calls.
2. **Inspect Schema & Uniqueness Constraints**: Read the ORM schema, Prisma/SQL migrations, or OpenAPI types to identify every `NOT NULL`, `UNIQUE`, foreign-key, enum, and check constraint that factories must satisfy by default.
3. **Select Data Construction Pattern**: Consult [references/factory-design-anonymization.md](references/factory-design-anonymization.md) to pick the right tier: in-memory builder (`Fishery`), ORM-backed factory (`Factory Boy` / Drizzle / Prisma), or read-only static golden dataset for reference tables.

## Deterministic Execution Protocol

1. **Step 1 — Seed PRNG & Freeze Reference Epoch**:
   - Initialize synthetic data generators with an explicit fixed seed (`faker.seed(20260101)` and `faker.setDefaultRefDate('2026-01-15T12:00:00.000Z')`, or `factory.random.reseed_random(20260101)` in Python) inside the test setup hook so generated values never drift across runs or calendar days.
2. **Step 2 — Build Minimal Valid Factories with Composable Traits**:
   - Define one factory per domain entity returning the smallest schema-valid object.
   - Express meaningful domain variants via named traits (`userFactory.suspended()`, `invoiceFactory.overdue()`, `orgFactory.enterprise()`) rather than duplicating fixture files or passing 15 inline properties per test.
   - Keep `build()` (pure in-memory, zero I/O) strictly separated from `create()` (persists to test DB) so unit tests never touch SQL.
3. **Step 3 — Isolate Unique Keys for Parallel Worker Safety**:
   - Prefix unique columns (`email`, `slug`, `external_id`, `tenant_key`) with a worker-scoped namespace and monotonic sequence counter (`w${workerId}-seq${sequence}@example.test`) so concurrent test threads never trigger PostgreSQL `23505 unique_violation`.
4. **Step 4 — Enforce Zero Production PII & Safe Synthetic Standards**:
   - Use reserved RFC 2606 domains (`@example.com`, `@example.org`, `@example.test`), RFC 5737 test IPs (`192.0.2.x`, `198.51.100.x`), North American fictional phone prefixes (`+1-555-0100` to `0199`), and officially documented test card numbers only.
   - Reject any fixture commit containing real user emails, SSNs, live bearer tokens, or unsanitized production SQL dumps.
5. **Step 5 — Stabilize Snapshots & Teardown Boundaries**:
   - Normalize non-semantic fields (`createdAt`, auto-increment PKs, random UUIDs) via deterministic sequence UUIDs or snapshot property matchers (`expect.any(String)`).
   - Wrap DB-backed `create()` tests in per-test rollback transactions or tenant-scoped cleanup so tests leave zero residual rows.

## Quantitative & Structural Guardrails

- **Minimal Override Signal**: Individual test cases MUST override `<= 4` fields on a factory call (the exact attributes driving the assertion); requiring `> 5` overrides signals a missing named trait.
- **Zero Production PII**: `0` real customer emails, personal phone numbers, street addresses, or production database exports may exist in `tests/` or `fixtures/`; all synthetic emails MUST use RFC 2606 domains (`.example`, `example.com`, `example.org`, `example.net`).
- **Parallel Uniqueness Proof**: Factory-backed DB integration suites MUST pass at `>= 4` concurrent workers (`--workers=4` / `pytest -n 4`) with `0` `UNIQUE` constraint or foreign-key collisions.
- **Deterministic Seed Reproducibility**: Re-running a seeded factory snapshot test across two distinct calendar dates or timezones MUST produce byte-identical serialized JSON (`0` diff lines).
- **Build vs. Persist Boundary**: Unit test suites MUST invoke `build()` exclusively (`0` DB connections opened); only integration suites may invoke `create()`.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Copying sanitized or raw production database dumps (`pg_dump prod > fixtures/seed.sql`) into Git repositories—even "partially scrubbed" dumps leak correlated PII and break on schema migrations.
- **Strictly Forbidden**: Mutating a single shared global fixture object (`const ADMIN_USER = ...`) across multiple test cases, creating hidden order dependencies.
- **Strictly Forbidden**: Calling `faker.internet.email()` or `faker.date.recent()` without a fixed seed and reference date inside snapshot or contract tests.
- **Strictly Forbidden**: Hardcoding sequential integer primary keys (`id: 1`, `orgId: 42`) inside factory defaults that collide under parallel DB execution.
- **Strictly Forbidden**: Using real public email domains (`@gmail.com`, `@company.com`) in fixtures where accidental test-email delivery could spam external recipients.

## Progressive References & Worked Example

- Factory vs. fixture decision matrix, RFC anonymization rules & parallel isolation patterns: [references/factory-design-anonymization.md](references/factory-design-anonymization.md)
- Complete worked example (TypeScript Fishery + seeded Faker parallel factories & Python Factory Boy parity): [examples/fishery-faker-parallel-factories.md](examples/fishery-faker-parallel-factories.md)
