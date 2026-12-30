# Roblox Luau Anti-Exploit, RemoteEvent Validation & DataStore Playbook

## 1. The Top 6 Roblox Exploit Payloads (Test Every Remote Against All 6)

| Exploit Vector | Malicious Client Payload | Why Naive Server Code Fails | Required Server Guard |
| --- | --- | --- | --- |
| **NaN Bypass** | `BuyItem:FireServer("gem", 0/0)` | `NaN < 0` evaluates to `false`! Deducting `NaN` corrupts currency | `if typeof(qty) ~= "number" or qty ~= qty or qty < 1 or qty > 99 or qty % 1 ~= 0 then return end` |
| **Infinity / Huge Vector** | `Vector3.new(math.huge, 0, 0)` | Breaks raycasts, flings players or crashes spatial math | Check `vec.Magnitude == vec.Magnitude and vec.Magnitude > 1e-4 and vec.Magnitude < 1e4` |
| **Negative Refund Exploit** | `BuyItem:FireServer("potion", -100)` | `coins -= price * (-100)` adds infinite money | Enforce strict positive integer bounds (`qty >= 1`) |
| **Remote Flood DoS** | Fires remote 500x/sec in `while true` loop | Exhausts server CPU / DataStore request budget | Per-`UserId` `os.clock()` token bucket / cooldown table |
| **Wallhack / Infinite Range** | Fires weapon at player 2,000 studs behind wall | Client sends hit `Player` directly without server check | Server raycasts from shooter's server `Head.Position` with max weapon range & collision mask |
| **Trade-Rejoin Item Dupe** | Drops/trades item then crashes/rejoins another server fast | Old server writes stale `SetAsync` overwriting new server | Use `UpdateAsync` session lock (`SessionJobId` + TTL) or ProfileStore/ProfileService |

## 2. Folder Replication Trust Boundary

- **`ServerScriptService` & `ServerStorage`**: Never replicated to clients. Place ALL authoritative prices, drop tables, admin UserIds, anti-cheat rules, and DataStore wrappers here.
- **`ReplicatedStorage`**: Visible to every exploit decompiler. Store ONLY shared read-only display metadata, `RemoteEvent` objects, and pure client/server math helpers.
- **`StarterPlayerScripts` / `LocalScript`**: Assume attacker can modify every local variable, hook `FireServer`, teleport their own character locally, and inspect every module required by the client.

## 3. DataStore Durability & `BindToClose` Standard

1. Wrap every `DataStore:UpdateAsync()` in exponential backoff retries (`maxAttempts = 4`) via `pcall`.
2. Track `sessionLoaded[player.UserId] == true` before ever allowing writes; if initial load failed, **kick or mark read-only**—never overwrite a player's real save with empty default data!
3. Register `game:BindToClose(function() ... end)` spawning parallel `task.spawn` saves for all remaining players while waiting up to `25` seconds (under Roblox's `30s` hard shutdown cap).

## 4. `RunService` Loop Separation
- Server simulation & physics authority: `RunService.Heartbeat:Connect(function(dt: number) ... end)`.
- Client camera & cosmetic visuals only: `RunService.RenderStepped` (never run heavy work or network fires inside `RenderStepped`).
- Always scale every velocity, lerp, and cooldown by `dt`.

## 5. Roblox Luau Server-Authority & DataStore Failure Matrix
| Threat / Failure | Exploit or Outage Vector | Required Server-Side Defense |
| --- | --- | --- |
| `NaN` / `inf` injection | Client passes `0/0` or `math.huge` to `RemoteEvent` | Assert `typeof(v) == "number" and v == v and math.abs(v) < MAX_VAL` |
| Rapid Remote spam | Exploit script fires purchase event 500x/sec | Enforce per-player token-bucket rate limiter before business logic runs |
| DataStore session lock race | Player hops servers faster than `PlayerRemoving` saves | Use `UpdateAsync` with session-lock UUID + `BindToClose` flush budget |
| Teleport / speed hack | Client modifies local `HumanoidRootPart.CFrame` | Validate horizontal displacement against `maxSpeed * dt * 1.35` on server |
| Unvalidated tool hits | Client claims headshot through 3 walls | Verify line-of-sight raycast, weapon cooldown, and max range server-side |
| Client-replicated secrets | API key or admin logic stored in `ReplicatedStorage` | Keep all secret tokens and privileged modules strictly in `ServerScriptService` |
| Memory leak on disconnect | Per-player tables/connections left after leave | Clean `playerState[player]` and disconnect all `RBXScriptConnection`s in `PlayerRemoving` |
| Cross-server economy dupe | Trading while `DataStore` write is throttled | Commit trade atomically using `MemoryStoreService` lock + idempotent transaction ID |
| Type coercion bypass | Client passes table/boolean where string expected | Explicitly verify every argument with `typeof()` and allowlist enums |
| Unbounded table growth | Uncapped projectile or drop arrays degrade server FPS | Cap active workspace instances and recycle via server-managed pools |
