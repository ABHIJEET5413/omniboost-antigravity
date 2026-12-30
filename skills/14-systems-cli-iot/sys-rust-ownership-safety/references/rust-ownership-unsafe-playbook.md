# Rust Borrowing, Error Hierarchies, Async & `unsafe` Audit Playbook

## 1. Idiomatic Parameter & Return Types

| Anti-Pattern Signature | Idiomatic Zero-Copy Signature | Why It Matters |
| --- | --- | --- |
| `fn parse(s: &String)` | `fn parse(s: &str)` | Accepts `&String`, `&'static str`, and string slices without allocation |
| `fn sum(v: &Vec<u64>)` | `fn sum(v: &[u64])` | Works on arrays, slices, `Vec`, and `SmallVec` seamlessly |
| `fn open(p: String)` | `fn open(p: impl AsRef<Path>)` | Accepts `&str`, `PathBuf`, `&Path`, `OsString` cleanly |
| `fn fmt(x: &str) -> String` (often unchanged) | `fn fmt<'a>(x: &'a str) -> Cow<'a, str>` | Zero heap allocation on the common fast path |

## 2. Error Design Split: Libraries vs. Applications

- **Library Crates**: Define concrete `#[non_exhaustive] pub enum MyError` using `thiserror::Error` with `#[from]` / `#[source]` so callers can match variants programmatically without downcasting strings.
- **Application Binaries / CLIs**: Use `anyhow::Result<T>` at top-level handlers with `.with_context(|| format!("failed to load config at {}", path.display()))` so failure chains report exact paths and causes cleanly.
- **Checked Math & UTF-8 Safety**:
  - Use `a.checked_mul(b).ok_or(MathError::Overflow)?` for financial/buffer-size arithmetic (`usize` overflow in release builds silently wraps without `--debug`!).
  - Never slice `&str` by arbitrary byte offset (`&s[..n]`)—use `s.char_indices()` or `s.is_char_boundary(n)`.

## 3. Tokio Async Concurrency Pitfalls

| Hazard | Symptom | Canonical Fix |
| --- | --- | --- |
| Blocking I/O or `std::thread::sleep` in `async fn` | Starves Tokio worker threads; p99 latency spikes globally | Use `tokio::time::sleep`, `tokio::fs`, or `tokio::task::spawn_blocking` |
| Holding `std::sync::Mutex` across `.await` | Deadlocks single/multi-threaded runtime (or fails `Send` bound) | Scope guard in `{ let val = guard.clone(); }` BEFORE `.await`, or use `tokio::sync::Mutex` only when needed |
| Unbounded `mpsc::unbounded_channel` | OOM kill under slow consumer backpressure | Always use `mpsc::channel(bounded_cap)` with explicit backpressure/timeout |
| `tokio::select!` cancellation safety | Half-consumed stream/buffer lost when sibling branch resolves first | Audit every branch for cancel-safety; keep stateful readers outside `select!` or use cancel-safe `recv()` |

## 4. `unsafe` Audit Checklist (Zero UB)
Before accepting any `unsafe` block, verify all 5 invariants:
1. Can safe Rust (`bytemuck`, `zerocopy`, slices, `NonZeroUsize`) eliminate `unsafe` entirely? If yes, delete `unsafe`.
2. Every pointer dereference proves: non-null, properly aligned, points to initialized memory of type `T`, within a single allocated object, and valid for the lifetime.
3. No simultaneous `&mut T` and `&T` aliasing exists (Stacked Borrows / Tree Borrows clean).
4. FFI boundaries catch panics (`std::panic::catch_unwind`) because unwinding across `extern "C"` is immediate Undefined Behavior!
5. Run `cargo +nightly miri test` on every unit test covering the `unsafe` module.

## 5. Rust Clippy, Miri & Ownership Verification Matrix
| Check Command | Defect Class Caught | CI Gate Expectation |
| --- | --- | --- |
| `cargo clippy --all-targets -- -D warnings` | Redundant `.clone()`, needless borrows, unwrap in lib code | Exit `0` with zero warnings |
| `cargo +nightly miri test` | Stacked/Tree Borrows UB, dangling pointers, uninit reads | Exit `0` on all `unsafe` unit suites |
| `cargo test --doc` | Stale rustdoc examples failing to compile or assert | Exit `0` across all public crates |
| `cargo audit` / `cargo deny check` | Known RustSec advisories and unapproved crate licenses | Exit `0` in release workflow |
| `RUSTFLAGS="-D unsafe-op-in-unsafe-fn"` | Implicit unsafe blocks hiding real FFI invariants | Enabled at crate root (`#![deny(unsafe_op_in_unsafe_fn)]`) |
| `cargo bench --no-run` | Criterion benchmark drift or broken trait bounds | Compiled on every PR touching hot modules |
