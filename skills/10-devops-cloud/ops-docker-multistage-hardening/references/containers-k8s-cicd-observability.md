# Containers, Kubernetes, CI/CD & Observability Guide

## 1. Hardened Multi-Stage Dockerfile Standard

Every production Dockerfile MUST satisfy all six controls:
1. **Pinned Base Image**: Use exact version tags (or `@sha256:...` digests), e.g. `node:22.17.1-alpine3.21`—never `node:latest`.
2. **Multi-Stage Separation**: Install dev/build toolchains in `AS builder`; copy only compiled artifacts and production dependencies into the final slim/distroless runtime stage.
3. **Deterministic Dependency Lock**: Use `npm ci --omit=dev`, `uv sync --frozen`, `cargo build --locked`, or `go build -mod=readonly`.
4. **Non-Root Runtime User**: Create or switch to a dedicated low-privilege user (`USER node` or `USER 10001:10001`).
5. **Clean `.dockerignore`**: Exclude `.git`, `node_modules`, `.env*`, test fixtures, and local artifacts so secrets never enter the build context.
6. **Exec-Form Entrypoint**: Use JSON exec syntax `CMD ["node", "dist/server.js"]` (not shell string `CMD node ...`) so PID 1 receives `SIGTERM` directly!

## 2. Kubernetes Deployment & Probe Checklist

- **Liveness Probe (`/healthz`)**: Checks only that the event loop / process is alive (returns `200 OK` in `< 5 ms`). Never queries Postgres/Redis (prevents cascading restarts during transient DB failovers).
- **Readiness Probe (`/readyz`)**: Verifies DB/queue reachability AND `isDraining === false`. Failing readiness removes the pod from Service endpoints cleanly without killing it.
- **Resource Requests & Limits**: Always define `requests.cpu`, `requests.memory`, and `limits.memory` (avoid aggressive CPU throttling unless strictly needed).
- **SecurityContext**: Set `runAsNonRoot: true`, `allowPrivilegeEscalation: false`, `readOnlyRootFilesystem: true`, and `capabilities.drop: ["ALL"]`.
- **PodDisruptionBudget (PDB)**: Set `minAvailable: 1` (or `maxUnavailable: 1`) for multi-replica stateful/critical services.

## 3. Structured Observability (Logs, Metrics, Traces)

- **Structured JSON Logs**: Emit single-line JSON to `stdout` (never write rotated log files inside ephemeral containers):
  ```json
  {"ts":"2026-12-07T14:22:01.120Z","level":"info","service":"billing-worker","correlationId":"corr_9f21a","event":"job_completed","jobId":"job_482","attempt":1,"durationMs":43}
  ```
- **Secret Redaction**: Explicitly strip `authorization`, `cookie`, `x-api-key`, `password`, and `token` keys at the logger serializer layer.
- **RED / USE Metrics**: Track **Rate**, **Errors**, and **Duration** (p50/p95/p99 histograms) on every inbound endpoint and outbound dependency, plus queue depth and circuit-breaker state gauges.

## 4. CI/CD Pipeline Hygiene

- Run fast deterministic gates first: lint -> typecheck -> stub/secret scan -> unit tests -> container vulnerability scan -> integration tests.
- Pin GitHub Actions by full commit SHA or immutable major tag; grant minimal `permissions:` (`contents: read`) per job.
- Never echo secrets in CI logs; inject credentials via OIDC short-lived tokens rather than static long-lived IAM keys whenever supported.
