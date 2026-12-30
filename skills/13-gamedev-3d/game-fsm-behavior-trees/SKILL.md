---
name: game-fsm-behavior-trees
category: 13-gamedev-3d
tags: [fsm, behavior-trees, game-ai, state-machines, combat-logic]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Designs explicit Finite State Machines, hierarchical state machines (HFSM),
  and blackboard-driven Behavior Trees to replace fragile boolean flag soup in
  character controllers and enemy AI.
  Use when modeling player locomotion/combat transitions, boss attack phases,
  NPC patrol/chase/cover AI trees, or refactoring tangled boolean flags into
  deterministic transition tables. Do not use when tuning physics accumulators
  (use game-fixed-timestep-physics), eliminating projectile GC churn
  (use game-object-pooling-gc), wiring engine-specific C#/GDScript/C++ bindings
  (use game-unity-csharp, game-godot-gdscript, or game-unreal-cpp-blueprints),
  or syncing multiplayer snapshots (use game-multiplayer-netcode).
---

# GameDev — Finite State Machines & Behavior Trees

Eliminate illegal state combinations (`isJumping && isStunned && isDashing`) by replacing boolean flag sprawl with explicit transition tables, hierarchical state hooks, and interruptible blackboard Behavior Trees.

## Pre-Flight Inspection Gate

Before authoring player locomotion states or NPC AI decision logic:

1. **Audit Existing State Flags**: Inspect character and AI scripts for overlapping booleans (`canMove`, `isAttacking`, `inAir`, `isDead`, `isInvulnerable`) and enumerate every legal vs. impossible combination.
2. **Identify Interrupt Priority Hierarchy**: Rank overriding stimuli strictly (e.g., `Dead > Hitstun/Knockback > Environmental Hazard > Dash/Dodge > Attack > Locomotion`).
3. **Confirm Tick Cadence**: Verify whether AI perception/BT ticks run at fixed simulation rate (`60 Hz`) or throttled decision rate (`5–10 Hz` staggered across NPCs) to protect CPU budgets.

## Deterministic Execution Protocol

Follow [references/fsm-hfsm-bt-architecture.md](references/fsm-hfsm-bt-architecture.md) step by step:

1. **Choose the Exact Paradigm**:
   - Use **Flat FSM / HFSM** for player locomotion, combat combos, weapon reload cycles, and menu/match phases (typically `4–12` mutually exclusive modes).
   - Use **Behavior Tree (Selector / Sequence / Decorator / Leaf) + Blackboard** for autonomous NPCs, stealth guards, squad tactics, and multi-phase bosses with dynamic reprioritization.
2. **Centralize Every Transition in One Gateway (`transitionTo(next)`)**:
   - Validate legality against an explicit transition allowlist (`ALLOWED_TRANSITIONS`).
   - Always execute `onExit(prev)` -> mutate `currentState` + zero `stateElapsed` -> execute `onEnter(next)`.
   - Prevent re-entrant infinite loops (`A -> B -> A` inside the same tick) with a max-transitions-per-tick guard (`<= 2`).
3. **Separate Shared Timers & Blackboard Data From State Classes**:
   - Store cooldowns, coyote timers, last-known-target coordinates, and aggro decay in a typed `Blackboard` / `StateContext` struct rather than inside transient node instances.
4. **Enforce Clean Behavior Tree Abort Semantics**:
   - Every Leaf node returns strictly `SUCCESS | FAILURE | RUNNING`.
   - Implement `onAbort()` on long-running leaves (move-to, wind-up attack) so higher-priority Selector branches cleanly release reservations, stop audio, and cancel animations when interrupting.
5. **Verify State Graph & Invariants**:
   - Write table-driven unit tests proving terminal states (`Dead`) reject every illegal transition, hitstun overrides attack wind-up, and BT interrupts invoke `onAbort()` deterministically.

## Quantitative & Structural Guardrails

- **Zero Boolean State Soup**: Any entity with `>= 3` mutually exclusive modes MUST use an explicit enum/state class—maximum `0` primary mode booleans.
- **Single-Tick Transition Cap**: Cap chained state transitions to `<= 2` per simulation tick to prevent infinite state ping-pong freezes.
- **Staggered AI Budgeting**: Throttle expensive BT perception/pathfinding queries to `<= 10 Hz` with round-robin entity bucketing when `> 30` active NPCs exist.
- **100% Cleanup Pairing**: Every state/leaf that disables gravity, spawns hitboxes, or reserves a nav slot MUST reverse that mutation in `onExit()` / `onAbort()`.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Stacking `5+` interdependent `if (isX && !isY && wasZ)` flags instead of an explicit transition table.
- **Strictly Forbidden**: Leaving hitboxes enabled, gravity zeroed, or animations locked when a `Hurt`/`Dead` interrupt fires mid-attack.
- **Strictly Forbidden**: Running full A* pathfinding inside every BT `RUNNING` tick at 60 FPS across dozens of NPCs.
- **Strictly Forbidden**: Mutating `currentState = State.DASH` directly from external scripts while bypassing `onExit`/`onEnter` hooks.

## Progressive References & Worked Example

- FSM, HFSM & Behavior Tree decision playbook: [references/fsm-hfsm-bt-architecture.md](references/fsm-hfsm-bt-architecture.md)
- Boss AI Behavior Tree & Combat HFSM walkthrough: [examples/boss-bt-and-combat-fsm.md](examples/boss-bt-and-combat-fsm.md)
