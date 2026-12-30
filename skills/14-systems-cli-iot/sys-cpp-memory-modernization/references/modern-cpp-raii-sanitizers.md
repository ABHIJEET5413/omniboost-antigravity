# Modern C++17/20 RAII, Bounds Safety & Sanitizer Verification Playbook

## 1. Legacy C/C++ -> Modern C++20 Migration Matrix

| Legacy Hazard | Modern C++20 Replacement | Bug Class Eliminated |
| --- | --- | --- |
| `T* p = new T(); ... delete p;` | `auto p = std::make_unique<T>();` | Memory leaks on early return / exception |
| `FILE* fp = fopen(...); fclose(fp);` | `std::unique_ptr<FILE, FileCloser>` | File descriptor leaks on error paths |
| `void f(const uint8_t* ptr, size_t n)` | `void f(std::span<const uint8_t> data)` | Pointer/length mismatch & buffer overrun |
| `int find(const char* s)` returning `-1` | `std::optional<std::size_t> find(std::string_view s)` | Ignored sentinel values & `nullptr` deref |
| `sprintf(buf, "%s", user)` | `std::format` / `snprintf` with size check | Stack buffer overflow (CVE factory) |
| Manual `pthread_mutex_lock/unlock` | `std::scoped_lock lock(m1, m2);` | Deadlocks & forgotten unlock on throw |

## 2. Rule of Zero vs. Rule of Five Decision Gate

- **Rule of Zero (98% of classes)**: If a class only holds standard values/RAII handles (`std::string`, `std::vector`, `std::unique_ptr`), declare **NONE** of the five special member functions (destructor, copy ctor, copy assign, move ctor, move assign).
- **Rule of Five (Custom low-level OS handle wrapper only)**:
  1. Destructor releases handle (`~Handle() noexcept`).
  2. Copy constructor & copy assignment `= delete` (unless explicit ref-counting/duplication semantics exist).
  3. Move constructor & move assignment transfer ownership (`std::exchange(other.fd_, -1)`), handle self-assignment safely, and are marked `noexcept`.
- **Polymorphic Base Rule**: Any class with a `virtual` method MUST declare `virtual ~Base() = default;` (or protected non-virtual destructor if never deleted via base pointer).

## 3. Essential CMake Sanitizer & Warning Configuration

Always include an opt-in sanitizer toggle in `CMakeLists.txt`:
```cmake
option(ENABLE_SANITIZERS "Enable ASan and UBSan in debug/test builds" ON)
if(ENABLE_SANITIZERS AND NOT MSVC)
  add_compile_options(-Wall -Wextra -Wpedantic -Wconversion -fno-omit-frame-pointer -fsanitize=address,undefined)
  add_link_options(-fsanitize=address,undefined)
endif()
```
Run `LSAN_OPTIONS=detect_leaks=1 UBSAN_OPTIONS=print_stacktrace=1:halt_on_error=1 ctest --output-on-failure` in CI.

## 4. Subtle C++20 Lifetime Traps to Audit
1. **Dangling `string_view`**: `std::string_view sv = getTempString();` -> UB on the very next statement because the temporary `std::string` died at the semicolon.
2. **Iterator Invalidation**: Holding a reference/pointer into `std::vector` across `push_back()` reallocations -> UB. Use indices or call `reserve()` upfront.
3. **Signed Shift & Overflow**: `1 << 31` on 32-bit signed `int` is UB -> always use unsigned `1u << 31` or `std::uint32_t{1} << 31`.
4. **Constexpr & `[[nodiscard]]`**: Mark error-returning functions `[[nodiscard]]` so callers cannot silently discard `std::optional` / `bool` / error codes.
