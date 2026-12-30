---
name: web3-wallet-rpc-resilience
category: 15-web3-contracts
tags: [viem, ethers, rpc-fallback, eip-1559, nonce-management]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Hardens off-chain dApp wallets, relayers, and backend transaction submitters:
  multi-RPC fallback rotation, EIP-1559 dynamic fee/replacement bumping, strict
  chainId verification, deterministic nonce serialization, simulation before
  signing, and reorg-safe confirmation depths.
  Use when building viem/ethers.js/wagmi frontend dApps, backend transaction
  relayers, RPC provider failovers, or EIP-712 signing flows. Do not use when
  writing Solidity contracts (use web3-solidity-cei-safety), indexing historical
  blockchain logs (use web3-indexing-subgraphs), or designing Web2 HTTP retries
  (use be-webhooks-idempotency).
---

# Web3 — Wallet, Transaction Relayer & RPC Resilience

Eliminate stuck pending transactions, `nonce too low` races, single-RPC outages, wrong-chain signatures, and reorg double-credits across browser wallets (`wagmi`/`viem`) and backend transaction relayers.

## Pre-Flight Inspection Gate

Before writing wallet connection or RPC transaction-submission code:

1. **Inspect SDK & Target Chains**: Read `package.json` (`viem`, `wagmi`, `ethers` v6) and list every supported EVM `chainId`, confirmation depth (e.g., `12` blocks on Ethereum L1, `finalized` tag on PoS, L2 soft vs hard finality), and RPC provider endpoints.
2. **Audit Nonce & Concurrency Topology**: Determine whether transactions come from user browser wallets or a backend hot-wallet relayer (which requires strict serialized per-signer nonce locking!).
3. **Check Private Key Custody**: Verify backend signers use AWS KMS / GCP KMS / Turnkey / Fireblocks or hardware enclaves—never raw plaintext private keys committed to `.env` or frontend bundles!

## Deterministic Execution Protocol

Follow [references/rpc-fallback-nonce-eip1559.md](references/rpc-fallback-nonce-eip1559.md):

1. **Configure Multi-Provider Fallback RPC Transports**:
   - Never depend on a single public RPC endpoint (prone to `429` rate limits, stale block heads, and silent dropouts).
   - Wrap `>= 2` independent RPC providers with `fallback([...], { rank: true, retryCount: 2 })`, explicit per-request timeouts (`<= 8,000 ms`), and block-freshness checks.
2. **Enforce Strict `chainId` & Pre-Submission Simulation (`eth_call`)**:
   - Verify active wallet `chainId === expectedChainId` before prompting any transaction or EIP-712 signature.
   - Run `simulateContract` (`eth_call` + `estimateGas` + `15–20%` gas buffer) *before* prompting the user wallet or spending gas so predictable contract reverts surface human-readable decoded custom errors (`InsufficientBalance`) instead of burning gas on-chain!
3. **Manage EIP-1559 Fees, Nonces & Stuck-Transaction Speedups Safely**:
   - Use EIP-1559 (`maxFeePerGas` + `maxPriorityFeePerGas` bounded by a hard `maxFeeCapGwei` circuit breaker to prevent gas-spike wallet drains!).
   - On backend relayers, acquire a per-signer mutex / DB nonce lease before fetching `getTransactionCount({ blockTag: 'pending' })` and persist `(txHash, nonce, submittedAt)` **before** waiting for receipt.
   - If a tx stays unmined beyond `replacementTimeoutSec`, submit a replacement transaction with the **exact same `nonce`** and `>= 12–15%` higher `maxPriorityFeePerGas` & `maxFeePerGas` (EVM mempool replacement floor is `>= 10%`).
4. **Enforce Safe Confirmation Depth & Reorg Handling**:
   - Never credit irreversible off-chain value (goods/withdrawals) on `0` or `1` confirmations on reorg-prone chains—wait for chain-appropriate `confirmations` or the `finalized` block tag and re-verify `receipt.status === 'success'`.
5. **Handle Wallet UX & User Rejections Gracefully**:
   - Distinguish `UserRejectedRequestError` (code `4001` — clean non-alarming reset) from RPC timeout, insufficient native gas balance, and contract revert errors.

## Quantitative & Structural Guardrails

- **Minimum 2 Independent RPC Endpoints**: Zero production relayers or dApps wired to a single unbacked RPC URL.
- **100% Pre-Sign Simulation & `chainId` Guard**: Every state-changing wallet prompt verifies `chainId` and runs `simulateContract` first.
- **Hard Gas Price Ceiling**: Backend relayers enforce an explicit `MAX_FEE_PER_GAS_GWEI` cap so gas spikes never drain hot-wallet ETH.
- **Zero Parallel Nonce Races**: Backend relayer signs and persists each `nonce` behind a per-signer lock/queue.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Submitting parallel transactions from the same backend signer without serialized nonce coordination (guarantees `nonce too low` / stuck nonce-gap deadlocks!).
- **Strictly Forbidden**: Using floating-point `Number(wei) / 1e18` for token amounts (loses precision above `2^53`—use `bigint`, `parseUnits`, and `formatUnits` exclusively!).
- **Strictly Forbidden**: Hardcoding legacy `gasPrice` without caps or ignoring `receipt.status === 'reverted'` after a transaction mines!
- **Strictly Forbidden**: Exposing backend relayer private keys in `NEXT_PUBLIC_*` / `VITE_*` client bundles or logging raw private keys.

## Progressive References & Worked Example

- Multi-RPC failover, EIP-1559 replacement & nonce-lock guide: [references/rpc-fallback-nonce-eip1559.md](references/rpc-fallback-nonce-eip1559.md)
- Resilient `viem`-style multi-RPC + nonce-locked relayer with fee cap & speedup: [examples/resilient-relayer-nonce-manager.md](examples/resilient-relayer-nonce-manager.md)
