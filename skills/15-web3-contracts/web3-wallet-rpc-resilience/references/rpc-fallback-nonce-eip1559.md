# Multi-RPC Failover, Nonce Locking & EIP-1559 Replacement Playbook

## 1. RPC Failure Modes & Defenses

| RPC Failure Mode | How Naive dApps Break | Resilient Architecture |
| --- | --- | --- |
| Primary RPC `429 Too Many Requests` / `503` | App freezes or fails checkout | Ordered `fallback([http(rpcA, { timeout: 6000 }), http(rpcB, { timeout: 6000 })])` |
| Lagging secondary node behind by 15 blocks | Returns stale nonce or missing tx receipt | Track `highestSeenBlock` and reject RPC responses older than threshold |
| `eth_estimateGas` tight boundary | Tx runs out of gas on minor state shift | Multiply estimate by `120n / 100n` (`+20%` buffer) capped at block gas limit |
| Missing `BigInt` precision | `0.1 + 0.2` or `1e21` corrupts token transfer | 100% `bigint` wei math (`parseUnits` / `formatUnits` at UI boundary only) |

## 2. Backend Relayer Serialized Nonce & Speedup State Machine

1. **Acquire per-signer lock** (PostgreSQL advisory lock or Redis lock with lease) for `signerAddress`.
2. **Compute Next Nonce**: `nextNonce = max(dbLastAllocatedNonce + 1, onChainPendingNonce)`.
3. **Simulate + Cap Fees**:
   - Query `feeHistory` / `estimateFeesPerGas`.
   - Assert `maxFeePerGas <= MAX_FEE_CAP_WEI` (abort cleanly with retryable alert during gas spikes).
4. **Persist Intent Before Broadcast**: Save `{ txId, signer, nonce, txHash, maxFeePerGas, maxPriorityFeePerGas, status: 'submitted' }` in DB so a process crash never loses track of an in-flight nonce!
5. **Replacement Speedup (`same nonce`)**: If unmined after `45–60 s`, re-broadcast with `nonce = originalNonce` and `newPriorityFee = oldPriorityFee * 115n / 100n` (`+15%`, safely above Geth/Nethermind's `10%` mempool replacement floor).
6. **Never Cancel Blindly With Wrong Nonce**: A replacement/cancel tx MUST reuse the exact stuck `nonce` (cancelling sends `0 ETH` to self with higher tip).

## 3. Confirmation Depth & Finality Reference

| Network | Fast UI Optimistic Feedback | Safe Financial / Irreversible Credit Gate |
| --- | --- | --- |
| **Ethereum Mainnet (L1)** | `1` confirmation (`~12s`) | `safe` (`~6.4m`) or `finalized` (`~12.8m`) block tag (minimum `12` confs for mid-value) |
| **Polygon PoS** | `3` confirmations | `>= 64–128` confirmations (frequent shallow L1-independent reorgs) |
| **Arbitrum / Optimism / Base** | Soft sequencer receipt (`< 2s`) | Wait for L1 batch posting / `finalized` for high-value cross-chain bridges |

## 4. Wallet & EIP-712 UX Safety Checklist
- Verify `walletClient.chain.id === TARGET_CHAIN_ID` before EVERY write or signature; trigger `switchChain` explicitly on mismatch.
- Decode Solidity custom error selectors cleanly (`decodeErrorResult`) into human-readable messages instead of displaying `"execution reverted: 0x08c379a0..."`.
- Parse `UserRejectedRequestError` (EIP-1193 error code `4001`) cleanly as user-cancelled without logging false 500 alerts to Sentry.

## 5. Production Transaction Lifecycle & Recovery Matrix
| Transaction State | Detection Mechanism | Automated Client Action |
| --- | --- | --- |
| Stuck in mempool (`> 3` blocks) | Receipt null + `baseFeePerGas > tx.maxFeePerGas` | Submit replacement tx with identical `nonce` and `+15%` higher priority & max fee |
| Replaced / sped up externally | Receipt for original hash missing, nonce incremented on chain | Inspect account tx history / logs by nonce before treating action as failed |
| RPC provider rate-limited (`429`) | HTTP 429 or JSON-RPC `-32005` error | Trip per-provider circuit breaker for 30s and route read/broadcast to secondary RPC |
| Chain mismatch on wallet | `wallet.chainId !== expectedChainId` | Prompt `wallet_switchEthereumChain` and abort signing until chain matches |
| Unconfirmed reorg drop | Previously seen `blockHash` no longer in canonical chain | Wait `>= 12` confirmations (Ethereum L1) / finalized tag before irreversible fulfillment |
| Stale `eth_estimateGas` | Revert on broadcast due to state race | Simulate via `eth_call` immediately pre-sign and apply `1.20x` gas limit headroom |
