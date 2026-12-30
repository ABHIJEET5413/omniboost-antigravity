---
name: game-unity-csharp
category: 13-gamedev-3d
tags: [unity, csharp, monobehaviour, scriptableobject, non-alloc]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces senior Unity C# engineering discipline: Update vs FixedUpdate physics
  separation, ScriptableObject data configs, Awake component caching, NonAlloc
  physics queries, UnityEngine.Pool lifecycle hygiene, and event unsubscription.
  Use when writing Unity C# MonoBehaviours, ScriptableObjects, Input System
  handlers, Cinemachine/Animator glue, or EditMode/PlayMode NUnit tests. Do not
  use when writing Godot GDScript (use game-godot-gdscript), Unreal C++
  (use game-unreal-cpp-blueprints), Roblox Luau (use game-roblox-luau-security),
  Three.js shaders (use game-threejs-webgl-shaders), or engine-agnostic physics
  theory (use game-fixed-timestep-physics).
---

# GameDev — Unity C# Production Architecture

Author allocation-free, inspector-friendly Unity C# scripts that separate data from runtime state, respect Unity's lifecycle order, and never leak delegates or stall garbage collection during gameplay.

## Pre-Flight Inspection Gate

Before creating or editing Unity C# scripts:

1. **Inspect Project & Package Manifests**: Read `ProjectSettings/ProjectVersion.txt` and `Packages/manifest.json` to confirm Unity version (`2022.3 LTS` vs `Unity 6`), render pipeline (URP/HDRP/Built-in), New Input System vs legacy `Input`, and Assembly Definition files (`.asmdef`).
2. **Verify Physics Settings**: Check `TimeManager.asset` (`Fixed Timestep`) and layer collision matrix so raycast masks use explicit `LayerMask` bitfields instead of `~0`.
3. **Check Existing Event & Pool Abstractions**: Locate existing `ScriptableObject` event channels, `ObjectPool<T>` managers, or service registries before introducing singletons.

## Deterministic Execution Protocol

Follow [references/unity-csharp-production-playbook.md](references/unity-csharp-production-playbook.md):

1. **Decouple Static Tuning Data Into `ScriptableObject` Assets**:
   - Store immutable stats (speeds, cooldowns, damage curves, layer masks) in `[CreateAssetMenu]` `ScriptableObject` configs; keep mutable per-instance health/timers strictly in plain C# runtime classes or `MonoBehaviour` fields.
2. **Cache Components & Animator Hashes Once**:
   - Cache `GetComponent<T>()` in `Awake()` (or serialize via `[SerializeField]` with `OnValidate()` auto-wire).
   - Pre-hash every Animator and Shader property into `static readonly int` via `Animator.StringToHash` and `Shader.PropertyToID`—never pass raw strings in `Update()`.
3. **Enforce Input/Physics/Render Lifecycle Split**:
   - Latch Input System callbacks (`performed`/`canceled`) cleanly; drive `Rigidbody`/`Rigidbody2D` velocity and forces strictly inside `FixedUpdate()` using `Time.fixedDeltaTime`.
   - Use `Physics.OverlapSphereNonAlloc` / `Physics2D.RaycastNonAlloc` into pre-allocated `Collider[]` / `RaycastHit2D[]` arrays.
4. **Guarantee Deterministic Event & Coroutine Teardown**:
   - Pair every subscription in `OnEnable()` with an exact unsubscription in `OnDisable()` (and `InputAction.Disable()`), preventing destroyed-object `MissingReferenceException` leaks across scene loads.
5. **Isolate Pure Logic for Fast EditMode Tests**:
   - Put combat math, state transitions, and inventory rules into plain `namespace`-scoped C# classes decoupled from `MonoBehaviour` so NUnit EditMode tests run in milliseconds without booting PlayMode scenes.

## Quantitative & Structural Guardrails

- **Zero `GetComponent` / `FindObjectOfType` in Hot Loops**: 0 component lookups or scene searches inside `Update()`, `FixedUpdate()`, or `LateUpdate()`.
- **Zero Per-Frame GC Allocations**: 0 LINQ expressions, 0 `new WaitForSeconds`, 0 string concatenations, and 0 allocating `Physics.*All` calls inside gameplay loops.
- **100% Pre-Hashed IDs**: All `Animator` parameters and `Material` property updates use cached `static readonly int` hashes.
- **100% Paired Subscriptions**: Every `+=` event hook in `OnEnable` has a matching `-=` in `OnDisable`.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Mutating runtime instance health or cooldown counters directly on shared `ScriptableObject` assets (corrupts editor asset state and leaks across enemies).
- **Strictly Forbidden**: Calling `Camera.main` or `GameObject.Find()` repeatedly inside `Update()` loops.
- **Strictly Forbidden**: Using `Update()` to apply `Rigidbody.AddForce()` or relying on `Time.deltaTime` inside `FixedUpdate()` instead of `Time.fixedDeltaTime`.
- **Strictly Forbidden**: Using `UnityEngine.Object` null-coalescing `?.` or `??` blindly (bypasses Unity's overloaded fake-null check on destroyed objects—use explicit `if (target != null)` or `TryGetComponent`).

## Progressive References & Worked Example

- Unity C# lifecycle, NonAlloc & ScriptableObject playbook: [references/unity-csharp-production-playbook.md](references/unity-csharp-production-playbook.md)
- ScriptableObject-driven NonAlloc weapon & pool controller: [examples/unity-nonalloc-weapon-controller.md](examples/unity-nonalloc-weapon-controller.md)
