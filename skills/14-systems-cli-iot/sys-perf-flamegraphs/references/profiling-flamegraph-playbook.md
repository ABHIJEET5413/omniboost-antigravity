# Cross-Language Profiling, Flamegraphs & Controlled Benchmarking Playbook

## 1. Profiler Selection Matrix by Runtime

| Runtime | On-CPU Flamegraph Tool | Memory / Allocation Profiler | Off-CPU / Lock / Async Profiler |
| --- | --- | --- | --- |
| **Linux Native (C/C++/Rust)** | `perf record -F 99 -g --call-graph dwarf` / `cargo flamegraph` | `heaptrack`, `valgrind --tool=massif`, `jemalloc` prof | `perf sched`, eBPF `offcputime-bpfcc` |
| **Node.js (V8)** | `node --cpu-prof` (DevTools flamechart) / `0x` / `clinic flame` | `node --heap-prof` / `--inspect` heap snapshot | `clinic bubbleprof` / `perf_hooks.monitorEventLoopDelay` |
| **Python** | `py-spy record -o flame.svg --pid <PID>` (zero-overhead sampling!) | `memray run` / `tracemalloc` | `py-spy --idle` (includes I/O wait frames) |
| **Go** | `go tool pprof /debug/pprof/profile` | `go tool pprof -alloc_space /heap` | `/debug/pprof/block` & `/debug/pprof/mutex` |
| **JVM** | `async-profiler` (`-e cpu -f flame.html`) | `async-profiler -e alloc` / JFR | `async-profiler -e lock` / `-e wall` |

## 2. How to Read a Flamegraph in 60 Seconds

1. **X-Axis Is Alphabetical, NOT Time**: Width represents % of total sampled frames. Look for the **widest towers and widest flat tops (self-time plateaus)**.
2. **Differentiate Self Time vs. Inclusive Time**: A wide base frame (`main`, `handleRequest`) merely calls children; the true cost lives at the **flat upper plateaus** where no narrower child sits on top.
3. **Spot Hidden Runtime Overhead**: Wide plateaus in `GC::MarkSweep`, `malloc`/`free`, `JSON.parse`, `RegExp::Exec`, `pthread_mutex_lock`, or `memcpy` immediately reveal the real culprit.
4. **Compare Differential Flamegraphs**: Capture `before.folded` and `after.folded` -> generate a red/blue differential flamegraph (`difffolded.pl`) to confirm your targeted plateau actually shrank without inflating a neighbor!

## 3. Benchmarking Hygiene (Avoiding Lies From Microbenchmarks)

| Benchmarking Trap | Why It Lies | Controlled Fix |
| --- | --- | --- |
| **Dead-Code Elimination** | JIT/LLVM deletes unused computation -> "0.1 ns/op!" | Accumulate checksum/sink output and print/assert it after timing |
| **Cold JIT / Cold Cache** | First run measures compilation & disk read, not steady state | Discard explicit warmup iterations before timing window |
| **Mean-Only Reporting** | Single GC pause skews mean; hides tail latency | Report `p50`, `p95`, `p99`, `allocs/op`, and `RSS delta` across `>= 5` runs |
| **Toy Input Size (`N = 10`)** | `O(N^2)` beats `O(N log N)` at `N = 10`, explodes at `N = 10,000` | Benchmark across realistic production sizes (`1x`, `10x`, `100x`) |

## 4. The 4-Step Leverage Ladder (Always Top-Down)
1. **Algorithmic Complexity**: Replace linear scans inside loops (`O(N * M)`) with `Set`/`Map`/hash join (`O(N + M)`).
2. **I/O & Syscall Batching**: Replace per-row `fs.writeSync`/SQL calls with buffered chunks (`64 KiB` buffers, `UNNEST` batch inserts).
3. **Allocation & Copy Reduction**: Pre-size arrays/buffers, avoid repeated regex compilation inside loops, reuse typed buffers.
4. **CPU Cache Locality**: Prefer contiguous flat typed arrays over deeply nested pointer-chasing object graphs.

## 5. Bottleneck Signature -> Optimization Playbook
| Flamegraph / Counter Signature | Primary Bottleneck | Targeted Engineering Remediation |
| --- | --- | --- |
| Wide plateau in `malloc`/`free`/`runtime.mallocgc` | Allocation churn in hot path | Preallocate slices/buffers, reuse pools, or convert heap structs to stack values |
| High `futex_wait` / `pthread_mutex_lock` | Cross-thread lock contention | Shard maps by hash key, use lock-free atomics, or batch updates per worker thread |
| High L3 cache misses (`LLC-load-misses > 10%`) | Pointer-chasing AoS layout | Pack hot fields contiguously (SoA / flat vectors) to leverage hardware prefetchers |
| High `branch-misses` (> 5%) | Unpredictable data-dependent `if` | Sort inputs before tight loops or rewrite as branchless bitwise/conditional-move ops |
| Flat low-CPU on-CPU graph + slow wall time | Off-CPU I/O, DNS, or scheduling stall | Capture off-CPU / `sched_switch` flamegraph and inspect blocking syscalls |
| High `write`/`read` kernel frames | Unbuffered byte-by-byte syscalls | Wrap descriptors in `BufReader`/`BufWriter` (64 KB chunks) or use `writev` |
