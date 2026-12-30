# Worked Example: Hardened Roblox Luau Shop & Hitscan Server Handler (`game-roblox-luau-security`)

## Input Request

> "Write a `--!strict` Roblox Luau `ServerScriptService` module handling `PurchaseItem` and `FireWeapon` `RemoteEvent`s with full `typeof`/NaN/integer/magnitude validation, per-player rate limits, server-authoritative raycast hit validation, and `PlayerRemoving` memory cleanup."

---

## Frontier-Grade Output (`ServerScriptService/SecureRemoteController.server.luau`)

```lua
--!strict

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Workspace = game:GetService("Workspace")

type CatalogEntry = {
	Price: number,
	MaxStack: number,
}

-- Authoritative catalog lives strictly on server (never replicated from client)
local SHOP_CATALOG: { [string]: CatalogEntry } = {
	health_potion = { Price = 50, MaxStack = 10 },
	iron_blade = { Price = 250, MaxStack = 1 },
}

local WEAPON_RANGE_STUDS = 180
local WEAPON_DAMAGE = 24
local WEAPON_COOLDOWN_SEC = 0.18
local SHOP_COOLDOWN_SEC = 0.40

local remotesFolder = ReplicatedStorage:WaitForChild("Remotes")
local purchaseRemote = remotesFolder:WaitForChild("PurchaseItem") :: RemoteEvent
local fireRemote = remotesFolder:WaitForChild("FireWeapon") :: RemoteEvent

local lastShopTick: { [number]: number } = {}
local lastFireTick: { [number]: number } = {}
local playerCoins: { [number]: number } = {}
local playerInventory: { [number]: { [string]: number } } = {}

local function isFiniteNumber(v: unknown): boolean
	return typeof(v) == "number" and v == v and v ~= math.huge and v ~= -math.huge
end

local function isSafeUnitVector(v: unknown): boolean
	if typeof(v) ~= "Vector3" then
		return false
	end
	local vec = v :: Vector3
	local mag = vec.Magnitude
	return mag == mag and mag > 0.001 and mag < 10.0
end

local function checkCooldown(bucket: { [number]: number }, userId: number, cooldownSec: number): boolean
	local now = os.clock()
	local prev = bucket[userId]
	if prev ~= nil and (now - prev) < cooldownSec then
		return false
	end
	bucket[userId] = now
	return true
end

Players.PlayerAdded:Connect(function(player: Player)
	playerCoins[player.UserId] = 500
	playerInventory[player.UserId] = {}
end)

Players.PlayerRemoving:Connect(function(player: Player)
	local uid = player.UserId
	lastShopTick[uid] = nil
	lastFireTick[uid] = nil
	playerCoins[uid] = nil
	playerInventory[uid] = nil
end)

purchaseRemote.OnServerEvent:Connect(function(player: Player, rawItemId: unknown, rawQty: unknown)
	if not checkCooldown(lastShopTick, player.UserId, SHOP_COOLDOWN_SEC) then
		return
	end
	if typeof(rawItemId) ~= "string" or #rawItemId == 0 or #rawItemId > 40 then
		return
	end
	if not isFiniteNumber(rawQty) then
		return
	end

	local qty = rawQty :: number
	if qty < 1 or qty > 10 or qty % 1 ~= 0 then
		return
	end

	local entry = SHOP_CATALOG[rawItemId :: string]
	if entry == nil then
		return
	end

	local uid = player.UserId
	local inv = playerInventory[uid]
	local balance = playerCoins[uid]
	if inv == nil or balance == nil then
		return
	end

	local currentOwned = inv[rawItemId :: string] or 0
	if currentOwned + qty > entry.MaxStack then
		return
	end

	local totalCost = entry.Price * qty
	if balance < totalCost then
		return
	end

	playerCoins[uid] = balance - totalCost
	inv[rawItemId :: string] = currentOwned + qty
end)

fireRemote.OnServerEvent:Connect(function(player: Player, rawAimDir: unknown)
	if not checkCooldown(lastFireTick, player.UserId, WEAPON_COOLDOWN_SEC) then
		return
	end
	if not isSafeUnitVector(rawAimDir) then
		return
	end

	local character = player.Character
	if character == nil then
		return
	end
	local humanoid = character:FindFirstChildOfClass("Humanoid")
	local head = character:FindFirstChild("Head") :: BasePart?
	if humanoid == nil or humanoid.Health <= 0 or head == nil then
		return
	end

	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Exclude
	params.FilterDescendantsInstances = { character }

	local unitDir = (rawAimDir :: Vector3).Unit
	local result = Workspace:Raycast(head.Position, unitDir * WEAPON_RANGE_STUDS, params)
	if result == nil or result.Instance == nil then
		return
	end

	local targetModel = result.Instance:FindFirstAncestorOfClass("Model")
	if targetModel == nil then
		return
	end
	local targetHumanoid = targetModel:FindFirstChildOfClass("Humanoid")
	if targetHumanoid ~= nil and targetHumanoid.Health > 0 then
		targetHumanoid:TakeDamage(WEAPON_DAMAGE)
	end
end)
```

### Verification Summary
- Rejects `0/0` (`NaN`), `math.huge`, `-5`, `1.5`, unknown `itemId`, and rapid spam cleanly before mutating balances.
- Server owns `SHOP_CATALOG` prices and raycasts strictly from server `Head.Position` (ignoring client-forged hit claims).
- `PlayerRemoving` nils all 4 per-player maps cleanly (`0` server memory leaks).
