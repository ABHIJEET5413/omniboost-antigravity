# Reorg-Safe EVM Event Indexing & Subgraph Performance Playbook

## 1. Indexer Architecture Comparison

| Approach | Sync Speed | Reorg Handling | Best Fit |
| --- | --- | --- | --- |
| **The Graph (`graph-node`)** | Medium (fast with `@entity(immutable: true)` & zero `eth_call`) | Built-in automatic reorg rewind | Public GraphQL APIs & decentralized querying |
| **Ponder / Envio** | Very fast (parallel RPC + HyperSync / local SQL) | Built-in automatic reorg rollback | Modern TypeScript dApps needing SQL/GraphQL + fast dev loop |
| **Custom Node/Go/Rust + Postgres Indexer** | Full control | Explicit `indexed_blocks` parent-hash verification + SQL tx rollback | Tight integration with existing SaaS Postgres tables & billing/webhooks |

## 2. Parent-Hash Reorg Detection & Rollback Algorithm

```text
For incoming canonical block B at height N:
  prev = SELECT block_hash FROM indexed_blocks WHERE block_number = N - 1
  if prev != null and prev != B.parentHash:
      // Fork detected! Walk backwards until chain block_hash matches DB block_hash
      ancestor = N - 1
      while ancestor > 0:
          chainHash = rpc.getBlockByNumber(ancestor).hash
          dbHash    = db.getBlockHash(ancestor)
          if chainHash == dbHash: break
          ancestor -= 1
      BEGIN TRANSACTION
          DELETE FROM raw_events     WHERE block_number > ancestor
          DELETE FROM indexed_blocks WHERE block_number > ancestor
          // Recompute or revert affected materialized projections cleanly from raw_events
      COMMIT
      resume indexing from ancestor + 1
```

## 3. Adaptive `eth_getLogs` Chunking Rules
1. Start at `chunkSize = 2000` blocks (`toBlock = min(fromBlock + chunkSize - 1, safeHead)`).
2. Filter strictly by `address: [contractA, contractB]` and `topics: [[TOPIC0_EVENT_A, TOPIC0_EVENT_B]]` so RPC nodes use bloom filters and return only relevant logs.
3. On RPC `"Log response size exceeded"` / `"block range too wide"` / timeout: halve `chunkSize = Math.max(1, Math.floor(chunkSize / 2))` and retry.
4. After `3` consecutive clean chunks, gently grow `chunkSize = Math.min(maxChunk, Math.floor(chunkSize * 1.5))`.

## 4. The Graph Subgraph Speed Rules (10x Faster Syncs)
- Mark append-only log entities `@entity(immutable: true)` in `schema.graphql` and use `Bytes!` IDs (`event.transaction.hash.concatI32(event.logIndex.toI32())`) instead of slow UTF-8 string concatenation!
- Eliminate `contract.try_*()` `eth_call`s inside handlers whenever event parameters already carry the values.
- Use `derivedFrom` virtual reverse-lookups rather than storing giant mutable `ID[]` arrays on parent entities (mutating 10,000-element arrays in Postgres causes quadratic write amplification!).
- Test every mapping deterministically with **Matchstick** before deploying.
