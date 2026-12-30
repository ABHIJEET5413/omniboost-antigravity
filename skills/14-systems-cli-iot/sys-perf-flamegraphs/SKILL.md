---
name: sys-perf-flamegraphs
category: 14-systems-cli-iot
tags: [profiling, flamegraphs, benchmarking, cpu-cache, latency]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces evidence-driven CPU, memory, and I/O performance optimization using
  sampling flamegraphs (perf, py-spy, clinic/0x, cargo flamegraph), baseline
  microbenchmarks, statistical p50/p95/p99 comparisons, and zero guesswork tuning.
  Use when diagnosing high CPU burn, latency tail spikes, GC pause overhead,
  hot-loop cache misses, or validating performance regressions before and after
  an optimization. Do not use when profiling SQL query plans
  (use db-query-plan-optimization), optimizing frontend Core Web Vitals
  (use fe-web-performance-cwv), running k6 HTTP load tests
  (use qa-load-stress-benchmarking), or debugging functional crashes
  (use core-04-root-debugger).
---

# Systems — Evidence-Driven Profiling & Flamegraph Optimization

Never optimize by intuition. Measure a realistic workload first, locate the exact wide plateau in a CPU/allocation flamegraph, optimize only the proven bottleneck, and verify improvement with controlled before-vs-after benchmarks.

## Pre-Flight Inspection Gate

Before modifying any code for performance:

1. **Lock the Target Metric & Workload**: Define one measurable objective (e.g., *"Reduce parser p99 latency from 48 ms to <= 15 ms at 10,000 items/sec"* or *"Cut peak RSS from 1.2 GB to <= 400 MB"*) with a reproducible benchmark input.
2. **Verify Production-Like Build Flags**: Never profile debug builds (`cargo build` without `--release`, `gcc -O0`, dev-mode React/Vite)—always profile optimized builds with debug symbols (`-g -fno-omit-frame-pointer` / `[profile.release] debug = true`).
3. **Select the Right Profiler**: Match the bottleneck class (On-CPU, Off-CPU/I-O wait, Heap Allocations, Lock Contention) to the exact sampling tool in [references/profiling-flamegraph-playbook.md](references/profiling-flamegraph-playbook.md).

## Deterministic Execution Protocol

Follow [references/profiling-flamegraph-playbook.md](references/profiling-flamegraph-playbook.md):

1. **Capture Baseline Numbers (Warmup + Multiple Trials)**:
   - Run warmup iterations to stabilize JIT/CPU frequency/caches, then record `min`, `p50`, `p95`, `p99`, throughput, and peak heap/RSS across `>= 5` runs (never trust a single noisy timing!).
2. **Capture & Read the Flamegraph Scientifically**:
   - **Width = Self + Inclusive Time (NOT chronological order!)**. Scan top-down for the widest flat plateaus ("mesas") representing actual CPU work (`self time`).
   - Distinguish **On-CPU burn** (serialization, regex backtracking, hashing, decompression, cache misses) from **Off-CPU blocking** (mutex contention, synchronous disk/DB waits, DNS lookups, GC stop-the-world pauses).
3. **Apply One Targeted High-Leverage Optimization Per Cycle**:
   - Follow the optimization leverage ladder: (1) Algorithmic complexity (`O(N^2) -> O(N log N)` / `O(N)`), (2) Eliminate redundant I/O & syscalls (batching/buffering), (3) Eliminate hot-loop allocations & copies (pre-sizing, pooling, zero-copy slices), (4) Data layout / cache locality (SoA, contiguous arrays).
4. **Re-Profile & Validate Zero Correctness Regression**:
   - Re-run the exact same benchmark harness + full correctness test suite after each single change.
   - Revert any optimization that adds complexity while yielding `< 10%` measured gain!
5. **Lock In a Permanent Benchmark Regression Guard**:
   - Record exact before/after numbers (hardware, runtime version, commit SHA, p50/p95/p99, allocs/op) in the PR or benchmark log so future edits cannot silently regress the hot path.

## Quantitative & Structural Guardrails

- **Zero Unmeasured Optimizations**: Every performance PR MUST record reproducible before-vs-after numbers (median + p95/p99 + memory/allocs) on the identical workload.
- **Release-Mode Profiling Only**: `0` conclusions drawn from unoptimized `-O0` / debug builds.
- **10% Complexity Threshold**: Reject readability-degrading micro-optimizations delivering `< 10%` measured improvement on end-to-end target metrics.
- **100% Equivalence Proof**: Optimized path passes exact output equivalence assertions against the baseline implementation across edge cases.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Hand-unrolling loops or replacing readable code with bit-hacks before capturing a flamegraph proving that function consumes `>= 15%` of total runtime.
- **Strictly Forbidden**: Benchmarking dead code eliminated by the compiler/JIT (always sink results via `black_box()` / accumulator output) or benchmarking without warmup iterations.
- **Strictly Forbidden**: Measuring On-CPU profiles when latency is actually Off-CPU lock/I-O wait (a 1% CPU service taking 2 seconds per request is waiting, not computing!).
- **Strictly Forbidden**: Leaving debug profilers or `/debug/pprof` exposed on public network ports after investigation.

## Progressive References & Worked Example

- Cross-language profiler matrix & flamegraph reading guide: [references/profiling-flamegraph-playbook.md](references/profiling-flamegraph-playbook.md)
- Controlled Node.js benchmark + allocation-eliminating parser optimization: [examples/benchmark-driven-parser-speedup.md](examples/benchmark-driven-parser-speedup.md)
