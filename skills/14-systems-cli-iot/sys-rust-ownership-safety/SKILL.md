---
name: sys-rust-ownership-safety
category: 14-systems-cli-iot
tags: [rust, ownership, unsafe-audit, error-handling, tokio]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces idiomatic, panic-free Rust systems engineering: borrowing over
  excessive cloning, typed Result error hierarchies (thiserror/anyhow), minimal
  documented unsafe blocks verified by Miri, clippy pedantic hygiene, and
  non-blocking Tokio async discipline.
  Use when authoring Rust crates, binaries, async Tokio services, FFI wrappers,
  or refactoring borrow-checker fighting code. Do not use when writing modern
  C++ RAII (use sys-cpp-memory-modernization), Go goroutines
  (use sys-go-concurrency-profiling), Tauri desktop commands
  (use desk-tauri-rust-web), or microcontroller firmware (use sys-embedded-mcu-rtos).
---

# Systems — Rust Ownership, Error & `unsafe` Safety

Write zero-panic, idiomatic Rust libraries and services that leverage the type system and borrow checker for compile-time correctness instead of hiding runtime faults behind `.unwrap()`, `.clone()` spam, or undocumented `unsafe`.

## Pre-Flight Inspection Gate

Before authoring or modifying Rust code:

1. **Inspect `Cargo.toml` & `Cargo.lock`**: Verify Rust edition (`2021`/`2024`), MSRV (`rust-version`), workspace crates, feature flags, and whether the target is a reusable library crate (`thiserror`) vs. application binary (`anyhow`).
2. **Verify Static Checkers Available**: Check `cargo check --all-targets`, `cargo clippy --all-targets -- -D warnings`, `cargo test`, and `cargo +nightly miri test` (if `unsafe` code is present).
3. **Audit Panic & Async Boundaries**: Identify every public boundary receiving untrusted input (HTTP, CLI, files, FFI) and confirm whether an async runtime (`tokio`) is active so blocking calls never starve worker threads.

## Deterministic Execution Protocol

Follow [references/rust-ownership-unsafe-playbook.md](references/rust-ownership-unsafe-playbook.md):

1. **Design Ownership & Borrow Signatures Cleanly**:
   - Accept borrowed slices (`&str`, `&[T]`, `&Path`) in read-only APIs instead of forcing callers to allocate `&String` or `&Vec<T>`.
   - Prefer `Cow<'a, str>`, iterators, and explicit lifetimes over blind `.clone()` calls in hot paths; reach for `Arc<T>` only for genuine cross-thread shared ownership.
2. **Eliminate Runtime Panics on Untrusted Paths**:
   - Ban `.unwrap()`, `.expect()`, direct indexing `slice[i]`, and unchecked arithmetic on external input—use `?` propagation, `.get(i)`, `checked_add`/`saturating_sub`, and structured domain error enums (`#[derive(thiserror::Error)]`).
3. **Quarantine & Prove Every `unsafe` Block**:
   - Wrap any required `unsafe` FFI/SIMD/pointer code in a minimal safe abstraction with an explicit `// SAFETY: ...` comment proving every precondition (alignment, non-null, lifetime, aliasing), and test under **Miri**.
4. **Protect Async Executors From Blocking Work**:
   - Never call `std::fs`, `std::thread::sleep`, synchronous SQL/network I/O, or long CPU loops directly inside `async fn` on Tokio—use `tokio::fs`, `tokio::task::spawn_blocking`, or `rayon`, and avoid holding `std::sync::MutexGuard` across `.await` points!
5. **Enforce Strict Clippy & Test Verification**:
   - Run `cargo clippy --all-targets -- -D warnings` and `cargo test --all-targets` until zero warnings and 100% tests pass.

## Quantitative & Structural Guardrails

- **Zero Production `.unwrap()` on Input Paths**: `0` unguarded `.unwrap()` / `panic!()` calls in library/request-handling paths (reserve `.expect("invariant")` solely for provable compile-time constants).
- **100% `// SAFETY:` Annotations**: Every `unsafe` block carries an explicit precondition proof comment and minimal scope (`<= 15` lines per block).
- **Zero Lock-Across-Await**: `0` `std::sync::Mutex` guards held across `.await` suspension points.
- **Zero Clippy Warnings**: `cargo clippy --all-targets -- -D warnings` exits `0`.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Silencing borrow-checker errors by spraying `.clone()` inside hot loops or leaking memory via `Box::leak` without architectural justification.
- **Strictly Forbidden**: Calling `std::fs::read` or CPU-bound compression directly inside a Tokio `async fn` without `spawn_blocking`.
- **Strictly Forbidden**: Writing `unsafe { ... }` without a `// SAFETY:` invariant proof or exposing raw pointers directly in safe public APIs.
- **Strictly Forbidden**: Indexing untrusted vectors/strings (`s[0..4]`) without UTF-8 char-boundary and bounds checks (panics on multibyte UTF-8!).

## Progressive References & Worked Example

- Rust borrowing, error hierarchies, Tokio & `unsafe` audit guide: [references/rust-ownership-unsafe-playbook.md](references/rust-ownership-unsafe-playbook.md)
- Panic-free Rust parser, typed `thiserror` & bounded Tokio worker: [examples/rust-panic-free-config-and-worker.md](examples/rust-panic-free-config-and-worker.md)
