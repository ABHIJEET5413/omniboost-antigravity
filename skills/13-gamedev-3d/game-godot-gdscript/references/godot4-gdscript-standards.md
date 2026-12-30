# Godot 4 Typed GDScript, Signals & Physics Server Playbook

## 1. Call-Down, Signal-Up Scene Architecture

| Direction | Mechanism | Example |
| --- | --- | --- |
| **Parent -> Child** | `@export` reference or scene-unique `%NodeName` | `@onready var _anim: AnimationPlayer = %AnimationPlayer` |
| **Child -> Parent** | Typed `signal` connected in parent `_ready()` | `signal died(killer_id: int)` -> `_health.died.connect(_on_died)` |
| **Sibling -> Sibling** | Parent mediates via signal-to-method bridge | `_hurtbox.hit_received.connect(_health.apply_damage)` |
| **Global Cross-Scene UI** | Lightweight typed Autoload EventBus (only for decoupled HUD/audio) | `GameEvents.score_updated.emit(new_score)` |

Never store gameplay-critical world state inside giant "God Autoload" singletons—keep scene state owned by the active scene tree so restarting a level cleanly resets everything.

## 2. Physics Flushing & Deferred Mutation Rules

During `PhysicsServer2D/3D` step callbacks (`body_entered`, `area_entered`, `body_exited`), the physics space is locked for query iteration. Mutating collision trees synchronously fails silently or logs runtime errors:
- **Shape toggle**: `collision_shape.set_deferred("disabled", true)`
- **Area monitoring**: `hitbox.set_deferred("monitoring", false)`
- **Reparenting / spawning**: `parent.call_deferred("add_child", instance)`
- **Destroying**: `queue_free()` (already deferred to end of frame; never call `free()` on nodes inside signal callbacks)

## 3. Typed GDScript 2.0 Performance & Safety Idioms

- **Typed Arrays**: `var patrol_points: Array[Vector2] = []` prevents silent Variant boxing.
- **Explicit Integer Division Warning**: Cast to `float` (`float(current) / float(max_hp)`) so integer truncation never yields `0.0` health bar ratios.
- **Safe Weak/Instance Checks**: Always guard cached external node references (`var _target: Node2D`) with `if is_instance_valid(_target):` before reading `_target.global_position`.
- **Resource Instancing**: When duplicating a `.tres` resource that contains nested sub-resources at runtime, use `stats.duplicate(true)` or copy scalar fields into local `var` state in `_ready()`.

## 4. Godot 4 Physics-Frame Checklist
1. Read `Input.get_axis("move_left", "move_right")` and `Input.is_action_just_pressed("jump")` cleanly; latch jump buffer timers inside `_physics_process(delta)`.
2. Note `CharacterBody2D.move_and_slide()` automatically multiplies `velocity` by `delta` internally—do **NOT** multiply `velocity` by `delta` again before calling `move_and_slide()` (only multiply *accelerations* like gravity: `velocity.y += gravity * delta`).
3. Use `PhysicsRayQueryParameters2D.create(from, to, mask)` inside `_physics_process` via `get_world_2d().direct_space_state.intersect_ray(query)`.

## 5. Godot 4.x Runtime Gotchas & Export Audit Checklist
| Area | Common Godot 4 Bug | Deterministic Prevention Rule |
| --- | --- | --- |
| Signal leaks | Lambda connected to autoload never disconnected | Disconnect in `_exit_tree()` or use `CONNECT_ONE_SHOT` where appropriate |
| Freed node crash | Holding cached `Node` reference across `queue_free()` | Guard references with `is_instance_valid(target)` before dereferencing |
| Physics jitter | Moving `CharacterBody3D` inside `_process()` | Run `move_and_slide()` strictly in `_physics_process(delta)` with interpolation enabled |
| Export path case | `res://Assets/Hero.tscn` works on Windows, fails on Linux/Android | Enforce lowercase `snake_case` paths and audit case sensitivity in CI |
| Untyped array overhead | Untyped `Array` boxing inside inner loops | Annotate `Array[EnemyStats]` or `PackedVector3Array` for zero-variant inner loops |
| Input echo spam | `InputEventKey` firing continuously while held | Check `not event.is_echo()` inside `_unhandled_input()` before triggering actions |
| Resource mutation leak | Mutating shared `.tres` stats alters every enemy instance | Mark per-instance resources `resource_local_to_scene = true` or call `.duplicate()` |
| Audio bus clipping | 20 overlapping SFX distort master bus | Route SFX through polyphony-capped `AudioStreamPlayer` pools with a master limiter |
