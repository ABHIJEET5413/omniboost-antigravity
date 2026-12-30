---
name: web3-solidity-cei-safety
category: 15-web3-contracts
tags: [solidity, smart-contracts, reentrancy, cei-pattern, erc20-safety]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces misuse-resistant Solidity 0.8+ smart-contract engineering: strict
  Checks-Effects-Interactions (CEI) ordering, ReentrancyGuard, SafeERC20 for
  non-standard tokens, pull-over-push payouts, and access-control hardening.
  Use when authoring Solidity vaults, escrow, staking, ERC-20/721/4626 contracts,
  or external token-transfer logic. Do not use when writing Foundry invariant
  fuzz harnesses (use web3-foundry-invariant-fuzzing), micro-optimizing EVM
  opcodes (use web3-gas-optimization), performing full pre-launch exploit audits
  (use web3-contract-security-audit), or building frontend wallet RPC code
  (use web3-wallet-rpc-resilience).
---

# Web3 — Solidity CEI & Smart Contract Safety

Write immutable Solidity `0.8.x` contracts that assume every external call can re-enter, every ERC-20 token may be non-standard or fee-on-transfer, and every public function will be probed by MEV searchers within seconds of deployment.

## Pre-Flight Inspection Gate

Before authoring or editing `.sol` contracts:

1. **Inspect Compiler & Dependency Pinning**: Read `foundry.toml` / `hardhat.config.*` and lock an exact Solidity pragma (`pragma solidity 0.8.28;`—never floating `^0.8.0` in deployable contracts) plus audited OpenZeppelin versions (`v5.x`).
2. **Inventory External Trust Boundaries**: Mark every external call (`call`, `transferFrom`, oracle reads, ERC-721 `onERC721Received` callbacks) as an untrusted reentrancy boundary.
3. **Verify Access Control & Upgrade Topology**: Confirm whether roles use `Ownable2Step` / `AccessControl` behind a timelock multisig and whether proxy storage gaps (`ERC-7201` namespaced storage) apply.

## Deterministic Execution Protocol

Follow [references/solidity-cei-erc20-safety.md](references/solidity-cei-erc20-safety.md):

1. **Enforce Strict Checks -> Effects -> Interactions (CEI) on Every Function**:
   - **Checks**: Validate `msg.sender`, zero-address guards, non-zero amounts, deadlines, and solvency bounds using custom errors (`error InsufficientBalance();`).
   - **Effects**: Commit **100%** of state updates (`balances[user] -= amount; totalDeposited -= amount;`) and emit events *before* making any external call.
   - **Interactions**: Execute external ETH `.call{value: amt}("")` or `SafeERC20.safeTransfer` strictly last, guarded additionally with `ReentrancyGuard` / EIP-1153 `ReentrancyGuardTransient`.
2. **Handle Non-Standard ERC-20 & Native ETH Transfers Safely**:
   - Always wrap ERC-20 calls with OpenZeppelin `SafeERC20` (handles USDT's missing boolean return value!).
   - Measure actual received tokens (`balanceAfter - balanceBefore`) if fee-on-transfer tokens are permitted, or explicitly document & reject rebasing/fee-on-transfer tokens.
   - Prefer **Pull-Over-Push** withdrawal patterns (`claim()`) over looping ETH `.call` payouts across unbounded user arrays (prevents griefing DoS!).
3. **Eliminate Rounding, First-Depositor Inflation & Precision Loss**:
   - Always multiply before dividing and round **in favor of the protocol** (round down shares minted on deposit & assets withdrawn; round up assets charged on mint & shares burned on redeem).
   - Guard ERC-4626 vaults against first-depositor inflation attacks via OpenZeppelin virtual shares/assets (`_decimalsOffset()`).
4. **Harden Admin Privileges & Signature Replay**:
   - Use `Ownable2Step` (two-step ownership transfer preventing irreversible typo loss), emit events for every config change, bind EIP-712 signatures to `chainId`, `address(this)`, per-user `nonce`, and `deadline`.
5. **Verify Mechanically**:
   - Run `forge build --sizes` (checking `<= 24,576` bytes EIP-170 limit) and `forge test -vvv` covering reentrancy attack contracts, non-returning ERC-20 mocks, and rounding boundaries.

## Quantitative & Structural Guardrails

- **100% CEI Compliance**: Zero state mutations occurring *after* an external `.call` or token transfer.
- **Zero `tx.origin` Auth**: `0` occurrences of `tx.origin` for authorization anywhere in Solidity sources.
- **Zero `transfer()`/`send()` ETH Payouts**: Use low-level `(bool ok, ) = to.call{value: amt}(""); if (!ok) revert EthTransferFailed();` with CEI + `nonReentrant` (2,300 gas stipend breaks smart-contract wallets!).
- **EIP-170 Size Cap**: Deployed bytecode stays strictly `<= 24,576` bytes.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Updating user balances or debt *after* sending ETH or invoking `safeTransferFrom` / `safeMint` (classic reentrancy & ERC-721 callback exploit).
- **Strictly Forbidden**: Calling bare `IERC20(token).transfer(...)` without `SafeERC20` (silently fails or reverts on USDT/BNB).
- **Strictly Forbidden**: Looping `for (uint i; i < recipients.length; i++)` to push ETH to arbitrary users in a single transaction (one reverting contract permanently freezes everyone's funds!).
- **Strictly Forbidden**: Using `block.timestamp` / `blockhash` for high-value randomness or relying on DEX spot reserves (`getReserves()`) as a flash-loan-manipulable price oracle.

## Progressive References & Worked Example

- Solidity CEI, SafeERC20, rounding & vault safety playbook: [references/solidity-cei-erc20-safety.md](references/solidity-cei-erc20-safety.md)
- Reentrancy-proof pull-payment escrow contract & attacker test: [examples/solidity-cei-pull-escrow.md](examples/solidity-cei-pull-escrow.md)
