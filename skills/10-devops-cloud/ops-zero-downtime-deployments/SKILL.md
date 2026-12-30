---
name: ops-zero-downtime-deployments
category: 10-devops-cloud
tags: [zero-downtime, canary, blue-green, progressive-delivery, argo-rollouts]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Architects zero-downtime progressive delivery pipelines using bounded rolling
  budgets, weighted canary and blue-green traffic shifting, automated metric
  rollback gates, N-1 backward-compatible contracts, and connection draining.
  Use when designing rolling-update maxUnavailable/maxSurge strategies,
  authoring Argo Rollouts, Flagger, or ALB/NGINX weighted canary and blue-green
  traffic shifts, wiring automated error-rate/latency rollback gates, enforcing
  N-1 API/schema compatibility during dual-version overlap, or validating load
  balancer connection draining. Do not use when authoring baseline Kubernetes
  pod securityContext, probes, or HPA/PDB specs (use
  ops-kubernetes-probes-manifests), building multi-stage Dockerfiles (use
  ops-docker-multistage-hardening), writing on-call incident runbooks (use
  ops-incident-response-runbooks), running lock-safe PostgreSQL DDL migrations
  in isolation (use db-zero-downtime-migrations), or configuring Terraform state
  backends (use ops-terraform-opentofu-iac).
---

# Zero-Downtime Progressive Deployments & Traffic Gates

Ship production releases continuously with zero dropped requests and instant automated blast-radius containment when error rates, tail latency, or saturation regress under real traffic.

## Pre-Flight Inspection Gate

Verify release compatibility and traffic-routing plumbing before starting a rollout design:

1. **Confirm N-1 Compatibility Across Mixed Versions**: During every rolling or canary deployment, version `N-1` (stable) and version `N` (canary/green) execute simultaneously against the same database, cache keys, message queues, and API clients. Audit all schema changes, Redis serialization formats, and protobuf/JSON payloads for dual-read/dual-write safety.
2. **Verify Traffic Split & Drain Mechanics**: Confirm whether traffic shifting happens at L7 (Ingress/Gateway API/Envoy/ALB weighted target groups) or L4 (`maxSurge`/`maxUnavailable` ReplicaSets), plus load balancer deregistration delay (`>= 30s`) and HTTP keep-alive timeouts (`upstream_keepalive > lb_idle_timeout`).
3. **Establish Automated Rollback Metrics**: Verify Prometheus/Datadog/CloudWatch queries for canary vs. baseline 5xx error ratio, P99 latency, and minimum traffic volume (`>= 20` RPS or synthetic probe guard) so automated analysis never promotes on empty data.

## Deterministic Execution Protocol

Execute releases using the strategy selected from [references/progressive-delivery-and-compat-matrix.md](references/progressive-delivery-and-compat-matrix.md):

1. **Enforce Expand-Migrate-Contract for All Shared State**:
   - **Release 1 (Expand)**: Add new nullable columns, versioned cache key prefixes (`v2:`), or tolerant deserializers while continuing to serve and write `N-1` contracts.
   - **Release 2 (Switch)**: Deploy code reading/writing the new format after backfilling data; verify both `N-1` and `N` pass mixed-version integration tests.
   - **Release 3 (Contract)**: Remove deprecated columns/fields only after `100%` of traffic has left `N-1` and rollback window (`>= 24h`) has elapsed.
2. **Tune Rolling Update Surge & Unavailability Budgets**:
   - For standard stateless Deployments, set `maxUnavailable: 0` and `maxSurge: 25%` (or `1`) so capacity never dips below `100%` during rollouts, paired with `minReadySeconds >= 15` to catch crash-on-traffic bugs before advancing the next pod.
3. **Implement Weighted Canary Traffic Shifting with Automated Analysis Gates**:
   - Ramp traffic monotonically in staged steps: `5% (5m) -> 20% (10m) -> 50% (10m) -> 100%`, running an automated `AnalysisTemplate` / metric gate continuously at every step.
   - Trigger **automatic abort & instant shift back to `100%` stable** if canary 5xx exceeds `baseline + 0.5%` (or absolute `> 1%`), canary P99 latency exceeds `1.5x` baseline, or `consecutiveErrorLimit` breaches—never wait for human Slack review to halt a broken canary.
4. **Use Blue-Green with Preview Validation for Stateful/High-Risk Cutovers**:
   - Provision full-capacity `green` stack behind an internal preview service/host, execute automated smoke & synthetic transaction suites against preview, flip production traffic atomically, and keep `blue` warm (`scaleDownDelaySeconds >= 300`) for sub-second rollback.
5. **Eliminate Keep-Alive & Connection-Drain 502 Races**:
   - Configure application HTTP `keepAliveTimeout` strictly **higher** than upstream LB idle timeout (e.g., ALB idle `60s` -> app `keepAliveTimeout: 65s`, `headersTimeout: 66s`) so the LB never reuses a half-closed socket.
   - Verify zero non-2xx responses under continuous synthetic load (`k6` / `hey` at `50 RPS`) throughout a full canary promotion and forced abort drill.

## Quantitative & Structural Guardrails

- **Capacity Preservation Floor**: Rolling updates maintain `>= 100%` desired healthy pods (`maxUnavailable: 0`, `maxSurge >= 1`) throughout rollout; zero cold-capacity drops.
- **Automated Gate Latency**: Canary metric analysis evaluates every `<= 60s` and aborts automatically within `<= 3m` of an error-rate or P99 breach.
- **Keep-Alive Ordering Invariant**: `app_keepalive_timeout_s >= lb_idle_timeout_s + 5` AND `lb_deregistration_delay_s >= max_inflight_request_s + 10`.
- **Zero-Drop Rollout Proof**: Synthetic load test during deployment (`>= 50 RPS` sustained across full rollout + rollback) measures `0` connection resets (`ECONNRESET`) and `0` unexpected `502`/`503`/`504` responses.
- **Warm Rollback Window**: Blue-green deployments preserve the previous `blue` ReplicaSet warm for `>= 300s` post-cutover to guarantee `< 5s` traffic revert.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Coupling destructive schema/contract removals (`DROP COLUMN`, removing required JSON fields, changing Redis serialization format in-place) in the same release as the application code switch.
- **Strictly Forbidden**: Running rolling updates with `maxUnavailable: 50%` or `Recreate` strategy on customer-facing stateless APIs (guarantees immediate outage or capacity collapse).
- **Strictly Forbidden**: Relying solely on manual dashboard eye-balling to advance or abort canary steps without automated metric rollback gates.
- **Strictly Forbidden**: Setting application HTTP `keepAliveTimeout` shorter than ALB/NGINX upstream idle timeout (triggers intermittent `502 Bad Gateway` storms during load spikes and drains).
- **Strictly Forbidden**: Scaling down `blue` immediately (`scaleDownDelaySeconds: 0`) on blue-green cutover, forcing slow cold-start image pulls during an emergency rollback.

## Progressive References & Worked Example

- Rollout strategy decision matrix, Expand-Migrate-Contract timeline, LB keep-alive timing & automated gate thresholds: [references/progressive-delivery-and-compat-matrix.md](references/progressive-delivery-and-compat-matrix.md)
- Complete Argo Rollouts weighted canary + Prometheus `AnalysisTemplate` + synthetic zero-drop verification: [examples/argo-rollouts-canary-bluegreen-migration.md](examples/argo-rollouts-canary-bluegreen-migration.md)
