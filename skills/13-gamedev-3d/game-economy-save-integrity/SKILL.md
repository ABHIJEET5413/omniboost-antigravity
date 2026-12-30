---
name: game-economy-save-integrity
category: 13-gamedev-3d
tags: [save-files, atomic-writes, schema-migration, game-economy, tamper-detection]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Protects player save files and virtual game economies against corruption,
  crash-truncation, schema breakage across patches, currency overflow/duplication,
  and naive local tampering via atomic writes, versioned migrators, and checksums.
  Use when designing local or cloud save-game serializers, versioned save-schema
  migrations, virtual currency ledgers, or loot/crafting economy sinks. Do not use
  when building Stripe/fiat SaaS billing (use be-payments-billing-ledger),
  hardening Roblox DataStore remotes (use game-roblox-luau-security), or syncing
  real-time movement ticks (use game-multiplayer-netcode).
---

# GameDev — Save-Game Durability & Virtual Economy Integrity

Guarantee players never lose a 60-hour save file to a mid-write crash or game update, and ensure virtual economies resist integer overflow, crafting duplication loops, and silent save corruption.

## Pre-Flight Inspection Gate

Before designing save serializers, inventory schemas, or economy formulas:

1. **Audit Storage Medium & Crash Surface**: Identify local filesystem / Steam Cloud / console save-slot limits, max slot payload size, and whether saves sync across devices (requiring conflict-resolution metadata like `playtimeSeconds` + `saveTimestampUtc`).
2. **Inventory Existing Save Versions**: Inspect existing `schemaVersion` fields and backward-compatibility expectations so updating the game never breaks older player saves.
3. **Map Currency Sources & Sinks**: List every currency faucet (quests, drops, daily rewards) and sink (upgrades, repairs, crafting) to verify zero infinite-profit buy/sell arbitrage loops.

## Deterministic Execution Protocol

Follow [references/save-durability-and-economy-playbook.md](references/save-durability-and-economy-playbook.md):

1. **Enforce Atomic Crash-Safe Writes + Rotating Backup Slot**:
   - Never overwrite `save_01.json` in place (a power cut mid-write leaves a `0`-byte corrupt file!).
   - Write serialized payload + SHA-256 integrity envelope to `save_01.tmp`, call `fsync`, rotate previous valid `save_01.json` -> `save_01.bak`, then atomically rename `save_01.tmp` -> `save_01.json`.
   - On load, verify checksum & schema; if primary is corrupt, fall back cleanly to `save_01.bak` and notify the player transparently.
2. **Build Sequential Deterministic Schema Migrators (`v1 -> v2 -> v3`)**:
   - Stamp every save with an explicit integer `schemaVersion`.
   - Run pure, unit-tested step migrators (`migrateV1toV2`, `migrateV2toV3`) chained in order; never overwrite the user's pre-migration file without keeping a `save_01.v1.pre-migration.bak` copy.
3. **Enforce Safe Integer Math & Atomic Trade/Craft Transactions**:
   - Represent all currencies and item counts as bounded integers (`0 <= amount <= MAX_CURRENCY`, never floating point!).
   - Validate all inputs (`qty >= 1`, integer, inventory contains required materials, output fits capacity) **before** mutating any slot; execute multi-item crafts/trades atomically so partial failures roll back completely.
4. **Verify Economy Invariants Mechanically**:
   - Write an automated economy audit test checking that for every item in the catalog, `sellPrice < buyPrice` AND `sum(craftResultSellValues) <= sum(ingredientBuyCosts)` (blocking infinite-gold crafting exploits!).
5. **Respect Player Modding vs. Competitive Tamper Boundaries**:
   - For single-player games, use SHA-256 checksums primarily to detect accidental bit-rot/corruption (and flag clearly rather than punishing harmless mods). For competitive/leaderboards/live-service economies, keep authoritative balances and loot rolls strictly server-side!

## Quantitative & Structural Guardrails

- **Zero In-Place Save Overwrites**: 100% of save writes go through `write tmp -> fsync -> rotate .bak -> atomic rename`.
- **100% Sequential Migration Coverage**: Every `schemaVersion` bump ships with a golden vN fixture test verifying migration to `CURRENT_SCHEMA_VERSION`.
- **Zero Arbitrage Loops**: Automated test verifies `0` items or crafting recipes yield net-positive currency from vendor buy -> craft -> sell cycles.
- **Strict Integer Bounds**: Zero floating-point currency math; explicit overflow/underflow guards on every add/subtract operation.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Calling `fs.writeFileSync('save.json', ...)` directly over the player's only save slot without temp-file rename + `.bak` fallback.
- **Strictly Forbidden**: Storing gold, gems, or inventory counts as IEEE-754 floats or unguarded 32-bit signed integers that wrap negative on overflow.
- **Strictly Forbidden**: Deleting or resetting a player's save silently when `schemaVersion` mismatches instead of running versioned migration + backup recovery.
- **Strictly Forbidden**: Relying on client-side obfuscation/XOR alone to protect competitive live-service currencies instead of server-authoritative ledgers.

## Progressive References & Worked Example

- Crash-safe save envelopes, migrations & economy invariant audits: [references/save-durability-and-economy-playbook.md](references/save-durability-and-economy-playbook.md)
- Atomic save manager with `.bak` recovery, v1->v2 migrator & arbitrage checker: [examples/atomic-save-and-economy-audit.md](examples/atomic-save-and-economy-audit.md)
