---
name: domain-systems-devops
description: >
  Enforces distributed systems and DevOps engineering standards: stateless
  horizontal scalability, exponential backoff with jitter, circuit breakers,
  multi-stage non-root pinned Dockerfiles, health/readiness probes, structured
  JSON logs with correlation IDs, concurrency lock-ordering, and graceful
  shutdown.
  Use when designing or building microservices, background queue workers, Redis
  caching layers, Dockerfiles, Kubernetes manifests, CI/CD pipelines, telemetry,
  or high-concurrency network services. Do not use when building browser UI
  components (use domain-fullstack), training ML models (use domain-ml-training),
  authoring game physics loops (use domain-gamedev), writing mobile/desktop
  client apps (use domain-mobile-desktop), or designing SQL analytics ETL and
  OWASP/STRIDE AppSec reviews (use domain-data-security).
---

# Domain Pack — Distributed Systems, Concurrency & DevOps

Ensure backend services, workers, containers, caches, and deployment pipelines survive partial failures, traffic spikes, restarts, and high concurrency without cascading outages or silent corruption.

## Pre-Flight Inspection Gate

Before authoring services, containers, queues, or deployment configs:

1. **Inspect Runtime & Infra Manifests**: Read existing `Dockerfile`, `docker-compose.yml`, Kubernetes YAML, `.github/workflows/`, and service entrypoints to verify base images, ports, signals, and orchestration topology.
2. **Map External Dependencies & SLAs**: List every downstream network dependency (DB, Redis, queue, third-party HTTP API) along with its timeout budget, retry safety (idempotent vs. non-idempotent), and failure fallback.
3. **Check Resource Limits & Concurrency Model**: Confirm container CPU/RAM limits, DB connection pool size, worker concurrency cap, and graceful shutdown grace period (`terminationGracePeriodSeconds`).

## Deterministic Execution Protocol

Apply these steps during every systems/DevOps milestone (consult [references/resilience-and-concurrency-playbook.md](references/resilience-and-concurrency-playbook.md) and [references/containers-k8s-cicd-observability.md](references/containers-k8s-cicd-observability.md)):

1. **Enforce Stateless Horizontal Scaling**:
   - Keep zero durable session or job state in local process memory or local disk; store shared state in databases, Redis, or object storage so replicas scale and restart safely.
2. **Harden Every Outbound Network Call**:
   - Set explicit connect + request timeouts (`AbortSignal.timeout` / context deadline) on every external call.
   - Retry **only** idempotent operations on transient faults (`429`, `502`, `503`, `504`, network reset) using **capped exponential backoff with full jitter**.
   - Wrap unstable external dependencies in a **circuit breaker** (Closed -> Open -> Half-Open) to prevent thread/pool exhaustion during downstream outages.
3. **Audit Concurrency, Locks & Graceful Shutdown**:
   - Bound parallel work with explicit semaphores/worker pools—never unbounded `Promise.all` over thousands of items.
   - Establish a single deterministic lock acquisition order whenever acquiring > 1 lock to prevent deadlocks.
   - Handle `SIGTERM` and `SIGINT`: mark `/readyz` unhealthy, stop accepting new HTTP/queue work, drain in-flight jobs within the shutdown deadline, close DB/cache pools, and exit `0`.
4. **Ship Production-Grade Containers & Probes**:
   - Author multi-stage Dockerfiles with **pinned image tags/digests** (never `:latest`), minimal runtime stage, non-root `USER`, and explicit `HEALTHCHECK`.
   - Separate `/healthz` (process liveness—no external DB ping) from `/readyz` (dependency readiness—DB/queue reachable and not draining).
5. **Emit Structured Observability**:
   - Output single-line JSON logs containing `timestamp`, `level`, `service`, `correlationId`/`traceId`, `event`, and `durationMs`—never unstructured `console.log` blobs or leaked credentials.
   - Propagate `X-Request-Id` / W3C `traceparent` headers across service and queue boundaries.

## Quantitative & Structural Guardrails

- **Zero Unbounded Calls**: 100% of external HTTP/RPC/DB operations specify explicit timeouts (`<= 30 s`) and bounded concurrency caps.
- **Zero `:latest` or Root Containers**: Every `Dockerfile` pins explicit version tags (or digests) and drops privileges to a non-root user before `ENTRYPOINT`/`CMD`.
- **Distinct Liveness vs. Readiness**: Every networked service exposes separate `/healthz` and `/readyz` endpoints; `/healthz` never fails solely because a downstream cache blips.
- **Deterministic Shutdown Budget**: `SIGTERM` handler drains active requests/jobs cleanly within `< 25 s` (below default K8s `30 s` grace window) and closes all pools.
- **100% Structured Logging**: Zero secrets, JWTs, or passwords in log fields; correlation ID propagated on every request and worker message.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Using `:latest` tags, running production containers as `root`, or copying `.env`/secrets into Docker build layers.
- **Strictly Forbidden**: Retrying non-idempotent requests blindly or retrying in a tight fixed loop without jitter (causing thundering-herd retry storms).
- **Strictly Forbidden**: Putting downstream DB/API checks inside `/healthz` (causing Kubernetes CrashLoopBackOff cascades when a dependency hiccups).
- **Strictly Forbidden**: Launching unbounded concurrent promises (`Promise.all(10000Items.map(...))`) without a concurrency limiter.
- **Strictly Forbidden**: Exiting immediately on `SIGTERM` while in-flight DB transactions or queue leases are mid-commit.

## Progressive References & Worked Example

- Resilience, backoff/jitter, circuit breakers & concurrency playbook: [references/resilience-and-concurrency-playbook.md](references/resilience-and-concurrency-playbook.md)
- Containers, Kubernetes, CI/CD & observability guide: [references/containers-k8s-cicd-observability.md](references/containers-k8s-cicd-observability.md)
- Complete worked example: [examples/resilient-worker-service-example.md](examples/resilient-worker-service-example.md)
