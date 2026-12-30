# Binary Framing, Endianness, Bounds Safety & Fuzz-Hardening Playbook

## 1. Canonical Wire Frame Layout (Self-Synchronizing & Verifiable)

```text
+------------+---------+---------+----------------+-------------------+-----------+
| Magic (2B) | Ver (1B)| Type(1B)| PayloadLen(4B) | Payload (0..N B)  | CRC32(4B) |
+------------+---------+---------+----------------+-------------------+-----------+
  0x4F, 0x42    0x01     uint8     Big-Endian u32   MAX <= 64 KiB       IEEE u32
```

- **Header Size**: Fixed `8` bytes (`HEADER_LEN`).
- **Trailer Size**: `4` bytes CRC-32 computed over `bytes[0 .. HEADER_LEN + PayloadLen - 1]`.
- **Hard Ceiling**: `MAX_PAYLOAD_BYTES = 65536`. Reject any frame declaring `PayloadLen > MAX_PAYLOAD_BYTES` immediately as `PROTOCOL_ERROR` without waiting for more bytes!

## 2. Six Classic Binary Parser Vulnerabilities

| Vulnerability | Hostile Input Trigger | Deterministic Prevention Rule |
| --- | --- | --- |
| **Integer-Wrap Bounds Bypass** | `offset = 10, len = 0xFFFFFFFC` -> `offset + len == 6` | Always subtract: `if (len > buf.length - offset) return Err` |
| **Pre-Allocation OOM Bomb** | 8-byte packet claims `PayloadLen = 2_000_000_000` | Reject `len > MAX_PAYLOAD_BYTES` BEFORE allocating any slice/vector |
| **TCP Fragmentation / Coalescing Bug** | 2.5 frames arrive in one `socket.on('data')` chunk | Loop while buffer has complete frames; retain trailing partial bytes in ring/accumulator |
| **Unaligned / Padding Struct Cast** | Casting `uint8_t*` to `struct __attribute__((packed))` | Use explicit byte-shift or `DataView` / `encoding/binary` / `from_be_bytes` |
| **Infinite TLV Zero-Length Loop** | Malicious TLV with `len = 0` or negative offset | Advance cursor strictly by `TLV_HEADER + len` (guaranteed monotonic progress `> 0` bytes) |
| **Silent Bit-Flip Corruption** | Noisy serial/UART line flips 1 bit in payload | Mandatory CRC-16/CRC-32 verification before dispatching decoded command |

## 3. Deterministic Stream Decoder State Contract

Every streaming decoder returns a discriminated union (never ambiguous `null` for both "need more bytes" and "fatal error"):
- `{ status: 'NEED_MORE', neededBytes }` -> Keep buffer intact; wait for next transport chunk.
- `{ status: 'FRAME', frame, bytesConsumed }` -> Emit verified frame; advance buffer by `bytesConsumed`; loop again for coalesced frames!
- `{ status: 'ERROR', code, message }` -> Close untrusted TCP connection (or resync to next magic bytes on raw UART serial).

## 4. Mandatory Adversarial Test Matrix
1. **Round-Trip Matrix**: Empty payload (`0` bytes), 1 byte, typical payload, exact `MAX_PAYLOAD_BYTES`.
2. **1-Byte Trickle Stream**: Feed 3 concatenated frames `1` byte at a time -> must yield all 3 frames identically.
3. **Exhaustive Truncation**: Every slice `valid.subarray(0, k)` for `0 <= k < valid.length` returns `NEED_MORE` (zero crashes).
4. **Bit-Flip Corruption**: Flip 1 bit at every byte position in valid frame -> every single flip returns `ERROR (BAD_CRC or BAD_MAGIC)`.
5. **OOM Length Attack**: Set `PayloadLen = 0xFFFFFFFF` -> returns `ERROR (PAYLOAD_TOO_LARGE)` instantaneously with `0` heap allocation.
