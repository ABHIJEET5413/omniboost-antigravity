---
name: game-fixed-timestep-physics
category: 13-gamedev-3d
tags: [gamedev, fixed-timestep, physics, deltatime, interpolation]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces frame-rate-independent game simulation via clamped fixed-timestep
  accumulators, deltaTime-scaled kinematics, render-state interpolation, and
  multi-FPS determinism verification harnesses.
  Use when implementing 2D/3D character controllers, physics integration loops,
  collision step timing, or diagnosing frame-rate-coupled movement bugs. Do not
  use when structuring character AI state machines (use game-fsm-behavior-trees),
  building zero-GC projectile pools (use game-object-pooling-gc), writing multiplayer
  snapshot reconciliation (use game-multiplayer-netcode), or configuring engine-specific
  Unity/Godot/Unreal APIs (use game-unity-csharp or game-godot-gdscript).
---

# Domain Pack — Game Development & Real-Time Simulation

Eliminate frame-rate-dependent physics bugs, tangled boolean state machines, GC frame-time hitches, and insecure multiplayer remotes across Unity, Godot, Unreal, Roblox, and WebGL/Three.js projects.

## Pre-Flight Inspection Gate

Before authoring gameplay, physics, shader, or networking scripts:

1. **Identify Engine & Coordinate Conventions**: Inspect project files (`ProjectSettings/`, `project.godot`, `*.uproject`, `default.project.json`, `package.json`) to confirm engine version, unit scale, Y-up vs. Z-up axis, and physics tick rate (`fixedDeltaTime`).
2. **Confirm Frame Budget**: Lock target frame time (`16.67 ms` for 60 FPS, `8.33 ms` for 120 FPS) and physics fixed step (typically `1/60 s` or `1/50 s`).
3. **Locate Authoritative Boundary**: In multiplayer games, classify every action as client-cosmetic vs. server-authoritative before writing a single RPC or `RemoteEvent`.

## Deterministic Execution Protocol

Follow these steps during every gameplay milestone (consult [references/fixed-timestep-fsm-pooling.md](references/fixed-timestep-fsm-pooling.md) and [references/engine-playbooks-unity-godot-unreal-roblox-threejs.md](references/engine-playbooks-unity-godot-unreal-roblox-threejs.md)):

1. **Separate Input, Fixed-Timestep Simulation, and Rendering**:
   - Sample raw player input during the render/update tick and latch edge-triggered actions (jump buffer, dash press) into a command struct.
   - Advance movement, gravity, cooldowns, and collisions exclusively in a **fixed-timestep simulation tick** (`dt = 1/60`) with clamped frame accumulator (`maxFrameDt <= 0.25 s`) to prevent spiral-of-death freezes.
   - Render by interpolating between `previousTransform` and `currentTransform` using `alpha = accumulator / fixedDt`.
2. **Model Entity Behavior With Explicit Finite State Machines (FSM)**:
   - Replace boolean flag tangles (`isJumping && !isDashing && !isStunned`) with an explicit state enum and clean `enter()`, `tick(dt)`, and `exit()` transition guards.
3. **Eliminate Per-Frame Garbage Collection Spikes via Object Pooling**:
   - Pre-allocate fixed-capacity pools for projectiles, hit sparks, audio emitters, and damage popups. Never call `Instantiate`/`Destroy`, `new THREE.Vector3()`, or table allocations inside hot per-frame loops.
4. **Enforce Engine-Specific Safety & Multiplayer Authority**:
   - Apply engine idioms from [references/engine-playbooks-unity-godot-unreal-roblox-threejs.md](references/engine-playbooks-unity-godot-unreal-roblox-threejs.md) (e.g., Roblox server-side `RemoteEvent` schema, rate-limit, and sanity validation—never trust client-sent damage or currency).
5. **Verify Frame-Rate Independence Mechanically**:
   - Run a headless simulation harness comparing entity position/state after `1.0 s` simulated at `30 FPS`, `60 FPS`, and `144 FPS`—total displacement must match within floating-point epsilon (`< 1e-3`).

## Quantitative & Structural Guardrails

- **Zero Frame-Rate Coupling**: Every velocity, acceleration, cooldown, and interpolation factor MUST scale by fixed `dt` or `deltaTime`; zero bare `pos.x += 5` frame increments.
- **Accumulator Spiral Clamp**: Always clamp raw frame delta (`Math.min(rawDt, 0.25)`) and cap physics substeps per frame (`maxSubsteps <= 4`).
- **Zero Hot-Loop Heap Churn**: Frequent gameplay spawns (bullets, particles, scratch vectors) use pre-allocated pools or reusable scratch buffers (zero per-shot allocations).
- **Zero Boolean State Sprawl**: Entities with >= 3 mutually exclusive modes (Idle/Run/Jump/Dash/Hurt) MUST use an explicit FSM enum + transition table.
- **100% Server Authority on Economy/Combat**: In multiplayer code, clients send *intents* only; servers validate cooldowns, distances, types, and line-of-sight before mutating state.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Moving physics bodies or advancing timers without multiplying by `deltaTime` / fixed `dt`.
- **Strictly Forbidden**: Performing physics forces or collision resolution inside variable render loops (`Update` / `_process` / `requestAnimationFrame`) without fixed-step accumulation.
- **Strictly Forbidden**: Spawning and destroying projectiles or allocating scratch `Vector3` / `Matrix4` objects every frame inside hot update loops.
- **Strictly Forbidden**: Trusting client-supplied damage amounts, cooldown flags, teleport positions, or inventory grants over Roblox `RemoteEvent`s or network RPCs.
- **Strictly Forbidden**: Stacking 5+ overlapping boolean flags (`isAttacking`, `canMove`, `isAirborne`, `wasDashing`) instead of an explicit FSM.

## Progressive References & Worked Example

- Fixed-timestep loops, explicit FSMs & object pooling: [references/fixed-timestep-fsm-pooling.md](references/fixed-timestep-fsm-pooling.md)
- Engine playbooks (Unity, Godot, Unreal, Roblox Luau, Three.js): [references/engine-playbooks-unity-godot-unreal-roblox-threejs.md](references/engine-playbooks-unity-godot-unreal-roblox-threejs.md)
- Complete worked example: [examples/action-controller-and-pool-example.md](examples/action-controller-and-pool-example.md)
