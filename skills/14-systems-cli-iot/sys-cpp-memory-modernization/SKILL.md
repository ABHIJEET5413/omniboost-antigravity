---
name: sys-cpp-memory-modernization
category: 14-systems-cli-iot
tags: [cpp20, raii, smart-pointers, sanitizers, memory-safety]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Modernizes and hardens C++17/20/23 codebases with RAII ownership
  (unique_ptr, span, string_view), Rule-of-Zero/Five compliance, bounds-safe
  containers, zero raw new/delete, and ASan/UBSan/TSan sanitizer verification.
  Use when writing modern C++ libraries, refactoring legacy C-style pointers
  and raw buffers, eliminating use-after-free/memory leaks, or configuring
  CMake sanitizer builds. Do not use when writing Unreal Engine UObject C++
  (use game-unreal-cpp-blueprints), Rust crates (use sys-rust-ownership-safety),
  or bare-metal C firmware without STL/heap (use sys-embedded-mcu-rtos).
---

# Systems — Modern C++ Memory Safety & RAII

Eliminate memory leaks, buffer overflows, dangling pointers, and Undefined Behavior (UB) in C++17/20/23 by enforcing strict RAII ownership, `std::span`/`std::string_view` non-owning views, and mandatory AddressSanitizer + UBSan verification.

## Pre-Flight Inspection Gate

Before editing C++ headers or `.cpp` sources:

1. **Inspect Build & Compiler Baseline**: Read `CMakeLists.txt` / `meson.build` / `Makefile` to confirm C++ standard (`C++17`, `C++20`, `C++23`), compiler (`clang++`/`g++`/`MSVC`), exception/RTTI flags (`-fno-exceptions`), and warning flags (`-Wall -Wextra -Wpedantic -Wconversion`).
2. **Verify Sanitizer Availability**: Confirm ASan (`-fsanitize=address`), UBSan (`-fsanitize=undefined`), and TSan (`-fsanitize=thread`) build targets exist in CMake presets so every test run proves zero UB.
3. **Audit Ownership Boundaries**: Classify every pointer/handle in touched modules as **unique owner** (`std::unique_ptr`), **shared owner** (`std::shared_ptr`), **non-owning view** (`std::span<T>`, `std::string_view`, `T&`), or **C OS handle** (custom RAII deleter).

## Deterministic Execution Protocol

Follow [references/modern-cpp-raii-sanitizers.md](references/modern-cpp-raii-sanitizers.md):

1. **Eliminate Raw `new` / `delete` / `malloc` / `free` Completely**:
   - Use value semantics (`std::vector`, `std::string`, `std::array`) by default; use `std::make_unique<T>()` for polymorphic/heap ownership and custom `unique_ptr<FILE, decltype(&fclose)>` deleters for OS/C resources.
2. **Enforce Rule of Zero (or Strict Rule of Five)**:
   - Prefer **Rule of Zero**: compose RAII members so the compiler generates correct copy/move/destructor operations automatically.
   - If writing a custom low-level resource wrapper, explicitly define or `= delete` all five special member functions and mark move constructor/assignment `noexcept` (required for `std::vector` reallocation optimization!).
3. **Replace Pointer+Length Pairs With `std::span` & Bounds-Checked Views**:
   - Replace `void process(const uint8_t* buf, size_t len)` with `void process(std::span<const std::byte> buf)` so buffer sizes travel with pointers and cannot desync.
   - Never return a `std::string_view` or `std::span` referencing a local temporary variable (instant dangling view UB!).
4. **Prevent Signed Overflow, Uninitialized Reads & Narrowing**:
   - Brace-initialize all scalar members (`int count_{0};`), mark single-arg constructors `explicit`, use `std::size_t` safely without signed/unsigned wrap bugs, and return `std::optional<T>` / `std::expected<T, E>` instead of sentinel `-1`/`nullptr` codes.
5. **Run Compiler Warnings & Sanitizers Gate**:
   - Compile with `-Wall -Wextra -Wpedantic -Wconversion -Werror` and run tests under `-fsanitize=address,undefined` (and `-fsanitize=thread` for multithreaded tests) until `0` diagnostics remain.

## Quantitative & Structural Guardrails

- **Zero Raw Owning Pointers**: `0` calls to raw `new`, `delete`, `delete[]`, `malloc`, or `free` in application/library logic.
- **Zero Unbounded C String Calls**: `0` uses of `strcpy`, `strcat`, `sprintf`, `gets`, or raw `memcpy` without compile/runtime bounds proof (`std::span`).
- **100% Sanitizer Clean**: Test suite exits `0` under ASan + UBSan (`-fno-omit-frame-pointer -fsanitize=address,undefined`).
- **Noexcept Moves**: Every custom movable RAII type marks `T(T&&) noexcept` and `operator=(T&&) noexcept`.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Returning `std::string_view` or `const T&` bound to a temporary or local stack object.
- **Strictly Forbidden**: Using `std::shared_ptr` everywhere by default when single ownership (`std::unique_ptr` or stack value) suffices (causes atomic refcount overhead and reference-cycle leaks).
- **Strictly Forbidden**: Ignoring signed integer overflow, out-of-bounds `vec[i]` on untrusted indices, or missing `virtual ~Base() = default;` on polymorphic base classes.
- **Strictly Forbidden**: Shipping C++ patches without compiling with `-Wall -Wextra` and running ASan/UBSan tests.

## Progressive References & Worked Example

- Modern C++ RAII, `std::span`, Rule-of-Zero & sanitizer playbook: [references/modern-cpp-raii-sanitizers.md](references/modern-cpp-raii-sanitizers.md)
- RAII `FILE*` wrapper + `std::span` bounded binary reader + CMake ASan preset: [examples/cpp20-raii-file-span-reader.md](examples/cpp20-raii-file-span-reader.md)
