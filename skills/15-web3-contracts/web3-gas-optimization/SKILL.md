---
name: web3-gas-optimization
category: 15-web3-contracts
tags: [evm-gas, storage-packing, calldata, custom-errors, gas-snapshot]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Reduces EVM smart-contract execution and deployment gas through measured
  Foundry gas snapshots, 32-byte storage slot packing, calldata parameters,
  custom errors, cold/warm SLOAD caching, and safe unchecked loop increments.
  Use when optimizing Solidity function gas costs, comparing forge snapshot
  diffs, tightening hot-path EVM storage layouts, or reducing bytecode size
  under EIP-170. Do not use when fixing reentrancy/CEI bugs
  (use web3-solidity-cei-safety), writing invariant fuzz tests
  (use web3-foundry-invariant-fuzzing), or performing full security audits
  (use web3-contract-security-audit).
---

# Web3 — Measured EVM Gas Optimization

Cut on-chain transaction costs where they actually hurt (`SSTORE`/`SLOAD` storage slots, calldata copies, and deployment size) using `forge snapshot` before/after measurements—never sacrificing clarity or security for negligible 3-gas assembly tricks.

## Pre-Flight Inspection Gate

Before applying any Solidity gas optimization:

1. **Capture Baseline `forge snapshot`**: Run `forge snapshot --snap .gas-snapshot` and `forge test --gas-report` to identify the exact hot functions and cold storage slots dominating user gas spend.
2. **Inspect Storage Layouts (`forge inspect <Contract> storage-layout`)**: Print exact byte offsets and slot counts of every state variable and struct before reordering fields.
3. **Lock Safety Non-Negotiables**: Confirm that NO optimization weakens overflow checks on user-supplied math, breaks CEI ordering, violates ERC-7201 upgradeable storage layout, or removes access-control checks.

## Deterministic Execution Protocol

Follow [references/evm-gas-cost-and-packing-table.md](references/evm-gas-cost-and-packing-table.md):

1. **Eliminate Redundant Storage Slots & Cold `SLOAD`s (Highest Leverage)**:
   - Pack related struct fields tightly into 32-byte slots (e.g., `address (20B) + uint64 (8B) + uint32 (4B) = 32B` = **1 slot** instead of 3 slots -> saves `40,000+` gas on every write!).
   - Cache repeated storage reads into a local `memory`/stack variable once per function (`uint256 fee = protocolFeeBps;`) instead of reading the same slot 3 times.
   - Mark deployment-fixed values `immutable` or `constant` (inlined in bytecode: `~3` gas instead of `2,100` cold `SLOAD`!).
2. **Use `calldata`, Custom Errors & Indexed Events**:
   - Mark read-only `external` array/struct/string parameters `calldata` instead of `memory` to skip ABI memory copying.
   - Replace `require(cond, "long revert string")` with `if (!cond) revert CustomError();` (shrinks runtime bytecode and saves gas on both deploy and revert).
3. **Apply Safe `unchecked` Only on Mathematically Bounded Counters**:
   - Use `unchecked { ++i; }` strictly inside loops bounded by `i < len` (never wrap user-input arithmetic in `unchecked`!).
   - Cache `uint256 len = items.length;` before the loop header.
4. **Leverage EIP-1153 Transient Storage (`tstore`/`tload`) Where Supported**:
   - On Cancun+ EVM chains, replace cold/warm storage reentrancy locks (`~2,200–5,000` gas) with `ReentrancyGuardTransient` (`~100` gas per lock/unlock).
5. **Diff Gas Snapshot & Re-Run Full Invariant Suite**:
   - Run `forge snapshot --diff .gas-snapshot` AND re-run all unit/fuzz/invariant tests to prove `100%` behavioral equivalence alongside verified gas savings!

## Quantitative & Structural Guardrails

- **Measured Diff Required**: Every gas optimization PR reports exact `forge snapshot --diff` before/after gas deltas per function.
- **Zero Storage-Layout Corruption on Upgradeables**: Never reorder existing storage variables on already-deployed UUPS/Transparent proxies (append-only or ERC-7201 namespaced structs only!).
- **Zero Unsafe `unchecked` on Untrusted Inputs**: `unchecked` is permitted ONLY where prior bounds proof guarantees zero overflow/underflow (`i < len` or `a >= b` checked immediately above).
- **Zero Security Regressions**: 100% of existing Foundry unit & invariant tests pass unchanged.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Wrapping user balances, fees, or token multiplications in `unchecked { ... }` to save 20 gas (reintroduces pre-0.8 integer overflow exploits!).
- **Strictly Forbidden**: Replacing readable Solidity with brittle inline Yul `assembly` that saves `< 200` gas while hiding security bugs from auditors.
- **Strictly Forbidden**: Packing a `uint256` counter into `uint16` / `uint32` without proving the maximum lifetime value can never overflow the narrowed width!
- **Strictly Forbidden**: Reordering storage slots on an already-deployed upgradeable proxy contract.

## Progressive References & Worked Example

- EVM opcode gas table, 32-byte slot packing & upgrade constraints: [references/evm-gas-cost-and-packing-table.md](references/evm-gas-cost-and-packing-table.md)
- Struct slot packing + `calldata` + cached `SLOAD` before/after diff: [examples/solidity-storage-packing-gas-diff.md](examples/solidity-storage-packing-gas-diff.md)
