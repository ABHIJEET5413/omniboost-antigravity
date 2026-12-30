---
name: game-godot-gdscript
category: 13-gamedev-3d
tags: [godot4, gdscript, signals, characterbody, scene-composition]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces Godot 4 static-typed GDScript architecture: _physics_process vs
  _process separation, call-down/signal-up scene decoupling, custom Resource data
  assets, set_deferred physics mutations, and unique %NodeName bindings.
  Use when writing Godot 4 GDScript nodes, CharacterBody2D/3D controllers,
  Resource configs, signal buses, or GUT unit tests. Do not use when writing
  Unity C# (use game-unity-csharp), Unreal C++ (use game-unreal-cpp-blueprints),
  Roblox Luau (use game-roblox-luau-security), Three.js WebGL
  (use game-threejs-webgl-shaders), or generic pool theory
  (use game-object-pooling-gc).
---

# GameDev — Godot 4 Typed GDScript Architecture

Author modular, statically typed Godot 4 scenes and scripts that obey Godot's physics server thread boundaries, eliminate fragile parent-node path coupling, and unlock full GDScript 2.0 bytecode optimization.

## Pre-Flight Inspection Gate

Before editing Godot scenes (`.tscn`) or scripts (`.gd`):

1. **Inspect `project.godot`**: Verify exact Godot `4.x` version, physics ticks per second (`physics/common/physics_ticks_per_second`), physics layer names, input action map names, and configured Autoload singletons.
2. **Audit Scene Tree Ownership**: Identify which node owns state vs. child visual/collision components (`CollisionShape2D`, `AnimationPlayer`, `Area2D`) so dependencies flow strictly downward via `@export` or `%UniqueNode`.
3. **Check Type-Warning Strictness**: Treat untyped variables, inferred Variant lookups, and unvalidated `get_node()` string paths as defects.

## Deterministic Execution Protocol

Follow [references/godot4-gdscript-standards.md](references/godot4-gdscript-standards.md):

1. **Enforce 100% Static Typing Across GDScript**:
   - Declare explicit types on every `var`, `@export`, parameter, `Array[T]`, and function return (`-> void`, `-> float`, `-> bool`), unlocking faster VM instructions and catching typos at parse time.
2. **Follow Strict Call-Down, Signal-Up Composition**:
   - Parents configure and call methods on children via `@export var hit_box: Area2D` or `@onready var sprite: AnimatedSprite2D = %Sprite`.
   - Children emit typed `signal` events upward (`signal health_changed(current: int, maximum: int)`)—never crawl upward via `get_parent().get_parent()`.
3. **Separate `_physics_process(delta)` From `_process(delta)`**:
   - Place `CharacterBody2D/3D` velocity updates, gravity, `move_and_slide()`, raycasts, and gameplay timers inside `_physics_process(delta)`.
   - Place camera smoothing, shader uniforms, and UI label interpolation inside `_process(delta)`.
4. **Use `set_deferred` / `call_deferred` Inside Physics Callbacks**:
   - When toggling `CollisionShape2D.disabled`, changing `monitoring`, or reparenting nodes inside `body_entered` / `area_entered` signals, ALWAYS use `shape.set_deferred("disabled", true)` to avoid Godot's locked physics-flush error.
5. **Externalize Tuning Data Into Custom `Resource` Classes**:
   - Author `class_name EnemyStats extends Resource` `.tres` assets for designer-editable tuning; never mutate shared `.tres` fields at runtime (clone or copy into runtime variables in `_ready()`).

## Quantitative & Structural Guardrails

- **100% Typed Signatures**: Zero untyped function signatures or untyped `@export` fields in authored `.gd` files.
- **Zero Upward Tree Crawling**: `0` occurrences of `get_parent().get_parent()` or hardcoded `../../` node paths.
- **100% Deferred Physics-State Mutations**: Every collision shape toggle or `add_child` triggered inside an `Area2D`/`Area3D` overlap callback uses `set_deferred` / `call_deferred`.
- **Clean Node Disposal**: Verify `is_instance_valid(ref)` before calling methods on cached target nodes that may have been `queue_free()`'d.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Calling `move_and_slide()` inside `_process(delta)` instead of `_physics_process(delta)`.
- **Strictly Forbidden**: Directly setting `collision_shape.disabled = true` inside `_on_area_entered` (triggers Godot `Can't change this state while flushing queries` runtime error).
- **Strictly Forbidden**: Reaching across unrelated scenes with brittle `/root/Main/Level/Player` absolute paths instead of `@export` injection or signals.
- **Strictly Forbidden**: Mutating shared `Resource` (`.tres`) properties during gameplay (mutates every enemy sharing that resource).

## Progressive References & Worked Example

- Godot 4 typed GDScript, physics server & signal patterns: [references/godot4-gdscript-standards.md](references/godot4-gdscript-standards.md)
- Typed `CharacterBody2D` + custom `Resource` + deferred hitbox: [examples/godot4-typed-player-controller.md](examples/godot4-typed-player-controller.md)
