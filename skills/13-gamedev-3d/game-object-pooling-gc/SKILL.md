---
name: game-object-pooling-gc
category: 13-gamedev-3d
tags: [object-pooling, gc-safety, memory-arena, frame-pacing, zero-alloc]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Eliminates garbage-collection frame-time hitches in managed game runtimes
  (C#, JS/TS, Luau, Dart) via pre-allocated fixed-capacity pools, free-index
  stacks, deterministic field resets, and zero-allocation hot-loop math.
  Use when designing projectile/particle/VFX/audio pools, diagnosing periodic
  5–30ms GC frame spikes, replacing Instantiate/Destroy churn, or hoisting
  scratch vectors out of update loops. Do not use when implementing physics
  accumulators (use game-fixed-timestep-physics), designing AI state graphs
  (use game-fsm-behavior-trees), optimizing GPU draw calls/shaders
  (use game-threejs-webgl-shaders), or tuning native C++ RAII arenas
  (use sys-cpp-memory-modernization).
---

# GameDev — Object Pooling & Zero-GC Frame Pacing

Keep 99th-percentile frame times strictly below `16.67 ms` (60 FPS) or `8.33 ms` (120 FPS) by driving hot-loop heap allocations to zero across bullets, VFX particles, damage popups, raycast hit arrays, and scratch math structs.

## Pre-Flight Inspection Gate

Before refactoring or building pooled gameplay systems:

1. **Profile Allocation Hotspots**: Identify every `new`, `Instantiate`, `Destroy`, `Instance.new`, `.filter()`, `.map()`, LINQ query, closure capture, or string concatenation running inside per-frame or per-physics-tick loops.
2. **Size Peak Concurrency Capacities**: Calculate exact upper bounds per entity class (e.g., `maxFireRate * maxLifetime * maxEmitters * 1.25` safety margin -> e.g., `256` projectiles, `512` particles, `32` audio voices).
3. **Define Pool Saturation Behavior**: Decide up front whether a full pool drops the new spawn (`return null`), recycles the oldest active slot (ring buffer for decals/sparks), or logs a soft warning in dev builds without unbounded growth.

## Deterministic Execution Protocol

Apply the allocation-free pooling contract in [references/zero-gc-pooling-patterns.md](references/zero-gc-pooling-patterns.md):

1. **Pre-Allocate Contiguous Storage at Scene Load**:
   - Allocate one fixed-length backing array (`slots[capacity]`) plus an integer free-list stack (`freeIndices`) or swap-remove dense active array (`activeCount`) during level initialization—never lazily inside combat spikes.
2. **Enforce Exhaustive `reset()` on Every Acquire & Release**:
   - Reset **100%** of mutable fields (`position`, `velocity`, `ttl`, `ownerId`, `pierceRemaining`, `generationId`, collision bitmasks, visual trails) on acquire so recycled objects never carry ghost state from previous owners.
   - Increment a monotonic `generation` counter on release so stale external handles (`{ index, generation }`) detect despawned targets safely without dangling references!
3. **Use Swap-Remove Dense Iteration for High-Count Pools**:
   - For `> 200` particles/bullets, maintain active objects densely in `[0 .. activeCount - 1]` and swap-with-last on release (`O(1)` release + cache-friendly linear iteration skipping inactive slots).
4. **Hoist Scratch Math & Query Buffers Out of Loops**:
   - Pre-allocate scratch vectors (`_tmpPos`, `_tmpDir`), non-allocating physics buffers (`RaycastHit[]` / `Physics.OverlapSphereNonAlloc`), and cached string/number formatters at module or component scope.
5. **Run Allocation Stress Harness**:
   - Spawn and recycle `10,000+` entities in a tight loop and assert backing array capacity stays constant (`capacity === initialCapacity`), active count returns to `0`, and stale generational handles return `null`.

## Quantitative & Structural Guardrails

- **Zero Hot-Loop Heap Growth**: `0` dynamic object instantiations or array resizes per bullet fired or per particle emitted during steady-state gameplay.
- **O(1) Acquire & Release**: Both `acquire()` and `release()` execute in strict `O(1)` time without linear slot scanning (`for (let i = 0; i < cap; i++)` scans banned for pools `> 64`).
- **Generational Handle Safety**: External references to pooled entities validate `(index, generation)` so a recycled bullet slot is never mistakenly treated as an earlier enemy.
- **Bounded Memory Ceiling**: Every pool specifies an explicit hard `maxCapacity` and deterministic saturation policy (`drop` or `evict-oldest`).

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Calling `Instantiate`/`Destroy`, `new Bullet()`, or `projectiles = projectiles.filter(p => p.alive)` inside `Update`/`FixedUpdate`/`requestAnimationFrame`.
- **Strictly Forbidden**: Returning a recycled slot without resetting timers, hit-target sets, velocity, or trail renderers (causes phantom hits or teleport streaks).
- **Strictly Forbidden**: Allowing pools to grow infinitely on spawn bursts without a cap (converts a logic bug into an OOM crash).
- **Strictly Forbidden**: Capturing per-frame closures or running LINQ (`Where`/`ToList`) inside 60 Hz physics/AI ticks.

## Progressive References & Worked Example

- Zero-GC pooling, swap-remove & generational handles: [references/zero-gc-pooling-patterns.md](references/zero-gc-pooling-patterns.md)
- Swap-remove dense generational pool & stress test: [examples/generational-dense-pool-harness.md](examples/generational-dense-pool-harness.md)
