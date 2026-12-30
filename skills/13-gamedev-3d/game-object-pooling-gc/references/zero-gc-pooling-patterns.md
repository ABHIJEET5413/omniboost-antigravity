# Zero-GC Object Pooling, Swap-Remove & Generational Handle Patterns

## 1. Pool Architecture Comparison

| Pool Strategy | Acquire / Release | Iteration Cost | Best Fit |
| --- | --- | --- | --- |
| **Free-Index Stack** | `O(1)` / `O(1)` | Scans `capacity` (checks `active`) | Small-to-medium pools (`<= 128` slots) where stable slot index matters |
| **Dense Swap-Remove Array** | `O(1)` / `O(1)` | Scans ONLY `activeCount` densely | Bullets, particles, floating numbers (`256–10,000` items) |
| **Ring Buffer (Evict-Oldest)** | `O(1)` (always succeeds) | Scans `capacity` or active ring | Bullet decals, shell casings, footprint marks, blood/spark VFX |
| **Structure of Arrays (SoA TypedArrays)** | `O(1)` / `O(1)` | SIMD/cache-line optimal | JS/WebGL/ECS particle systems (`Float32Array` for `x`, `y`, `vx`, `vy`, `ttl`) |

## 2. Generational Handle Pattern (Preventing ABA Bugs)

When an enemy or homing missile holds a direct object reference to pooled slot `#14`, and slot `#14` despawns and is immediately recycled for a *different* projectile, the homing missile silently tracks the wrong entity!

**Fix**: Never hand out raw mutable slot references across frames. Hand out an immutable value handle `{ slotIndex, generation }`:
1. Each slot owns a 32-bit integer `generation` initialized to `1`.
2. On `release(slotIndex)`, increment `generation += 1` (wrapping safely skipping `0`).
3. On `resolve(handle)`, return `slot` ONLY if `slot.active && slot.generation === handle.generation`; otherwise return `null` immediately.

## 3. Runtime-Specific Allocation Traps to Eliminate

| Runtime | Hidden Allocation Trap Inside Hot Loops | Allocation-Free Replacement |
| --- | --- | --- |
| **Unity (C#)** | `Physics.RaycastAll`, `foreach` on `IEnumerable`, `string + int`, `new WaitForSeconds(0.1f)` | `Physics.RaycastNonAlloc`, `for (int i=0; ...)`, cached `WaitForSeconds`, `StringBuilder` / `char[]` |
| **JS / TS / Three.js** | `new THREE.Vector3()`, `array.filter()`, `{ ...obj }`, template strings in HUD every frame | Module-level scratch `_v1`, swap-remove in-place, mutate pooled fields, update HUD only on dirty change |
| **Godot (GDScript)** | `queue_free()` + `instantiate()` on bullets, creating `Array` slices per tick | Hide + `set_physics_process(false)` + deferred disable collision shape inside pre-warmed pool |
| **Roblox (Luau)** | `Instance.new("Part")` + `:Destroy()` per bullet, allocating tables in `Heartbeat` | Move inactive parts to far CFrame (`0, -1e5, 0`) via PartCache; reuse pre-allocated raycast `RaycastParams` |

## 4. Mandatory Reset Checklist (Every Single Field!)
Before marking a pooled slot active inside `acquire()`, verify **all** of these are reset:
- [ ] Transform (`x, y, z`, rotation, scale, `prevPos = currPos` so render interpolation never streaks across the screen!)
- [ ] Kinematics (`vx, vy, vz`, angular velocity, gravity scale)
- [ ] Combat metadata (`ownerId`, `teamMask`, `damage`, `hitEntitySet.clear()`, `pierceCount`)
- [ ] Lifecycle timers (`ttl`, `age = 0`)
- [ ] Visual/Audio state (`trailRenderer.Clear()`, particle emission reset, alpha = `1.0`)

## 5. Pool Sizing, Telemetry & Double-Release Safeguards
| Diagnostic Check | Target Threshold | Remediation When Breached |
| --- | --- | --- |
| Peak in-use vs prewarmed capacity | `< 85%` during max combat wave | Raise prewarm count during level load; avoid runtime expansion in hot loops |
| Generation counter mismatch | `0` stale-handle dereferences | Pack `(index, generation)` handle structs so recycled slots reject old callers |
| Double-release guard | `0` duplicate pushes to free-list | Flip `isActive = false` atomically and assert state before returning to stack |
| Unreset state residue | `0` carried velocities/status buffs | Implement deterministic `ResetState()` clearing physics, timers, and parent transforms |
| Managed heap delta over 60s combat | `0 B/frame` steady-state allocations | Profile with allocation flamegraph to eliminate closure captures and LINQ/string concat |
| Pool exhaustion fallback | Bounded eviction, never OOM crash | Evict oldest non-critical VFX/decal when ring buffer hits hard cap |
