---
name: be-graphql-schema-resolvers
category: 05-backend-apis
tags: [graphql, relay-connections, dataloader, query-complexity, persisted-queries]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Architects production GraphQL APIs with Relay cursor connections, per-request DataLoader
  batching, AST depth and complexity budgets, persisted-query allowlists, and field-level auth
  directives. Use when authoring GraphQL SDL schemas, implementing Relay edges/nodes pagination,
  eliminating N+1 resolver waterfalls with DataLoader, configuring query depth or cost analyzers,
  enforcing persisted queries, or attaching @auth schema directives. Do not use when designing
  REST OpenAPI 3.1 specifications (use be-rest-openapi-contracts), building Protobuf gRPC or tRPC
  services (use be-rpc-trpc-grpc), implementing standalone HTTP RBAC middleware (use be-auth-rbac-abac),
  building raw WebSocket fanout servers (use be-realtime-websockets), or tuning Postgres table
  indexes directly (use db-postgres-schema-indexing).
---

# Production GraphQL Schema & Resolver Architecture

Design demand-driven GraphQL graphs that stay safe against cyclic query DoS, N+1 database storms, and authorization leaks on nested fields.

## Pre-Flight Inspection Gate

Before modifying GraphQL SDL files or resolver maps:

1. **Inspect Server Runtime & Plugins**: Check `package.json` or `pyproject.toml` for Apollo Server, GraphQL Yoga, Pothos, Strawberry, or Mercurius, plus existing validation plugins (`graphql-depth-limit`, `graphql-query-complexity`, Envelop Armor).
2. **Audit Per-Request Context Factory**: Verify where the GraphQL `context` object is instantiated per HTTP operation; confirm DataLoader instances are never declared in module scope.
3. **Check Introspection & Error Masking**: Inspect production server flags to confirm introspection and Apollo Sandbox are disabled outside local development and internal stack traces are masked.
4. **Review Existing Directives & Schema Registry**: Locate schema-check commands (`rover subgraph check`, `graphql-inspector diff`) and custom `@auth` / `@cost` directives.

## Deterministic Execution Protocol

Execute this disciplined sequence (detailed formulas and schemas live in [references/relay-dataloader-complexity-guide.md](references/relay-dataloader-complexity-guide.md)):

1. **Model Domain-Oriented SDL with Relay Connections**:
   - Design mutations as single-input objects (`input CreateInvoiceInput`) returning explicit payload unions or typed result objects (`CreateInvoicePayload = InvoiceCreated | ValidationError | ConflictError`).
   - Implement every list field that can exceed 50 elements as a Relay Connection (`edges { cursor node }`, `pageInfo { hasNextPage hasPreviousPage startCursor endCursor }`) with `first` / `last` clamped to `1..100`.
2. **Eliminate N+1 Waterfalls via Per-Request DataLoaders**:
   - Construct fresh `DataLoader` instances inside `createContext(req)` for every incoming operation so cached entities never bleed across users or tenants.
   - Inside batch functions, execute one `WHERE id = ANY($1) AND tenant_id = $2` query and re-index results into the **exact length and order** of the input `keys` array (`keys.map((k) => byId.get(k) ?? null)`).
3. **Enforce Multi-Layer Query Protection Before Execution**:
   - Attach validation rules capping maximum AST depth (`<= 7`), maximum aliases (`<= 15`), maximum directives per node (`<= 4`), and total weighted query complexity (`<= 1,000` points, multiplying child cost by `first`/`last` argument).
   - Enable Persisted Queries (APQ allowlist or build-time manifest hash registry) in production so arbitrary ad-hoc queries from untrusted clients are rejected before parsing (`PERSISTED_QUERY_NOT_SUPPORTED`).
4. **Bind Authorization Directly to Schema Fields**:
   - Attach `@auth(requires: [ROLE], scope: TENANT)` directives via `mapSchema` schema transformation rather than relying solely on root-query checks, because fields can be reached through multiple graph traversal paths.
   - Make sensitive fields nullable so unauthorized subtrees return `null` plus a structured `extensions.code = "FORBIDDEN"` error without collapsing unrelated sibling fields when partial data is appropriate.
5. **Instrument Per-Resolver Latency & Batch Ratios**:
   - Emit spans or metrics recording SQL queries per GraphQL operation and average DataLoader batch size; assert in integration tests that resolving a 50-item connection triggers `<= 1` batch query per child relation.

## Quantitative & Structural Guardrails

- **Bounded AST & Cost**: Hard caps enforced at validation phase: `maxDepth <= 7`, `maxAliases <= 15`, `maxComplexity <= 1000`, `maxPageSize <= 100`.
- **O(1) Resolver Query Count**: Fetching `N = 50` connection nodes plus 2 nested relations MUST execute `<= 4` total SQL statements regardless of `N`.
- **Zero Cross-Request Cache Leakage**: 100% of `DataLoader` instances are instantiated inside the per-request context factory and garbage-collected when the HTTP response finishes.
- **Explicit Domain Errors**: Expected business failures (insufficient stock, validation mismatch) use typed union error variants in SDL; top-level `errors[]` is reserved for auth, rate limits, and unexpected transport/server faults.
- **Zero Production Introspection**: `__schema` and `__type` queries return `GRAPHQL_VALIDATION_FAILED` when `NODE_ENV === "production"`.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Declaring `new DataLoader(...)` at module top-level, leaking Tenant A's cached objects into Tenant B's response and serving stale data indefinitely.
- **Strictly Forbidden**: Returning mismatched array lengths or unsorted SQL rows from a DataLoader `batchLoadFn` (causes silent data corruption across mismatched parent objects).
- **Strictly Forbidden**: Exposing unbounded list fields (`orders: [Order!]!`) without Relay pagination arguments or complexity multipliers.
- **Strictly Forbidden**: Protecting only `Query.organization` while leaving `User.organization` or `Node(id)` unguarded against cross-tenant traversal.
- **Strictly Forbidden**: Allowing unpersisted, arbitrarily nested cyclic queries (`author { books { author { books ... } } }`) against production GraphQL endpoints.

## Progressive References & Worked Example

- Relay spec rules, DataLoader alignment contract & AST cost calculation: [references/relay-dataloader-complexity-guide.md](references/relay-dataloader-complexity-guide.md)
- Complete GraphQL SDL, DataLoader, `@auth` directive & cost-limit walkthrough: [examples/catalog-graphql-federation-walkthrough.md](examples/catalog-graphql-federation-walkthrough.md)
