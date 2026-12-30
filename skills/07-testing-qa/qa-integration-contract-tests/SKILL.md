---
name: qa-integration-contract-tests
category: 07-testing-qa
tags: [integration-testing, testcontainers, pact, openapi, rbac]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Verifies multi-component boundaries using real ephemeral containers,
  strict API schema assertions, consumer-driven Pact contracts, and RBAC
  permission matrices. Use when running Testcontainers for PostgreSQL, Redis,
  or Kafka parity, asserting OpenAPI 3.1 HTTP wire contracts with Supertest or
  httpx, publishing Pact broker verifications, testing cross-tenant auth/RBAC
  matrices, or isolating parallel database tests via rollbacks or per-worker
  schemas. Do not use when testing pure in-memory domain logic with fakes (use
  qa-unit-testing-doubles), driving Chromium browser journeys (use
  qa-e2e-playwright-cypress), running arrival-rate load benchmarks (use
  qa-load-stress-benchmarking), executing property shrinking or mutation kills
  (use qa-property-mutation-testing), injecting network partitions or pod kills
  (use qa-chaos-fault-injection), or auditing WCAG DOM compliance (use
  qa-a11y-automated-audits).
---

# Integration & Consumer-Driven Contract Testing

Validate real wire protocols, SQL dialect behavior, authorization boundaries, and cross-service payloads against genuine database/broker engines rather than lossy in-memory substitutes.

## Pre-Flight Inspection Gate

Before wiring an integration or contract harness:

1. **Match Production Engine Versions**: Read `Dockerfile`, `docker-compose.yml`, and migration files to pin exact container image tags (e.g., `postgres:16.6-alpine`, `redis:7.4-alpine`) rather than floating `:latest` tags or SQLite substitutes.
2. **Locate API & Event Contracts**: Identify the canonical `openapi.yaml`, GraphQL SDL, Protobuf definitions, or Pact broker URL governing request/response and message envelopes.
3. **Map Trust & Tenancy Boundaries**: Enumerate every auth role (`anonymous`, `member`, `admin`, `service-account`) and tenant isolation key (`org_id`) across every route under test.
4. **Select Database Isolation Strategy**: Verify whether the test target commits nested transactions internally (requiring schema-per-worker or truncation) or supports a single outer transaction/savepoint rollback.

## Deterministic Execution Protocol

Follow these six steps to construct reliable, isolated boundary suites:

1. **Provision Ephemeral Containers Once Per Worker**:
   - Start PostgreSQL, Redis, or Kafka containers via `Testcontainers` in a global setup hook (`beforeAll` / session-scoped pytest fixture / `TestMain`), wait on explicit readiness probes (`pg_isready`, `PING`), and apply exact production migrations.
   - Inject ephemeral host/port overrides through test-scoped configuration—never mutate `.env` or connect to shared staging databases.
2. **Enforce Strict Per-Test Data Isolation**:
   - Apply the isolation pattern from [references/contract-container-isolation-matrix.md](references/contract-container-isolation-matrix.md): wrap single-connection suites in `BEGIN ... ROLLBACK` savepoints, or allocate isolated PostgreSQL schemas (`CREATE SCHEMA test_w<worker>_<id>`) / `TRUNCATE ... RESTART IDENTITY CASCADE` for HTTP server suites opening pooled connections.
3. **Assert Live Wire Schemas Against OpenAPI / Protobuf**:
   - Exercise the real HTTP router/middleware stack (`Supertest`, `httpx.AsyncClient` with ASGI transport, or `httptest.NewServer`).
   - Validate both success (`2xx`) and RFC 9457 error (`4xx`) responses against the OpenAPI 3.1 schema with `additionalProperties: false` so undocumented fields or enum drift fail CI immediately.
4. **Execute Full Role × Tenant RBAC Matrices**:
   - Test every mutating and read-sensitive endpoint across four mandatory identities: unauthenticated (`401`), authenticated wrong role (`403`), authenticated wrong tenant (`403` or `404` anti-enumeration), and authorized owner (`200`/`201`).
   - Verify no partial database rows or cache entries were persisted on rejected requests.
5. **Enforce Consumer-Driven Contracts (Pact V4)**:
   - On the consumer side, author Pact interactions using type/regex matchers (`MatchersV3.uuid()`, `MatchersV3.decimal()`) rather than brittle literal IDs, and publish pacts tagged with git SHA and branch.
   - On the provider side, replay broker contracts against real provider state handlers backed by ephemeral containers and gate deploys via `pact-broker can-i-deploy`.
6. **Tear Down Resources & Assert Zero Connection Leaks**:
   - Close HTTP servers, DB pools (`pool.end()`), Redis clients (`redis.quit()`), and container handles inside `afterAll` / `finally` blocks so test runners exit cleanly without `--forceExit`.

## Quantitative & Structural Guardrails

- **Engine Parity**: `0` SQLite or mock-SQL engines substituting for PostgreSQL/MySQL/Redis in integration suites covering queries, transactions, constraints, or locks.
- **Container Startup Budget**: Reuse one booted container per worker process (`<= 15 s` cold boot amortized); individual HTTP integration test `<= 400 ms` p95.
- **RBAC Matrix Completeness**: `100%` of mutating endpoints (`POST`, `PUT`, `PATCH`, `DELETE`) assert `401` (unauthenticated), `403` (under-privileged), and cross-tenant isolation (`403`/`404`).
- **Schema Strictness**: `100%` of integration HTTP assertions validate response status, `Content-Type`, and OpenAPI schema conformance (including error bodies).
- **Clean Exit**: Test runner exits with code `0` without `--forceExit` or leaked open TCP/pool handles.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Substituting SQLite in-memory databases to test PostgreSQL queries using `JSONB`, `FOR UPDATE SKIP LOCKED`, partial unique indexes, CTEs, or `TIMESTAMPTZ`.
- **Strictly Forbidden**: Connecting integration tests to shared developer, staging, or live cloud databases where parallel runs collide.
- **Strictly Forbidden**: Passing `--forceExit` in Jest/Vitest to mask unclosed DB pools, Redis sockets, or background worker timers.
- **Strictly Forbidden**: Writing Pact consumer expectations with hardcoded dates, auto-increment IDs, or exact response strings that block safe provider releases.
- **Strictly Forbidden**: Skipping cross-tenant negative tests and asserting only the happy-path admin `200 OK` response.

## Progressive References & Worked Example

- Container isolation matrix, dialect divergence table & Pact lifecycle: [references/contract-container-isolation-matrix.md](references/contract-container-isolation-matrix.md)
- Testcontainers + Supertest OpenAPI + RBAC + Pact V4 walkthrough: [examples/testcontainers-pact-rbac-suite.md](examples/testcontainers-pact-rbac-suite.md)
