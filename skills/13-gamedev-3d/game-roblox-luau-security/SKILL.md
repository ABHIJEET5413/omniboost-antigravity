---
name: game-roblox-luau-security
category: 13-gamedev-3d
tags: [roblox, luau, remoteevent, anti-exploit, datastore]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces Roblox Luau client/server boundary security: strict RemoteEvent
  argument type and NaN validation, per-player rate limits, server-authoritative
  combat/economy, DataStore session locking, and PlayerRemoving cleanup.
  Use when writing Roblox Luau ServerScripts, LocalScripts, RemoteEvent/RemoteFunction
  handlers, or DataStoreService persistence modules. Do not use when writing Unity
  C# (use game-unity-csharp), Godot GDScript (use game-godot-gdscript), Unreal C++
  (use game-unreal-cpp-blueprints), or non-Roblox multiplayer rollback netcode
  (use game-multiplayer-netcode).
---

# GameDev — Roblox Luau Client/Server Security

Assume every Roblox `LocalScript` is fully compromised by exploit injectors. Treat every incoming `RemoteEvent:OnServerEvent` and `RemoteFunction.OnServerInvoke` argument as hostile, untrusted network input.

## Pre-Flight Inspection Gate

Before authoring Roblox server or client Luau scripts:

1. **Inspect Rojo / Studio Topology**: Read `default.project.json` (if Rojo) and verify strict separation between `ServerScriptService`/`ServerStorage` (server-only, never replicated to clients) and `ReplicatedStorage` (shared read-only schemas & Remotes).
2. **Audit Existing Remotes**: List all `RemoteEvent` / `RemoteFunction` instances in `ReplicatedStorage` and classify every payload field as untrusted client intent vs. server-owned truth.
3. **Check Luau Type Mode**: Enable `--!strict` at the top of every Luau script to catch nil dereferences and type mismatches at edit time.

## Deterministic Execution Protocol

Follow [references/roblox-remote-security-and-datastore.md](references/roblox-remote-security-and-datastore.md):

1. **Validate Every `OnServerEvent` Argument Against Hostile Inputs**:
   - Check `typeof(arg)` explicitly for every parameter (`typeof(itemId) == "string"`, `typeof(aimDir) == "Vector3"`).
   - Reject `NaN` (`val ~= val`), `math.huge` / `-math.huge`, negative quantities, fractional shop quantities (`qty % 1 ~= 0`), and strings exceeding length bounds (`#str > 64`).
2. **Enforce Per-Player Token-Bucket Rate Limiting**:
   - Track `os.clock()` timestamps per `player.UserId` on every remote; silently drop or kick abusive exploit spam before touching physics, DataStores, or raycasts.
3. **Keep 100% of Combat, Shop & Inventory Logic Server-Authoritative**:
   - Clients send **intent only** (`PurchaseItem:FireServer("sword_iron")`, `FireWeapon:FireServer(aimUnitVector)`).
   - Server looks up authoritative price/damage from a read-only `ServerStorage` catalog, checks player alive/equipped/range/line-of-sight via server `Workspace:Raycast`, and mutates server state exclusively.
4. **Harden `DataStoreService` Against Item-Duplication & Shutdown Loss**:
   - Use `DataStore:UpdateAsync()` (never blind `SetAsync()` overwrite) with session-lock metadata, retry backoff inside `pcall`, and `game:BindToClose()` graceful save flush.
5. **Prevent Server Memory Leaks on Disconnect**:
   - Clean up per-player rate-limit buckets, cooldown tables, `RBXScriptConnection`s, and temporary models inside `Players.PlayerRemoving`.

## Quantitative & Structural Guardrails

- **100% Typed & Guarded Remotes**: Every `OnServerEvent` handler checks `typeof()`, `NaN` (`x == x`), finite bounds, and rate limit before executing logic.
- **Zero Client-Trusted Values**: `0` remotes may accept `damage`, `price`, `coins`, `xp`, `bypassCooldown`, or target `Humanoid` health directly from clients.
- **Zero `RemoteFunction:InvokeClient()` Server Hangs**: Never call `InvokeClient` from the server without async timeout isolation (a malicious client can yield forever and hang server threads).
- **100% `PlayerRemoving` Teardown**: Every `playerTable[player.UserId]` entry initialized on join/use is explicitly set to `nil` on `PlayerRemoving`.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Trusting client-supplied prices, quantities without `qty >= 1 and qty % 1 == 0 and qty == qty` (`0/0` `NaN` bypasses `qty < 0` checks!), or damage numbers.
- **Strictly Forbidden**: Putting server secrets, admin logic, or private catalogs inside `ReplicatedStorage` (clients dump the entire `ReplicatedStorage` tree trivially).
- **Strictly Forbidden**: Calling `DataStore:SetAsync()` blindly on `PlayerRemoving` without `UpdateAsync()` session locking (classic trade-rejoin item-duplication exploit).
- **Strictly Forbidden**: Calling `RemoteFunction:InvokeClient(player)` synchronously inside server game-loop threads.

## Progressive References & Worked Example

- Roblox RemoteEvent validation, anti-exploit & DataStore locking: [references/roblox-remote-security-and-datastore.md](references/roblox-remote-security-and-datastore.md)
- Hardened server-authoritative Luau shop & weapon remote handler: [examples/roblox-hardened-shop-and-combat.md](examples/roblox-hardened-shop-and-combat.md)
