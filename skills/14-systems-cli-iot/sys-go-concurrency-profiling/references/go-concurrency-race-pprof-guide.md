# Go Structured Concurrency, `-race` & `pprof` Profiling Playbook

## 1. Go Concurrency Primitive Selection Matrix

| Problem | Right Go Primitive | Common Misuse to Avoid |
| --- | --- | --- |
| Bounded parallel jobs returning errors | `errgroup.WithContext(ctx)` + `g.SetLimit(N)` | Spawning 10,000 unbounded goroutines + ignoring errors |
| Shared in-memory cache/counters | `sync.RWMutex` + plain `map` (or `atomic.Int64`) | Unprotected `map` access (fatal crash) or misusing `sync.Map` for write-heavy maps |
| Streaming producer -> consumer pipeline | Bounded `chan T` + `select { case ch <- v: case <-ctx.Done(): }` | Unbuffered channel send without `<-ctx.Done()` (permanent goroutine leak on early cancel) |
| Coalescing duplicate cache misses | `golang.org/x/sync/singleflight.Group` | Firing 500 concurrent DB queries on hot-key expiry |
| Graceful OS shutdown | `signal.NotifyContext(ctx, syscall.SIGTERM, syscall.SIGINT)` + `srv.Shutdown(drainCtx)` | `os.Exit(0)` abruptly killing in-flight requests |

## 2. Five Classic Go Goroutine & Memory Leak Patterns

1. **Blocked Channel Send After Consumer Returns Early**: Consumer breaks out on first error while producer blocks forever on `out <- item`. Fix: buffer `out` OR wrap every send in `select { case out <- item: case <-ctx.Done(): return ctx.Err() }`.
2. **Unstopped `time.Ticker`**: Calling `time.NewTicker(d)` without `defer ticker.Stop()` leaks timer resources in pre-1.23 Go and keeps loops running.
3. **Sub-Slicing Huge Backing Arrays**: `small := hugeBuf[0:10]` pins the entire 50 MB `hugeBuf` in RAM forever! Fix: `out := append([]byte(nil), hugeBuf[0:10]...)` (or `bytes.Clone`).
4. **Unclosed/Undrained `http.Response.Body`**: Fails to return TCP keep-alive socket to pool -> socket exhaustion (`TIME_WAIT` spike). Always `defer func() { io.Copy(io.Discard, io.LimitReader(resp.Body, 4096)); resp.Body.Close() }()`.
5. **`errors.Is` / `errors.As` Wrapping**: Always wrap errors with `fmt.Errorf("fetch order %s: %w", id, err)` (using `%w`, never `%v` when callers inspect sentinel errors!).

## 3. Production `pprof` Profiling Commands (Zero-Guesswork Triage)

Bind `net/http/pprof` strictly on `127.0.0.1:6060` (NEVER expose on public internet interfaces!):
- **30-Second CPU Profile**: `go tool pprof -http=:8081 http://127.0.0.1:6060/debug/pprof/profile?seconds=30`
- **Live Heap Allocations (`alloc_space` for GC pressure, `inuse_space` for leaks)**:
  `go tool pprof -alloc_space -top http://127.0.0.1:6060/debug/pprof/heap`
- **Goroutine Leak Dump (grouped by stack trace)**:
  `curl -s "http://127.0.0.1:6060/debug/pprof/goroutine?debug=1" | head -n 60`
- **Mutex Contention**: Enable `runtime.SetMutexProfileFraction(5)` and inspect `/debug/pprof/mutex`.
- **Microbenchmark Allocation Check**: `go test -bench=. -benchmem -count=5 ./...` (watch `allocs/op`!).

## 5. Go Production Concurrency & `pprof` Triage Table
| Symptom | `pprof` / Race Detector Signal | Deterministic Fix Pattern |
| --- | --- | --- |
| Goroutine leak | `/debug/pprof/goroutine?debug=1` climbs monotonically | Pass `context.Context` into every blocking `select` and close producer channels cleanly |
| Unbounded worker fan-out | OOM under burst load (`50k` concurrent requests) | Bound concurrency with `errgroup.SetLimit(N)` or buffered semaphore channel |
| Data race on shared map | `go test -race` reports concurrent read/write | Guard map with `sync.RWMutex`, shard locks, or isolate ownership to one actor goroutine |
| Timer leak in tight `select` | Heap profile dominated by `time.After` timers | Reuse `time.NewTimer` with explicit `Stop()` and drain (or Go 1.23+ GC-safe timer reset) |
| Hidden lock contention | `/debug/pprof/mutex` shows `> 20%` wait time | Move I/O, JSON encoding, and network calls strictly outside `mu.Lock()` critical sections |
| Slice backing-array retention | Sub-slice `buf[:16]` pins 10 MB buffer in heap | Copy retained small sub-slices (`bytes.Clone` / `slices.Clone`) before returning |
| Blocking shutdown hang | Kubernetes sends `SIGKILL` after 30s grace period | Wire `signal.NotifyContext`, call `srv.Shutdown(ctx)`, and `wg.Wait()` with explicit deadline |
| Panic crashing whole process | Unrecovered panic inside spawned background goroutine | Wrap worker goroutine entry points with deferred `recover()` + structured error metric |
