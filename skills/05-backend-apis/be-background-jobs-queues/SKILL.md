---
name: be-background-jobs-queues
category: 05-backend-apis
tags: [background-jobs, bullmq, sqs, skip-locked, dead-letter-queue]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Builds fault-tolerant asynchronous job and worker architectures across BullMQ, AWS SQS, and
  PostgreSQL FOR UPDATE SKIP LOCKED featuring idempotent consumers, lease heartbeats, bounded
  concurrency, poison-pill DLQ isolation, and SIGTERM graceful drain. Use when designing
  background worker pools, writing BullMQ/SQS/Postgres SKIP LOCKED consumers, tuning visibility
  timeouts and lock leases, capping per-worker concurrency, triaging dead-letter queues, or
  implementing graceful shutdown draining. Do not use when signing or delivering external customer
  webhooks (use be-webhooks-idempotency), caching read queries in Redis (use be-caching-redis-patterns),
  enforcing edge HTTP rate limits (use be-rate-limiting-abuse), building synchronous REST/gRPC
  endpoints (use be-rest-openapi-contracts or be-rpc-trpc-grpc), or building Kafka analytics stream
  pipelines (use data-streaming-kafka-events).
---

# Resilient Background Jobs & Queue Worker Systems

Engineer at-least-once asynchronous execution pipelines that absorb worker crashes, duplicate redeliveries, poison payloads, and rolling deploys without data corruption or queue starvation.

## Pre-Flight Inspection Gate

Inspect queue infrastructure and runtime limits before writing producers or workers:

1. **Identify Queue Broker & Guarantees**: Verify whether the workspace runs BullMQ (Redis), AWS SQS (Standard vs FIFO), RabbitMQ, or PostgreSQL (`FOR UPDATE SKIP LOCKED` / Graphile Worker / PgBoss), noting exact redelivery and ordering semantics.
2. **Audit Workload Execution Profile**: Measure expected p50/p99 job duration, CPU vs I/O intensity, external API rate limits, and database connection pool size (`pool.max`) so worker concurrency never starves HTTP pods.
3. **Check Deployment Shutdown Grace Window**: Inspect Kubernetes `terminationGracePeriodSeconds` (default `30s`) or ECS `stopTimeout` to ensure worker drain timeouts fit comfortably below `SIGKILL`.
4. **Verify Dead-Letter & Alerting Hooks**: Locate existing DLQ queues/tables, redrive CLI scripts, and queue-lag/oldest-message-age alarms.

## Deterministic Execution Protocol

Apply these six worker invariants (reference broker tuning tables and SQL patterns in [references/queue-leases-dlq-drain-guide.md](references/queue-leases-dlq-drain-guide.md)):

1. **Design Every Job Consumer for At-Least-Once Idempotency**:
   - Require a deterministic `dedupKey` / `jobId` derived from domain state (e.g., `invoice-pdf:${invoiceId}:v${version}`) and persist completed side effects atomically (`INSERT ... ON CONFLICT DO NOTHING` or conditional state transitions `WHERE status = 'queued'`).
   - Pass compact identifiers (`{ reportId, tenantId }`) rather than large mutable JSON blobs so retries always read fresh canonical database state.
2. **Calibrate Visibility Timeouts & Heartbeat Leases**:
   - Set initial visibility timeout / BullMQ `lockDuration` to `>= 6 * p95_job_duration` (minimum `30s`) or run an explicit lease-renewal heartbeat every `leaseDuration / 3` (`ChangeMessageVisibility` / `locked_until` update) that aborts the in-flight handler via `AbortController` if lease extension fails.
3. **Separate Queues & Cap Concurrency Strictly**:
   - Isolate latency-sensitive queues (`transactional-email`, `billing-sync`) from bulk/slow queues (`csv-export`, `video-transcode`) to eliminate head-of-line starvation.
   - Bound worker concurrency per process (`concurrency <= Math.min(dbPoolPerWorker, downstreamLimit)`) and separate CPU-bound tasks into dedicated worker threads or separate deployments so event loops never block heartbeats.
4. **Quarantine Poison Pills & Separate Permanent vs Transient Errors**:
   - Classify thrown errors explicitly: `NonRetryableJobError` (schema mismatch, deleted entity, `400`/`404`) bypasses remaining retries and routes straight to the DLQ (`UnrecoverableError` in BullMQ).
   - Cap `maxReceiveCount` / `attempts` (`3..5` for interactive tasks, `<= 8` for eventual sync) with exponential backoff + jitter so failing payloads never loop indefinitely.
5. **Reap Stale Leases Without Double-Claiming**:
   - For PostgreSQL queues, claim batches with `SELECT ... FROM jobs WHERE status = 'queued' AND run_at <= now() ORDER BY priority DESC, run_at ASC FOR UPDATE SKIP LOCKED LIMIT $batch`, transition immediately to `running` with `locked_until = now() + interval '60 seconds'`, and run a periodic reaper moving expired leases back to `queued` (or `dead_letter` once `attempts >= max_attempts`).
6. **Implement Deterministic `SIGTERM` / `SIGINT` Graceful Drain**:
   - On signal receipt: stop polling/accepting new jobs immediately, mark `/readyz` unhealthy, await completion of in-flight handlers up to `drainBudgetMs = terminationGracePeriodMs - 5000`, explicitly release or nack any uncompleted leases on timeout, close DB/Redis pools, and exit `0`.

## Quantitative & Structural Guardrails

- **Lease Safety Margin**: Visibility/lock timeout `>= 3x` expected heartbeat renewal interval; failed renewal triggers `AbortController.abort()` within `<= 1s` to prevent split-brain duplicate execution.
- **Bounded Payload Size**: Enqueued job JSON strictly `<= 64 KiB` (well below SQS `256 KiB` ceiling); larger inputs pass an object-storage key or database row ID.
- **Zero Head-of-Line Starvation**: Fast queues (`p95 < 2s`) and heavy batch queues (`p95 > 10s`) never share a single FIFO queue or unpartitioned worker pool.
- **Finite Retry Horizon**: Every queue enforces an explicit `maxAttempts` (`<= 8`) and mandatory DLQ sink with `>= 14 days` retention for forensic replay.
- **Clean Drain Budget**: Worker processes terminate gracefully on `SIGTERM` inside `<= terminationGracePeriodSeconds - 5s` with `0` orphaned in-flight leases.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Configuring infinite retries or swallowing exceptions inside a job handler and returning success (silently drops failed work while reporting green metrics).
- **Strictly Forbidden**: Running long CPU-heavy loops on the Node.js main thread inside a BullMQ worker (blocks Redis lock-renewal timers and triggers duplicate job execution on another pod).
- **Strictly Forbidden**: Polling PostgreSQL job tables with plain `SELECT ... LIMIT 10` followed by `UPDATE` without `FOR UPDATE SKIP LOCKED` (causes race-condition double execution across workers).
- **Strictly Forbidden**: Enqueuing jobs inside a DB transaction by calling Redis/SQS before `COMMIT` (workers can wake up and fail to find uncommitted rows, or run jobs for rolled-back transactions).
- **Strictly Forbidden**: Ignoring `SIGTERM` or calling `process.exit(0)` immediately while active jobs are mid-write.

## Progressive References & Worked Example

- Broker selection matrix (BullMQ vs SQS vs PG `SKIP LOCKED`), lease math & DLQ triage checklist: [references/queue-leases-dlq-drain-guide.md](references/queue-leases-dlq-drain-guide.md)
- Complete PostgreSQL `SKIP LOCKED` worker with heartbeat lease, poison-pill DLQ & `SIGTERM` drain: [examples/report-worker-skip-locked-walkthrough.md](examples/report-worker-skip-locked-walkthrough.md)
