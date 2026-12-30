---
name: ops-serverless-edge-workers
category: 10-devops-cloud
tags: [serverless, cloudflare-workers, aws-lambda, edge-runtime, caching]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Engineers low-latency serverless and edge compute workloads with minimal cold
  starts, pooled database gateways, strict runtime resource ceilings, idempotent
  event consumers, and leak-free CDN cache keys.
  Use when building or tuning Cloudflare Workers, AWS Lambda functions, or Vercel
  Edge Middleware for cold-start budgets, HTTP/Hyperdrive/RDS Proxy pooling,
  CPU/memory ceilings, idempotent event consumers, or CDN cache-key isolation.
  Do not use when hardening long-lived container images (use
  ops-docker-multistage-hardening), configuring Kubernetes HPA or pod probes (use
  ops-kubernetes-probes-manifests), analyzing cloud billing or FinOps right-sizing
  (use ops-finops-cost-optimization), auditing IAM least-privilege roles (use
  ops-cloud-iam-least-privilege), or running ShellCheck on Linux host scripts (use
  ops-linux-shell-safety).
---

# Serverless & Edge Runtime Engineering

Design V8 isolate edge workers and ephemeral FaaS functions that boot within strict millisecond budgets, never exhaust relational connection limits under fan-out spikes, process at-least-once events idempotently, and isolate tenant/auth cache keys cleanly.

## Pre-Flight Inspection Gate

Before writing or refactoring serverless/edge handlers or runtime manifests:

1. **Identify Exact Execution Sandbox & Quotas**: Inspect `wrangler.toml`, `serverless.yml`, `template.yaml` (SAM), `vercel.json`, or `next.config.*` to lock down exact runtime (`workerd` V8 isolate, AWS Lambda Node/Python/Rust, Vercel Edge), CPU vs wall-clock timeout ceilings, memory allocation, and concurrent outbound connection caps.
2. **Audit Bundle Footprint & Compatibility APIs**: Check dependency tree size and Node.js built-in usage; confirm whether WinterCG/Web Standard APIs (`fetch`, `crypto.subtle`, `ReadableStream`) are required instead of Node `fs`/`net`/`dns`.
3. **Map Stateful Backends & Invocation Trigger Semantics**: Classify every trigger (HTTP request, SQS/Cloudflare Queue batch, EventBridge, cron) as synchronous or at-least-once asynchronous, and verify how relational DBs or caches are reached across edge POPs.

## Deterministic Execution Protocol

Apply these platform-aware serverless controls (consult [references/edge-lambda-runtime-budgets.md](references/edge-lambda-runtime-budgets.md)):

1. **Crush Cold Starts & Isolate Startup Cost**:
   - Tree-shake ESM bundles aggressively (`esbuild`/`wrangler` bundling), import modular SDK subpaths (`@aws-sdk/client-dynamodb`, never v2 monolithic SDK), and lazy-load heavy parsers only on code paths that need them.
   - On AWS Lambda, hoist immutable SDK clients, JWKS caches, and compiled schemas to module scope for warm-container reuse; on Cloudflare Workers, never persist request-bound streams, `AbortController`s, or DB sockets in global module scope across requests.
2. **Pool Relational Connections Through Managed Gateways**:
   - Route PostgreSQL/MySQL traffic through **Cloudflare Hyperdrive**, **AWS RDS Proxy**, **PgBouncer (transaction mode)**, or stateless HTTP/WebSocket drivers (Neon serverless, Turso/libSQL, DynamoDB).
   - Never let 1,000 concurrent Lambda/Worker invocations open direct TLS TCP handshakes straight to a primary Postgres instance (`max_connections` exhaustion).
3. **Enforce CPU, Wall-Time, Memory & Background Work Ceilings**:
   - Set explicit `AbortSignal.timeout()` budgets shorter than the function/worker timeout so handlers return controlled `504` responses rather than hard platform kills.
   - Offload fire-and-forget audit logs, cache population, and metrics inside `ctx.waitUntil(...)` on edge workers (and flush OTel spans before Lambda handler return).
   - Right-size Lambda memory to the CPU inflection point (`1769 MB` = 1 full vCPU) and set `reservedConcurrency` to protect downstream backends from runaway fan-out.
4. **Guarantee Idempotent At-Least-Once Event Processing**:
   - Assume every SQS, EventBridge, SNS, or Cloudflare Queue message can arrive twice or out of order; enforce idempotency keys in DynamoDB/Postgres (`INSERT ... ON CONFLICT DO NOTHING` or conditional `attribute_not_exists`).
   - Enable partial batch failure reporting (`ReportBatchItemFailures` on Lambda SQS; per-message `msg.ack()` / `msg.retry()` on Cloudflare Queues) backed by a Dead-Letter Queue (`maxReceiveCount: 3–5`).
5. **Construct Leak-Free Deterministic Edge Cache Keys**:
   - Normalize cache keys by lowercasing host/path, sorting allowlisted query parameters, and stripping marketing noise (`utm_*`, `fbclid`, `gclid`) to maximize cache hit ratio.
   - Bypass public edge caches whenever `Authorization`, session `Cookie`, or `Set-Cookie` headers are present, or namespace private caches strictly with a verified tenant/role hash plus explicit `Vary` headers.

## Quantitative & Structural Guardrails

- **Cold-Start & Bundle Budgets**: Edge worker compressed bundle `<= 1 MB` (target `< 250 KB`, V8 startup `< 10 ms`); Lambda deployment artifact `<= 10 MB` zipped with cold-start P95 `< 400 ms` on Node.js/Python (`< 80 ms` on Rust/Go).
- **Zero Direct Unpooled RDBMS Fan-Out**: Every relational DB connection from Lambda/Workers uses RDS Proxy, Hyperdrive, PgBouncer transaction pooling, or an HTTP SQL gateway with per-query timeout `<= 5 s`.
- **Concurrency & Timeout Margins**: Every downstream `fetch`/RPC call carries a timeout at least `20%` below the outer invocation ceiling (e.g., `<= 8 s` inside a `10 s` Lambda), and every queue consumer sets explicit DLQ redrive (`maxReceiveCount <= 5`).
- **Cache Isolation Integrity**: `0` responses containing `Set-Cookie`, `Authorization`-derived PII, or `Cache-Control: private` may be written into shared edge `caches.default` keys.
- **Bounded Outbound Fan-Out**: Edge workers cap concurrent upstream `fetch()` calls at `<= 5` per request (staying beneath the Cloudflare Workers 6-simultaneous-connection limit).

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Storing mutable per-user data, open TCP sockets, or request-scoped promises in top-level global variables inside Cloudflare Workers or Vercel Edge isolates.
- **Strictly Forbidden**: Opening a fresh direct PostgreSQL/MySQL TLS connection per Lambda/Worker invocation without Hyperdrive, RDS Proxy, or transaction-mode connection pooling.
- **Strictly Forbidden**: Caching API responses by raw `request.url` when authentication headers or cookies alter response bodies (causing cross-tenant edge cache poisoning).
- **Strictly Forbidden**: Failing an entire SQS/Queue batch on one poison message instead of returning `batchItemFailures` / calling per-message `ack()` and `retry()`.
- **Strictly Forbidden**: Blocking HTTP responses on slow analytics/webhook flushes instead of using `ctx.waitUntil()` (edge) or async queue handoff (Lambda).

## Progressive References & Worked Example

- Edge/Lambda cold-start, pooling, quota ceilings & cache-key engineering matrix: [references/edge-lambda-runtime-budgets.md](references/edge-lambda-runtime-budgets.md)
- Complete worked example (Cloudflare Worker + Hyperdrive pooling + normalized Cache API + idempotent Queue consumer): [examples/cloudflare-worker-hyperdrive-cache.md](examples/cloudflare-worker-hyperdrive-cache.md)
