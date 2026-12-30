---
name: qa-load-stress-benchmarking
category: 07-testing-qa
tags: [load-testing, k6, locust, performance-slo, bottleneck-profiling]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Designs realistic arrival-rate load, breakpoint stress, spike, and endurance
  soak benchmarks using k6, Locust, or Artillery with strict percentile SLO
  gates and infrastructure bottleneck correlation. Use when authoring open-loop
  arrival-rate traffic profiles, tuning warmup stages, gating CI on p95/p99
  latency and error-rate thresholds, discovering saturation knees via ramping
  stress tests, or diagnosing DB connection-pool, lock, CPU, and GC bottlenecks
  under concurrency. Do not use when writing unit suites with test doubles (use
  qa-unit-testing-doubles), checking OpenAPI or Pact contract schemas (use
  qa-integration-contract-tests), automating browser UI clicks (use
  qa-e2e-playwright-cypress), injecting packet loss or node kills (use
  qa-chaos-fault-injection), shrinking algebraic properties or running mutation
  testing (use qa-property-mutation-testing), or generating masked seed records
  (use qa-test-data-fixtures).
---

# Load, Stress & Soak Performance Benchmarking

Measure true service throughput ceilings and tail-latency behavior under open-loop arrival rates, enforce falsifiable p95/p99 SLO thresholds, and isolate exact saturation bottlenecks before production traffic hits them.

## Pre-Flight Inspection Gate

Before generating load against any target environment:

1. **Confirm Isolated Target & Blast-Radius Guardrails**: Verify the benchmark targets a dedicated production-parity staging cluster (never shared production or single-core laptop containers unless explicitly running micro-benchmarks) and alert owners of scheduled high-RPS windows.
2. **Collect Baseline Traffic Telemetry**: Extract real production endpoint mix percentages (e.g., 65% `GET /catalog`, 25% `POST /cart`, 10% `POST /checkout`), payload byte distributions, cache hit ratios, and peak RPS from observability dashboards.
3. **Define Explicit SLO Thresholds Before Running**: Lock numerical pass/fail criteria for p95 latency, p99 latency, 5xx error budget (`< 0.1%`), and target arrival rate (`req/s`) before launching a single virtual user.
4. **Verify Load-Generator Headroom**: Confirm generator CPU (`< 70%`), ephemeral TCP port range (`ip_local_port_range`), and open file descriptor limits (`ulimit -n >= 65535`) so the client never becomes the hidden bottleneck.

## Deterministic Execution Protocol

Follow these six phases for every load, stress, or soak campaign:

1. **Model Open-Loop Arrival Rates (Prevent Coordinated Omission)**:
   - Use open-loop executors (`constant-arrival-rate` or `ramping-arrival-rate` in k6; `constant_throughput` pacing in Locust) so new requests arrive on schedule even when the server slows down, exposing true queueing delay.
   - Reserve closed-loop VU loops (`constant-vus`) strictly for simulating bounded human-session concurrency with realistic think times.
2. **Structure Four Distinct Execution Stages**:
   - **Warm-up (1–3 min)**: Prime JIT compilers, TLS session caches, DB prepared statements, and connection pools; exclude warm-up samples from steady-state SLO evaluation via tagged thresholds.
   - **Steady Load (10–20 min)**, **Breakpoint Staircase** (step up +20% RPS every 2 min until SLO breach), **Spike** (instant 5× burst), or **Soak** (4–12 h at 70% peak) selected from [references/load-profiles-bottleneck-playbook.md](references/load-profiles-bottleneck-playbook.md).
   - **Cool-down (1–2 min)**: Drain in-flight requests and verify memory, goroutines, and DB connections return to baseline.
3. **Eliminate Synthetic Cache-Hit Illusion**:
   - Drive requests from pre-loaded high-cardinality datasets (`SharedArray` / CSV feeders with >= 10,000 distinct IDs and Zipfian skew) rather than polling one cached SKU repeatedly.
   - Generate unique `Idempotency-Key` / order payloads per write request so mutations actually exercise indexes and write-ahead logs.
4. **Enforce Hard Machine-Readable Thresholds**:
   - Encode per-endpoint `thresholds` directly inside the script (`http_req_duration{endpoint:checkout}: ['p(95)<250', 'p(99)<600']`, `http_req_failed: ['rate<0.005']`) so the CLI exits non-zero (`exit 99` in k6) on any regression.
5. **Correlate Saturation Knee Against System Telemetry**:
   - Capture synchronized time-series across four planes during the run: application (p50/p95/p99, GC pause, event-loop lag), database (`pg_stat_activity` active/waiting, lock waits, buffer hit ratio, IOPS), cache (Redis ops/s, evictions), and host (CPU steal/throttling, RSS memory slope).
6. **Publish Reproducible Benchmark Evidence**:
   - Record exact git SHA, hardware spec, dataset cardinality, script flags, observed saturation RPS knee, root bottleneck signature, and before/after delta table.

## Quantitative & Structural Guardrails

- **Tail-Latency Reporting**: Report `p50`, `p95`, `p99`, and `max` per endpoint; **never** judge health by arithmetic mean latency alone or average pre-computed percentiles across nodes.
- **Generator Saturation Ceiling**: Load-generator CPU must stay `<= 70%` and `dropped_iterations` in k6 must remain `< 0.5%` of total iterations; otherwise scale `preAllocatedVUs` / `maxVUs` or distribute generators.
- **Soak Leak Criterion**: Over a `>= 2 h` soak test, steady-state RSS memory slope must remain `<= 1% / hr` after warmup and active DB connections must return to `<= baseline + 2` after cool-down.
- **Error-Rate Budget**: Steady-state `http_req_failed` rate `< 0.1%` (excluding intentional `429` rate-limit verification scenarios tagged separately).
- **Little's Law Sanity Check**: Cross-check concurrency via `L = lambda * W` (average in-flight requests = arrival rate × mean response time) to detect silent client throttling or dropped requests.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Running closed-loop fixed-VU scripts without arrival-rate pacing and claiming the recorded latency reflects production under slowdown (Coordinated Omission).
- **Strictly Forbidden**: Benchmarking a single hardcoded GET ID that sits 100% in L1/Redis cache and extrapolating throughput to write-heavy production workloads.
- **Strictly Forbidden**: Skipping warm-up windows or aggregating cold-start spikes and steady-state metrics into one undifferentiated average.
- **Strictly Forbidden**: Declaring a load test "passed" because CPU stayed under 40% while ignoring DB connection-pool wait queues, lock contention, or generator dropped iterations.
- **Strictly Forbidden**: Executing destructive stress/breakpoint ramps against production endpoints without isolated capacity and automated abort thresholds (`abortOnFail: true`).

## Progressive References & Worked Example

- Workload profile matrices, Coordinated Omission math & bottleneck triage table: [references/load-profiles-bottleneck-playbook.md](references/load-profiles-bottleneck-playbook.md)
- k6 arrival-rate script, Locust user mix & PostgreSQL pool saturation case study: [examples/k6-locust-checkout-saturation-benchmark.md](examples/k6-locust-checkout-saturation-benchmark.md)
