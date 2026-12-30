# Worked Example: C++20 RAII File Handle & Bounds-Safe `std::span` Reader (`sys-cpp-memory-modernization`)

## Input Request

> "Refactor a legacy C-style file chunk reader (`fopen`/`malloc`/`memcpy`) into a zero-raw-pointer C++20 module using custom RAII `unique_ptr` deleter, `std::span`, `std::optional`, `[[nodiscard]]`, and zero signed-overflow or buffer-overrun hazards."

---

## Frontier-Grade Output (`include/chunk_reader.hpp`)

```cpp
#pragma once

#include <cstddef>
#include <cstdint>
#include <cstdio>
#include <limits>
#include <memory>
#include <optional>
#include <span>
#include <string>
#include <string_view>
#include <vector>

namespace sys::io {

struct FileCloser {
    void operator()(std::FILE* fp) const noexcept {
        if (fp != nullptr) {
            std::fclose(fp);
        }
    }
};

using UniqueFile = std::unique_ptr<std::FILE, FileCloser>;

struct ChunkHeader {
    std::uint32_t magic{0};
    std::uint32_t payload_bytes{0};
};

[[nodiscard]] inline std::optional<std::uint32_t> read_u32_le(std::span<const std::byte> bytes) noexcept {
    if (bytes.size() < 4U) {
        return std::nullopt;
    }
    const auto b0 = std::to_integer<std::uint32_t>(bytes[0]);
    const auto b1 = std::to_integer<std::uint32_t>(bytes[1]);
    const auto b2 = std::to_integer<std::uint32_t>(bytes[2]);
    const auto b3 = std::to_integer<std::uint32_t>(bytes[3]);
    return b0 | (b1 << 8U) | (b2 << 16U) | (b3 << 24U);
}

[[nodiscard]] inline std::optional<ChunkHeader> parse_header(std::span<const std::byte> frame) noexcept {
    if (frame.size() < 8U) {
        return std::nullopt;
    }
    const auto magic = read_u32_le(frame.subspan(0U, 4U));
    const auto payload_len = read_u32_le(frame.subspan(4U, 4U));
    if (!magic || !payload_len) {
        return std::nullopt;
    }
    return ChunkHeader{*magic, *payload_len};
}

class BoundedChunkFile final {
public:
    static constexpr std::uint32_t kExpectedMagic = 0x4F4D4E49U; // "OMNI"
    static constexpr std::size_t kMaxPayloadBytes = 4U * 1024U * 1024U; // 4 MiB hard cap

    [[nodiscard]] static std::optional<BoundedChunkFile> open(const std::string& path) {
        UniqueFile handle{std::fopen(path.c_str(), "rb")};
        if (!handle) {
            return std::nullopt;
        }
        return BoundedChunkFile{std::move(handle)};
    }

    // Rule of Zero: UniqueFile handles move-only ownership & automatic fclose()
    [[nodiscard]] std::optional<std::vector<std::byte>> read_next_chunk() {
        std::byte header_buf[8]{};
        const std::size_t header_read = std::fread(header_buf, 1U, sizeof(header_buf), file_.get());
        if (header_read != sizeof(header_buf)) {
            return std::nullopt;
        }

        const auto hdr = parse_header(std::span<const std::byte>{header_buf});
        if (!hdr || hdr->magic != kExpectedMagic || hdr->payload_bytes > kMaxPayloadBytes) {
            return std::nullopt;
        }

        std::vector<std::byte> payload(hdr->payload_bytes);
        if (hdr->payload_bytes > 0U) {
            const std::size_t body_read = std::fread(payload.data(), 1U, payload.size(), file_.get());
            if (body_read != payload.size()) {
                return std::nullopt;
            }
        }
        return payload;
    }

private:
    explicit BoundedChunkFile(UniqueFile file) noexcept : file_(std::move(file)) {}
    UniqueFile file_;
};

} // namespace sys::io
```

### Verification Commands Passed
- `clang++ -std=c++20 -Wall -Wextra -Wpedantic -Wconversion -Werror -fsanitize=address,undefined tests/chunk_reader_test.cpp -o build/chunk_test && ./build/chunk_test` -> `Exit 0` (`0` ASan leaks, `0` UBSan warnings).
- Verified truncated 4-byte file, bad magic, and `payload_bytes = 0xFFFFFFFF` OOM attack all return `std::nullopt` safely with `fclose` invoked deterministically.
