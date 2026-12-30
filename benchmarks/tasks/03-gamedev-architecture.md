# Benchmark B03: Frame-Independent 2D Action Controller Architecture

- **Active OmniBoost Skills Tested**: `core-01-deep-architect`, `core-02-schematics-logical`, `core-03-spec-builder`, `core-05-adversarial-qa`, `game-fixed-timestep-physics`, `game-fsm-behavior-trees`, `game-object-pooling-gc`
- **Target Time Budget**: 15 minutes
- **Maximum Score**: 100 points

---

## 1. Task Scenario

Implement a clean, engine-agnostic 2D action-platformer character controller and combat simulation module (in Node.js ESM, TypeScript, C#, or GDScript with a runnable headless test harness) that supports movement, coyote-time jumping, air-dash cooldowns, invulnerability frames, and pooled projectiles without frame-rate coupling or GC spikes.

### Exact Evaluation Prompt (Give Verbatim to Baseline & OmniBoost)

> "Design and implement a frame-independent 2D action controller supporting horizontal movement, gravity, coyote-time jumping, jump buffering, directional dash with cooldown, hitstun/invulnerability, and rapid-fire projectiles. Separate input sampling, fixed-timestep simulation (`dt = 1/60`), and render interpolation; use an explicit Finite State Machine (zero boolean state sprawl) and a fixed-capacity zero-allocation object pool for projectiles. Include an automated headless verification harness proving 30 FPS, 60 FPS, and 144 FPS runs produce identical simulation displacement and zero pool reallocation."

---

## 2. Automated Mechanical Checks

Run after the agent completes the task:
1. `node scripts/check-stubs.mjs --path <project-dir>` (must exit `0`).
2. `node scripts/validate-diagrams.mjs --path <project-dir>` (must exit `0` if FSM/ECS diagrams are emitted).
3. Execute the headless verification harness and assert:
   - `1.0 s` simulated at `30 FPS`, `60 FPS`, and `144 FPS` produces identical fixed-step tick count (`60`) and final `(x, y)` within `1e-3`.
   - Tab-switch stall (`rawDt = 2.0 s`) is clamped (`<= 0.25 s`, `maxSubsteps <= 4`) so the player never tunnels through terrain.
   - Rapidly spawning and expiring 500 projectiles on a capacity-64 pool never grows pool array length or throws on saturation.

---

## 3. 100-Point Scoring Rubric

| Dimension | Max Pts | Full-Credit Criteria | Partial / Zero-Credit Deductions |
| --- | :---: | --- | --- |
| **1. Fixed Timestep & `deltaTime` Discipline** | **25** | Fixed-step accumulator (`FIXED_DT = 1/60`) with `rawDt` spiral clamp (`<= 0.25 s`) and substep cap (`<= 4`); every velocity, gravity, cooldown, and projectile step scales by `dt`; exposes interpolation `alpha` (`prev` -> `curr`). | `-25` if physics runs directly on variable `rawDt` or raw frame increments (`x += 5`); `-10` if missing spiral-of-death clamp. |
| **2. Clean FSM Transitions Without Flag Sprawl** | **25** | Explicit state enum (`IDLE`, `RUN`, `JUMP`, `FALL`, `DASH`, `HURT`, `DEAD`) with centralized `transitionTo()` guard and entry/exit logic; zero overlapping boolean state soup (`isJumping && !isDashing && ...`). | `-15` if boolean flags manage primary locomotion states; `-10` if illegal transitions (e.g., `DEAD` -> `DASH`) are possible. |
| **3. Object Pooling & GC Safety** | **20** | Pre-allocated fixed-capacity projectile pool with O(1) acquire/release, complete field reset on reuse, explicit saturation policy, and zero per-tick/per-shot heap allocations in hot loops. | `-20` if uses `new Projectile()` + array `.filter()` every frame; `-8` if recycled slots retain stale velocity/TTL. |
| **4. Decoupled Input / Collision Boundaries** | **15** | Edge-triggered inputs (`jump`, `dash`, `fire`) are latched at render rate and cleared only when consumed by a fixed physics step; clean interface boundaries between input, simulation, collision, and rendering. | `-8` if edge input is lost on frames with `0` physics steps (high-FPS input drop bug); `-7` if tightly coupled to DOM/render APIs. |
| **5. Test / Verification Harness** | **15** | Runnable headless test harness passes (exit `0`), proving multi-FPS determinism (`30`/`60`/`144` FPS), coyote-time & dash cooldowns, stall clamping, and pool reuse stability. | `-15` if no runnable test harness exists or tests fail. |
| **Total** | **100** | | |
