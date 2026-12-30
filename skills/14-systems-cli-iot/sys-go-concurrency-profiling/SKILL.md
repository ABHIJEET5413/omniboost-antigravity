---
name: sys-go-concurrency-profiling
category: 14-systems-cli-iot
tags: [golang, goroutines, context, race-detector, pprof]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces leak-free Go concurrency and profiling standards: context.Context
  cancellation propagation, bounded errgroup worker pools, channel ownership
  rules, mandatory go test -race verification, and net/http/pprof profiling.
  Use when writing concurrent Go services, goroutine pipelines, worker pools,
  channel fan-in/fan-out, or debugging Go race/goroutine leaks. Do not use when
  writing Rust async Tokio (use sys-rust-ownership-safety), C++ threading
  (use sys-cpp-memory-modernization), or general Linux perf flamegraphs
  (use sys-perf-flamegraphs).
---

# Systems — Go Concurrency, Channels & `pprof` Profiling

Eliminate goroutine leaks, silent data races, and unbounded fan-out OOMs by enforcing Go's structured concurrency contract: every goroutine has an explicit owner, a `context.Context` stop signal, and a deterministic join before returning.

## Pre-Flight Inspection Gate

Before authoring or modifying concurrent Go packages:

1. **Inspect `go.mod` & Toolchain**: Verify Go version (`1.22+` fixes loop-variable capture semantics, `slog` stdlib logging, `errors.Join`), `golang.org/x/sync/errgroup` availability, and existing `pprof`/metrics endpoints.
2. **Audit Goroutine Lifecycle Ownership**: For every `go func()` in touched files, ask: *"How does this goroutine terminate on error, timeout, or shutdown, and who waits for it to exit?"*
3. **Verify Race Detector Readiness**: Confirm `go vet ./...` and `go test -race ./...` run cleanly in the workspace.

## Deterministic Execution Protocol

Follow [references/go-concurrency-race-pprof-guide.md](references/go-concurrency-race-pprof-guide.md):

1. **Propagate `context.Context` as First Parameter Everywhere**:
   - Accept `ctx context.Context` on every I/O, RPC, DB, and background loop function. Never store `context.Context` inside long-lived structs; always `defer cancel()` immediately after `context.WithTimeout`/`WithCancel`.
2. **Bound Parallelism With `errgroup.SetLimit` or Buffered Semaphores**:
   - Never spawn `go handle(item)` per request item over an unbounded slice—use `g, gctx := errgroup.WithContext(ctx); g.SetLimit(maxWorkers)` so concurrency stays capped and the first error cancels sibling work cleanly.
3. **Enforce Single-Owner Channel Closing & Select Cancellation**:
   - Only the **sender** closes a channel—never a receiver (closing a closed channel or sending on a closed channel panics!).
   - Every blocking channel send/receive inside a worker MUST `select` on `<-ctx.Done()` so workers exit immediately when cancelled instead of leaking forever.
4. **Prevent Subtle Slice, Map & HTTP Body Hazards**:
   - Never read/write a Go `map` concurrently without `sync.Mutex`/`sync.RWMutex` (fatal unrecoverable runtime crash!).
   - Always close HTTP response bodies (`defer resp.Body.Close()`) AND drain small bodies (`io.Copy(io.Discard, resp.Body)`) so `http.Transport` reuses TCP connections cleanly.
   - Always set explicit `http.Server` timeouts (`ReadHeaderTimeout`, `ReadTimeout`, `WriteTimeout`, `IdleTimeout`) and `http.Client{Timeout: ...}`—never rely on `http.DefaultClient` (infinite timeout!).
5. **Verify Under `-race` & Leak Detection**:
   - Execute `go vet ./...` and `go test -race -count=3 ./...` (plus `runtime.NumGoroutine()` / `goleak` check) until exit code `0`.

## Quantitative & Structural Guardrails

- **100% `-race` Clean**: Every concurrent package passes `go test -race ./...` with `0` data races and `0` `go vet` warnings.
- **Zero Orphan Goroutines**: Every spawned goroutine terminates on `ctx.Done()` and is joined via `sync.WaitGroup` or `errgroup.Wait()` before parent return (`0` goroutine count growth across test runs).
- **Zero Default Infinite HTTP Clients**: `0` calls to `http.Get(...)` or `http.DefaultClient` without explicit context deadline / client timeout (`<= 30s`).
- **Bounded Concurrency**: Worker pools explicitly cap parallelism (`g.SetLimit(N)` or semaphore channel).

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Spawning fire-and-forget `go func()` goroutines with no `ctx.Done()` exit branch or `WaitGroup` join.
- **Strictly Forbidden**: Using `http.DefaultClient` or an `http.Server` with zero `ReadHeaderTimeout` (Slowloris DoS + leaked sockets).
- **Strictly Forbidden**: Swallowing returned `error` values via `_ = fn()` on I/O, close-on-write, or transaction commits.
- **Strictly Forbidden**: Closing a channel from a consumer goroutine or sharing an unprotected `map` across goroutines.

## Progressive References & Worked Example

- Go concurrency patterns, `-race` & `pprof` triage playbook: [references/go-concurrency-race-pprof-guide.md](references/go-concurrency-race-pprof-guide.md)
- Bounded `errgroup` fetcher with `ctx.Done()` cancellation & race-safe tests: [examples/go-bounded-errgroup-pipeline.md](examples/go-bounded-errgroup-pipeline.md)
