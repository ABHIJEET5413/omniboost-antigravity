# Engine-Specific Playbooks: Unity, Godot, Unreal, Roblox & Three.js

Apply the matching section below when writing engine-specific gameplay code.

---

## 1. Unity (C#)
- **Loop Separation**: Read input in `Update()`, drive `Rigidbody`/`Rigidbody2D` velocity & forces exclusively in `FixedUpdate()` using `Time.fixedDeltaTime`.
- **Zero Per-Frame Allocations**:
  - Cache component references (`GetComponent<T>()`) in `Awake()`—never inside `Update()`.
  - Use `Physics.OverlapSphereNonAlloc` / `Physics2D.RaycastNonAlloc` with pre-allocated result arrays.
  - Avoid LINQ (`Where`, `Select`, `ToList`) and string concatenation inside `Update()` / `FixedUpdate()`.
  - Use `UnityEngine.Pool.ObjectPool<T>` for projectiles, VFX, and audio sources.
- **Lifecycle Safety**: Unsubscribe C# events/delegates in `OnDisable()` / `OnDestroy()` to prevent scene-reload memory leaks.

## 2. Godot 4 (GDScript / C#)
- **Loop Separation**: Put physics movement (`move_and_slide()`), gravity, and timers inside `_physics_process(delta)`; put camera smoothing, UI, and visual effects inside `_process(delta)`.
- **Typed GDScript**: Explicitly type variables, parameters, and return types (`var speed: float = 240.0`, `func step(dt: float) -> void:`) for both runtime performance and compile-time error catching.
- **Safe Node Lifecycle**: Never call `queue_free()` on pooled projectiles—toggle `visible`, `set_physics_process(false)`, and collision layer/mask via `set_deferred("disabled", true)` when modifying physics shapes inside collision signals.
- **Decoupled Signals**: Emit signals upward ("call down, signal up") rather than hardcoding fragile `get_parent().get_parent()` paths.

## 3. Unreal Engine 5 (C++)
- **Memory & Pointer Hygiene**: Always decorate `UObject*` members with `UPROPERTY()` so Unreal's garbage collector tracks them; guard optional pointers with `IsValid(Ptr)` before dereferencing.
- **Tick Discipline**: Disable `PrimaryActorTick.bCanEverTick = false` on passive actors; prefer timers (`FTimerManager`) or event delegates over polling in `Tick(float DeltaTime)`.
- **Replication Authority**: Gate gameplay mutations with `HasAuthority()`; mark client-to-server RPCs with `UFUNCTION(Server, Reliable, WithValidation)` and enforce bounds/cooldown checks inside `_Validate` and `_Implementation`.

## 4. Roblox (Luau — Client/Server Security)
Roblox exploits give malicious clients complete control over LocalScripts and arbitrary `RemoteEvent:FireServer(...)` payloads.
- **Zero-Trust Server Rule**: Clients send **intent only** (e.g., `FireWeapon:FireServer(aimDirection)`). Never accept `damage`, `price`, `coins`, `targetHealth`, or `bypassCooldown` from the client.
- **Mandatory Server `RemoteEvent` Validation Pipeline**:
  1. **Type & NaN Check**: Verify `typeof(arg) == "Vector3"` and guard against `NaN`/`Inf` (`arg == arg` and `arg.Magnitude < 1e6`)—exploiters send `0/0` to break physics/shop checks!
  2. **Per-Player Rate Limit / Cooldown**: Track `os.clock()` per `player.UserId` and drop spam calls exceeding weapon fire rate.
  3. **Spatial & State Sanity**: Validate player is alive, owns the weapon, and target is within plausible range/line-of-sight via server raycast.
  4. **Memory Cleanup**: Clean up per-player tables in `Players.PlayerRemoving` to prevent server memory leaks over long sessions.
- **Frame Loop**: Use `RunService.Heartbeat` (physics/server sim) and `RunService.RenderStepped` (client camera/visuals only), always scaling by `dt`.

## 5. WebGL / Three.js (TypeScript / JavaScript)
- **GPU Memory Disposal**: Every removed `THREE.Mesh` must explicitly call `geometry.dispose()`, `material.dispose()`, and `texture.dispose()`—JS GC does NOT free WebGL VRAM buffers automatically.
- **Zero Per-Frame Scratch Objects**: Hoist `const _tmpVec = new THREE.Vector3()`, `_tmpQuat`, and `_tmpMat4` to module/class scope; never write `new THREE.Vector3()` inside `requestAnimationFrame`.
- **Draw Call Budget**: Batch repeated environment/projectile meshes with `THREE.InstancedMesh` so 500 projectiles cost 1 draw call instead of 500.
- **Visibility Pause**: Clamp `dt` or pause accumulator on `document.visibilitychange` so tab-switching never teleports entities through walls.
