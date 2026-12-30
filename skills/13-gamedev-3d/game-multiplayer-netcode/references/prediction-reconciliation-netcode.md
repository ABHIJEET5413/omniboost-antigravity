# Client-Side Prediction, Reconciliation & Lag-Compensation Playbook

## 1. Real-Time Multiplayer Sync Pipeline

```mermaid
flowchart LR
    subgraph CLI["Client Loop (60 Hz)"]
        IN["Sample InputCommand (seq)"] --> PRED["Predict Local Step"]
        PRED --> BUF["Ring Buffer (<= 64 Unacked Inputs)"]
        SNAP_IN["Receive Server Snapshot (ackSeq)"] --> RECON["Compare & Replay Inputs > ackSeq"]
        BUF --> RECON
        SNAP_IN --> INTERP["Remote Entity Snapshot Interpolation (-100ms)"]
    end

    subgraph SRV["Authoritative Server (30/60 Hz)"]
        VAL["Validate Bounds & Tick Rate"] --> SIM["Authoritative Physics Step"]
        SIM --> HIST["History Ring Buffer (1s Rewind)"]
        SIM --> SNAP_OUT["Quantized Snapshot Broadcast (20 Hz)"]
    end

    IN -->|"Unreliable InputCommand"| VAL
    SNAP_OUT -->|"Authoritative State + ackSeq"| SNAP_IN
```

## 2. Transport & Quantization Guidelines

| Message Class | Transport Mode | Quantization / Budget |
| --- | --- | --- |
| Movement `InputCommand` | Unreliable Unordered (WebRTC DataChannel / UDP) + last 3 redundant commands | Bit-packed buttons (`uint16`) + quantized axes (`int8`), ~12 bytes/cmd |
| World Transform Snapshot | Unreliable Unordered (drop stale sequence numbers) | Delta-compressed relative to baseline snapshot, 16-bit fixed-point coordinates (`mm` precision), smallest-3 quaternion |
| Match State / Inventory / Kill Feed | Reliable Ordered | Explicit versioned message IDs, schema-validated |

## 3. Anti-Speedhack & Lag-Compensation Rules

1. **Server Tick Budget Enforcement**: Track how many `InputCommand`s each client sends per server window; process at most `1` command per server tick (or small jitter burst `<= 2`, capped by rolling token bucket). Drop excess packets so sped-up client clocks never accelerate characters.
2. **Lag-Compensated Hitscan Rewind**:
   - When Player A fires at `clientRenderTick`, server computes `rewindMs = clamp(rtt / 2 + interpDelay, 0, 200)`.
   - Server temporarily rewinds target hurtboxes using its `1 s` circular history buffer at `serverTime - rewindMs`, executes the authoritative raycast, restores current transforms, and applies damage.
   - Never allow rewind for dead/stunned shooters or beyond `200 ms`.
3. **Visual Error Smoothing**: When reconciliation detects a discrepancy (`0.02 < err < 1.5` units), snap logical physics state immediately but decay a separate `visualOffset` vector exponentially to `(0,0)` over `80–120 ms` so minor collisions feel smooth rather than snapping.

## 4. Network Emulation Test Matrix (Before Release)
Run automated tests across all 4 conditions:
- **LAN**: `0 ms` RTT, `0%` loss -> `0` reconciliation snaps.
- **Broadband**: `60 ms` RTT, `±10 ms` jitter, `1%` loss -> smooth convergence `< 100 ms`.
- **Degraded Wi-Fi**: `150 ms` RTT, `±40 ms` jitter, `5%` loss -> zero desyncs, zero infinite replay loops.
- **Hostile Client**: `moveX = 999`, `NaN`, or `200` packets/sec -> server clamps/drops safely and keeps canonical velocity within max speed.
