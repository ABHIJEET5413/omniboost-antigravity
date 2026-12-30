# FSM, HFSM & Behavior Tree Architecture Playbook

## 1. Paradigm Selection Matrix

| Gameplay Problem | Recommended Pattern | Why It Beats Alternatives |
| --- | --- | --- |
| Player locomotion (`Idle/Run/Jump/Fall/Dash/Hurt/Dead`) | **Flat FSM or 2-Level HFSM** | Strict mutual exclusion, zero illegal combinations, tiny memory footprint |
| Shared ground/air behaviors (e.g., `Grounded -> {Idle, Run, Crouch}`) | **Hierarchical FSM (HFSM)** | Parent state handles shared transitions (`fall`, `takeDamage`) once instead of duplicating across 5 leaf states |
| Patrol -> Investigate -> Chase -> Flank -> Retreat NPC AI | **Behavior Tree + Blackboard** | Modular composable subtrees, clean priority interruption via Selector nodes |
| Multi-factor survival AI (hunger vs. shelter vs. threat) | **Utility Scorer feeding BT leaves** | Smooth weighted scoring prevents rapid oscillation between competing desires |

## 2. Explicit Transition Table Contract

Declare allowed edges explicitly so illegal transitions fail loudly in debug builds and get rejected cleanly in release:

| Current State | Allowed Next States | Unconditional Interrupts | Mandatory `onExit` Cleanup |
| --- | --- | --- | --- |
| `Idle` / `Run` | `Run`, `Idle`, `Jump`, `Fall`, `AttackWindup`, `Dash` | `Hitstun`, `Dead` | None |
| `AttackWindup` | `AttackActive` | `Hitstun`, `Dead` | Cancel charge VFX & audio cue |
| `AttackActive` | `AttackRecovery` | `Dead` (hyper-armor) or `Hitstun` | **Disable weapon hitbox collider** |
| `Dash` | `Idle`, `Run`, `Fall` | `Dead` | **Restore gravity scale & collision mask** |
| `Hitstun` | `Idle`, `Fall`, `Dead` | `Dead` | Clear knockback lock |
| `Dead` | *(None — terminal)* | *(None)* | Disable hurtbox, emit death event |

## 3. Behavior Tree Node Return & Interruption Semantics

- **Leaf Status Enum**: Every tick returns exactly one of `SUCCESS`, `FAILURE`, or `RUNNING`.
- **Sequence (`->`)**: Ticks children left-to-right; stops on first `FAILURE` or `RUNNING`.
- **Selector (`?`)**: Ticks children left-to-right (highest priority first); stops on first `SUCCESS` or `RUNNING`.
- **Conditional Abort Rule**: When a higher-priority branch in a Selector flips from `FAILURE` to `RUNNING`/`SUCCESS` while a lower-priority branch was `RUNNING`, the Selector MUST invoke `abort()` recursively down the previously running subtree so nav reservations, attack telegraphs, and aiming locks tear down immediately.
- **Decorator Guards**: Use `Cooldown(sec)`, `Timeout(sec)`, `Inverter`, and `BlackboardCheck(key)` decorators rather than embedding cooldown math inside reusable leaf actions.

## 4. Blackboard & Hysteresis Rules (Preventing AI Thrashing)

1. **Typed Blackboard Keys**: Store `targetEntityId`, `lastKnownPos`, `losLostElapsed`, `stamina`, `alertLevel` with explicit default values and timestamps.
2. **Hysteresis Bands**: Never switch states on a razor-thin threshold (e.g., chase if `dist < 10.0`, stop if `dist >= 10.0` causes jitter at 10.0m). Use separate enter/exit thresholds: enter `Chase` at `<= 10.0m`, exit to `Search` at `>= 13.5m` after `2.0s` without line-of-sight.
3. **Budgeted Perception**: Spread raycast/LOS checks across `N` frames (`entity.id % 6 === tick % 6`) so 60 guards perform only 10 raycasts per frame instead of 60 simultaneous spikes.

## 5. AI Tick Budgeting & Pathological State Diagnostics
| Symptom | Root Cause in FSM/BT | Verification Fix |
| --- | --- | --- |
| Rapid 60 Hz state flicker | Overlapping enter/exit thresholds (`dist < 5` vs `dist > 5`) | Add hysteresis band (`enter <= 4.5m`, `exit >= 6.0m`) plus min dwell timer |
| Zombie stuck mid-attack | Animation event skipped on interrupt | Drive state completion from deterministic elapsed timer, not animation frame callbacks |
| Blackboard key typo drift | Untyped string keys across nodes | Centralize strongly-typed enum/struct keys validated at compile time |
| Frame spike when 80 enemies alert | Synchronous navmesh repath on same frame | Stagger perception and path queries across round-robin frame buckets (max 8/frame) |
| Infinite decorator retry loop | `RepeatUntilSuccess` wrapping impossible action | Enforce `maxAttempts` and cooldown decorator on every retry branch |
| Uncleaned state effects | `OnExit` omitted on forced stun/death | Always route forced interrupts through a single `TransitionTo()` that runs `OnExit` |
