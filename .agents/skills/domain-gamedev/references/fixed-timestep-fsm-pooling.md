# Fixed-Timestep Loops, Explicit FSMs & Object Pooling Playbook

## 1. The Canonical Fixed-Timestep Accumulator Loop

Never couple physics integration to monitor refresh rate. Use Glenn Fiedler's *Fix Your Timestep* accumulator pattern everywhere an engine does not supply one natively (custom loops, Three.js/WebGL, Canvas2D, headless simulations):

```text
FIXED_DT      = 1 / 60         // 16.6667 ms deterministic tick
MAX_FRAME_DT  = 0.25           // Clamp tab-switch / debugger pauses
MAX_SUBSTEPS  = 4              // Guard against spiral of death

frame(rawDt):
    clampedDt = min(rawDt, MAX_FRAME_DT)
    accumulator += clampedDt
    sampleInputToLatchedBuffer()

    steps = 0
    while accumulator >= FIXED_DT and steps < MAX_SUBSTEPS:
        snapshotPreviousTransforms()
        stepSimulation(FIXED_DT, latchedInput)
        consumeEdgeTriggeredInput()
        accumulator -= FIXED_DT
        steps += 1

    alpha = accumulator / FIXED_DT
    renderInterpolated(prevTransforms, currTransforms, alpha)
```

### Critical Edge-Trigger Rule
Edge-triggered buttons (`jumpPressed`, `dashPressed`, `firePressed`) are sampled at render rate and **latched** into a command buffer (often with a 80–120 ms jump buffer timer). Clear the latch *inside* `stepSimulation()` only after a physics step consumes it—never clear it at the end of `render()` when `0` physics steps ran that frame (otherwise high-FPS players drop inputs!).

## 2. Explicit Finite State Machines (Zero Boolean Sprawl)

Boolean flag combinations grow exponentially (`2^N` states, most illegal). An explicit FSM restricts an actor to **one legal state at a time**:
- **State Enum**: `IDLE | RUN | JUMP | FALL | DASH | HURT | DEAD`
- **Dedicated Timers (Owned by Context)**: `coyoteTimer`, `jumpBufferTimer`, `dashTimer`, `dashCooldown`, `invulnTimer`.
- **Single Transition Gateway (`transitionTo(nextState)`)**:
  1. Guard against illegal transitions (e.g., `DEAD` cannot transition to `DASH`).
  2. Run `onExit(currentState)` (e.g., restore gravity scale after `DASH`).
  3. Set `currentState = nextState` and reset `stateElapsed = 0`.
  4. Run `onEnter(nextState)` (e.g., apply jump impulse, trigger animation event).
- **Deterministic Order**: Evaluate lethal/damage transitions (`DEAD`, `HURT`) before movement transitions so invulnerability and hitstun cannot be bypassed by pressing dash on the same tick.

## 3. Zero-Allocation Object Pooling Pattern

Garbage collection pauses (5–25 ms in C#/JS/Lua) cause visible micro-stutters during combat bursts.
- **Pre-Allocate at Scene Load**: Allocate an array of `capacity` (e.g., `128`) pool entries with an `active: boolean` flag and a free-index stack (O(1) acquire and O(1) release).
- **Deterministic Reset on Acquire**: Explicitly reset **every** mutable field (`x`, `y`, `vx`, `vy`, `ttl`, `damage`, `ownerId`, `pierceCount`) inside `acquire()` so recycled slots never inherit stale velocity or hit flags.
- **Saturation Policy**: Decide explicitly what happens when the pool is full—either reject spawn cleanly (`return null`) or recycle the oldest active projectile (ring buffer). Never silently allocate unbounded heap objects in a panic loop.
- **Zero Scratch Allocations**: Reuse module-scoped scratch vectors (`_tmpVel`, `_tmpDir`) in physics/steering math rather than instantiating new vector objects inside per-entity loops.
