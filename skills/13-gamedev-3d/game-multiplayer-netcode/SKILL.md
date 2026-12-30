---
name: game-multiplayer-netcode
category: 13-gamedev-3d
tags: [netcode, client-prediction, lag-compensation, authoritative-server, snapshots]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Architects server-authoritative real-time multiplayer netcode with timestamped
  input commands, client-side prediction, server reconciliation replay, remote
  entity snapshot interpolation, and bounded lag-compensation rewind.
  Use when designing real-time multiplayer tick sync, WebRTC/UDP/WebSocket game
  protocols, rollback/reconciliation loops, or lag-compensated hit detection.
  Do not use when writing single-player physics loops (use game-fixed-timestep-physics),
  hardening Roblox RemoteEvents (use game-roblox-luau-security), building chat/SaaS
  WebSocket hubs (use be-realtime-websockets), or securing save files
  (use game-economy-save-integrity).
---

# GameDev — Server-Authoritative Multiplayer Netcode

Build responsive, cheat-resistant multiplayer synchronization where local players feel zero input lag via client-side prediction while the authoritative server remains the sole source of truth for movement, hits, and match state.

## Pre-Flight Inspection Gate

Before designing multiplayer protocols or network tick loops:

1. **Lock Network Topology & Tick Rates**: Define authoritative server simulation rate (e.g., `30 Hz` or `60 Hz`), snapshot broadcast rate (`20 Hz`), interpolation delay buffer (`~100 ms` = `2` snapshots), and transport (`UDP`/`WebRTC DataChannel` unordered-unreliable for movement vs. reliable ordered for match events).
2. **Audit Determinism Boundary**: Verify that client and server share the **exact same** pure movement integrator (`stepMovement(state, inputCmd, FIXED_DT)`) so prediction and reconciliation converge cleanly.
3. **Define Bandwidth & Anti-Cheat Bounds**: Set hard caps on input-buffer depth (`<= 32` unacked ticks), max rewind window for lag compensation (`<= 200 ms`), and per-client packet rate limits.

## Deterministic Execution Protocol

Follow [references/prediction-reconciliation-netcode.md](references/prediction-reconciliation-netcode.md):

1. **Send Timestamped `InputCommand` Packets (Never Raw Client Positions)**:
   - Each local fixed tick stamps `{ seq, tick, moveX, moveY, buttons }`, applies `stepMovement()` immediately for crisp local feel, stores `{ seq, input, predictedState }` in a bounded ring buffer, and transmits the command (with 2–3 redundant prior inputs on unreliable UDP/WebRTC to absorb single-packet loss).
2. **Run Authoritative Simulation & Snapshot Broadcast on Server**:
   - Server validates input bounds (`|moveX| <= 1`, finite floats, sequence monotonicity), steps player physics at fixed `dt`, records entity transforms into a `1-second` ring history buffer (for lag compensation), and broadcasts quantized delta snapshots stamped with `lastProcessedSeq[playerId]`.
3. **Execute Client Reconciliation Only When Prediction Diverges**:
   - On receiving an authoritative snapshot with `ackSeq`, drop buffered commands `<= ackSeq`.
   - Compare authoritative position vs. saved prediction at `ackSeq`: if error `<= epsilon` (e.g. `0.02` units), keep current state; if `> epsilon`, snap to authoritative state and deterministically **replay** all buffered inputs `> ackSeq` (smoothing small visual offsets over 100ms instead of jarring hard teleports).
4. **Interpolate Remote Entities in the Past**:
   - Render remote players at `renderTime = serverNow - interpDelayMs` by interpolating between the two bracketing buffered snapshots (`t0 <= renderTime <= t1`), preventing jerky warping under jitter.
5. **Test Under Simulated Real-World Packet Loss & Jitter**:
   - Verify convergence under a synthetic network simulator injecting `120 ms` RTT, `±30 ms` jitter, and `5%` packet loss.

## Quantitative & Structural Guardrails

- **Zero Client Position Authority**: Server never accepts raw `(x, y, z)` coordinates from clients; clients transmit bounded `InputCommand` structs only.
- **Bounded Rewind Ceiling**: Lag-compensated hitscan rewind MUST be clamped to `<= 200 ms` (prevents extreme high-ping "shot behind a wall" exploits).
- **Bounded Input History**: Client unacked prediction buffer and server per-client input queue cap strictly at `<= 64` ticks to block speedhack packet floods.
- **Shared Integrator Invariant**: Client prediction and server simulation call the exact same pure physics step module (verified by a zero-divergence unit test).

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Trusting client-sent `position` or `hitConfirmed` booleans over the wire (trivial teleport/aimbot/speedhack vulnerability).
- **Strictly Forbidden**: Sending continuous 60 Hz position updates over TCP/WebSocket without dropping stale frames or handling Head-of-Line (HoL) blocking.
- **Strictly Forbidden**: Extrapolating remote players blindly forward for seconds during packet drops (causes players to phase through walls and rubber-band violently).
- **Strictly Forbidden**: Allowing clients to submit > 1 movement tick per elapsed server tick window (classic speedhack exploit).

## Progressive References & Worked Example

- Client prediction, reconciliation, interpolation & lag-comp guide: [references/prediction-reconciliation-netcode.md](references/prediction-reconciliation-netcode.md)
- Shared integrator + client reconciliation loop + jitter harness: [examples/authoritative-reconciliation-harness.md](examples/authoritative-reconciliation-harness.md)
