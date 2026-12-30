---
name: sys-binary-protocol-parsing
category: 14-systems-cli-iot
tags: [binary-protocols, endianness, framing, crc, fuzz-safety]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces safe binary packet, file-format, and wire-protocol parsing: explicit
  endianness decoding (never raw struct pointer casts), length-prefix bounds
  validation, streaming partial-frame state machines, CRC integrity checks, and
  fuzz-hardened rejection of hostile inputs.
  Use when implementing binary TCP/UDP/serial parsers, TLV decoders, custom file
  formats, WebSocket/MQTT/Modbus framing, or zero-copy packet serializers. Do
  not use when designing JSON/OpenAPI REST schemas (use be-rest-openapi-contracts),
  writing gRPC/Protobuf RPC services (use be-rpc-trpc-grpc), or MCU hardware bus
  drivers alone (use sys-embedded-mcu-rtos).
---

# Systems — Safe Binary Protocol & Wire-Format Parsing

Parse untrusted binary streams, network frames, and custom file headers without buffer overreads, alignment faults, integer-overflow OOMs, or platform endianness bugs.

## Pre-Flight Inspection Gate

Before implementing a binary encoder, decoder, or framing state machine:

1. **Lock the Byte-Level Wire Spec**: Document exact byte offsets, field widths (`u8`, `u16`, `u32`, `u64`), endianness (Network Big-Endian vs. Little-Endian), magic header bytes, protocol version byte, max frame size, and checksum algorithm (CRC-32C / CRC-16-CCITT).
2. **Audit Stream vs. Datagram Semantics**: Confirm whether input arrives as discrete datagrams (UDP) or arbitrary byte-chunked streams (TCP/UART/files) where 1 frame may arrive split across 3 reads OR 5 frames may arrive coalesced in 1 read!
3. **Define Hard Allocation Limits**: Cap maximum accepted payload length (`MAX_FRAME_BYTES`) and maximum TLV nesting depth before allocating a single byte from untrusted length headers.

## Deterministic Execution Protocol

Follow [references/binary-framing-endianness-fuzz.md](references/binary-framing-endianness-fuzz.md):

1. **Decode Explicitly With Endian-Safe Readers (Zero Struct-Pointer Casts)**:
   - Never cast `const uint8_t*` directly to `MyHeader*` (violates strict aliasing, breaks on unaligned ARM/RISC-V reads, and breaks across endianness/compiler struct padding!).
   - Read multibyte integers explicitly via `DataView.getUint32(off, false)`, Rust `u32::from_be_bytes`, Go `binary.BigEndian.Uint32`, or explicit shift-OR masks.
2. **Validate Every Length & Offset Using Overflow-Safe Subtraction**:
   - Never test `offset + len > buf.length` (when `len = 0xFFFFFFFF`, 32-bit `offset + len` wraps around and bypasses the check!).
   - Always test `len > buf.length - offset` (or `len > MAX_FRAME_BYTES`) **before** slicing or allocating memory.
3. **Handle Partial & Coalesced Stream Frames Deterministically**:
   - Implement a stateful incremental buffer/cursor (`NEED_MORE_DATA` vs. `FRAME_OK` vs. `PROTOCOL_ERROR`) returning exact `bytesConsumed` so arbitrary 1-byte-at-a-time TCP splits decode identically to single-chunk reads.
4. **Verify Integrity & Unknown-Field Forward Compatibility**:
   - Validate magic bytes, version range, and CRC-16/CRC-32 checksum over header + payload before dispatching parsed commands.
   - Define explicit behavior for unknown TLV tags (skip safely using verified TLV length vs. reject unknown critical tags).
5. **Prove Resilience via Byte-Split & Adversarial Corpus Tests**:
   - Test valid round-trip encode -> decode, 1-byte incremental stream feeding, truncated inputs at EVERY byte boundary `0..frameLen-1`, corrupted CRC bits, and `0xFFFFFFFF` length-header attacks.

## Quantitative & Structural Guardrails

- **Zero Unchecked Length Allocations**: `0` allocations (`Buffer.alloc(len)` / `Vec::with_capacity(len)`) using an untrusted length field prior to enforcing `len <= MAX_FRAME_BYTES` and verifying remaining buffer bytes.
- **Zero Raw Struct Casts**: `0` `reinterpret_cast<Packet*>` / `*(Header*)buf` casts on wire buffers.
- **100% Truncation Boundary Coverage**: Decoder test suite feeds every prefix length `0 .. validFrame.length - 1` and asserts clean `NEED_MORE_DATA` / error without throwing unhandled exceptions or reading out of bounds.
- **1-Byte Stream Equivalence**: Decoding a multi-frame payload fed 1 byte at a time yields byte-for-byte identical output to decoding the full buffer at once.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Assuming one TCP `data` event equals exactly one protocol message.
- **Strictly Forbidden**: Allocating `new Uint8Array(headerLength)` or `make([]byte, headerLength)` before clamping `headerLength <= MAX_FRAME_BYTES` (4-byte packet triggers 4 GB OOM DoS!).
- **Strictly Forbidden**: Checking `pos + fieldLen <= buf.length` in fixed-width integer arithmetic instead of `fieldLen <= buf.length - pos`.
- **Strictly Forbidden**: Ignoring endianness or relying on host CPU byte order for network or persisted file formats.

## Progressive References & Worked Example

- Binary framing, overflow-safe bounds, CRC & fuzzing guide: [references/binary-framing-endianness-fuzz.md](references/binary-framing-endianness-fuzz.md)
- Streaming Length-Prefixed + CRC32 binary codec & byte-by-byte test: [examples/streaming-tlv-crc32-codec.md](examples/streaming-tlv-crc32-codec.md)
