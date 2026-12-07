# Worked Example: ML Pipeline Lineage & Game FSM/ECS Blueprints (`core-02-schematics-logical`)

## Part A — AI/ML Fraud-Detection Training Pipeline

### Input Request
> "Model the end-to-end training lineage for an imbalanced credit-card fraud classifier (0.4% positive class) using time-ordered transactions, ensuring zero data leakage and automated promotion gating."

### Frontier-Grade Output (`ML Lineage Diagram`)

```mermaid
flowchart LR
    subgraph S1["1. Versioned Ingestion"]
        RAW["Parquet Ledger Snapshot (SHA-256)"] --> DQ["Schema, Null & Timestamp Audit"]
    end

    subgraph S2["2. Temporal Anti-Leakage Split"]
        DQ --> TSPLIT["Chronological Split (T0..T70 / T70..T85 / T85..T100)"]
        TSPLIT --> TR["Train Window (70%)"]
        TSPLIT --> VA["Validation Window (15%)"]
        TSPLIT --> TE["Locked Test Window (15%)"]
    end

    subgraph S3["3. Fit-on-Train Preprocessing"]
        TR -->|"fit_transform()"| FEAT["RobustScaler + TargetEncoder (Train Only)"]
        FEAT --> TR_X["Train Features"]
        FEAT -->|"transform() read-only"| VA_X["Val Features"]
        FEAT -->|"transform() read-only"| TE_X["Test Features"]
    end

    subgraph S4["4. Baseline, Sanity & Training"]
        TR_X --> BASE["LogisticRegression Baseline (Seed 42)"]
        TR_X --> SAN["1-Batch Overfit Sanity Check"]
        SAN --> MODEL["PyTorch MLP (Pos-Weight BCE + Grad Clip)"]
        VA_X --> MODEL
        MODEL --> GATE["Gate: Val PR-AUC > Baseline + 0.03"]
    end

    subgraph S5["5. Final Evaluation & Registry"]
        GATE -->|"Pass"| FINAL["Single Held-Out Test Run (PR-AUC, F1, Recall@1%FPR)"]
        TE_X --> FINAL
        FINAL --> REG["Model Registry (Weights + Scaler + Seed + Metrics)"]
        GATE -->|"Fail"| ARCH["Archive Experiment & Block Promotion"]
    end
```

---

## Part B — 2D Action Platformer FSM & ECS Simulation Architecture

### Input Request
> "Produce a clean Finite State Machine and fixed-timestep ECS architecture diagram for a 2D action character supporting coyote-time jumping, air-dash cooldowns, invulnerability frames, and pooled projectiles."

### Frontier-Grade Output (`Game FSM + ECS Schematics`)

#### Character Locomotion & Combat State Machine
```mermaid
stateDiagram-v2
    [*] --> GroundedIdle
    GroundedIdle --> GroundedRun : horizontal_input_nonzero
    GroundedRun --> GroundedIdle : horizontal_input_zero

    GroundedIdle --> AirborneRise : jump_pressed
    GroundedRun --> AirborneRise : jump_pressed
    GroundedRun --> AirborneFall : left_ledge_coyote_started

    AirborneFall --> AirborneRise : jump_pressed_within_coyote_window
    AirborneRise --> AirborneFall : vertical_velocity_lte_0
    AirborneFall --> GroundedIdle : landed_zero_input
    AirborneFall --> GroundedRun : landed_with_input

    GroundedIdle --> Dashing : dash_pressed_ready
    GroundedRun --> Dashing : dash_pressed_ready
    AirborneRise --> Dashing : air_dash_available
    AirborneFall --> Dashing : air_dash_available
    Dashing --> AirborneFall : dash_duration_complete

    GroundedIdle --> Hitstun : hit_received_not_invuln
    GroundedRun --> Hitstun : hit_received_not_invuln
    AirborneRise --> Hitstun : hit_received_not_invuln
    AirborneFall --> Hitstun : hit_received_not_invuln
    Hitstun --> GroundedIdle : stun_expired_hp_gt_0
    Hitstun --> Defeated : hp_lte_0
    Defeated --> [*]
```

#### Fixed-Timestep ECS & Object Pool Data Flow
```mermaid
flowchart TB
    subgraph FRAME["Variable Render Loop"]
        INP["Input Buffer (Jump Buffer 100ms + Dash Queue)"]
        REN["Sprite & Camera Interpolator (alpha = acc / dt)"]
    end

    subgraph FIXED["Fixed Simulation Step (dt = 1/60s, max 4 substeps)"]
        FSM["CharacterFSMSystem (reads Input + Timers)"]
        KIN["KinematicPhysicsSystem (Velocity * dt + Swept AABB)"]
        PROJ["ProjectilePoolSystem (Pre-Allocated Ring Buffer = 128)"]
        HIT["HitboxHurtboxSystem (Applies Damage + I-Frames)"]
    end

    subgraph DATA["ECS Component Stores"]
        C_TR["TransformStore (prevPos, currPos)"]
        C_ST["StateStore (stateEnum, coyoteTimer, dashCooldown)"]
        C_HP["HealthStore (hp, invulnTimer)"]
    end

    INP --> FSM
    FSM --> C_ST
    C_ST --> KIN
    KIN --> C_TR
    FSM -->|"Acquire Inactive Slot"| PROJ
    PROJ --> HIT
    C_TR --> HIT
    HIT --> C_HP
    HIT -->|"Return Expired Slot"| PROJ
    C_TR --> REN
```
