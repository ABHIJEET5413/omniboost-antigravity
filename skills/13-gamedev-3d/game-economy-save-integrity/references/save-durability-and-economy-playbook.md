# Crash-Safe Save Durability, Schema Migrations & Economy Integrity Playbook

## 1. Atomic Crash-Safe Save Sequence

```text
1. Serialize { schemaVersion, savedAtUtc, playtimeSec, payload } -> canonical JSON
2. Compute checksum = sha256(canonicalJson)
3. Write envelope { checksum, data } -> save_slot_1.tmp
4. fsync(fd) to flush OS page cache to physical disk
5. If save_slot_1.json exists and is valid -> copy/rename to save_slot_1.bak
6. Atomic rename(save_slot_1.tmp -> save_slot_1.json)
```

**Why this never loses progress**:
- Crash during Step 3–4: `save_slot_1.json` is untouched.
- Crash during Step 5–6: `save_slot_1.bak` holds the last known-good snapshot and auto-recovers on next boot.

## 2. Save Schema Evolution Rules

| Change Type | Migration Strategy | Golden Fixture Required |
| --- | --- | --- |
| Additive optional field (e.g., `codexUnlocked: []`) | Default missing key in `migrateVnToVn1` | Load v(N) save -> assert new key defaults cleanly |
| Renamed or split field (e.g., `gold` -> `currencies.gold`) | Pure transform copying legacy field then deleting old key | Assert exact currency value preserved |
| Removed deprecated item ID | Refund/convert to replacement ID or currency in migrator | Assert zero crashes when old inventory contains removed ID |
| Downgrade / future save (cloud sync from newer patch) | Detect `save.schemaVersion > CURRENT_VERSION`; refuse destructive overwrite and prompt player to update game | Assert read-only warning instead of wiping newer cloud save |

## 3. Virtual Economy Exploit & Duplication Checklist

Audit every shop, auction, crafting bench, and loot table against these 6 classic exploits:
1. **Vendor Arbitrage**: `buy(ingredients) -> craft(item) -> sell(item) > cost(ingredients)` -> infinite currency loop. Enforce `sellPrice <= floor(buyPrice * 0.6)` and check recipes recursively via an automated unit test!
2. **Quantity Overflow / Negative Cost**: Buying `qty = -10` or `qty = 1_000_000_000` causing 32-bit `price * qty` wrap-around -> clamp `1 <= qty <= 999` and check `total <= MAX_CURRENCY`.
3. **Partial-Failure Duplication**: Removing item from Inventory A fails AFTER adding it to Chest B -> execute transfers inside an atomic transaction/snapshot copy, committing only when both debit and credit pass.
4. **Save-Scum RNG Exploits (Roguelikes)**: Persist deterministic PRNG state (`rngSeed`, `rngStep`) inside the save file rather than re-seeding from `Date.now()` on reload.
5. **Cloud Conflict Clobbering**: Never silently overwrite a 40-hour desktop save with a 2-hour laptop save—present timestamp, character level, and playtime side-by-side when cloud & local checksums diverge.
6. **Precision Drift**: Never apply percentage discounts (`price * 0.85`) without deterministic integer rounding (`Math.floor` or `Math.ceil` applied identically on UI preview and execution).

## 5. Economy Exploit & Save-Corruption Stress Matrix
| Vector | Detection Signal | Authoritative Mitigation |
| --- | --- | --- |
| Save-file clock rewind | `client_ts < last_server_ts - 60s` | Anchor daily rewards and timers exclusively to server UTC clock |
| Partial-write disk crash | Truncated JSON/binary or invalid CRC32 | Write to `.tmp`, call `fsync`, verify hash, then atomic `rename()` |
| Negative-quantity shop packet | `qty <= 0` or integer wrap on `qty * price` | Reject non-positive ints; compute totals in checked 64-bit integers |
| Alt-F4 item duplication | Item dropped before save flush completes | Commit inventory debit and drop spawn inside a single ledger transaction |
| Schema downgrade load | `save.schemaVersion > binary.maxSupported` | Refuse destructive overwrite; quarantine into `backups/vN-incompatible/` |
| Currency faucet inflation | Weekly net gold sink/faucet ratio > 1.15 | Track source/sink telemetry counters per economy event ID |
