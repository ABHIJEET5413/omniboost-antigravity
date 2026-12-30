# EVM Opcode Gas Cost Table & Safe Optimization Playbook

## 1. Real EVM Gas Costs (EIP-2929 / Cancun Reference)

| Operation | Approximate Gas Cost | Optimization Lever |
| --- | ---: | --- |
| Cold `SSTORE` (`0 -> non-zero`) | `22,100` gas | Pack struct fields into 1 slot instead of 3; use `immutable`/`constant` |
| Warm `SSTORE` (`non-zero -> non-zero`) | `2,900` gas | Accumulate in stack variable, write storage once at end of function |
| Cold `SLOAD` (first read in tx) | `2,100` gas | Cache storage variable in stack local; avoid reading same slot twice |
| Warm `SLOAD` (repeat read in tx) | `100` gas | Still cheaper on stack (`3` gas `DUP`) |
| `TSTORE` / `TLOAD` (EIP-1153 transient) | `100` gas | Ideal for reentrancy locks & flash-loan callback flags on Cancun+ chains |
| `LOG1`..`LOG4` event emission | `750`–`1,875` gas + `8`/byte | Emit historical audit data via events instead of storing arrays on-chain |
| Contract deploy bytecode | `200` gas / byte | Use custom errors (4-byte selector) instead of ASCII revert strings |
| Stack arithmetic (`ADD`, `MUL`) | `3`–`5` gas | Micro-tweaks here save almost nothing compared to 1 eliminated `SSTORE`! |

## 2. 32-Byte Storage Slot Packing Rules

EVM packs adjacent state variables and struct members left-to-right into 32-byte (`256`-bit) words:
- **Bad Layout (`3` slots = `96` bytes -> `66,300` gas initial write)**:
  ```solidity
  struct PositionBad {
      uint64 openedAt;    // Slot 0 (8B) — 24B wasted because next field is 32B!
      uint256 amount;     // Slot 1 (32B)
      address owner;      // Slot 2 (20B)
      bool settled;       // Slot 2 (1B)
  }
  ```
- **Packed Layout (`2` slots = `64` bytes -> `44,200` gas, saves `22,100` gas per position!)**:
  ```solidity
  struct PositionPacked {
      address owner;      // Slot 0: bytes 0..19 (20B)
      uint64 openedAt;    // Slot 0: bytes 20..27 (8B — valid until year 584 billion)
      uint24 feeBps;      // Slot 0: bytes 28..30 (3B)
      bool settled;       // Slot 0: byte 31 (1B) -> exact 32B slot!
      uint256 amount;     // Slot 1: full 32B
  }
  ```

## 3. Safe Width Selection (Preventing Silent Narrowing Overflow)
- **Timestamps**: `uint40` lasts until year `36,812`; `uint48` / `uint64` is completely safe.
- **Token Amounts**: Keep `uint128` (`<= 3.4e38`, safe for 18-decimal tokens up to `3.4e20` tokens) or full `uint256`, and explicitly cast via OpenZeppelin `SafeCast.toUint128(val)` so narrowing reverts cleanly instead of truncating high bits!
- **Never pack standalone scalars unnecessarily**: Outside structs, reading a lone `uint8` costs *more* gas than `uint256` due to extra EVM bit-masking opcodes unless it shares a slot with neighbor fields accessed together!

## 4. Verification Discipline
1. Snapshot before: `forge snapshot --snap .gas-before`
2. Inspect layout: `forge inspect MyContract storage-layout`
3. Optimize storage/calldata/errors cleanly.
4. Compare after: `forge snapshot --diff .gas-before && forge test`
