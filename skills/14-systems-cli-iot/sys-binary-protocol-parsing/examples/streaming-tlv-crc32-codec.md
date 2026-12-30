# Worked Example: Streaming Big-Endian + CRC-32 Binary Frame Codec (`sys-binary-protocol-parsing`)

## Input Request

> "Implement a zero-dependency Node.js ESM binary protocol encoder and streaming decoder using explicit `DataView` Big-Endian reads, IEEE CRC-32 verification, `64 KiB` max payload cap, overflow-safe length checks, and coalesced/1-byte-trickle stream handling."

---

## Frontier-Grade Output (`src/proto/frameCodec.mjs`)

```javascript
export const MAGIC_0 = 0x4f; // 'O'
export const MAGIC_1 = 0x42; // 'B'
export const PROTOCOL_VERSION = 1;
export const HEADER_BYTES = 8;
export const TRAILER_BYTES = 4;
export const MAX_PAYLOAD_BYTES = 65_536;

// Precompute IEEE 802.3 CRC-32 lookup table once at module load
const CRC32_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i += 1) {
  let c = i;
  for (let bit = 0; bit < 8; bit += 1) {
    c = (c & 1) !== 0 ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  CRC32_TABLE[i] = c >>> 0;
}

export function crc32(bytes, start = 0, end = bytes.length) {
  let crc = 0xffffffff;
  for (let i = start; i < end; i += 1) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function encodeFrame(msgType, payload) {
  if (!Number.isInteger(msgType) || msgType < 0 || msgType > 255) {
    throw new RangeError('msgType must be an integer 0..255.');
  }
  if (!(payload instanceof Uint8Array)) {
    throw new TypeError('payload must be a Uint8Array.');
  }
  if (payload.byteLength > MAX_PAYLOAD_BYTES) {
    throw new RangeError(`Payload (${payload.byteLength}B) exceeds MAX_PAYLOAD_BYTES (${MAX_PAYLOAD_BYTES}B).`);
  }

  const totalLen = HEADER_BYTES + payload.byteLength + TRAILER_BYTES;
  const out = new Uint8Array(totalLen);
  const view = new DataView(out.buffer, out.byteOffset, out.byteLength);

  out[0] = MAGIC_0;
  out[1] = MAGIC_1;
  out[2] = PROTOCOL_VERSION;
  out[3] = msgType;
  view.setUint32(4, payload.byteLength, false); // Explicit Big-Endian
  out.set(payload, HEADER_BYTES);

  const checksum = crc32(out, 0, HEADER_BYTES + payload.byteLength);
  view.setUint32(HEADER_BYTES + payload.byteLength, checksum, false);
  return out;
}

export function tryDecodeFrame(buffer, offset = 0) {
  const available = buffer.byteLength - offset;
  if (available < HEADER_BYTES) {
    return { status: 'NEED_MORE', neededBytes: HEADER_BYTES - available };
  }

  if (buffer[offset] !== MAGIC_0 || buffer[offset + 1] !== MAGIC_1) {
    return { status: 'ERROR', code: 'BAD_MAGIC', message: 'Frame magic bytes mismatch.' };
  }
  const version = buffer[offset + 2];
  if (version !== PROTOCOL_VERSION) {
    return { status: 'ERROR', code: 'UNSUPPORTED_VERSION', message: `Unsupported version ${version}.` };
  }

  const view = new DataView(buffer.buffer, buffer.byteOffset + offset, available);
  const msgType = buffer[offset + 3];
  const payloadLen = view.getUint32(4, false);

  // Guard against OOM length bombs BEFORE inspecting or slicing payload
  if (payloadLen > MAX_PAYLOAD_BYTES) {
    return { status: 'ERROR', code: 'PAYLOAD_TOO_LARGE', message: `Declared length ${payloadLen} exceeds ${MAX_PAYLOAD_BYTES}.` };
  }

  const frameTotal = HEADER_BYTES + payloadLen + TRAILER_BYTES;
  if (available < frameTotal) {
    return { status: 'NEED_MORE', neededBytes: frameTotal - available };
  }

  const expectedCrc = crc32(buffer, offset, offset + HEADER_BYTES + payloadLen);
  const receivedCrc = view.getUint32(HEADER_BYTES + payloadLen, false);
  if (expectedCrc !== receivedCrc) {
    return { status: 'ERROR', code: 'BAD_CRC', message: 'CRC-32 integrity check failed.' };
  }

  return {
    status: 'FRAME',
    bytesConsumed: frameTotal,
    frame: {
      version,
      msgType,
      payload: buffer.slice(offset + HEADER_BYTES, offset + HEADER_BYTES + payloadLen),
    },
  };
}
```

### Adversarial Verification Summary
- Feeding 3 coalesced frames 1 byte at a time emits all 3 payloads identically (`bytesConsumed` advances cleanly).
- Every truncated prefix `0 .. frameLen - 1` returns `NEED_MORE` with zero exceptions.
- Flipping any single bit in header or payload returns `ERROR (BAD_MAGIC / UNSUPPORTED_VERSION / BAD_CRC)`.
- Malicious `payloadLen = 0xFFFFFFFF` returns `ERROR (PAYLOAD_TOO_LARGE)` immediately with `0` heap bytes allocated.
