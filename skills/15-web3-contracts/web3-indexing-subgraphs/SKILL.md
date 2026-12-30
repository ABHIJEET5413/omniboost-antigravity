---
name: web3-indexing-subgraphs
category: 15-web3-contracts
tags: [blockchain-indexing, subgraphs, event-logs, reorg-safety, checkpoints]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Designs deterministic, reorg-safe EVM event indexers and Graph/Ponder/Envio
  subgraphs: chunked eth_getLogs ranges, canonical (blockHash, logIndex)
  deduplication, parent-hash reorg rollback, immutable event entities, and zero
  rpc eth_call bottlenecks inside mappings.
  Use when building custom EVM log indexers, The Graph/Ponder/Envio subgraphs,
  on-chain analytics sync pipelines, or debugging missing/duplicate indexed
  events. Do not use when submitting transactions via RPC
  (use web3-wallet-rpc-resilience), writing Solidity events
  (use web3-solidity-cei-safety), or designing Web2 SQL ETL pipelines
  (use data-idempotent-sql-etl).
---

# Web3 — Reorg-Safe Blockchain Indexing & Subgraphs

Build fast, resumable on-chain indexers and subgraphs that handle chain reorganizations cleanly, survive RPC `eth_getLogs` block-range caps, avoid N+1 `eth_call` slowdowns, and keep read models 100% deterministic upon replay.

## Pre-Flight Inspection Gate

Before authoring a custom indexer or Graph/Ponder/Envio subgraph:

1. **Inspect Contract ABIs & Deployment Block**: Verify exact contract addresses, `startBlock` (never index from block `0`!), indexed event topics (`indexed` parameters), and whether proxy upgrades emit new event signatures.
2. **Audit RPC `eth_getLogs` Quotas**: Check provider hard caps on block span (typically `1,000–10,000` blocks per call) and max returned log count (`10,000` logs/response) so adaptive range shrinking handles dense DeFi blocks cleanly.
3. **Define Reorg Safety Strategy**: Confirm chain reorg depth (e.g., `12–64` blocks) and decide between **finalized-only lag** (simpler, zero rollback needed) vs. **live head + parent-hash reorg rewind** (low latency).

## Deterministic Execution Protocol

Follow [references/evm-indexing-reorg-subgraph-guide.md](references/evm-indexing-reorg-subgraph-guide.md):

1. **Key Every Indexed Event Uniquely by `(txHash, logIndex)` or `(blockNumber, logIndex)`**:
   - Never key events solely by `txHash` (a single swap/multicall transaction routinely emits `5–30` identical `Transfer` events!).
   - Make every handler **100% idempotent**: replaying block range `[A, B]` twice MUST yield identical database rows and aggregate balances (`ON CONFLICT DO NOTHING` / deterministic upsert).
2. **Detect & Roll Back Chain Reorganizations via `parentHash` Continuity**:
   - Store an indexed `indexed_blocks(block_number PK, block_hash, parent_hash)` cursor table.
   - Before applying block `N`, verify `block[N].parentHash === indexed_blocks[N - 1].block_hash`. On mismatch, walk backward to the common ancestor block `K`, delete rows/events with `block_number > K` inside a single SQL transaction, recompute affected aggregates, and resume forward!
3. **Implement Adaptive `eth_getLogs` Chunking**:
   - Fetch logs in bounded windows (`chunkSize = 2000` blocks); if the RPC returns `"query returned more than 10000 results"` or timeout, halve `chunkSize` dynamically down to `1` block, commit each range atomically with cursor checkpoint, then smoothly ramp `chunkSize` back up.
4. **Eliminate Slow `eth_call` Inside Event Handlers**:
   - In The Graph / Ponder / custom indexers, making live `eth_call` RPC queries inside every `handleTransfer` handler slows sync speed by **100x**! Emit complete state fields in Solidity events (or cache static token metadata `symbol`/`decimals` once per token address).
5. **Test Determinism & Reorg Rollback**:
   - Write automated tests replaying a real block range twice (asserting `0` double-counting) AND injecting a synthetic 3-block fork reorg (asserting orphaned events vanish cleanly and canonical fork state matches exact expected balances).

## Quantitative & Structural Guardrails

- **Zero `txHash`-Only Primary Keys**: 100% of indexed log tables include `log_index` in their primary/unique key (`(chain_id, tx_hash, log_index)` or `(chain_id, block_number, log_index)`).
- **Zero Block-0 Full Scans**: Every indexer/subgraph manifest specifies an explicit `startBlock >= contractDeployBlock`.
- **100% Reorg Rollback Atomicity**: Rewinding an orphaned fork (`DELETE WHERE block_number > commonAncestor`) and updating the block cursor executes inside a single ACID transaction.
- **Zero Uncached Per-Event `eth_call`s**: Static token metadata (`decimals`, `symbol`) is fetched at most **once** per unique token address and cached permanently.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Using `txHash` alone as an event primary key (silently drops or overwrites multi-log events in the same transaction).
- **Strictly Forbidden**: Requesting `eth_getLogs(fromBlock: deployBlock, toBlock: 'latest')` in a single unbounded RPC call.
- **Strictly Forbidden**: Applying non-reversible `balance += amount` increments without tracking `(block_number, log_index)` idempotency or reorg rewind logic (corrupts user balances permanently on a 1-block reorg or restart!).
- **Strictly Forbidden**: Calling `contract.decimals()` or `contract.balanceOf()` on every single `Transfer` event inside a subgraph mapping.

## Progressive References & Worked Example

- Reorg rollback, adaptive chunking & Graph/Ponder optimization: [references/evm-indexing-reorg-subgraph-guide.md](references/evm-indexing-reorg-subgraph-guide.md)
- Reorg-safe adaptive `eth_getLogs` indexer with parent-hash rollback: [examples/reorg-safe-evm-log-indexer.md](examples/reorg-safe-evm-log-indexer.md)
