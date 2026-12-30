---
name: qa-chaos-fault-injection
category: 07-testing-qa
tags: [chaos-engineering, fault-injection, toxiproxy, resilience]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Designs and automates controlled fault-injection experiments using Toxiproxy, MSW
  failure handlers, and Kubernetes pod-kill manifests to verify circuit breakers,
  bounded retries, timeout budgets, and graceful degradation under real failure modes.
  Use when staging controlled fault-injection drills with Toxiproxy, MSW error handlers,
  or Kubernetes pod-kill manifests to inject 5xx bursts, TCP latency jitter, DNS
  blackholes, disk exhaustion, or database failovers and assert circuit breakers,
  bounded retries, timeouts, and graceful degradation.
  Do not use when running sustained throughput or k6/Locust capacity load benchmarks
  (use qa-load-stress-benchmarking), validating OpenAPI or Pact consumer-provider
  schemas under healthy responses (use qa-integration-contract-tests), eradicating
  unintended CI flakiness (use qa-flaky-test-forensics), writing unit test doubles for
  pure business logic (use qa-unit-testing-doubles), or authoring production incident
  postmortems (use pm-blameless-postmortem).
---

# QA — Chaos & Fault Injection

Prove resilience empirically before production outages do. Every fault experiment starts from a measurable steady-state hypothesis, injects a scoped, reversible failure mode (network toxic, upstream 5xx burst, DNS drop, pod eviction, or DB failover), verifies protective controls trip within SLA, and confirms clean post-fault recovery.

## Pre-Flight Inspection Gate

Before injecting any fault into a test harness, staging cluster, or game-day environment:

1. **Define the Steady-State Hypothesis**: Capture baseline metrics before perturbation—availability (`>= 99.5%`), p95 latency, fallback response contract, error budget burn, and zero orphaned transactions or corrupted writes.
2. **Lock the Blast Radius & Abort Kill-Switch**: Bind every fault strictly to isolated test namespaces, local Docker Compose proxies, or single staging canary pods with automatic TTL rollback (`<= 120s`) and a one-command abort trigger.
3. **Select Fault Layer**: Consult [references/fault-injection-taxonomy.md](references/fault-injection-taxonomy.md) to pick the minimal realistic injection layer: MSW (HTTP client/frontend), Toxiproxy (TCP/L4 latency, resets, bandwidth caps), or Kubernetes Chaos Mesh / Litmus (pod kill, DNS blackhole, disk fill, primary failover).

## Deterministic Execution Protocol

1. **Step 1 — Establish Healthy Baseline**:
   - Run the target client/service flow with zero faults active and record steady-state throughput, p95 latency, circuit-breaker state (`CLOSED`), and downstream call count.
2. **Step 2 — Inject Targeted Failure Mode**:
   - Activate one fault vector at a time via declarative config or proxy API (e.g., Toxiproxy `latency` `1800ms +/- 400ms`, `reset_peer`, `limit_data`, HTTP `503`/`429` burst with `Retry-After`, DNS `NXDOMAIN`, or K8s `PodChaos` kill).
   - Ensure the fault has an explicit auto-expiry duration so crashed test runners never leave a poisoned environment behind.
3. **Step 3 — Assert Resilience Invariants During Fault**:
   - **Timeouts & Budgets**: Requests abort within configured client timeout (`<= 2000ms`), never hanging sockets indefinitely.
   - **Retry Amplification Cap**: Downstream attempts stay bounded (`<= 3` attempts with exponential backoff + jitter) and NEVER retry non-idempotent mutations lacking idempotency keys.
   - **Circuit Breaker Transition**: Breaker trips from `CLOSED` to `OPEN` after the configured consecutive failure threshold (e.g., `5` failures) and short-circuits callers in `<= 20ms` without hammering the failing dependency.
   - **Graceful Degradation**: Callers receive stale-while-revalidate cache, degraded read-only payload, or structured RFC 7807 `503 Service Unavailable`—never unhandled `500` stack traces or partial silent corruption.
4. **Step 4 — Remove Fault & Verify Half-Open Recovery**:
   - Clear all toxics/handlers or allow evicted pods to pass readiness probes.
   - Assert the circuit breaker transitions `OPEN -> HALF_OPEN -> CLOSED` after its cooldown window and restores baseline latency and error rate (`0%`) without requiring a manual service restart.
5. **Step 5 — Archive Telemetry & Regression Gate**:
   - Emit structured metrics (fault start/end timestamps, breaker state transitions, retry multiplier, fallback ratio) and wire fast L4/HTTP fault scenarios into CI.

## Quantitative & Structural Guardrails

- **Blast-Radius Isolation**: Chaos experiments MUST target isolated CI containers, ephemeral environments, or explicitly labeled staging pods (`chaos-eligible=true`)—never unguarded production clusters without formal game-day authorization.
- **Automatic Fault TTL**: Every injected network/pod/disk fault MUST declare an automatic teardown timeout (`<= 120s` in CI) plus a `finally` cleanup block removing all Toxiproxy toxics.
- **Retry Amplification Limit**: Observed `downstream_attempts / incoming_requests` during a 100% upstream outage MUST stay `<= 1.5` once the circuit breaker opens (preventing retry storms).
- **Recovery Time Objective (RTO)**: After fault removal, service error rate MUST return to `0%` within `<= 2x` the circuit-breaker cooldown or Kubernetes readiness probe period.
- **Data Integrity Invariant**: `0` duplicate ledger writes, `0` dropped acknowledged queue messages, and `0` torn database records after mid-flight connection resets or pod kills.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Running destructive pod-kill, disk-fill, or packet-drop scripts against production namespaces without an automated abort metric and explicit blast-radius label selector.
- **Strictly Forbidden**: Asserting only "the app didn't crash" without checking retry counts, circuit-breaker transitions, fallback response bodies, and post-fault automatic recovery.
- **Strictly Forbidden**: Injecting 5 simultaneous unrelated faults in a single test case, making it impossible to attribute which resilience control succeeded or failed.
- **Strictly Forbidden**: Leaving Toxiproxy toxics or MSW fault handlers active across test boundaries because teardown was omitted from `afterEach` / `finally`.
- **Strictly Forbidden**: Retrying non-idempotent `POST /charges` or `POST /orders` mutations blindly on TCP reset without an idempotency key.

## Progressive References & Worked Example

- Multi-layer fault taxonomy, Toxiproxy/MSW/K8s specs & resilience assertion matrix: [references/fault-injection-taxonomy.md](references/fault-injection-taxonomy.md)
- Complete worked example (Toxiproxy TCP jitter + 503 burst drill asserting circuit breaker & half-open recovery): [examples/toxiproxy-circuit-breaker-drill.md](examples/toxiproxy-circuit-breaker-drill.md)
