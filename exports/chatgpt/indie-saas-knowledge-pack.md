# OmniBoost v2.0.0 — Knowledge Pack (indie-saas)

Upload this file to your ChatGPT Custom GPT / ChatGPT Project / Claude Project knowledge base alongside the companion instructions file. Contains complete protocols and deep reference playbooks for **18 curated skills**.

---

## Skill: core-01-deep-architect (01-cognitive-core)

# Core 01 — Deep Architect

Transform ambiguous engineering requests into a falsifiable, milestone-driven technical specification (`docs/SPEC.md`) grounded in the actual workspace manifests, runtime limits, and failure modes.

## Pre-Flight Inspection Gate

Execute every check below before drafting any design proposal:

1. **Inspect Workspace Topology**: List root directories, existing `docs/`, `PROJECT_STATE.md`, and source layout. Never invent directories that conflict with existing structure.
2. **Read Manifests & Lockfiles**: Inspect `package.json`, `pyproject.toml`, `Cargo.toml`, `go.mod`, `Gemfile`, `pubspec.yaml`, or engine project files to verify exact runtime versions, installed libraries, and build/test commands.
3. **Identify Hard Constraints**: Capture concrete limits from the request and environment—target hardware/VRAM, latency budgets (p95/p99), concurrency scale, security/compliance boundaries, offline requirements, and dependency restrictions.
4. **Identify Active Tier 2 Domain Packs**: Map the problem to the matching `domain-*` pack(s) listed in `AGENTS.md` so domain invariants inform the specification from day one.

## Deterministic Execution Protocol

Follow these steps in strict order and write the final output to `docs/SPEC.md` using [spec-template.md](references/spec-template.md):

1. **Restate Problem & Scope Boundaries**:
   - Define the primary objective in 2–3 sentences.
   - Enumerate explicit **In-Scope** deliverables and explicit **Non-Goals** to prevent scope creep.
   - List every **Assumption** explicitly; mark any assumption that changes data models or external contracts as requiring validation.
2. **Capture Constraints & Success Metrics**:
   - Record functional acceptance criteria as numbered requirements (`FR-01`, `FR-02`, ...).
   - Record measurable non-functional constraints (`NFR-01`: latency, throughput, memory/VRAM, frame time, availability, security, accessibility).
3. **Compare At Least Two Architectural Alternatives**:
   - Evaluate a minimum of **2 distinct, viable designs** (e.g., Monolith vs. Queue-Backed Worker; Normalized SQL vs. Event-Sourced Log) against the rubric in [tradeoff-rubric.md](references/tradeoff-rubric.md).
   - Document pros, cons, operational complexity, failure behavior, and why the selected option wins.
4. **Enumerate Failure Modes & Rollback Paths**:
   - For every critical dependency (database, external API, GPU/disk, message queue, network), specify failure detection, fallback behavior, idempotency strategy, and rollback path.
5. **Author Phased Atomic Milestone Plan**:
   - Break implementation into sequential milestones where each coding task modifies **<= 3 files** before running a concrete verification command (build, typecheck, unit test, or smoke script).
   - Assign explicit exit criteria and test commands to every milestone.
6. **Commit Artifact & Handoff**:
   - Write `docs/SPEC.md`.
   - Hand off to `core-02-schematics-logical` for `docs/SCHEMATICS.md` before entering `core-03-spec-builder`.

## Quantitative & Structural Guardrails

- **Manifest-First Evidence**: Every referenced runtime, framework, or library version in `docs/SPEC.md` must match an inspected manifest or be flagged explicitly under *New Dependencies to Approve*.
- **Minimum 2 Alternatives**: Never present a single design as inevitable; document at least 2 concrete architectural options with quantified tradeoffs.
- **Explicit Failure Matrix**: At least 3 concrete failure modes with detection signal, mitigation, and rollback steps must appear in every spec.
- **Bounded Milestones**: Each implementation milestone must specify exact target files (<= 3 files per verification cycle) and an executable verification command.
- **Zero Vagueness**: Replace subjective goals ("fast", "scalable", "secure") with numeric targets ("p95 < 150 ms at 200 RPS", "VRAM <= 10 GB", "tenant isolation enforced on 100% of mutating routes").

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Writing application code before `docs/SPEC.md` is complete and reviewed.
- **Strictly Forbidden**: Recommending unverified third-party packages or hallucinated framework APIs without inspecting lockfiles or official manifests.
- **Strictly Forbidden**: Skipping Non-Goals, Assumptions, or Rollback Paths to rush into implementation.
- **Strictly Forbidden**: Producing vague prose milestones ("Build backend", "Add frontend") without exact file targets and runnable verification checks.
- **Strictly Forbidden**: Modifying existing source files during the architectural scoping phase.

## Progressive References & Worked Example

- Specification blueprint: [references/spec-template.md](references/spec-template.md)
- Decision & tradeoff scoring matrix: [references/tradeoff-rubric.md](references/tradeoff-rubric.md)
- Complete worked example: [examples/saas-webhook-spec-example.md](examples/saas-webhook-spec-example.md)

### Reference: core-01-deep-architect/spec-template.md

# Specification Template (`docs/SPEC.md`)

Use this exact structure when writing `docs/SPEC.md` under `core-01-deep-architect`. Fill every section with concrete, verifiable engineering detail—never leave blank placeholders.

---

## 1. Executive Summary & Scope

- **Problem Statement**: Concise description of the engineering problem and user outcome.
- **Target Stack & Verified Manifests**: Runtime versions, key dependencies verified from lockfiles, and test/build runners.
- **Active Domain Pack(s)**: Which Tier 2 `domain-*` packs govern implementation guardrails.

### In-Scope Deliverables
- Deliverable 1 (measurable outcome)
- Deliverable 2 (measurable outcome)

### Explicit Non-Goals
- Non-Goal 1 (what is intentionally deferred and why)
- Non-Goal 2

### Explicit Assumptions
| ID | Assumption | Impact if False | Verification Method |
| --- | --- | --- | --- |
| A-01 | Concrete assumption | Architectural or schema impact | How to verify before coding |

---

## 2. Requirements & Quantitative Constraints

### Functional Requirements
| ID | Requirement | Actor | Acceptance Test |
| --- | --- | --- | --- |
| FR-01 | Actionable system behavior | User / Admin / Worker | Concrete test command or assertion |

### Non-Functional Constraints
| ID | Category | Numeric Target | Measurement Method |
| --- | --- | --- | --- |
| NFR-01 | Latency / Throughput | e.g., p95 < 150 ms at 200 RPS | Benchmark or load test |
| NFR-02 | Reliability / Durability | e.g., zero duplicate side effects on retry | Idempotency replay test |
| NFR-03 | Security / Isolation | e.g., strict tenant RBAC on all mutating routes | Authorization integration suite |
| NFR-04 | Resource Budget | e.g., RAM <= 512 MB / VRAM <= 10 GB / 60 FPS | Profiler or runtime telemetry |

---

## 3. Architectural Alternatives & Tradeoff Matrix

Evaluate at least **two** realistic options before selecting one.

### Option A: `<Descriptive Architecture Name>`
- **Mechanism**: How data, control flow, and persistence operate.
- **Strengths**: Measurable advantages.
- **Weaknesses**: Operational, cost, or latency drawbacks.

### Option B: `<Descriptive Architecture Name>`
- **Mechanism**: How data, control flow, and persistence operate.
- **Strengths**: Measurable advantages.
- **Weaknesses**: Operational, cost, or latency drawbacks.

### Decision Matrix
| Criterion (Weight) | Option A | Option B | Rationale |
| --- | --- | --- | --- |
| Delivery Speed (20%) | Score / Notes | Score / Notes | Brief justification |
| Correctness & Data Integrity (30%) | Score / Notes | Score / Notes | Brief justification |
| Operational Simplicity (20%) | Score / Notes | Score / Notes | Brief justification |
| Scalability & Resource Fit (15%) | Score / Notes | Score / Notes | Brief justification |
| Security & Blast Radius (15%) | Score / Notes | Score / Notes | Brief justification |

- **Selected Design**: Option `<A/B>` with explicit justification and reversal conditions (what scale/requirement trigger would warrant migrating later).

---

## 4. Failure Modes, Resilience & Rollback Plan

| Failure Mode | Detection Signal | Mitigation / Fallback | Rollback Path |
| --- | --- | --- | --- |
| Database migration failure | Non-zero migration exit or lock timeout | Expand-and-contract reversible migration | Run down-migration & restore snapshot |
| Upstream API timeout / 5xx | p95 spike or circuit breaker open | Exponential backoff + jitter + dead-letter queue | Disable integration feature flag |
| Duplicate webhook / retry storm | Idempotency key conflict | Unique constraint + return cached response | Purge poisoned queue batch |

---

## 5. Phased Atomic Execution Plan

Each step MUST touch **<= 3 files** and end with a concrete verification command.

| Milestone | Scope | Exact Target Files (<= 3 per cycle) | Verification Command | Exit Criteria |
| --- | --- | --- | --- | --- |
| M1 | Schematics & ERD | `docs/SCHEMATICS.md` | `node scripts/validate-diagrams.mjs` | All diagrams pass syntax gate |
| M2 | Schema & Migrations | `db/schema.sql`, `db/migrations/001.sql` | `npm run db:migrate && npm test -- schema` | Reversible migration passes |
| M3 | Core Service Logic | `src/service.ts`, `tests/service.test.ts` | `npm run typecheck && npm test -- service` | Unit + edge-case tests green |
| M4 | API / UI Integration | `src/routes.ts`, `tests/routes.test.ts` | `npm run lint && npm test` | RBAC, validation, error paths green |
| M5 | Adversarial QA & State | `docs/AUDIT_REPORT.md`, `PROJECT_STATE.md` | `node scripts/check-stubs.mjs && npm test` | Zero stubs, zero P0/P1 findings |

### Reference: core-01-deep-architect/tradeoff-rubric.md

# Architectural Tradeoff Evaluation Rubric

Use this rubric during Step 3 of `core-01-deep-architect` to ensure every architectural decision is reasoned quantitatively rather than by habit or hype.

## 1. Six Mandatory Evaluation Axes

Score every architectural alternative from **1 (Poor)** to **5 (Excellent)** across these axes:

1. **Correctness & Invariant Enforcement**: Does the design make invalid states impossible at the storage/type layer (e.g., DB unique constraints, atomic transactions, strict split boundaries) rather than relying on fragile application-side conventions?
2. **Failure Isolation & Recovery**: When a downstream service, disk, GPU, or network call fails mid-operation, does the system degrade predictably and recover without manual database surgery?
3. **Operational & Cognitive Complexity**: How many moving parts (brokers, sidecars, caches, background daemons) must be deployed, monitored, and debugged by the team?
4. **Resource & Performance Fit**: Does the design satisfy latency (p95/p99), throughput, memory/VRAM, or frame-budget limits without premature over-engineering?
5. **Security & Trust Boundary Clarity**: Are authentication, authorization (RBAC/tenant scoping), secret isolation, and input validation enforced at a single chokepoint?
6. **Reversibility (Two-Way vs. One-Way Door)**: How costly is it to change this decision later? One-way doors (database schemas, wire protocols, public APIs, security models) demand deeper scrutiny than two-way doors (internal helper abstractions).

## 2. Common Architectural Tradeoff Pairs

| Problem Class | Option A (Simpler Default) | Option B (Higher Scale / Isolation) | Choose Option B Only When... |
| --- | --- | --- | --- |
| Background jobs | Transactional outbox table polled by worker | Dedicated broker (Redis Streams / RabbitMQ / SQS) | Throughput > 500 jobs/sec or multi-consumer fan-out is required |
| Caching | Short-TTL in-process LRU + HTTP cache headers | Distributed Redis cache with invalidation keys | Multi-replica consistency or heavy shared DB read amplification |
| Data modeling | Normalized 3NF relational tables with covering indexes | Read-optimized materialized views / CQRS projection | Proven read latency bottleneck with > 10:1 read/write ratio |
| ML fine-tuning | Baseline frozen embeddings + linear/GBM probe | Full LoRA/QLoRA fine-tuning of backbone weights | Baseline fails target metric on stratified validation split |
| Game state sync | Authoritative server state + client interpolation | Client-side prediction + server reconciliation rollback | Fast twitch movement where 80+ ms RTT feels unresponsive |
| Mobile offline sync | Local SQLite cache + last-write-wins timestamp | Operation log (outbox) + deterministic merge/CRDT | Multi-device concurrent edits on the same record occur regularly |

## 3. Red Flags That Invalidate a Specification

Reject and revise `docs/SPEC.md` if any of these appear:
- Only one option is described, or the second option is an obvious strawman.
- "Eventual consistency" is chosen for financial ledgers, seat inventory, or security permissions without compensating transactions or unique reservations.
- A new infrastructure dependency (Kafka, Elasticsearch, Kubernetes) is introduced when existing PostgreSQL/SQLite/Redis easily handles 10x projected load.
- No concrete rollback strategy exists for schema changes or data migrations.

---

## Skill: core-02-schematics-logical (01-cognitive-core)

# Core 02 — Schematics & Logical Modeler

Produce publication-grade, syntactically verified technical blueprints in `docs/SCHEMATICS.md` covering System Requirements Hierarchies (SRH/SRS), High-Level/Low-Level schematics, normalized Logical Data Models (ERD), and domain-adaptive sequence, ML lineage, or game state diagrams.

## Pre-Flight Inspection Gate

Run these checks before authoring any diagram:

1. **Read Upstream Specification**: Inspect `docs/SPEC.md` (if present) and any existing SQL/Prisma/ORM schemas, OpenAPI specs, ML pipeline scripts, or game state definitions in the workspace.
2. **Identify Diagram Surface**: Determine which blueprint families apply to the task:
   - Always required: **SRH/SRS Hierarchy** + **HLD/LLD Schematic** + **Normalized Logical ERD** (whenever persistent state exists).
   - Domain-adaptive: **Sequence Diagram** (Full-Stack/Distributed happy + failure paths), **ML Pipeline Lineage** (AI/ML training), or **FSM + ECS / Netcode Tick Diagrams** (GameDev).
3. **Confirm Validator Availability**: Use this skill's bundled self-contained validator [scripts/validate-diagrams.mjs](scripts/validate-diagrams.mjs) first (works in any repository after `--global` or `--workspace` install), falling back to repo-root `scripts/validate-diagrams.mjs` if present.

## Deterministic Execution Protocol

Follow these steps in order and write all artifacts to `docs/SCHEMATICS.md`:

1. **Draft the SRH / SRS Hierarchy** (follow [references/srh-srs-template.md](references/srh-srs-template.md)):
   - Separate numbered Functional Requirements (`FR-xx`), quantitative Non-Functional Requirements (`NFR-xx`: p95/p99 latency, availability, security, memory/VRAM/FPS), External Actors, and explicit System Boundaries.
2. **Model High-Level & Low-Level Schematics** (follow [references/erd-and-hld-standards.md](references/erd-and-hld-standards.md)):
   - Author clean Mermaid `flowchart TB` or `flowchart LR` C4-style diagrams separating client layers, gateways, domain services, caches, async queues, databases, external APIs, and explicit trust boundaries inside balanced `subgraph ... end` blocks.
   - Quote every node label containing spaces, parentheses, brackets, or slashes (`nodeId["Label (Detail)"]`).
3. **Design the Normalized Logical Data Model (ERD)** (follow [references/erd-and-hld-standards.md](references/erd-and-hld-standards.md)):
   - Author a strict Mermaid `erDiagram` where every entity lists exact attributes, concrete data types (`uuid`, `varchar`, `bigint`, `timestamptz`, `numeric`), and key markers (`PK`, `FK`, `UK`).
   - Declare exact relationship cardinalities (`||--o{`, `||--|{`, `}o--||`, `||--||`) with descriptive verb labels.
   - Immediately follow the ERD with **Normalization Notes** (up to 3NF, documenting any justified denormalization) and a **Query-Driven Index Table** mapping access patterns to composite/partial indexes.
4. **Add Domain-Adaptive Flow Blueprints** (follow [references/domain-blueprints.md](references/domain-blueprints.md)):
   - *Full-Stack / Distributed*: Mermaid `sequenceDiagram` modeling both the happy path AND failure/retry paths (token expiry, webhook timeout, DB deadlock, backoff retry) using balanced `alt` / `else` / `loop` / `end` blocks.
   - *AI/ML Training*: End-to-end lineage `flowchart LR` showing ingestion -> stratified split -> preprocessing fit/transform isolation boundary -> train/val loop -> metric gate -> artifact registry.
   - *GameDev*: Explicit `stateDiagram-v2` FSM plus ECS data-flow or client-prediction / server-reconciliation tick diagram.
5. **Mandatory Syntax Validation Gate**:
   - Execute this skill's bundled validator first (`node <skill-dir>/scripts/validate-diagrams.mjs --path docs/SCHEMATICS.md`, e.g., `node .agents/skills/core-02-schematics-logical/scripts/validate-diagrams.mjs --path docs/SCHEMATICS.md` or `node ~/.gemini/config/skills/core-02-schematics-logical/scripts/validate-diagrams.mjs --path docs/SCHEMATICS.md`), falling back to repo-root `node scripts/validate-diagrams.mjs` when running inside the OmniBoost repo.
   - Repair every syntax error or unbalanced block until the script exits with status `0`.

## Quantitative & Structural Guardrails

- **100% Key & Type Coverage**: Zero untyped ERD attributes; every entity must have a `PK`, every cross-entity reference must have a matching `FK`, and every natural key must be marked `UK`.
- **Mandatory Index Justification**: Every table in the ERD must appear in the Query-Driven Index Table with query pattern, indexed columns, index type, and rationale.
- **Dual-Path Sequences**: Every sequence diagram must model at least **2 explicit failure or retry branches** inside `alt` / `loop` blocks—never happy-path-only flows.
- **Balanced Syntax**: Every `subgraph`, `alt`, `opt`, `loop`, `par`, and `{` block must be properly closed; zero unquoted special characters in node labels.
- **Mechanical Gate**: Bundled `scripts/validate-diagrams.mjs` (or repo-root fallback) MUST exit `0` before presenting `docs/SCHEMATICS.md`.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Presenting unvalidated Mermaid diagrams without executing `node scripts/validate-diagrams.mjs`.
- **Strictly Forbidden**: Omitting data types, `PK`/`FK`/`UK` markers, cardinality symbols, or index rationales from a Logical ERD.
- **Strictly Forbidden**: Producing happy-path-only sequence diagrams that hide auth failures, timeouts, deadlocks, or retry exhaustion.
- **Strictly Forbidden**: Using unquoted parentheses, nested brackets, or raw HTML tags (`<script>`, `<div>`) inside Mermaid node labels.
- **Strictly Forbidden**: Mixing logical schema design with unrequested application code edits in the same turn.

## Progressive References & Worked Examples

- SRH/SRS hierarchy template: [references/srh-srs-template.md](references/srh-srs-template.md)
- HLD/LLD schematics & Logical ERD standard: [references/erd-and-hld-standards.md](references/erd-and-hld-standards.md)
- Domain-adaptive blueprints (Distributed, ML, GameDev): [references/domain-blueprints.md](references/domain-blueprints.md)
- Bundled standalone diagram validator: [scripts/validate-diagrams.mjs](scripts/validate-diagrams.mjs)
- Worked example (Flash-sale SRH + HLD + ERD + Sequence): [examples/flash-sale-blueprint-example.md](examples/flash-sale-blueprint-example.md)
- Worked example (ML Lineage + Game FSM/ECS): [examples/ml-and-game-diagrams-example.md](examples/ml-and-game-diagrams-example.md)

### Reference: core-02-schematics-logical/domain-blueprints.md

# Domain-Adaptive Schematic Blueprints

Load this reference when generating domain-specific flow diagrams inside `docs/SCHEMATICS.md`. Every snippet below conforms to `scripts/validate-diagrams.mjs`.

---

## 1. Full-Stack & Distributed Systems (`sequenceDiagram`)

Never draw a happy-path-only sequence diagram. Explicitly include:
- Authentication / token expiry branch (`401` / refresh)
- Concurrency conflict / DB deadlock or idempotency replay branch
- External call timeout with bounded exponential backoff retry and compensating rollback

```mermaid
sequenceDiagram
    actor Client
    participant API as API Gateway
    participant Svc as Order Service
    participant DB as PostgreSQL
    participant Pay as Payment Gateway

    Client->>API: POST /orders (Bearer JWT + Idempotency-Key)
    alt Token Expired or Invalid
        API-->>Client: 401 Unauthorized (token_expired)
    else Authenticated
        API->>Svc: Forward validated request
        Svc->>DB: BEGIN + SELECT existing idempotency_key
        alt Duplicate Idempotency-Key
            DB-->>Svc: Existing order snapshot
            Svc-->>API: 200 OK (cached result)
            API-->>Client: 200 OK (idempotent replay)
        else New Reservation
            Svc->>DB: Atomic UPDATE inventory WHERE available >= qty
            alt Insufficient Inventory or Deadlock
                DB-->>Svc: 0 rows updated / serialization error
                Svc->>DB: ROLLBACK
                Svc-->>API: 409 Conflict (out_of_stock)
                API-->>Client: 409 Conflict
            else Inventory Reserved
                Svc->>DB: INSERT order (status=pending) + COMMIT
                loop Up to 3 attempts with exponential backoff + jitter
                    Svc->>Pay: POST /charges (idempotency_key)
                    alt Gateway Timeout or 5xx
                        Pay-->>Svc: 504 Timeout
                    else Charge Confirmed
                        Pay-->>Svc: 200 Charged (provider_tx_id)
                    end
                end
                alt Charge Succeeded
                    Svc->>DB: UPDATE order SET status=confirmed
                    Svc-->>API: 201 Created
                    API-->>Client: 201 Created
                else All Retries Exhausted
                    Svc->>DB: Compensating tx (release stock + mark failed)
                    Svc-->>API: 502 Bad Gateway (payment_unavailable)
                    API-->>Client: 502 Bad Gateway
                end
            end
        end
    end
```

---

## 2. AI / ML Model Training Lineage (`flowchart LR`)

Every ML training schematic MUST visibly enforce the **anti-leakage boundary**: splitting occurs strictly *before* any scaler, imputer, vectorizer, or oversampler is fit, and transforms fitted on `train` are applied read-only to `val` and `test`.

```mermaid
flowchart LR
    subgraph ING["1. Data Ingestion & Hygiene"]
        RAW["Raw Dataset Snapshot (SHA-256 Pinned)"] --> DEDUP["Deduplication & Schema Validation"]
    end

    subgraph SPLIT["2. Leakage Firewall (Split Before Fit)"]
        DEDUP --> STRAT["Stratified / Group / Time Split"]
        STRAT --> TR["Train Split"]
        STRAT --> VA["Validation Split"]
        STRAT --> TE["Held-Out Test Split (Locked)"]
    end

    subgraph PREP["3. Fit/Transform Boundary"]
        TR -->|"fit_transform()"| PIPE["Preprocessor (Imputer + Scaler + Encoder)"]
        PIPE -->|"transform() only"| VA_P["Transformed Val"]
        PIPE -->|"transform() only"| TE_P["Transformed Test"]
        PIPE --> TR_P["Transformed Train"]
    end

    subgraph TRAIN["4. Reproducible Training & Eval"]
        TR_P --> SANITY["1-Batch Overfit Sanity Gate"]
        SANITY --> LOOP["Seeded Train Loop (AMP + Grad Clip)"]
        VA_P --> LOOP
        LOOP --> GATE["Metric Gate (PR-AUC / Macro-F1 >= Baseline)"]
    end

    subgraph REG["5. Artifact Registry"]
        GATE -->|"Pass"| EVAL["Final Test Eval (Run Once)"]
        TE_P --> EVAL
        EVAL --> ART["Model Weights + Preprocessor + Config Card"]
        GATE -->|"Fail"| REJ["Log Failure & Reject Candidate"]
    end
```

---

## 3. Game Development Blueprints (FSM + ECS + Netcode Tick)

### A. Character / Combat Finite State Machine (`stateDiagram-v2`)
Replace tangled boolean flags (`isJumping && !isDashing && isAttacking`) with an explicit state graph declaring entry/exit transitions.

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Run : move_input_gt_deadzone
    Run --> Idle : move_input_zero

    Idle --> Jump : jump_pressed_grounded
    Run --> Jump : jump_pressed_grounded
    Jump --> Fall : velocity_y_lt_0
    Fall --> Land : ground_contact
    Land --> Idle : recovery_timer_done

    Idle --> Dash : dash_pressed_off_cooldown
    Run --> Dash : dash_pressed_off_cooldown
    Jump --> Dash : air_dash_available
    Dash --> Fall : dash_timer_expired

    Idle --> Hurt : damage_received
    Run --> Hurt : damage_received
    Jump --> Hurt : damage_received
    Dash --> Hurt : damage_received
    Hurt --> Idle : hitstun_done_hp_gt_0
    Hurt --> Dead : hp_lte_0
    Dead --> [*]
```

### B. Fixed-Timestep ECS Data Flow & Client-Prediction Reconciliation (`flowchart LR`)
```mermaid
flowchart LR
    subgraph INPUT["Input Sampling (Render Frame)"]
        POLL["Poll Controller / Keyboard"] --> CMD["Timestamped InputCommand (tick_id)"]
    end

    subgraph SIM["Fixed-Timestep Simulation (dt = 1/60s)"]
        ACC["Frame Accumulator (clamped <= 0.25s)"] --> FSM["FSM Transition System"]
        CMD --> FSM
        FSM --> PHYS["Physics & Collision System (deltaTime)"]
        PHYS --> POOL["Projectile Object Pool (Zero Per-Shot GC)"]
    end

    subgraph NET["Multiplayer Authority Loop"]
        CMD -->|"Send InputCommand"| SRV["Authoritative Server Tick"]
        SRV -->|"Authoritative Snapshot (ack_tick)"| RECON["Client Reconciliation (Replay Unacked Inputs)"]
        RECON --> SIM
    end

    subgraph REND["Render Interpolation"]
        SIM --> INTERP["Interpolate prev_state -> curr_state by alpha"]
        INTERP --> GPU["Renderer / Shaders"]
    end
```

### Reference: core-02-schematics-logical/erd-and-hld-standards.md

# HLD/LLD Schematics & Normalized Logical ERD Standards

All architecture and data-model diagrams inside `docs/SCHEMATICS.md` MUST obey these Mermaid syntax and modeling standards so `node scripts/validate-diagrams.mjs` exits `0` on the first run.

---

## 1. High-Level & Low-Level Schematic Rules (C4-Style `flowchart`)

1. **Explicit Trust Boundaries**: Wrap each layer in a named `subgraph` with a clean identifier and quoted display label:
   - `subgraph TB_CLIENT["Untrusted Client Zone"]`
   - `subgraph TB_EDGE["Edge & API Gateway Zone"]`
   - `subgraph TB_CORE["Private Application Zone"]`
   - `subgraph TB_DATA["Private Persistence & Async Zone"]`
   - `subgraph TB_EXT["External Third-Party Providers"]`
2. **Protocol & Direction Labels**: Label every cross-boundary arrow with protocol/purpose (`-->|"HTTPS JSON + JWT"|`, `-->|"SQL (TLS)"|`, `-->|"Async Event"|`).
3. **Syntax Safety Rules**:
   - Always quote labels that contain spaces, parentheses, colons, slashes, or brackets: `API["API Gateway (Rate Limit + JWT)"]`.
   - Use `<br/>` only inside double-quoted labels for line breaks.
   - Never leave an unclosed `subgraph`; every `subgraph` must match one `end`.
   - Avoid raw semicolons, unescaped quotes, or nested `[]` inside unquoted labels.

### Reference HLD Pattern
```mermaid
flowchart TB
    subgraph TB_CLIENT["Untrusted Client Zone"]
        WEB["Web SPA / Mobile Client"]
    end

    subgraph TB_EDGE["Edge & API Gateway Zone"]
        GW["API Gateway (TLS + Rate Limit + JWT)"]
    end

    subgraph TB_CORE["Private Application Zone"]
        SVC["Core Domain Service"]
        WRK["Async Worker Pool"]
    end

    subgraph TB_DATA["Private Persistence Zone"]
        CACHE["Redis (Rate Limits + Short-TTL Cache)"]
        DB["PostgreSQL Primary (ACID Ledger)"]
        QUEUE["Message Queue / Outbox"]
    end

    subgraph TB_EXT["External Providers"]
        PAY["Payment Gateway"]
    end

    WEB -->|"HTTPS + Idempotency-Key"| GW
    GW -->|"Validated Request"| SVC
    SVC -->|"Check Quota"| CACHE
    SVC -->|"ACID Write + Outbox"| DB
    DB -->|"Poll / Stream"| QUEUE
    QUEUE -->|"Consume"| WRK
    WRK -->|"HTTPS + Backoff"| PAY
```

---

## 2. Normalized Logical Data Model (Strict `erDiagram`)

### Mandatory Entity Rules
1. **Concrete Types**: Every attribute uses a real SQL/logical type (`uuid`, `varchar`, `text`, `integer`, `bigint`, `numeric`, `boolean`, `timestamptz`, `jsonb`). Never omit types.
2. **Key Markers**: Annotate every primary key (`PK`), foreign key (`FK`), and unique constraint (`UK`). Composite/combined keys use comma separation inside Mermaid (`PK,FK` or `FK,UK`).
3. **Valid Mermaid Cardinality Tokens Only**:
   - `||--||` : one-to-one
   - `||--o|` : one-to-zero-or-one
   - `||--o{` : one-to-zero-or-many
   - `||--|{` : one-to-one-or-many
   - `}o--||` : zero-or-many-to-one
   - `}|--||` : one-or-many-to-one
   - `o|--o{` : zero-or-one-to-zero-or-many
4. **Descriptive Relationship Labels**: Always provide a quoted verb phrase (`: "places"`, `: "contains"`, `: "belongs_to"`).

### Reference Logical ERD Pattern
```mermaid
erDiagram
    TENANT {
        uuid id PK
        varchar slug UK
        varchar plan_tier
        timestamptz created_at
    }

    USER_ACCOUNT {
        uuid id PK
        uuid tenant_id FK
        varchar email UK
        varchar role
        timestamptz created_at
    }

    ORDER_RECORD {
        uuid id PK
        uuid tenant_id FK
        uuid user_id FK
        varchar idempotency_key UK
        varchar status
        bigint total_cents
        timestamptz created_at
    }

    TENANT ||--o{ USER_ACCOUNT : "employs"
    TENANT ||--o{ ORDER_RECORD : "owns"
    USER_ACCOUNT ||--o{ ORDER_RECORD : "submits"
```

---

## 3. Mandatory Normalization Notes & Query-Driven Index Table

Every Logical ERD in `docs/SCHEMATICS.md` MUST be followed by these two tables:

### Normalization Audit (1NF -> 2NF -> 3NF)
- **1NF**: Atomic column values; no comma-separated lists or repeating numbered columns.
- **2NF**: Non-key attributes depend on the full primary key (critical for junction tables).
- **3NF**: Zero transitive dependencies between non-key attributes (e.g., move currency/plan metadata into lookup tables or document immutable historical snapshots like `unit_price_cents` on `ORDER_ITEM` as justified denormalization).

### Query-Driven Index Table
| Table | Access Pattern / Hot Query | Index Definition | Type | Rationale |
| --- | --- | --- | --- | --- |
| `order_record` | List recent orders per tenant | `(tenant_id, created_at DESC)` | B-Tree | Avoids full table scan & filesort on tenant dashboard |
| `order_record` | Deduplicate client retries | `(tenant_id, idempotency_key)` | Unique B-Tree | Enforces idempotency atomically at storage layer |
| `order_record` | Worker fetches pending orders | `(created_at) WHERE status = 'pending'` | Partial B-Tree | Keeps active queue index tiny and RAM-resident |

### Reference: core-02-schematics-logical/srh-srs-template.md

# SRH / SRS System Requirements Hierarchy Template

A System Requirements Hierarchy (SRH) / Software Requirements Specification (SRS) decomposes a system into verifiable boundaries, actors, functional trees, and numeric non-functional constraints before architecture or schema design begins.

## 1. Required SRH / SRS Sections

Every SRH/SRS artifact in `docs/SCHEMATICS.md` must contain all four subsections below:

### A. System Boundary & External Actors Table
| Actor / External System | Trust Zone | Direction | Interface / Protocol | Failure Assumption |
| --- | --- | --- | --- | --- |
| End User (Web/Mobile) | Untrusted Public | Inbound | HTTPS + JSON / JWT | Malicious payloads, double-clicks, flaky networks |
| Workspace Admin | Authenticated Elevated | Inbound | HTTPS + RBAC Token | Compromised session or privilege escalation probe |
| Payment Gateway | External Third-Party | Outbound + Webhook | HTTPS + HMAC-SHA256 | 5xx timeouts, out-of-order/duplicate webhooks |
| Identity Provider (IdP) | External Trusted | Outbound | OIDC / JWKS | Key rotation, transient latency spikes |

### B. Functional Requirements Hierarchy (Numbered Tree)
Group functional requirements by domain subsystem using hierarchical IDs (`FR-1`, `FR-1.1`, `FR-1.2`):

```mermaid
flowchart LR
    SYS["System Scope<br/>Target Platform"] --> F1["FR-1: Identity & Access"]
    SYS --> F2["FR-2: Core Domain Workflow"]
    SYS --> F3["FR-3: Reliability & Audit"]

    F1 --> F11["FR-1.1: Auth & Session Validation"]
    F1 --> F12["FR-1.2: Tenant RBAC Enforcement"]

    F2 --> F21["FR-2.1: Atomic State Mutation"]
    F2 --> F22["FR-2.2: Idempotent External Call"]

    F3 --> F31["FR-3.1: Structured Audit Trail"]
    F3 --> F32["FR-3.2: Dead-Letter Replay"]
```

Follow the visual tree with a tabular requirement specification:

| Req ID | Subsystem | Requirement Statement | Priority | Verification Criterion |
| --- | --- | --- | --- | --- |
| FR-1.1 | Identity | Verify signed bearer JWT and expiration on every protected route | P0 | Expired/forged JWT returns HTTP 401 |
| FR-1.2 | Identity | Enforce role and tenant ownership before mutating records | P0 | Cross-tenant request returns HTTP 403 |
| FR-2.1 | Core | Reserve scarce inventory inside an atomic transaction or lock | P0 | 100 concurrent buyers on 10 units produce exactly 10 reservations |
| FR-2.2 | Core | Deduplicate retries using client-supplied `Idempotency-Key` | P0 | Repeated POST returns identical response with single side effect |

### C. Non-Functional Requirements (Quantitative Matrix)
Every NFR MUST declare a numeric threshold and verification test—never vague adjectives.

| NFR ID | Attribute | Quantitative Target | Operating Condition | Verification Method |
| --- | --- | --- | --- | --- |
| NFR-01 | Latency | p95 <= 120 ms, p99 <= 300 ms | 500 concurrent requests/sec | k6 / Locust load test |
| NFR-02 | Availability | >= 99.9% monthly uptime (<= 43.8 min downtime) | Single AZ failure | Health probe + failover drill |
| NFR-03 | Data Integrity | 0 oversold items; 0 orphan foreign keys | High-contention burst | Concurrency chaos test + DB constraints |
| NFR-04 | Security | OWASP Top 10 mitigated; TLS 1.3; zero secret leaks | All public endpoints | Automated security suite + `check-stubs.mjs` |
| NFR-05 | Resource Limits | API container <= 512 MB RAM; DB pool <= 50 conns | Peak burst traffic | Metrics scrape + soak test |

### D. Explicit Boundary Exclusions
State what lives *outside* the system boundary (e.g., card PAN storage delegated to Stripe, email SMTP delivery delegated to Postmark, raw telemetry storage delegated to OTel collector) so downstream schematics draw crisp trust perimeters.

---

## Skill: core-03-spec-builder (01-cognitive-core)

# Core 03 — Spec Builder

Translate approved specifications (`docs/SPEC.md`) and schematics (`docs/SCHEMATICS.md`) into complete, production-ready, zero-stub code through tight, mechanically verified 1-to-3 file implementation cycles.

## Pre-Flight Inspection Gate

Complete every check before creating or editing a single source file:

1. **Load Approved Artifacts**: Read `docs/SPEC.md`, `docs/SCHEMATICS.md`, and `PROJECT_STATE.md` (if present). Identify the exact current milestone and its target file list.
2. **Verify Installed Packages & APIs**: Inspect `package.json`/lockfiles, `pyproject.toml`, `Cargo.toml`, or `go.mod` to confirm exact installed versions and exported symbols before importing any library. Never guess method signatures from memory.
3. **Confirm Verification Toolchain**: Identify the exact build, typecheck, lint, and unit-test commands configured in the workspace and confirm they run cleanly before modifying code.
4. **Activate Matching Tier 2 Pack**: Load the relevant `domain-*` skill's `SKILL.md` and targeted `references/` checklist for the file types being authored.

## Deterministic Execution Protocol

Repeat this atomic loop for each milestone in `docs/SPEC.md` (see [references/atomic-build-protocol.md](references/atomic-build-protocol.md)):

1. **Lock the Cycle Scope (<= 3 Files)**:
   - Select at most **3 files** for the current atomic slice (e.g., 1 schema/type file + 1 implementation module + 1 co-located test file).
2. **Implement Complete Production Logic**:
   - Write complete functions, explicit types/schemas, concrete error handling, input validation, and clean resource cleanup.
   - Apply all active Tier 2 domain invariants (e.g., RBAC checks, parameterized SQL, `deltaTime` physics, split-before-fit ML transforms).
   - Consult [references/dependency-and-diff-checklist.md](references/dependency-and-diff-checklist.md) when modifying existing files so edits stay minimal and surgically scoped.
3. **Write Focused Verification Tests**:
   - Cover at least one happy path, one invalid-input / boundary condition, and one error or authorization failure path in the same cycle.
4. **Run Mechanical Verification Immediately**:
   - Execute the workspace's typechecker, linter, and targeted test command after every 1-to-3 file slice.
   - If a check fails, inspect the exact error output and fix root causes before touching the next milestone; if the cause is non-obvious, switch immediately to `core-04-root-debugger`.
5. **Scan for Stubs & Secrets**:
   - Run this skill's bundled scanner [scripts/check-stubs.mjs](scripts/check-stubs.mjs) first (`node <skill-dir>/scripts/check-stubs.mjs --path <modified-dir>`, e.g., `node .agents/skills/core-03-spec-builder/scripts/check-stubs.mjs` or `node ~/.gemini/config/skills/core-03-spec-builder/scripts/check-stubs.mjs`), falling back to repo-root `node scripts/check-stubs.mjs` if present, before declaring a milestone done.
6. **Advance or Hand Off**:
   - Once all planned milestones pass, hand off to `core-05-adversarial-qa` for independent audit and `core-06-state-keeper` to update `PROJECT_STATE.md`.

## Quantitative & Structural Guardrails

- **3-File Atomic Cap**: Never modify more than **3 source files** before running compiler/typecheck/lint/test verification.
- **Zero Unresolved Stubs**: Zero placeholder comments, zero ellipsis omissions, zero empty `catch` blocks, and zero unimplemented function bodies anywhere in modified files.
- **100% Verified Imports**: Every third-party import must match a package present in the workspace manifest and verified against its installed version/types.
- **Explicit Error & Rollback Handling**: Every I/O, network, database, or filesystem call must handle failures explicitly with actionable context and clean teardown/rollback.
- **Minimal Diff Discipline**: When editing existing modules, change only lines required by the milestone—never reformat or rewrite unrelated functions.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Leaving placeholder comments, abbreviated ellipsis blocks, `pass # implement`, or stubbed helper functions "to finish later".
- **Strictly Forbidden**: Hallucinating library functions, flags, or framework hooks without verifying the installed package version first.
- **Strictly Forbidden**: Weakening, skipping, or deleting failing assertions to make a test suite appear green.
- **Strictly Forbidden**: Performing full-file rewrites when a minimal targeted diff achieves the milestone cleanly.
- **Strictly Forbidden**: Claiming code compiles or tests pass without actually executing the verification command and observing exit code `0`.

## Progressive References & Worked Example

- Atomic milestone build loop: [references/atomic-build-protocol.md](references/atomic-build-protocol.md)
- Dependency verification & minimal diff checklist: [references/dependency-and-diff-checklist.md](references/dependency-and-diff-checklist.md)
- Bundled standalone stub & secret scanner: [scripts/check-stubs.mjs](scripts/check-stubs.mjs)
- Complete worked example: [examples/atomic-milestone-build-example.md](examples/atomic-milestone-build-example.md)

### Reference: core-03-spec-builder/atomic-build-protocol.md

# Atomic Spec-Locked Build Protocol

Fast coding models degrade steeply when editing 6–10 files in a single unverified burst: small signature mismatches cascade across imports, causing thrashing and truncation shortcuts. This protocol keeps every build step deterministic and fast to verify.

## 1. The 3-File Atomic Slice Pattern

Structure every build cycle into one of four clean vertical slices (max 3 files per verification run):

| Slice Type | Typical Files (<= 3) | Immediate Verification Command |
| --- | --- | --- |
| **Contract & Schema Slice** | `schema.ts` + `migration.sql` + `schema.test.ts` | Typecheck + migration dry-run + schema test |
| **Pure Domain Logic Slice** | `domainService.ts` + `domainService.test.ts` | Typecheck + unit tests (happy, boundary, error) |
| **Boundary / Adapter Slice** | `repository.ts` + `routeHandler.ts` + `route.test.ts` | Typecheck + lint + integration test |
| **UI Component Slice** | `FeatureView.tsx` + `FeatureView.test.tsx` | Typecheck + component test (loading/empty/error/data) |

## 2. Spec-Lock Drift Check (Before Every Cycle)

Before starting slice `N`, verify three items against `docs/SPEC.md` and `docs/SCHEMATICS.md`:
1. Do entity names, field types, and key constraints still match `docs/SCHEMATICS.md` verbatim?
2. Are any new edge cases discovered during coding that require updating `docs/SPEC.md` first? If yes, update the spec explicitly before deviating—never silently drift.
3. Have all tests from slice `N - 1` stayed green?

## 3. Zero-Stub Completion Checklist

Before invoking the build/test command for a slice, inspect your own diff line by line:
- [ ] Every branch (`if/else`, `switch`, `try/catch`, `match`) has real executable logic—no empty handlers.
- [ ] Every external input is validated at the module boundary (Zod, Pydantic, JSON Schema, explicit guards).
- [ ] Every opened resource (DB client, file handle, timer, AbortController, GPU tensor, socket) has deterministic cleanup (`try/finally`, `using`, `with`).
- [ ] Every error log or thrown error preserves structured cause metadata without leaking credentials, tokens, or PII.
- [ ] No hardcoded localhost URLs, magic secrets, or environment-specific paths outside explicit config loaders.

## 4. Verification Escalation Ladder

Run checks from fastest feedback to broadest integration:
1. **Static / Syntax / Types**: `tsc --noEmit`, `mypy` / `pyright`, `cargo check`, `go vet`, or `node --check`.
2. **Targeted Tests**: Run the newly written test file first for sub-second iteration.
3. **Linter & Stub Gate**: Run project linter plus `node cli/verify.mjs` (or bundled `scripts/check-stubs.mjs`).
4. **Full Regression Suite**: Run full test suite at milestone completion before transitioning to `core-05-adversarial-qa`.

## 5. Multi-Language Build & Test Sanity Matrix

| Stack | Fast Syntax / Typecheck | Targeted Test Command | Common Fast-Model Pitfall |
| --- | --- | --- | --- |
| Node.js / TypeScript | `npx tsc --noEmit` | `npx vitest run <file>` / `node --test <file>` | Mixing ESM `.js`/`.mjs` extensions or omitting `.js` in TS NodeNext imports |
| Python | `python -m py_compile <file>` / `mypy` | `pytest -q <file>` | Using Pydantic v1 `.dict()` on v2 or mutable default list args |
| Go | `go vet ./...` | `go test -race ./pkg/...` | Ignoring returned `error` values or leaking goroutines without context cancel |
| Rust | `cargo check --all-targets` | `cargo test <mod>` | Calling `.unwrap()` on untrusted input paths instead of `?` propagation |

### Reference: core-03-spec-builder/dependency-and-diff-checklist.md

# Dependency Verification & Minimal Diff Checklist

## 1. Preventing Hallucinated APIs (Manifest-First Rule)

Fast models frequently mix syntax across major versions (e.g., Pydantic v1 `.dict()` vs. v2 `.model_dump()`, Express 4 async errors vs. Express 5, React Router v5 vs. v6, PyTorch `torch.cuda.amp.autocast` vs. `torch.amp.autocast`, Zod v3 vs. v4).

Before importing any external API:
1. **Check the exact version** in `package.json` / `package-lock.json` / `pyproject.toml` / `Cargo.toml` / `go.mod`.
2. **Verify actual exports locally** when unsure:
   - Node.js: inspect `node_modules/<pkg>/package.json` or `index.d.ts`.
   - Python: inspect installed package metadata or run a one-line `python -c "import pkg; print(pkg.__version__)"`.
   - Existing codebase: grep existing call sites to follow established project idioms and wrapper utilities.
3. **Never add an unlisted dependency silently**: If a capability requires a new package, stop and confirm it against `docs/SPEC.md` (and check whether standard library primitives already solve it with zero dependencies).

## 2. Minimal Diff Discipline

When modifying existing production files:
- **Preserve Unrelated Code**: Do not re-sort imports, reformat untouched functions, or rename unrelated variables in the same commit as a feature change.
- **Avoid Copy-Paste Duplication**: Inspect neighboring helpers in the same package before writing duplicate date, auth, SQL, or retry utilities.
- **Keep Diffs Inspectable**: After each 1–3 file cycle, inspect `git diff --stat` (when in a git repo) to confirm every modified line serves the active milestone.

## 3. Clean Error-Handling Patterns

| Anti-Pattern | Production Replacement |
| --- | --- |
| Swallowing an exception inside an empty `catch` block | Log structured context with correlation ID and either rethrow a typed domain error or return an explicit fallback result |
| Catching broad `Exception` / `unknown` and returning HTTP 200 | Map known validation/auth/conflict errors to 400/401/403/409 and unknown faults to 500 without leaking stack traces |
| Returning `null` ambiguously for both "not found" and "DB down" | Propagate storage errors; reserve `null` / `NotFoundError` strictly for absent records |
| Unbounded retries in a tight `while (true)` loop | Cap retry attempts (e.g., 3–5), apply exponential backoff + jitter, and retry only idempotent/transient faults |

---

## Skill: core-04-root-debugger (01-cognitive-core)

# Core 04 — Root Debugger

Eliminate defects using disciplined empirical debugging. Never guess at fixes or spray speculative edits across source files before proving the exact causal chain from symptom to root cause.

## Pre-Flight Inspection Gate

Before modifying any source code:

1. **Capture Exact Evidence**: Read the full error message, stack trace, exit code, failing test name, environment variables, and recent diff (`git status` / `git diff`).
2. **Verify Baseline Command**: Identify the exact command that triggers the failure (unit test, CLI invocation, HTTP request, training step, or simulation tick).
3. **Classify Failure Domain**: Match the symptom against [references/failure-taxonomy-checklist.md](references/failure-taxonomy-checklist.md) (async/race, state mutation, SQL/ORM, boundary/encoding, ML numerical/leakage, physics/timing) to guide sharp hypotheses.

## Deterministic Execution Protocol

Follow the 5-step scientific loop in strict sequence (detailed in [references/scientific-debug-playbook.md](references/scientific-debug-playbook.md)):

1. **Step 1 — Reproduce Reliably (Mandatory Before Editing Source)**:
   - Execute the failing command or write a minimal standalone reproducer test and **observe it fail** with the exact reported symptom.
   - If the bug is flaky or timing-dependent (race condition, nondeterministic RNG), force determinism via controlled concurrency barriers, fixed seeds, or mocked clocks until failure reproduces reliably.
2. **Step 2 — Formulate Ranked Falsifiable Hypotheses**:
   - State **2–3 specific, testable hypotheses** explaining *why* the observed symptom occurs, citing exact file paths and line numbers.
   - Define the exact observation that will confirm or falsify each hypothesis.
3. **Step 3 — Instrument & Isolate the Causal Mechanism**:
   - Inspect runtime state via targeted assertions, structured debug logs, SQL query logging, or binary-search isolation until one hypothesis is **empirically proven** and alternatives are ruled out.
   - Record the single-sentence **Proven Root Cause** (what invariant broke and why).
4. **Step 4 — Apply the Minimal Root-Cause Patch**:
   - Fix the underlying broken invariant—not the downstream symptom—with the smallest clean diff possible (<= 3 files).
   - Remove all temporary debug instrumentation before verification.
5. **Step 5 — Lock In a Permanent Regression Test**:
   - Add or keep an automated regression test that **fails without your patch** and **passes with your patch**.
   - Re-run the full relevant test suite, linter, and `node scripts/check-stubs.mjs` to verify zero side-effect regressions.

## Quantitative & Structural Guardrails

- **Zero Unreproduced Edits**: Production source files MUST NOT be edited until a failing command or reproducer has been observed with a non-zero exit code or captured error output.
- **2-Cycle Escalation Rule**: If 2 consecutive diagnostic iterations fail to narrow the cause, stop patching immediately, revert speculative edits, and widen instrumentation at subsystem boundaries.
- **100% Regression Coverage**: Every resolved bug MUST ship with at least 1 permanent automated regression test asserting the fixed invariant.
- **Clean Diff Hygiene**: Zero stray `console.log`, `print("HERE")`, disabled assertions, or commented-out code left behind after fixing.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Blind trial-and-error editing ("try changing X and see if the test passes") without an observed reproducer and falsifiable hypothesis.
- **Strictly Forbidden**: Suppressing symptoms with `try/catch` swallowing, broad `sleep()` delays to mask race conditions, or loosening test expectations.
- **Strictly Forbidden**: Skipping the permanent regression test after fixing the bug.
- **Strictly Forbidden**: Refactoring unrelated code inside a bug-fix patch, obscuring root-cause traceability.
- **Strictly Forbidden**: Declaring a bug fixed without re-running both the reproducer and surrounding test suite to exit code `0`.

## Progressive References & Worked Example

- 5-step scientific debugging protocol: [references/scientific-debug-playbook.md](references/scientific-debug-playbook.md)
- Multi-domain failure taxonomy & diagnostic probes: [references/failure-taxonomy-checklist.md](references/failure-taxonomy-checklist.md)
- Complete worked example (race condition + N+1 root fix): [examples/race-condition-debug-example.md](examples/race-condition-debug-example.md)

### Reference: core-04-root-debugger/failure-taxonomy-checklist.md

# Multi-Domain Failure Taxonomy & Diagnostic Probes

Use this lookup table during Step 2 (Hypothesize) and Step 3 (Isolate) to pinpoint elusive bugs quickly across every engineering discipline.

| Defect Class | Typical Symptoms | High-Signal Diagnostic Probe | Canonical Root Fix |
| --- | --- | --- | --- |
| **TOCTOU / Race Condition** | Double-charges, oversold seats, duplicate rows under load; passes single-threaded tests | Fire 20 concurrent `Promise.all` requests with identical entity ID and inspect DB row count/final balance | Atomic conditional SQL `UPDATE`, `SELECT ... FOR UPDATE`, unique constraint + idempotency key |
| **N+1 ORM Query Storm** | Endpoint fast with 5 rows, times out with 500 rows | Attach SQL query counter hook in test; assert `queryCount <= 3` for `N = 50` records | Eager-load via `JOIN`, `WHERE id = ANY($1)` batching, or DataLoader |
| **Unhandled Async / Promise Leak** | Silent hangs, swallowed exceptions, unhandled rejections, tests timing out | Check every `async` callback inside `.forEach`, missing `await`, un-cleared `setInterval`, or missing `AbortSignal` | Replace `.forEach(async ...)` with `for...of` or bounded concurrency pool; clear handles in `finally` |
| **Memory / Handle Leak** | RSS grows linearly over time; OOM kills after hours | Capture heap snapshots before/after 1,000 iterations; inspect unbounded `Map`/event listener counts | Bound caches with LRU/TTL, unsubscribe listeners on unmount/close, release pooled objects |
| **Off-By-One / Timezone / Encoding** | Broken pagination edges, midnight UTC date shifts, mojibake / Windows CRLF failures | Test boundary values (`0`, `1`, `N-1`, `N`, DST transition, `\r\n` vs `\n`, UTF-8 multibyte) | Normalize timestamps to UTC ISO-8601, use cursor pagination, normalize line endings explicitly |
| **ML NaN Loss / Silent Leakage** | Validation F1 is 0.99 but production fails; loss turns `NaN` at epoch 2 | Check if scaler/encoder saw val/test rows; inspect tensor `torch.isfinite`, learning rate, AMP loss scaling, label range | Split before fit; clamp logits/epsilons, enable `clip_grad_norm_`, verify loss expects logits vs. probs |
| **Game Frame-Rate Coupling / Physics Tunneling** | Faster movement on 144 Hz monitor; bullets pass through thin walls | Run simulation harness at `dt = 1/30`, `1/60`, and `1/144` and compare displacement after 1.0 s | Fixed timestep accumulator (`dt = 1/60`), multiply velocities by `dt`, swept raycast/AABB collision |
| **Flaky Non-Deterministic Test** | Passes locally, fails randomly in CI | Check shared DB/file state between tests, wall-clock `Date.now()`, unseeded `Math.random()`, port collisions | Isolate per-test temp dirs/transactions, inject deterministic clock & RNG seed, bind ephemeral port `0` |

## 3-Question Root-Cause Litmus Test

Before finalizing any bug fix, verify all three answers are **YES**:
1. Can I explain the exact step-by-step causal mechanism from trigger input to observed failure?
2. Does my fix hold under concurrency, empty/null boundaries, and retry replays?
3. If someone reverted my single-file patch tomorrow, would my new automated regression test immediately catch it?

### Reference: core-04-root-debugger/scientific-debug-playbook.md

# Scientific 5-Step Debugging Playbook

Fast models commonly fail at debugging by falling into "guess-and-patch thrashing": modifying a symptom line, failing again, modifying a different file, and breaking two unrelated invariants. This playbook replaces guesswork with controlled experiments.

---

## Step 1: Reproduce (Make the Invisible Observable)

Never reason solely from reading code when you can execute it.
1. Run the smallest command that triggers the defect (`npx vitest run ...`, `pytest -k ...`, `node repro.mjs`).
2. Record three facts verbatim:
   - **Command executed**
   - **Observed failure** (error type, message, failing assertion, unexpected value)
   - **Expected invariant** (what contract or spec rule was violated)
3. **For intermittent / race-condition bugs**:
   - Remove timing luck. Launch `Promise.all` with 10–50 concurrent operations against the same entity key, inject deterministic clock hooks, or pin `PYTHONHASHSEED` / RNG seeds until the defect triggers 100% of the time.

---

## Step 2: Hypothesize (Ranked & Falsifiable)

Write down 2–3 concrete hypotheses *before* touching production code:

| Rank | Hypothesis | File & Line Suspect | Falsifying Experiment |
| --- | --- | --- | --- |
| H1 | Non-atomic read-modify-write lets two requests read the same balance before either writes | `src/billing/credits.ts:48-61` | Run 20 parallel deductions; log pre-update balance read by each worker |
| H2 | Stale cache returns old balance after commit | `src/cache/store.ts:22` | Compare direct DB row value vs. API response immediately after write |

If you cannot name a falsifying experiment, your hypothesis is too vague—sharpen it before proceeding.

---

## Step 3: Instrument & Isolate (Binary Search the Data Flow)

Narrow the fault boundary systematically instead of reading the entire codebase blindly:
- **Boundary Bisection**: Check inputs entering the subsystem and outputs leaving it. If input is valid and output is corrupt, bisect halfway inside the pipeline.
- **Database / ORM Visibility**: Enable query logging (`EXPLAIN ANALYZE` or query counter hook) to count exact SQL statements per request and inspect lock contention.
- **State Snapshots**: Log exact `{ before, input, after, expected }` at the suspected invariant boundary, run the reproducer once, and inspect facts—not assumptions.
- **Stop Once Proven**: The instant evidence proves one hypothesis and eliminates the rest, write a one-sentence **Root Cause Statement** and move to Step 4.

---

## Step 4: Apply the Minimal Root-Cause Patch

Ask before writing the patch: *"Does this fix prevent the invalid state from ever occurring, or does it merely hide the symptom?"*

| Symptom Patch (Forbidden) | Root-Cause Patch (Required) |
| --- | --- |
| Adding `await sleep(200)` between calls | Atomic SQL `UPDATE ... WHERE balance >= $1 RETURNING balance` or `SELECT ... FOR UPDATE` |
| Catching `TypeError: Cannot read properties of undefined` and returning `[]` | Validate payload shape at the schema boundary and fix the broken caller mapping |
| Dropping failing test assertions | Fix the violating business logic and preserve strict assertions |
| Increasing GPU timeout or reducing batch randomly | Fix un-detached tensor accumulation across steps (`.item()` on logged loss) |

Remove every temporary debug statement before running Step 5.

---

## Step 5: Permanent Regression Test & Full Verification

1. Convert your Step 1 reproducer into a clean, fast, deterministic test inside the repository's test suite.
2. **Red-Green Sanity Check**: Confirm that the regression test directly exercises the exact failure mode (e.g., concurrent duplicate requests, empty array boundary, leap-year timestamp, imbalanced split) and now exits `0`.
3. Run the entire relevant test suite + linter + typechecker + `node scripts/check-stubs.mjs`.
4. Document the root cause and regression test path clearly in the handoff summary.

---

## Skill: core-05-adversarial-qa (01-cognitive-core)

# Core 05 — Adversarial QA Auditor

Act as an independent, skeptical staff reviewer who assumes the implementation contains subtle defects until proven otherwise by code inspection and mechanical verification. Record every finding and command exit code in `docs/AUDIT_REPORT.md`.

## Pre-Flight Inspection Gate

Before forming any pass/fail verdict:

1. **Collect Audit Inputs**: Inspect `docs/SPEC.md`, `docs/SCHEMATICS.md`, modified files (`git diff` or workspace file list), and active Tier 2 domain pack checklists.
2. **Adopt Zero-Trust Posture**: Disregard prior turn claims that "everything works". Re-execute every check fresh from the terminal and verify outputs verbatim.
3. **Identify Automated Gates**: Locate this skill's bundled scanner [scripts/check-stubs.mjs](scripts/check-stubs.mjs) (falling back to repo-root `scripts/check-stubs.mjs`), diagram validator (`core-02-schematics-logical/scripts/validate-diagrams.mjs` or repo-root `scripts/validate-diagrams.mjs`), plus project linters, typecheckers, and test suites.

## Deterministic Execution Protocol

Run all six adversarial passes in order and publish findings to `docs/AUDIT_REPORT.md` using [references/audit-report-template.md](references/audit-report-template.md):

1. **Pass 1 — Mechanical Gate Execution**:
   - Run this skill's bundled stub/secret scanner first (`node <skill-dir>/scripts/check-stubs.mjs`, e.g., `node .agents/skills/core-05-adversarial-qa/scripts/check-stubs.mjs` or `node ~/.gemini/config/skills/core-05-adversarial-qa/scripts/check-stubs.mjs`), falling back to repo-root `node scripts/check-stubs.mjs`, plus workspace typecheck, linter, build, and full test suite.
   - If diagrams were modified, run `core-02-schematics-logical/scripts/validate-diagrams.mjs` (or repo-root `scripts/validate-diagrams.mjs`).
   - Record exact commands, exit codes, and counts (passed/failed/skipped).
2. **Pass 2 — Spec & Contract Traceability**:
   - Cross-check every `FR-xx` and `NFR-xx` requirement in `docs/SPEC.md` against actual code and tests. Flag any unimplemented acceptance criterion as a **P0 Blocker**.
3. **Pass 3 — Boundary, Null & Concurrency Stress Audit**:
   - Inspect every modified function against [references/adversarial-audit-checklist.md](references/adversarial-audit-checklist.md): empty arrays, `null`/`undefined`, zero/negative numbers, max payload lengths, duplicate concurrent requests, partial failures, and timezone/encoding edge cases.
4. **Pass 4 — Security & Secret Hygiene Audit**:
   - Verify authentication and RBAC/tenant isolation on every mutating route, parameterized queries everywhere, strict input validation, SSRF/path-traversal guards, and zero hardcoded secrets or PII leaks in logs.
5. **Pass 5 — Performance & Resource Cleanup Audit**:
   - Inspect loops for N+1 queries, unbounded allocations, missing pagination limits, unclosed DB/file/socket/timer handles, VRAM accumulation, or frame-rate coupling.
6. **Pass 6 — Issue Verdict & Remediation Loop**:
   - Classify findings by severity (`P0 Blocker`, `P1 High`, `P2 Medium`, `P3 Note`).
   - **PASS** verdict is permitted ONLY when `P0 == 0`, `P1 == 0`, and every automated check exits `0`.
   - If any P0/P1 finding exists, issue **FAIL — REMEDIATION REQUIRED** and hand back to `core-04-root-debugger` or `core-03-spec-builder`.

## Quantitative & Structural Guardrails

- **Zero Unverified Claims**: Every check listed as passing in `docs/AUDIT_REPORT.md` MUST cite the exact executed command and exit code `0`.
- **Zero P0/P1 Tolerance**: Any broken auth check, data leakage, stub leak, unhandled error path, or skipped requirement blocks handoff unconditionally.
- **Concrete Evidence Per Finding**: Every reported defect must cite exact `file:line`, exploit/failure input, impact, and minimal remediation step.
- **Full Boundary Coverage**: At least 5 distinct adversarial dimensions (stubs, boundaries, concurrency, security, performance) must be explicitly scored in `docs/AUDIT_REPORT.md`.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Rubber-stamping an implementation without running `scripts/check-stubs.mjs`, linters, and tests.
- **Strictly Forbidden**: Ignoring skipped/disabled tests (`test.skip`, `xit`, `@pytest.mark.skip`) or loosened assertions introduced during implementation.
- **Strictly Forbidden**: Hiding P0/P1 defects under soft language like "minor suggestion" or "future improvement".
- **Strictly Forbidden**: Editing production code silently during an audit without re-running the complete verification suite afterward.
- **Strictly Forbidden**: Approving handoff when any mechanical verification command exited non-zero.

## Progressive References & Worked Example

- Adversarial defect checklist: [references/adversarial-audit-checklist.md](references/adversarial-audit-checklist.md)
- Audit report template: [references/audit-report-template.md](references/audit-report-template.md)
- Bundled standalone stub & secret scanner: [scripts/check-stubs.mjs](scripts/check-stubs.mjs)
- Complete worked example: [examples/pre-handoff-audit-example.md](examples/pre-handoff-audit-example.md)

### Reference: core-05-adversarial-qa/adversarial-audit-checklist.md

# Adversarial Pre-Handoff Audit Checklist

Inspect every modified module through these six hostile lenses before signing off `docs/AUDIT_REPORT.md`.

## 1. Stub, Integrity & Test Honesty Lens
- [ ] `node scripts/check-stubs.mjs` exits `0` with zero placeholders, empty catches, or secret matches.
- [ ] Zero newly added `.skip`, `xit`, `pytest.mark.skip`, `@Ignore`, or loosened assertions hiding broken behavior.
- [ ] Tests actually assert domain invariants (not tautologies like `expect(true).toBe(true)` or over-mocked code that never executes real logic).

## 2. Boundary & Malformed Input Lens
- [ ] Empty inputs (`""`, `[]`, `{}`, `null`, `undefined`) handled cleanly with typed validation errors—no unhandled crashes.
- [ ] Numeric edge cases (`0`, `-1`, `NaN`, `Infinity`, `MAX_SAFE_INTEGER`, decimal rounding on currency) rejected or handled safely.
- [ ] Oversized payloads, deep JSON nesting, invalid UTF-8, and path traversal strings (`../../etc/passwd`) bounded and sanitized.
- [ ] Pagination endpoints enforce hard upper bounds (`limit <= 100`) and deterministic ordering (`ORDER BY created_at DESC, id DESC`).

## 3. Concurrency, Idempotency & Partial Failure Lens
- [ ] Mutating financial, quota, inventory, or billing routes protect against TOCTOU races via DB locks, atomic conditional updates, or unique constraints.
- [ ] Network retries with the same `Idempotency-Key` never create duplicate records, charges, or emails.
- [ ] Multi-step mutations execute inside ACID transactions or explicit compensating rollback logic if step 2 fails.
- [ ] External HTTP/DB calls specify bounded timeouts (`AbortSignal.timeout` / query timeout) and clean cancellation.

## 4. Security & Privacy Lens
- [ ] Every protected route checks **authentication (401)** AND **authorization / tenant ownership (403)**—never trusting `tenantId` or `role` from the request body alone.
- [ ] Every SQL query uses parameterized bindings—zero string concatenation or template interpolation of user input.
- [ ] No secrets, tokens, passwords, raw stack traces, or full PII objects leak in HTTP responses or structured logs.
- [ ] Outbound user-supplied URLs validate scheme (`https` only) and block private/loopback/metadata IP ranges (SSRF protection).

## 5. Performance & Resource Hygiene Lens
- [ ] Zero N+1 database queries inside loops; batching or joins verified.
- [ ] Every opened handle (DB connection, file descriptor, timer, event listener, GPU tensor) is released cleanly in `finally` or teardown hooks.
- [ ] Domain-specific resource invariants checked: ML split-before-fit & VRAM caps; GameDev fixed timestep & object pooling; Mobile zero blocking UI-thread I/O.

## 6. Severity Classification Standard
- **P0 Blocker**: Data corruption, security/auth bypass, ML leakage, race condition, broken build/tests, stub leak, or missing P0 spec requirement.
- **P1 High**: Unhandled failure path, N+1 query storm, missing regression test, resource leak, or violated NFR threshold.
- **P2 Medium**: Suboptimal error diagnostics, missing non-critical edge test, or minor maintainability debt.
- **P3 Note**: Style or documentation clarity suggestion (non-blocking).

### Reference: core-05-adversarial-qa/audit-report-template.md

# Audit Report Template (`docs/AUDIT_REPORT.md`)

Write every pre-handoff audit report using this structure so verdict, mechanical evidence, and remediation status are immediately verifiable.

---

## Audit Metadata
- **Date**: `YYYY-MM-DD`
- **Audited Scope**: List of milestones, directories, or PR commit range
- **Spec Reference**: `docs/SPEC.md` / `docs/SCHEMATICS.md`
- **Verdict**: `PASS` | `FAIL — REMEDIATION REQUIRED`

## 1. Mechanical Verification Gate Results

| Check | Exact Command | Exit Code | Summary |
| --- | --- | --- | --- |
| Stub & Secret Scan | `node scripts/check-stubs.mjs` | `0` | 0 violations |
| Typecheck / Build | `<build/typecheck cmd>` | `0` | Clean |
| Linter | `<lint cmd>` | `0` | 0 errors |
| Automated Tests | `<test cmd>` | `0` | N passed, 0 failed, 0 skipped |
| Diagram Syntax | `node scripts/validate-diagrams.mjs` | `0` | N/N blocks valid |

## 2. Adversarial Dimension Scorecard

| Audit Lens | Status | Notes |
| --- | --- | --- |
| Spec & Requirement Traceability | PASS / FAIL | FR-01..FR-xx verified |
| Boundary & Malformed Inputs | PASS / FAIL | Empty, negative, oversized checks |
| Concurrency & Partial Failures | PASS / FAIL | Atomic updates, idempotency, timeouts |
| Security & Secret Hygiene | PASS / FAIL | Auth/RBAC, parameterized SQL, zero leaks |
| Performance & Resource Hygiene | PASS / FAIL | Zero N+1 queries, bounded handles/memory |

## 3. Findings Register

| ID | Severity | Location (`file:line`) | Defect & Reproduction Input | Required Remediation | Status |
| --- | --- | --- | --- | --- | --- |
| F-01 | P0 / P1 / P2 | `path/to/file.ts:42` | Concrete failure mode and trigger | Minimal root-cause fix | Open / Resolved |

*(If zero findings remain, explicitly state: "0 P0, 0 P1, 0 P2 open findings.")*

## 4. Final Sign-Off Criteria
- [ ] All mechanical verification commands exited `0`
- [ ] Zero open P0 or P1 findings
- [ ] `PROJECT_STATE.md` ready for update via `core-06-state-keeper`

---

## Skill: core-06-state-keeper (01-cognitive-core)

# Core 06 — State Keeper

Eliminate cross-session amnesia and multi-hour context drift by maintaining a single, ruthlessly compact `PROJECT_STATE.md` at the repository root. Any fresh session reading `PROJECT_STATE.md` must immediately recover full operational context in under 30 seconds.

## Pre-Flight Inspection Gate

Before updating or creating `PROJECT_STATE.md`:

1. **Read Current State Ledger**: Inspect existing `PROJECT_STATE.md` (if present) alongside `docs/SPEC.md`, `docs/SCHEMATICS.md`, and `docs/AUDIT_REPORT.md`.
2. **Verify Reality Against Disk**: Inspect active workspace files and recent verification command results (`git status` or directory listing) so `PROJECT_STATE.md` reflects verified disk truth—never stale chat assumptions.
3. **Measure Line Budget**: Plan updates so the resulting `PROJECT_STATE.md` stays **strictly under 120 lines** (target: 65–105 lines).

## Deterministic Execution Protocol

Execute these steps at the end of every completed milestone or phase (following [references/project-state-template.md](references/project-state-template.md) and [references/handoff-compression-rules.md](references/handoff-compression-rules.md)):

1. **Record Header & Current Phase**:
   - Update `Last Updated`, `Current Phase / Milestone`, `Active Branch / Scope`, and `Active Domain Pack(s)`.
2. **Compress Completed Milestones**:
   - Keep a terse bullet or table of completed milestones with their verified exit evidence (e.g., `M2 DB Migrations — verified via npm run db:migrate (exit 0)`). Archive verbose historical details rather than letting the list grow unbounded.
3. **List Active Files & Ownership Map**:
   - Record only currently relevant entrypoints, schemas, and artifacts (`docs/SPEC.md`, `docs/SCHEMATICS.md`, core modules) with 1-line roles.
4. **Update Architecture Decision Log (ADRs)**:
   - Record irreversible or high-impact decisions (`ADR-01`, `ADR-02`, ...) as single-line entries stating *Choice + Reason* so future sessions never accidentally reverse a locked decision.
5. **Track Open Risks, Blockers & Next Exact Action**:
   - List unresolved P0/P1 risks or assumptions and specify the **exact single next command or milestone** for the incoming session to execute immediately.
6. **Verify Line Cap Gate**:
   - Count lines in `PROJECT_STATE.md` and confirm total lines **< 120**. If >= 120, apply compression rules from [references/handoff-compression-rules.md](references/handoff-compression-rules.md) until strictly under 120 lines.

## Quantitative & Structural Guardrails

- **Strict 120-Line Ceiling**: `PROJECT_STATE.md` MUST stay strictly **< 120 lines** at all times.
- **Phase-Boundary Cadence**: Update `PROJECT_STATE.md` after every completed phase or before ending a long session.
- **Zero Narrative Bloat**: No multi-paragraph essays, raw stack traces, or full code snippets inside `PROJECT_STATE.md`—link to `docs/SPEC.md`, `docs/SCHEMATICS.md`, or `docs/AUDIT_REPORT.md` instead.
- **Actionable Resume Pointer**: Must end with an explicit `Next Action` section naming the exact milestone, target files (<= 3), and verification command to run next.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Letting `PROJECT_STATE.md` grow beyond 120 lines into an unreadable chat dump.
- **Strictly Forbidden**: Recording unverified claims ("tests passing") when verification was not actually executed.
- **Strictly Forbidden**: Deleting locked Architecture Decisions (`ADR-xx`) that future sessions still depend on.
- **Strictly Forbidden**: Duplicating entire ERD schemas, long code blocks, or raw test logs inside `PROJECT_STATE.md`.
- **Strictly Forbidden**: Starting a multi-phase continuation session without first reading `PROJECT_STATE.md`.

## Progressive References & Worked Example

- Compact state template: [references/project-state-template.md](references/project-state-template.md)
- Compression & pruning rules: [references/handoff-compression-rules.md](references/handoff-compression-rules.md)
- Complete worked example: [examples/session-handoff-example.md](examples/session-handoff-example.md)

### Reference: core-06-state-keeper/handoff-compression-rules.md

# Handoff Compression & Anti-Drift Rules

When a project runs across dozens of milestones, `PROJECT_STATE.md` will breach the **120-line ceiling** unless older details are compressed systematically. Apply these five compression rules whenever line count approaches 105 lines:

## 1. Roll Up Completed Milestones
- **Before (bloated — 12 lines)**: Listing every single test file and sub-task from Phases 1–4.
- **After (compressed — 3 lines)**: Group completed phases into single-line summaries pointing to their permanent artifacts (`M1–M3 Complete: Spec, ERD, migrations & auth core verified — 42 tests green`).

## 2. Keep ADRs Immutable & One-Line
- Never delete an active Architecture Decision (`ADR-xx`)—future sessions need to know *why* Redis wasn't added or *why* `dt = 1/60` is fixed.
- If an ADR is superseded, replace it with `ADR-02 (Superseded by ADR-07)` or fold the updated choice into a single concise line.

## 3. Prune Inactive Files From the Active Files Table
- List only the **5–10 highest-leverage files** needed to navigate the current and upcoming milestone. Stable legacy files belong in `docs/SCHEMATICS.md`, not the state ledger.

## 4. Keep Verification Snapshot Current Only
- Store only the **most recent** verification run results (build, lint, test, stub scan, diagram validation). Never append a chronological log of 20 old test runs.

## 5. Enforce the Exact Next-Action Pointer
- A fresh session should never waste turns asking "what should I do next?". Always specify:
  1. Active skill(s) to load (`core-03-spec-builder` + `domain-*`)
  2. Exact target file list (<= 3 files)
  3. Exact verification command to execute upon completion

### Reference: core-06-state-keeper/project-state-template.md

# Compact `PROJECT_STATE.md` Template (Target: 70–105 Lines, Hard Cap: < 120 Lines)

Copy this exact layout when writing or refreshing `PROJECT_STATE.md` at the repository root.

```markdown
# Project State Ledger

- **Project**: `<Project Name>`
- **Last Updated**: `YYYY-MM-DD`
- **Current Status**: `Phase N — <Short Status>`
- **Active Tier 2 Packs**: `domain-fullstack`, `domain-data-security`
- **Canonical Artifacts**: `docs/SPEC.md` | `docs/SCHEMATICS.md` | `docs/AUDIT_REPORT.md`

## Completed Milestones
- [x] **M1**: Requirements & architecture spec locked (`docs/SPEC.md`)
- [x] **M2**: SRH, HLD, Logical ERD & sequence flows validated (`validate-diagrams.mjs` exit 0)
- [x] **M3**: Core schema & migrations applied (`npm run db:migrate` exit 0)

## In-Progress & Upcoming Queue
- [ ] **M4 (Current)**: Implement billing routes + RBAC guards (<= 3 files/cycle)
- [ ] **M5**: Adversarial pre-handoff audit (`docs/AUDIT_REPORT.md`)

## Key Active Files
| Path | Role |
| --- | --- |
| `db/migrations/001_init.sql` | Normalized core schema + unique idempotency indexes |
| `src/billing/service.mjs` | Atomic credit redemption & invoice aggregation |
| `tests/billing/service.test.mjs` | Concurrency & N+1 regression tests |

## Locked Architecture Decisions (ADRs)
- **ADR-01**: Use PostgreSQL transactional outbox (`FOR UPDATE SKIP LOCKED`) instead of adding Redis/BullMQ (zero dual-write risk, <200 events/min).
- **ADR-02**: Enforce tenant RBAC inside route middleware backed by `workspace_members` lookup—never trust body `workspaceId`.
- **ADR-03**: All mutating billing endpoints require `Idempotency-Key` header with unique DB constraint.

## Last Verified Commands
| Command | Result |
| --- | --- |
| `npm run typecheck && npm run lint` | Exit `0` |
| `npx vitest run` | Exit `0` (24 passed, 0 skipped) |
| `node scripts/check-stubs.mjs` | Exit `0` (0 violations) |

## Open Risks & Assumptions
- **R-01**: Payment webhook secret rotation window not yet tested under concurrent delivery (scheduled in M5).
- **A-01**: Peak invoice burst assumed <= 200 req/min; revisit connection pool if load exceeds 500 req/min.

## Next Exact Action (Fresh Session Entrypoint)
1. Activate `core-03-spec-builder` + `domain-fullstack`.
2. Edit `src/billing/routes.mjs`, `src/billing/schemas.mjs`, and `tests/billing/routes.test.mjs` for M4.
3. Run `npm run typecheck && npx vitest run tests/billing/routes.test.mjs && node scripts/check-stubs.mjs`.
```

---

## Skill: ui-landing-page-conversion (03-web-design-uiux)

# UI Landing Page Conversion

## Pre-Flight Inspection Gate

Before wireframing sections or coding landing-page markup, lock down the commercial and UX facts:

1. **Extract Single Conversion Objective**: Identify the primary funnel action (e.g., self-serve trial signup, interactive sandbox launch, demo booking) and one secondary low-commitment path (e.g., live demo, docs). Reject pages chasing three competing goals simultaneously.
2. **Audit the 5-Second Above-the-Fold Test**: Inspect the current hero at `1440x900` and `390x844`. Confirm a cold visitor can answer three questions without scrolling: *What is this product?*, *Who gets measurable value?*, and *What happens the second I click the main button?*
3. **Inventory Real Proof Assets**: Gather verifiable artifacts — customer logos with usage context, latency/cost benchmarks, interactive UI screenshots or CLI snippets, security compliance badges (SOC 2 Type II, ISO 27001, GDPR), and attributed quotes with name + role + company.
4. **Identify Top 5 Buyer Objections**: List concrete purchase blockers (migration effort, lock-in, pricing predictability, security review, team onboarding time) so dedicated sections dismantle them before the bottom CTA.

## Deterministic Execution Protocol

Assemble the landing page in a deliberate persuasion cadence where every vertical band earns the scroll to the next:

1. **Band 1 — Above-the-Fold Hero (`<= 680px` desktop height target)**:
   - Top navigation keeps `<= 5` top-level links plus `1` sign-in link and `1` high-contrast CTA button; omit distracting search inputs or sprawling mega-menus.
   - Headline (`<= 10 words`): concrete outcome + audience, never abstract slogans.
   - Subheadline (`18–28 words`): mechanism explaining *how* the product delivers the promise.
   - Action cluster: `1` dominant solid primary CTA with specific verb + friction reducer (`Start Free — No Card Required`) paired with at most `1` ghost secondary CTA (`View Live Sandbox`), plus a micro trust line (`SOC 2 Type II · 2-minute setup`).
   - Immediate visual proof: crisp annotated product UI screenshot, live interactive widget, or syntax-highlighted workflow preview sitting partially or fully inside the initial fold — never generic abstract 3D blobs.
2. **Band 2 — Anchored Social Proof & Metric Strip**:
   - Place monochrome customer logos (`5–7` recognizable marks) paired with `3` verifiable quantitative outcomes (e.g., `42% faster p95 deploys`, `99.99% uptime SLA`, `14,000+ active teams`).
3. **Band 3 — Problem -> Mechanism -> Outcome Sections**:
   - Structure `3` focused alternating workflow bands pairing real product UI callouts with exact operational payoffs (avoid 12-tile icon grids full of thin 6-word blurbs).
4. **Band 4 — Pricing & Comparison Clarity**:
   - Present `3` tiers (Starter / Growth [visually highlighted anchor] / Enterprise) with an accessible Monthly/Annual billing toggle displaying exact `%` savings, transparent unit limits, and a compact competitor/capability matrix (`<= 8` high-signal rows).
5. **Band 5 — Objection-Handling FAQ & Final Risk-Reversed CTA**:
   - Render `5–7` accordion FAQ disclosures addressing migration, billing caps, security, and cancellation using native `<details>/<summary>`.
   - Close with a focused conversion card repeating the core outcome, primary CTA, and zero-risk guarantee.

## Quantitative & Structural Guardrails

| Conversion UX Metric | Mandatory Bound | Verification Signal |
| --- | --- | --- |
| Above-the-Fold Comprehension | Headline (`<= 10` words) + Subhead (`<= 28` words) + Primary CTA + Product Visual visible at `1440x900` | Viewport fold screenshot audit at `1440x900` and `390x844` |
| Header Navigation Links | `<= 5` primary nav links + `1` primary CTA button | DOM count on `header nav a` |
| CTA Visual Dominance | Exactly `1` filled high-contrast primary CTA per viewport band; secondary CTA uses ghost/text style | Visual hierarchy audit confirms zero duplicate solid CTAs competing side-by-side |
| Signup Entry Friction | Inline hero capture asks `<= 1` field (work email) OR single-click OAuth/SSO; zero 8-field forms above the fold | Form field count check inside hero section |
| Hero LCP Media Budget | Hero visual uses `fetchpriority="high"`, explicit `width`/`height`, zero `loading="lazy"`, total image weight `<= 180 KB` | Lighthouse LCP `<= 2.5s` and CLS `<= 0.05` |
| Pricing Tier Count | `3` standard tiers (`<= 4` max), `<= 6` bullet differentiators per tier before expandable matrix | DOM count on `.pricing-card li` |

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Vague Buzzword Hero Headlines**: Opening with *"Reimagine the Future of Modern Workflows"* forces visitors to guess what the product actually does and inflates bounce rate within 5 seconds.
- **Decorative Abstract Blobs Replacing Product Proof**: Filling the hero right column with generic floating gradients or stock handshakes hides the real interface and kills technical buyer trust.
- **Competing Multi-CTA Clusters**: Placing three solid brightly colored buttons (`Start Free`, `Book Demo`, `Watch Video`) side by side induces Hick's Law choice paralysis.
- **Unattributed Fake Testimonials**: Listing quotes from *"John D., CEO"* or fabricated metric claims destroys credibility with informed buyers; every proof block must support real attribution or verifiable benchmark footnotes.
- **Carousel Sliders for Core Value Props**: Auto-rotating hero carousels suffer `< 2%` slide-2 engagement and hide critical positioning text behind timers; stack static high-signal bands vertically.
- **Premature Pop-Up Modals on Initial Paint**: Firing a newsletter discount modal or chat overlay within `5 seconds` of page load obscures the value proposition and triggers immediate tab closure.

## Progressive References & Worked Example

- Read [references/conversion-architecture-wireframe-rubric.md](references/conversion-architecture-wireframe-rubric.md) for the section-by-section conversion wireframe blueprint, CTA microcopy matrix, above-the-fold scoring rubric, and objection-mapping table.
- Read [examples/devtool-saas-landing-page-blueprint.md](examples/devtool-saas-landing-page-blueprint.md) for a complete SaaS developer-tool landing page implementation (hero + interactive proof panel, pricing anchor with annual toggle, comparison grid, `<details>` FAQ, and conversion telemetry checks).

### Reference: ui-landing-page-conversion/conversion-architecture-wireframe-rubric.md

# SaaS Landing Page Conversion Architecture & Wireframe Rubric

## 1. Six-Band Conversion Page Blueprint

| Band Order | Section Role | Max Vertical Height (Desktop) | Core Persuasion Job | Required Proof / UX Element |
| --- | --- | --- | --- | --- |
| **1. Hero** | Positioning + Action | `<= 680px` | Answer What / For Whom / Next Step in `< 5s` | Specific outcome H1, mechanism subhead, 1 primary CTA, friction microcopy, annotated UI/code visual |
| **2. Proof Bar** | Immediate Credibility | `<= 180px` | De-risk attention investment | 5–7 monochrome logos + 3 quantified customer outcomes |
| **3. Feature Proofs (x3)** | Mechanism Walkthrough | `~480px` each | Show *how* the product solves painful workflows | Real product frame with 2–3 numbered callouts + measurable delta |
| **4. Comparison Matrix** | Category Anchoring | `<= 520px` | Contrast status quo / DIY / legacy alternative vs product | `<= 8` decisive evaluation rows (setup time, latency, cost predictability, compliance) |
| **5. Pricing Tiers** | Commercial Clarity | `<= 640px` | Self-qualify buyer without sales friction | 3 tiers, visually anchored middle recommended plan, annual savings toggle, explicit overage policy |
| **6. FAQ + Closing CTA** | Objection Reversal | `<= 620px` | Clear final doubts and capture decision | 5–7 native `<details>` objection answers + focused closing CTA card |

---

## 2. CTA Hierarchy & Friction-Reduction Microcopy Matrix

| Funnel Stage | Weak Generic CTA (Avoid) | High-Clarity Action CTA | Companion Friction Reducer |
| --- | --- | --- | --- |
| Self-Serve Dev/SaaS Trial | `Get Started` / `Submit` | `Deploy Free Cluster` / `Start 14-Day Trial` | `No credit card · Cancel in 1 click` |
| Interactive Sandbox | `Learn More` | `Try Live Query Playground` | `No signup required · Sample dataset loaded` |
| High-ACV Enterprise | `Contact Us` | `Book 20-Min Architecture Review` | `Talk directly with a solutions engineer` |
| Waitlist / Early Access | `Join` | `Request Beta Workspace` | `Rolling weekly invites · Export anytime` |

---

## 3. Five-Second Above-the-Fold Scoring Rubric (Pass >= 9 / 10)

Audit screenshots at both `1440x900` (desktop) and `390x844` (mobile) before shipping:

| Criterion | Points | Objective Pass Condition |
| --- | --- | --- |
| Value Prop Clarity | `2` | Cold reader identifies exact product category and primary measurable outcome from H1 + subhead alone |
| Visual Product Proof | `2` | Real product UI, live interactive preview, or verifiable CLI/API output visible above the fold (zero stock photos) |
| Single Dominant CTA | `2` | One high-contrast solid primary CTA stands visually above all navigation links and secondary ghost actions |
| Immediate Risk Reversal | `2` | Friction reducer (`No card required`, `SOC 2`, `Free tier`) sits within `16px` of primary CTA |
| Zero Layout Shift & Fast LCP | `2` | Hero asset carries `width`, `height`, `fetchpriority="high"`, and renders `<= 2.5s` without font jump |

---

## 4. Objection-to-Section Mapping Table

Never bury buyer objections inside legal footers — allocate explicit UX real estate to resolve them:

| Common Buyer Objection | Target Landing Band | Concrete UX Resolution |
| --- | --- | --- |
| *"How long will migration take?"* | Band 3 (Workflow Proof) + FAQ | Embed 3-step copyable CLI/SDK snippet showing `< 5 min` drop-in setup |
| *"Will usage spikes give us a surprise bill?"* | Band 5 (Pricing) | Publish hard spend-cap toggle callout and exact unit price per 1M events / seat |
| *"Will InfoSec block this tool?"* | Band 1 Trust Line + Band 6 FAQ | Link directly to Trust Center with SOC 2 Type II, GDPR DPA, SSO/SAML, and regional data residency |
| *"Can we leave without lock-in?"* | Band 4 Comparison + FAQ | State open-format export (Parquet/JSON/SQL) and zero egress fees explicitly |
| *"Does it really work at our scale?"* | Band 2 Metrics + Band 3 Proof | Cite reproducible p99 latency / throughput benchmark methodology with dataset size |

---

## 5. Pre-Launch Conversion Instrumentation Checklist

- [ ] **Scroll-Depth & CTA Attribution**: Tag every CTA with `data-cta-location="hero|nav|pricing-growth|footer"` so analytics isolates which band converts best.
- [ ] **Pricing Toggle Event**: Track monthly-vs-annual switch rate and tier selection clicks cleanly without layout jump (`font-variant-numeric: tabular-nums` on price figures).
- [ ] **Zero Dead Nav Links**: Confirm header links scroll smoothly or open real documentation/pricing anchors without forcing visitors away from the funnel mid-evaluation.
- [ ] **Mobile Sticky CTA Parity**: On `< 768px` viewports, verify the primary CTA stays reachable within 1 thumb tap after passing the hero fold.

---

## Skill: fe-nextjs-app-router (04-frontend-web)

# Next.js App Router Engineering

Maximize Server Component execution, isolate `'use client'` exclusively to interactive leaves, enforce authentication and Zod schema validation inside every Server Action and Route Handler, and eliminate data waterfalls with parallel reads and `<Suspense>` streaming.

## Pre-Flight Inspection Gate

Verify the Next.js project configuration before authoring routes, layouts, or actions:

1. **Check Next.js Version & Caching Defaults**: Read `package.json` (`next` 14 vs 15 vs 16) and `next.config.*` (`images.remotePatterns`, `experimental.ppr` / `cacheComponents`, `serverActions.bodySizeLimit`). Note that Next.js 15+ defaults `fetch()` and `GET` Route Handlers to uncached (`no-store`) unless opted in explicitly.
2. **Audit `server-only` & Auth DAL**: Verify `server-only` is installed and locate the central session helper (e.g., `src/lib/dal.ts`) so every server read/mutation enforces session + tenant authorization rather than relying solely on `middleware.ts`.
3. **Inspect Route Segment Hierarchy**: Map `layout.tsx`, `page.tsx`, `loading.tsx`, `error.tsx`, and `route.ts` to identify dynamic cookies/headers calls that opt segments into dynamic rendering.
4. **Verify Build & Typecheck Commands**: Confirm `next typegen` / `tsc --noEmit` and `next build` run cleanly.

## Deterministic Execution Protocol

Apply this sequence across every App Router feature (see [references/app-router-rsc-security-matrix.md](references/app-router-rsc-security-matrix.md)):

1. **Default to Server Components & Push `'use client'` to Leaves**:
   - Keep `layout.tsx`, `page.tsx`, and data-loading wrappers as React Server Components (RSCs).
   - Mark only interactive controls (forms, dropdowns, modals, charts) with `'use client'`.
   - Pass RSC output into Client layout shells via `children` or named props rather than importing server-heavy modules into client files.
2. **Isolate Server Secrets Through a Typed DAL**:
   - Place `import 'server-only';` at line 1 of every database, secret, or internal service module.
   - Return explicit Data Transfer Objects (DTOs) containing only fields the client needs—never serialize raw ORM user records, password hashes, or internal flags across the RSC wire boundary.
3. **Stream Independently & Eliminate Sequential Waterfalls**:
   - Initiate independent server queries concurrently with `Promise.all([...])`, or split slow panels into separate async Server Components wrapped in granular `<Suspense fallback={<Skeleton />}>` boundaries.
   - Pair every route segment with `error.tsx` (`'use client'`) and `not-found.tsx` for deterministic recovery.
4. **Harden Every Server Action as a Public POST Endpoint**:
   - Inside every `'use server'` function: (a) call `verifySession()` and check resource ownership/RBAC, (b) validate raw `FormData` or arguments with Zod `safeParse`, (c) perform the atomic write, (d) call `revalidateTag` / `revalidatePath`, and (e) return structured `{ ok: true, data } | { ok: false, fieldErrors }` objects instead of throwing raw exceptions for validation errors.
5. **Declare Explicit Cache & Revalidation Semantics**:
   - Tag cacheable server reads with `next: { revalidate: <seconds>, tags: ['entity:<id>'] }` or explicit `cache: 'no-store'` for user-private mutable reads.
   - Never rely on implicit framework defaults across Next.js major versions.
6. **Configure `next/image` & Hardened `route.ts` Handlers**:
   - Always supply explicit `width`/`height` (or `fill` with `sizes` on a positioned container) and set `priority` strictly on the single above-the-fold LCP image.
   - In `route.ts`, validate request payloads with Zod, enforce `Origin`/auth checks on mutating verbs (`POST`, `PUT`, `PATCH`, `DELETE`), and return explicit HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `422`).

## Quantitative & Structural Guardrails

- **100% Action Auth + Schema Gate**: Every `'use server'` export and mutating `route.ts` handler must invoke both an authentication/ownership check and a Zod `safeParse` before touching the database.
- **Zero Secret Leak Surface**: Every DB client and private key loader must declare `import 'server-only'` and never appear in client bundle chunks (`next build` route size audit).
- **Single-Image LCP Priority Cap**: At most **1** `<Image priority>` element per route above the fold; all remote hostnames strictly allowlisted in `next.config.*` `images.remotePatterns`.
- **Zero Unnecessary Sequential Awaits**: Independent server queries within a page or RSC must execute via `Promise.all` or parallel `<Suspense>` boundaries (`0` serialized independent `await` chains).
- **Structured Mutation Results**: Expected validation or authorization failures in Server Actions return typed state objects; reserve `redirect()` (invoked **outside** `try/catch`) for successful transitions.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Relying solely on `middleware.ts` for authorization without re-verifying session and tenant ownership inside Server Components, Server Actions, and Route Handlers.
- **Strictly Forbidden**: Adding `'use client'` at the top of `app/layout.tsx` or root `page.tsx`, converting the entire route tree into a client bundle.
- **Strictly Forbidden**: Trusting hidden `<input type="hidden" name="userId" />` or client-supplied role/price fields inside Server Actions instead of deriving identity from the verified server session.
- **Strictly Forbidden**: Calling `redirect()` or `notFound()` inside a `try { ... } catch` block that swallows Next.js internal control-flow digest errors.
- **Strictly Forbidden**: Calling your own Next.js `app/api/**` HTTP route via `fetch('http://localhost:3000/api/...')` from a Server Component when the shared DAL function can be invoked directly on the server.

## Progressive References & Worked Example

- RSC boundary matrix, Next.js 15/16 cache semantics & Server Action security checklist: [references/app-router-rsc-security-matrix.md](references/app-router-rsc-security-matrix.md)
- Complete worked example (streaming RSC page + Zod-hardened Server Action + DAL): [examples/streaming-invoice-mutation-route.md](examples/streaming-invoice-mutation-route.md)

### Reference: fe-nextjs-app-router/app-router-rsc-security-matrix.md

# Next.js App Router RSC, Caching & Security Matrix

Reference guide for Next.js 14/15/16 App Router boundary design, cache policy selection, streaming layout structure, and Server Action hardening.

## 1. Server Component vs `'use client'` Boundary Decision Table

| Capability Needed | Placement | Why |
| --- | --- | --- |
| Database queries, secrets, SDKs (`pg`, `stripe`, Prisma) | Server Component + `import 'server-only'` | Zero bytes shipped to browser; secrets stay on server |
| Heavy Markdown/syntax highlighting, date/currency formatters | Server Component | Avoids shipping multi-hundred-KB parser bundles to client |
| Event listeners (`onClick`, `onChange`), `useState`, `useActionState`, `useEffect` | `'use client'` leaf component | Requires browser hydration and DOM lifecycle |
| Browser-only APIs (`ResizeObserver`, `localStorage`, Canvas) | `'use client'` leaf guarded inside `useEffect` | Prevents SSR `ReferenceError` and hydration mismatches |
| Layout wrapper with toggleable sidebar wrapping RSC pages | `'use client'` wrapper accepting `{children: ReactNode}` | Keeps `children` rendered as pure RSCs without clientizing them |

## 2. Explicit Fetch & Segment Caching Matrix (Next.js 15/16 Safe)

Always write explicit caching flags instead of relying on implicit defaults that changed between Next.js 14 and 15+:

| Data Volatility Profile | Recommended Policy | Invalidation Mechanism |
| --- | --- | --- |
| User-private transactional data (billing, balances, sessions) | `fetch(url, { cache: 'no-store' })` or direct uncached DAL query | Always fresh per request; never cached in shared Data Cache |
| Shared catalog / docs updated by CMS or admin actions | `fetch(url, { next: { tags: ['catalog', 'item:42'], revalidate: 3600 } })` | Call `revalidateTag('item:42')` inside the mutating Server Action or webhook handler |
| Semi-static reference data (currencies, countries) | `fetch(url, { next: { revalidate: 86400 } })` | Time-based ISR revalidation every 24 hours |
| Request-level deduplication of DB reads (non-`fetch`) | Wrap DAL getter in React `cache(async (id) => ...)` | Deduplicates duplicate reads across `generateMetadata`, `layout.tsx`, and `page.tsx` within a single HTTP request |

## 3. Server Action Security Checklist (Mandatory 6-Point Audit)

Every `'use server'` function compiles into a reachable HTTP `POST` endpoint with an action ID:

1. **Authenticate First**: Call `const session = await requireSession()` inside the action body. Never assume `middleware.ts` blocked unauthenticated callers (defense-in-depth against header/routing bypasses).
2. **Authorize Ownership**: Scope every `UPDATE` / `DELETE` SQL clause with `WHERE id = $1 AND organization_id = $2` using `session.organizationId`.
3. **Validate Untrusted Input**: Parse raw arguments or `Object.fromEntries(formData)` through `zod.safeParse()`. Reject unexpected types, negative cents, or oversize strings with structured `fieldErrors`.
4. **Prevent Serialization Leakage**: Never pass secrets, API clients, or sensitive tokens as `.bind()` arguments or closures captured by a Server Action (bound closure state is serialized and encrypted, yet minimizing surface prevents accidental exposure).
5. **Respect Control-Flow Errors**: Call `redirect()` **after** `try/catch` finishes—never catch and swallow Next.js's `NEXT_REDIRECT` error digest.
6. **Invalidate Targeted Tags**: Invoke `revalidateTag(...)` or `revalidatePath(...)` strictly for affected scopes so stale RSC payloads update immediately.

## 4. Streaming & Waterfall Elimination Rules

- **Static Shell + Dynamic Islands**: Keep static header/navigation outside dynamic `cookies()`/`headers()` calls when possible, and wrap dynamic user-specific subcomponents in `<Suspense fallback={<PanelSkeleton />}>`.
- **No Parent-Blocks-Child Waterfalls**: If `page.tsx` renders `<InvoiceHeader />` (50ms) and `<InvoiceActivityLog />` (450ms), render both inside independent `<Suspense>` boundaries rather than awaiting both in `page.tsx` before returning JSX.
- **Next.js 15+ Async Request APIs**: Always `await params`, `await searchParams`, `await cookies()`, and `await headers()`—synchronous property access is deprecated/removed in Next.js 15+.

## 5. `next/image` & Route Handler Checklist

- **Remote Images**: Restrict `next.config.ts` `images.remotePatterns` to exact `protocol`, `hostname`, and `pathname` prefixes—never wildcard `hostname: '**'`.
- **Responsive `sizes` Prop**: When using `fill` or responsive layouts, provide accurate `sizes="(max-width: 768px) 100vw, 50vw"` so Next.js generates properly scaled `srcset` candidates instead of serving 3840px assets to phones.
- **Route Handlers (`route.ts`)**:
  - Use Route Handlers for third-party webhooks (Stripe/GitHub HMAC verification), binary downloads, and external API consumers; prefer Server Actions for in-app form mutations.
  - Set `Cache-Control: private, no-store` on authenticated JSON responses to prevent CDN cross-user caching.
  - Enforce explicit `Content-Type` validation and return `415` / `400` / `401` / `403` / `422` with consistent `{ error: { code, message } }` JSON envelopes.

## 6. Route Segment Options & Error Boundary Contract

| Route File / Export | Purpose | Exact Constraint |
| --- | --- | --- |
| `export const dynamic = 'force-dynamic'` | Opts segment out of Full Route Cache | Use only on user-private or real-time pages when `cookies()`/`headers()` is not already invoked |
| `export const revalidate = 300` | Segment-level ISR revalidation window (seconds) | Combine with `revalidateTag()` for immediate publish propagation |
| `export const maxDuration = 30` | Caps serverless execution wall-clock timeout | Keep standard SSR/action routes `<= 15s`; offload long jobs to queues |
| `error.tsx` (`'use client'`) | Segment crash fallback with `reset()` retry | Cannot catch errors thrown inside sibling `layout.tsx`—use `global-error.tsx` for root layout |
| `not-found.tsx` | Renders HTTP `404` UI triggered by `notFound()` | Always call `notFound()` rather than returning HTTP `200` empty placeholder markup |

## 7. Pre-Merge App Router Audit Commands

- Run `npx next typegen && npx tsc --noEmit` to validate typed routes, async `params`/`searchParams`, and Server Action return shapes.
- Inspect `next build` output table: confirm **First Load JS** for content/dashboard pages stays lean (`<= 140 kB` gzipped baseline) and verify zero database drivers or secret helpers appear in client chunk manifests.
- Verify `curl -i -X POST` against any mutating `route.ts` without a valid session cookie returns HTTP `401` with `Cache-Control: private, no-store`.

---

## Skill: be-auth-rbac-abac (05-backend-apis)

# Domain Pack — Full-Stack Web & SaaS Engineering

Inject production full-stack engineering invariants alongside Tier 1 skills when designing, building, or auditing web frontends, HTTP/GraphQL backends, relational schemas, and SaaS workflows.

## Pre-Flight Inspection Gate

Before authoring routes, database queries, or frontend views:

1. **Inspect Stack Manifests**: Check `package.json`, `pyproject.toml`, `prisma/schema.prisma`, `drizzle.config.*`, or OpenAPI specs to verify exact framework, ORM, and validator versions (e.g., Zod v3/v4, Pydantic v2, Next.js App vs. Pages router).
2. **Audit Existing Auth & Tenant Context**: Locate session/JWT verification middleware and verify how `userId`, `tenantId`, and `role` are resolved server-side.
3. **Inspect Startup Config Loader**: Locate environment variable validation (e.g., `src/config/env.ts`) and verify missing required secrets fail fast at boot.

## Deterministic Execution Protocol

Apply these steps during every full-stack milestone (consult [references/api-auth-rbac-playbook.md](references/api-auth-rbac-playbook.md) and [references/database-and-frontend-checklist.md](references/database-and-frontend-checklist.md)):

1. **Lock Schema-First Contracts Before Coding Handlers**:
   - Define request params, query parameters, request body, and response envelopes via OpenAPI, Zod, or Pydantic schemas before implementing route handlers or UI fetchers.
   - Enforce explicit bounds on strings, arrays, pagination (`limit <= 100`), and numeric quantities.
2. **Enforce Auth, Tenant Isolation & RBAC on Every Route**:
   - Require server-verified authentication (`401`) and explicit role/ownership authorization (`403`) on every mutating and tenant-scoped route.
   - Derive `actorId` and membership role from server session/DB—never trust `role` or `ownerId` from client payloads.
3. **Protect Data Integrity & Query Efficiency**:
   - Wrap multi-table mutations in ACID transactions; use conditional `UPDATE ... WHERE` or row locking for balances/quotas/inventory.
   - Require `Idempotency-Key` support on billing, checkout, and external side-effect mutations.
   - Batch child fetches (`JOIN`, `WHERE id = ANY($1)`, DataLoader) to guarantee O(1) query counts—zero N+1 loops.
   - Author reversible, transactional DB migrations (expand-and-contract for zero-downtime column changes).
4. **Validate Startup Configuration**:
   - Parse and validate all required env vars (`DATABASE_URL`, `AUTH_SECRET`, API keys) synchronously on startup with clear error messages; never silently fall back to hardcoded defaults in production.
5. **Ship Complete Accessible Frontend States**:
   - Every async UI view MUST implement all four states explicitly: **Loading** (skeleton/spinner with `aria-busy`), **Empty** (clear CTA), **Error** (actionable retry without raw stack traces), and **Populated** (keyboard-accessible, semantic HTML, responsive layout).
6. **Verify End-to-End**:
   - Execute integration tests covering happy path, `400` validation rejection, `401` unauthenticated, `403` cross-tenant/wrong-role, duplicate idempotency replay, and query-count assertions.

## Quantitative & Structural Guardrails

- **100% Contract Coverage**: Zero unvalidated `req.body` / `req.query` accesses; every endpoint parses through a typed schema.
- **100% Mutating Route RBAC**: Every `POST`, `PUT`, `PATCH`, and `DELETE` handler executes explicit auth + role/tenant checks with automated `401`/`403` tests.
- **O(1) Query Budget**: Collection endpoints must issue **<= 3 SQL queries** regardless of page size `N` (zero N+1 loops).
- **4-State UI Completeness**: Every data-driven component explicitly handles loading, empty, error, and success states with semantic landmarks and keyboard focus support.
- **Fail-Fast Boot**: Missing or malformed environment variables exit process cleanly within `< 1 s` at boot.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Trusting `userId`, `tenantId`, `role`, or `priceCents` from unverified client JSON bodies.
- **Strictly Forbidden**: Issuing database queries inside a `for`/`map` loop over parent rows (N+1 query storm).
- **Strictly Forbidden**: Building raw SQL via string interpolation or unescaped template literals.
- **Strictly Forbidden**: Shipping frontend data screens that render blank screens or unhandled crashes during loading, empty, or HTTP 500 states.
- **Strictly Forbidden**: Applying destructive irreversible migrations (`DROP COLUMN` without phased rollout) or hardcoding fallback auth secrets (`process.env.JWT_SECRET || 'dev-secret'`).

## Progressive References & Worked Example

- API contracts, auth/RBAC & idempotency playbook: [references/api-auth-rbac-playbook.md](references/api-auth-rbac-playbook.md)
- Database migrations, N+1 & accessible UI checklist: [references/database-and-frontend-checklist.md](references/database-and-frontend-checklist.md)
- Complete worked example: [examples/tenant-billing-endpoint-example.md](examples/tenant-billing-endpoint-example.md)

### Reference: be-auth-rbac-abac/api-auth-rbac-playbook.md

# API Contracts, Auth/RBAC & Idempotency Playbook

## 1. Schema-First API Boundaries

Define strict input and output schemas at the edge before touching business logic:
- **Reject Unknown Keys** (`.strict()` in Zod / `extra="forbid"` in Pydantic) on sensitive mutation payloads so mass-assignment attacks (`{ "role": "ADMIN" }`) fail immediately with HTTP `400`/`422`.
- **Consistent Error Envelope**: Return deterministic machine-readable errors without leaking stack traces or SQL errors:
  ```json
  {
    "error": {
      "code": "FORBIDDEN_ROLE",
      "message": "Workspace OWNER or ADMIN role is required.",
      "requestId": "req_01J9X..."
    }
  }
  ```
- **Bounded Pagination**: Clamp `limit` (`1..100`), prefer cursor pagination for rapidly changing tables, and enforce deterministic tie-breaking (`ORDER BY created_at DESC, id DESC`).

## 2. Authentication vs. Authorization (RBAC & Tenant Isolation)

Never conflate authentication (`401`) with authorization (`403`):
1. **Authentication (`401 Unauthorized`)**: Verify cryptographic signature, issuer, audience, and expiration of the session cookie or bearer JWT. Reject `alg: none` and expired tokens immediately.
2. **Tenant Membership (`403 Forbidden`)**: Query `workspace_members` (or verified tenant claim scoped to the resource) using the authenticated `req.user.id` and the target `:workspaceId`. Never accept `tenantId` from the request body without verifying membership.
3. **Role Enforcement (`403 Forbidden`)**: Maintain an explicit permission table (`ROLE_PERMISSIONS`) rather than scattered `if (role !== 'member')` negations—default-deny every unlisted role.
4. **Object-Level Ownership (Anti-IDOR)**: Every `SELECT`, `UPDATE`, and `DELETE` on tenant resources MUST include `WHERE id = $1 AND workspace_id = $2` so knowing another tenant's UUID never leaks or mutates their data.

## 3. Idempotent Mutations & Concurrency Safety

For billing, checkout, webhook registration, and credit deductions:
- Require an `Idempotency-Key` header (UUID or opaque client key <= 128 chars).
- Persist `(workspace_id, idempotency_key, request_hash, status_code, response_body)` behind a **UNIQUE** constraint.
- If the same key arrives with an **identical payload hash**, return the stored response without repeating the side effect.
- If the same key arrives with a **different payload hash**, return HTTP `409 Conflict` (`IDEMPOTENCY_KEY_REUSED_WITH_DIFFERENT_PAYLOAD`).
- For numeric balances or limited inventory, enforce invariants in SQL (`UPDATE accounts SET credits = credits - $1 WHERE id = $2 AND credits >= $1 RETURNING credits`) plus a database `CHECK (credits >= 0)` constraint.

## 4. Startup Environment Validation

Validate all configuration once at process startup before opening HTTP sockets:
- Check required URLs, secrets (minimum entropy/length >= 32 chars), numeric ports/pool sizes, and allowed CORS origins (never wildcard `*` when credentials/cookies are enabled).
- Terminate immediately with exit code `1` and print only the **missing variable names**—never print secret values.

### Reference: be-auth-rbac-abac/database-and-frontend-checklist.md

# Database Migrations, Query Performance & Accessible UI Checklist

## 1. Zero-Downtime Transactional Migrations

- **Additive First (Expand-and-Contract)**:
  1. Add new columns as nullable or with lightweight default values.
  2. Backfill data in bounded batches (e.g., 1,000–5,000 rows per transaction) so table locks do not stall live requests.
  3. Deploy application code reading/writing the new column.
  4. Apply `NOT NULL` (`NOT VALID` -> `VALIDATE CONSTRAINT` in PostgreSQL) and drop legacy columns only in a later release.
- **Reversible Scripts**: Every migration pairs an `.up.sql` and `.down.sql` tested via `migrate -> rollback -> migrate` in CI.
- **Concurrent Index Builds**: On large live PostgreSQL tables, use `CREATE INDEX CONCURRENTLY` outside a transaction block to avoid blocking writes.

## 2. N+1 Query Detection & Prevention

Common N+1 traps in ORMs (Prisma, Drizzle, SQLAlchemy, TypeORM, Django):
- Accessing lazy-loaded relations (`invoice.items`, `user.roles`) inside a `for` loop or template serializer.
- Calling `await repo.findById(id)` inside `Promise.all(rows.map(...))` — firing `N` parallel DB connections simultaneously exhausts the connection pool even faster than sequential loops!

**Fix Patterns**:
- SQL: Fetch parents first, collect IDs, fetch children in a single batched query (`WHERE parent_id = ANY($1)`), and group in an in-memory `Map`.
- ORM: Explicitly declare eager loading (`include`, `joinedload` / `selectinload`, `with: { items: true }`).
- Test Gate: Attach a query counter spy in integration tests and assert `queries.length <= 3` when rendering 50 parent records.

## 3. Frontend Performance, State & Accessibility Checklist

Every production web component or page must pass these checks:
- **Four Explicit Async States**:
  - *Loading*: Skeleton placeholders preserving layout height (preventing Cumulative Layout Shift / CLS) with `aria-busy="true"`.
  - *Empty*: Friendly explanation + primary next action button.
  - *Error*: Human-readable message + Retry action; never expose raw JSON/stack traces.
  - *Success*: Complete responsive view tested across mobile (`375px`), tablet (`768px`), and desktop (`1280px`).
- **Accessibility (WCAG 2.1 AA Baseline)**:
  - Semantic landmarks (`<main>`, `<nav>`, `<header>`), real `<button>`/`<a>` elements (no `<div onClick>`), visible focus rings, `<label htmlFor>` on every form field, and `aria-live="polite"` for async toast/error banners.
- **Mutation UX Safety**:
  - Disable submit buttons while an async mutation is in flight (`isSubmitting`) to prevent accidental double-clicks.
  - Cancel stale search/filter fetches with `AbortController` so out-of-order responses never overwrite newer state.
- **Bundle & Asset Discipline**:
  - Lazy-load heavy charts/editors, specify explicit `width`/`height` on images, and avoid shipping server-only secrets or full icon packs to the browser bundle.

---

## Skill: be-payments-billing-ledger (05-backend-apis)

# Backend Payments, Billing & Double-Entry Ledger

Financial backends fail silently when floating-point rounding drifts, retried charges double-debit cards, or mutable `balance` columns erase audit trails. Every monetary state transition must be immutable, balanced to zero, idempotent across retries, and reconcilable against payment processor settlement reports.

## Pre-Flight Inspection Gate

Inspect the billing surface before writing schema migrations or PSP calls:

1. **Currency & Precision Audit**: Inspect ORM schemas (`prisma/schema.prisma`, SQL migrations, SQLAlchemy models) for `FLOAT`, `DOUBLE PRECISION`, `REAL`, or JS `number` dollar columns; record every supported ISO-4217 currency and its minor-unit exponent (`0` for JPY/KRW, `2` for USD/EUR, `3` for KWD/BHD).
2. **Payment Processor Contract Check**: Identify the PSP SDK version (Stripe, Adyen, Razorpay, Braintree), webhook endpoint route, raw-body middleware ordering, and clock-skew tolerance (`<= 300s`).
3. **Entitlement Source of Truth**: Verify whether access checks read a local persisted subscription state table synced via webhooks rather than making live synchronous PSP API calls on hot request paths.
4. **Concurrency & Isolation Level**: Confirm database isolation level (`READ COMMITTED` with `SELECT ... FOR UPDATE` row ordering vs `SERIALIZABLE` with retry loop) for wallet debits and credit consumption.

## Deterministic Execution Protocol

Execute billing changes strictly in this sequence (consult [references/double-entry-billing-playbook.md](references/double-entry-billing-playbook.md)):

1. **Represent Money Exclusively as Integer Minor Units + ISO-4217 Currency**:
   - Store amounts as `BIGINT` (`int64`) minor units paired with a `CHAR(3)` uppercase ISO-4217 currency code; use `BigInt` in TypeScript or `int` in Python—never IEEE-754 floating-point math.
   - Perform proration, tax, and split allocations using largest-remainder (Hamilton) integer division so component shares sum identically to the invoice total down to the final minor unit.
2. **Enforce an Append-Only Double-Entry Ledger**:
   - Model `ledger_accounts` (`ASSET`, `LIABILITY`, `REVENUE`, `EXPENSE`), `ledger_transactions` (with unique `idempotency_key`), and `ledger_entries` (signed or `DEBIT`/`CREDIT` lines).
   - Enforce the zero-sum invariant inside the transaction (`SUM(debits) == SUM(credits)` per currency per transaction) via a `DEFERRABLE INITIALLY DEFERRED` constraint trigger or atomic batch insert.
   - Never execute `UPDATE` or `DELETE` on posted ledger entries; correct refunds, disputes, or errors exclusively via compensating reversing entries linked by `reverses_transaction_id`.
3. **Lock Idempotent Outbound Charges**:
   - Generate a deterministic `idempotency_key` scoped to `(tenant_id, intent_type, business_object_id, revision)` persisted in a local `payment_intents` record *before* invoking the PSP charge endpoint.
   - Pass that exact key in the PSP `Idempotency-Key` header and persist the returned external provider ID immediately upon response.
4. **Drive Subscriptions Through a Monotonic Webhook State Machine**:
   - Verify PSP webhook signatures over the untouched raw byte stream; deduplicate by `(provider, event_id)` inside a unique constraint table before mutating state.
   - Guard subscription transitions (`trialing -> active -> past_due -> canceled`, `incomplete -> active | incomplete_expired`) using a strict transition table and monotonic event timestamps (`event.created >= sub.last_event_at`) to ignore out-of-order deliveries.
5. **Reconcile Against Settlement Reports**:
   - Run an automated daily reconciliation job comparing internal posted `CLEARING` / `REVENUE` ledger totals against PSP balance transactions (`gross`, `fee`, `net`, `refunds`, `disputes`) per currency, paging on any discrepancy `!= 0` minor units.

## Quantitative & Structural Guardrails

- **Zero Float Tolerance**: `0` occurrences of `FLOAT`/`DOUBLE`/`Number(dollars) * 100` in billing calculations; `100%` of persisted monetary fields use `BIGINT` minor units plus `CHAR(3)` currency.
- **Zero-Sum Ledger Invariant**: `SUM(amount_minor WHERE direction = 'DEBIT') - SUM(amount_minor WHERE direction = 'CREDIT') == 0` enforced per `(transaction_id, currency)` at commit time.
- **Idempotency Replay Window**: Re-submitting an identical checkout/charge request within `>= 24 hours` produces `0` duplicate PSP charges and returns the original intent outcome (`200`/`201`).
- **Webhook Ack SLA**: Signature verification, event deduplication insert, and local state transition or queue handoff complete within `< 2000ms` (returning HTTP `200` only after durable commit).
- **Reconciliation Variance Ceiling**: Daily internal ledger vs PSP settlement balance delta must equal `0` minor units; any non-zero drift emits a `CRITICAL` alert within `15 minutes` of report ingestion.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Computing currency totals, taxes, discounts, or prorations with IEEE-754 floats (`0.1 + 0.2 !== 0.3` causes penny drift and broken audits).
- **Strictly Forbidden**: Updating a single mutable `users.balance_cents = balance_cents - $1` column without an accompanying immutable double-entry ledger transaction.
- **Strictly Forbidden**: Accepting client-submitted `unitPriceMinor`, `discountPercent`, or `currency` during checkout instead of resolving prices server-side from catalog price IDs.
- **Strictly Forbidden**: Marking an invoice `paid` on synchronous browser redirect (`success_url`) instead of verified server-to-server PSP webhook events.
- **Strictly Forbidden**: Deleting or editing historical `ledger_entries` rows to process refunds, partial voids, or chargebacks instead of posting reversing entries.

## Progressive References & Worked Example

- Double-entry schema, proration math, webhook state machine & reconciliation playbook: [references/double-entry-billing-playbook.md](references/double-entry-billing-playbook.md)
- Complete worked implementation (PostgreSQL zero-sum ledger + Stripe webhook state machine + proration tests): [examples/stripe-double-entry-ledger-walkthrough.md](examples/stripe-double-entry-ledger-walkthrough.md)

### Reference: be-payments-billing-ledger/double-entry-billing-playbook.md

# Double-Entry Billing, Proration & Reconciliation Playbook

## 1. ISO-4217 Minor-Unit Scale Matrix

Never assume every currency has 2 decimal places (`* 100`). Store the exponent in a static ISO-4217 lookup table and convert only at the presentation boundary.

| Currency | ISO Code | Minor Exponent | 1 Major Unit in Minor | Example Display (`12500` minor) |
| --- | --- | --- | --- | --- |
| US Dollar / Euro / GBP | `USD`, `EUR`, `GBP` | `2` | `100` | `$125.00` |
| Japanese Yen / Korean Won | `JPY`, `KRW` | `0` | `1` | `¥12,500` |
| Kuwaiti Dinar / Bahraini Dinar | `KWD`, `BHD` | `3` | `1000` | `12.500 KWD` |
| Indian Rupee | `INR` | `2` | `100` | `₹125.00` |

## 2. Chart of Accounts & Double-Entry Posting Matrix

Every financial event moves value between at least two accounts so assets, liabilities, revenue, and fees always reconcile.

| Business Event | Debit Account (Type) | Credit Account (Type) | Notes |
| --- | --- | --- | --- |
| Customer card authorized & captured (`$100.00`, `$3.20` PSP fee) | `psp_clearing:USD` (`ASSET`, `+10000`) | `deferred_revenue:USD` (`LIABILITY`, `+10000`) | Gross capture recognized as deferred liability until service period vests |
| PSP processing fee booked | `payment_fees:USD` (`EXPENSE`, `+320`) | `psp_clearing:USD` (`ASSET`, `-320`) | Matches PSP net settlement (`9680`) |
| Daily/monthly revenue recognition | `deferred_revenue:USD` (`LIABILITY`, `-10000`) | `subscription_revenue:USD` (`REVENUE`, `+10000`) | Amortized over billing interval |
| Full or partial refund (`$40.00`) | `refund_contra_rev:USD` (`REVENUE`, `+4000`) | `psp_clearing:USD` (`ASSET`, `-4000`) | Never delete original capture; link `reverses_transaction_id` |
| Chargeback / dispute opened (`$100.00` + `$15.00` fee) | `dispute_holdback:USD` (`ASSET`, `+10000`), `dispute_fees:USD` (`EXPENSE`, `+1500`) | `psp_clearing:USD` (`ASSET`, `-11500`) | Reversed back to `psp_clearing` if dispute won; moved to `chargeback_loss` if lost |
| Bank payout settled (`$96.80`) | `operating_bank:USD` (`ASSET`, `+9680`) | `psp_clearing:USD` (`ASSET`, `-9680`) | Zeroes out `psp_clearing` for settled batch |

### PostgreSQL Deferred Zero-Sum Enforcement

```sql
CREATE OR REPLACE FUNCTION assert_ledger_tx_balanced() RETURNS trigger AS $$
DECLARE
  imbalance BIGINT;
BEGIN
  SELECT COALESCE(SUM(CASE WHEN direction = 'DEBIT' THEN amount_minor ELSE -amount_minor END), 0)
  INTO imbalance
  FROM ledger_entries
  WHERE transaction_id = NEW.transaction_id;

  IF imbalance <> 0 THEN
    RAISE EXCEPTION 'Unbalanced ledger transaction %: net delta=% minor units', NEW.transaction_id, imbalance;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_ledger_entries_balanced
AFTER INSERT OR UPDATE ON ledger_entries
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW EXECUTE FUNCTION assert_ledger_tx_balanced();
```

Locking rules to eliminate deadlocks on concurrent wallet debits:
- Always lock participating `ledger_accounts` rows with `SELECT id FROM ledger_accounts WHERE id = ANY($1) ORDER BY id ASC FOR UPDATE` before checking available balance and inserting entries.
- Reject `UPDATE` and `DELETE` on `ledger_entries` via both database role grants (`REVOKE UPDATE, DELETE ON ledger_entries FROM app_role`) and a `BEFORE UPDATE OR DELETE` trigger raising an exception.

## 3. Exact Integer Proration & Allocation Formula

When upgrading mid-cycle from plan `P_old` to `P_new` at timestamp `t_now` within `[t_start, t_end)` (integer epoch seconds):

```text
total_seconds     = t_end - t_start
remaining_seconds = t_end - t_now
credit_old        = floor((P_old * remaining_seconds) / total_seconds)
charge_new        = ceil((P_new * remaining_seconds) / total_seconds)
net_proration     = charge_new - credit_old
```

When splitting a subtotal `T` across weights `[w_1, ..., w_n]` (e.g., multi-line tax or marketplace commission):
1. Compute integer floors `q_i = floor((T * w_i) / sum(w))` and remainders `r_i = (T * w_i) mod sum(w)`.
2. Compute leftover pennies `L = T - sum(q_i)`.
3. Distribute `+1` minor unit to the `L` items with largest `r_i` (tie-break deterministically by line index). Guaranteed invariant: `sum(allocations) === T`.

## 4. Subscription & Webhook State Machine

```mermaid
stateDiagram-v2
    [*] --> incomplete
    incomplete --> active : "invoice.paid"
    incomplete --> incomplete_expired : "checkout_timeout_23h"
    [*] --> trialing
    trialing --> active : "invoice.paid"
    trialing --> canceled : "customer.subscription.deleted"
    active --> past_due : "invoice.payment_failed"
    past_due --> active : "invoice.paid"
    past_due --> unpaid : "dunning_exhausted"
    past_due --> canceled : "customer.subscription.deleted"
    active --> canceled : "customer.subscription.deleted"
    unpaid --> canceled : "customer.subscription.deleted"
```

### Out-of-Order & Duplicate Webhook Defense Checklist
- [ ] Capture raw HTTP bytes before JSON body parsing; reject missing/invalid HMAC signatures with `400` and timestamps drifting beyond `300s`.
- [ ] Insert `(provider, provider_event_id)` into `billing_webhook_events` with `ON CONFLICT DO NOTHING RETURNING id`; if empty, return `200` immediately without reprocessing.
- [ ] Compare `event.created_at` against `subscriptions.last_provider_event_at`; ignore stale status downgrades (except terminal `canceled` / `dispute.created` overrides that trigger reconciliation).
- [ ] Keep `grace_period_until` separate from `status = 'past_due'` so transient card retry windows (`3-7 days`) do not hard-lock active workspaces prematurely.

## 5. Three-Way Settlement Reconciliation Runbook

Run daily at `T+1 02:00 UTC` per currency:
1. **PSP Ledger Extract**: Pull Stripe Balance Transactions (`type IN ('charge','refund','adjustment','payout')`) for the closed UTC window.
2. **Internal Ledger Aggregate**: Sum `ledger_entries` on `psp_clearing:<CCY>` grouped by `external_ref_id`.
3. **Diff Classification**:
   - `MISSING_INTERNAL`: PSP captured money absent from internal ledger -> auto-enqueue replay from PSP event API + alert `SEV-2`.
   - `MISSING_PSP`: Internal ledger posted capture absent from PSP -> freeze payout/credits + alert `SEV-1`.
   - `AMOUNT_MISMATCH`: `internal_minor != psp_minor` -> halt automated payouts for tenant + alert `SEV-1`.
4. **Bank Statement Tie-Out**: Verify `payout` sum matches settled bank credit transaction to `0` minor units.

---

## Skill: db-postgres-schema-indexing (06-databases-storage)

# PostgreSQL Schema & Index Architecture

Engineer PostgreSQL tables, constraints, and secondary indexes that keep heap pages compact, maintain index-only visibility coverage, and prevent silent write amplification or missing-index cascade stalls.

## Pre-Flight Inspection Gate

Before proposing DDL or index modifications, gather ground truth from the target PostgreSQL cluster or migration repository:

1. **Confirm Engine Version & Extensions**: Query `SELECT version();` and `pg_extension` to verify PostgreSQL major version (`>= 14` for B-Tree deduplication & `pg_stat_statements` `query_id`, `>= 15` for `NULLS NOT DISTINCT`) and whether `btree_gist` or `pgstattuple` is installed.
2. **Inventory Workload Cardinality**: Collect table sizes (`pg_total_relation_size`), row counts (`reltuples`), top read predicates, and write-to-read ratios (`n_tup_ins + n_tup_upd + n_tup_del` vs `seq_scan + idx_scan`) from `pg_stat_user_tables`.
3. **Audit Existing Constraints & Redundant Indexes**: Inspect `pg_indexes` and `pg_constraint` for unindexed foreign keys, prefix-duplicate B-Tree indexes (`(a)` covered by `(a, b)`), and `idx_scan = 0` dead indexes consuming write IOPS.
4. **Check Autovacuum & Bloat Baseline**: Read `n_dead_tup`, `last_autovacuum`, and `reloptions` (`fillfactor`, `autovacuum_vacuum_scale_factor`) on tables above 100 MB.

## Deterministic Execution Protocol

1. **Select Compact, Alignment-Aware Column Types**:
   - Order fixed-width 8-byte columns (`bigint`, `timestamptz`, `double precision`) ahead of 4-byte (`int`, `real`), 2-byte (`smallint`), 1-byte (`boolean`), and variable-length (`text`, `jsonb`, `numeric`) columns to eliminate struct-padding waste per tuple.
   - Prefer `bigint GENERATED ALWAYS AS IDENTITY` or UUIDv7 (`uuid` with monotonic prefix) over random UUIDv4 on high-insert B-Tree primary keys to avoid 50% leaf-page splits.
   - Use `text` with explicit `CHECK (char_length(col) <= N)` instead of `varchar(N)` so future length increases avoid metadata rewrites.
2. **Encode Invariants Inside the Schema**:
   - Enforce domain bounds with named `CHECK` constraints (`chk_<table>_<rule>`).
   - Enforce non-overlapping temporal or spatial ranges with `EXCLUDE USING gist` (requiring `btree_gist` for scalar equality + `tstzrange` overlap).
   - Require `UNIQUE NULLS NOT DISTINCT` (PG 15+) or partial unique indexes (`WHERE deleted_at IS NULL`) for soft-deleted uniqueness.
3. **Design Composite B-Tree Keys by Equality-Before-Range**:
   - Place exact-match equality predicates (`=`, `IN` on low-cardinality sets) first, sorted from highest-selectivity or most-universally-filtered tenant key (`tenant_id`) onward, followed by a single range or `ORDER BY` column (`created_at DESC`).
   - Append non-key payload columns via `INCLUDE (status, total_cents)` when enabling Index-Only Scans without bloating upper B-Tree branch pages.
   - Scope hot-subset queries (`status = 'pending'`, `processed_at IS NULL`) with partial index `WHERE` clauses matching the exact query predicate.
4. **Match Non-Scalar Types to Specialized Index Access Methods**:
   - For `jsonb` containment (`@>`, `@?`, `@@`), create `GIN` with `jsonb_path_ops` (compact hashes, ~3x smaller than default `jsonb_ops`) unless key-existence operators (`?`, `?|`, `?&`) are required.
   - For range overlap (`&&`), nearest-neighbor geometry, or exclusion constraints, use `GiST`; for strictly append-only multi-gigabyte timestamp columns with physical correlation `> 0.95`, evaluate `BRIN` (`pages_per_range = 32`).
5. **Index Every Foreign Key Referenced by Deletes or Joins**:
   - Create a supporting B-Tree index on every child FK column (`fk_child_parent_id`) whenever parent rows can be deleted, updated on PK, or joined from parent-to-child.
6. **Configure HOT Updates & Bloat Controls**:
   - On update-heavy tables (> 30% updates), lower table `fillfactor` to `70`–`85` and avoid indexing rapidly mutating columns (`updated_at`, counters) so Heap-Only Tuple (HOT) updates stay inside the same 8 KB page.
   - Override `autovacuum_vacuum_scale_factor = 0.02` and `autovacuum_analyze_scale_factor = 0.01` on tables exceeding 5 million rows so dead tuples clear before bloat exceeds 20%.

## Quantitative & Structural Guardrails

- **Index Count Ceiling**: Maintain `<= 6` secondary indexes per OLTP write-heavy table (`> 500 writes/sec`); every additional index must justify its write-amplification and WAL cost against measured read latency savings.
- **Prefix Redundancy Zero-Tolerance**: Never keep `(a)` alongside `(a, b)` unless `(a)` is a `UNIQUE` constraint or has a distinct partial `WHERE` filter.
- **Bloat Threshold**: Trigger `pg_repack` or `REINDEX INDEX CONCURRENTLY` whenever dead-tuple or free-space bloat exceeds `25%` on relations larger than `256 MB` (verified via `pgstattuple_approx`).
- **Covering Index Width**: Keep `INCLUDE` payloads `<= 64 bytes` per entry; never stuff unbounded `text` or `jsonb` blobs into `INCLUDE` (exceeding PostgreSQL's ~2,704-byte B-Tree tuple limit causes runtime `INSERT` failures).
- **Foreign-Key Coverage**: `100%` of foreign keys with `ON DELETE CASCADE` or `ON DELETE SET NULL` must have a leftmost-prefix supporting index on the referencing table.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Indexing low-cardinality boolean or 2-state status columns as standalone B-Tree indexes on multi-million-row tables instead of partial indexes (`WHERE status = 'queued'`).
- **Strictly Forbidden**: Using random UUIDv4 as a clustered/primary B-Tree key on tables exceeding 10 million rows without acknowledging random I/O page-split amplification (use `bigint` identity or UUIDv7).
- **Strictly Forbidden**: Placing a range column (`created_at >= $1`) ahead of an equality filter (`tenant_id = $2`) in a composite B-Tree index.
- **Strictly Forbidden**: Leaving `jsonb` columns with default `jsonb_ops` GIN indexes when queries only execute `@>` containment lookups, wasting 2x–4x index storage and vacuum time.
- **Strictly Forbidden**: Using `SELECT *` or `VACUUM FULL` as routine bloat remediation on online production tables (`VACUUM FULL` takes `ACCESS EXCLUSIVE` for the full rewrite duration).

## Progressive References & Worked Example

- Index access-method selection, alignment math, and bloat diagnostics: [references/postgres-indexing-bloat-matrix.md](references/postgres-indexing-bloat-matrix.md)
- Complete multi-tenant billing ledger DDL, exclusion constraints, partial covering indexes, and catalog verification: [examples/multitenant-ledger-schema-indexes.md](examples/multitenant-ledger-schema-indexes.md)

### Reference: db-postgres-schema-indexing/postgres-indexing-bloat-matrix.md

# PostgreSQL Index Access Methods, Column Alignment & Bloat Diagnostics

## 1. Access Method & Operator Class Decision Matrix

| Workload Pattern | Access Method | Operator Class / Options | Key Trade-Offs & Boundaries |
| --- | --- | --- | --- |
| Equality + single range + `ORDER BY` | `btree` | Default (`deduplicate_items = on`) | O(log N) lookup; supports `INCLUDE` covering scans; range column terminates key prefix utility |
| Sparse active subset (`< 10%` of rows) | Partial `btree` | `WHERE predicate` | Tiny footprint stays resident in `shared_buffers`; query `WHERE` must logically imply index predicate |
| `jsonb` containment (`@>`, `@?`, `@@`) | `gin` | `jsonb_path_ops` | ~60% smaller than `jsonb_ops`, faster builds; does NOT accelerate `?`, `?|`, or `?&` existence checks |
| `jsonb` key existence + containment, or `text[]` overlap (`&&`, `@>`) | `gin` | Default (`jsonb_ops`, `array_ops`), `fastupdate = on` | Set `gin_pending_list_limit = 4096` (4 MB) to prevent latency spikes during synchronous pending-list flushes |
| Non-overlapping bookings (`tstzrange`, `daterange`) + scalar key | `gist` | `btree_gist` (`tenant_id WITH =, period WITH &&`) | Powers `EXCLUDE USING gist`; supports k-NN `<->` distance ordering |
| Strictly append-only time/sequence data (> 10 GB) | `brin` | `pages_per_range = 32`, `autosummarize = on` | Sub-megabyte index size; ineffective if `pg_stats.correlation < 0.90` or heavy out-of-order updates occur |
| Exact equality on long strings/hashes (no range, no sort) | `hash` | Default (WAL-logged since PG 10) | Constant-size 4-byte bucket hashes; cannot serve `ORDER BY`, `UNIQUE`, or multi-column lookups |

## 2. Composite B-Tree Column Ordering Rules (ESR Adapted for PostgreSQL)

1. **Equality (`=`) columns first**: Always lead with mandatory multi-tenant isolation keys (`tenant_id`) followed by other exact-match columns (`account_id`, `currency`).
2. **Sort / Range (`>`, `<`, `BETWEEN`, `ORDER BY`) column last in key**: Only one range column can narrow B-Tree leaf traversal effectively. A second range column requires index filtering rather than range bounding.
3. **Avoid redundant direction suffixes unless mixed**: PostgreSQL scans single-column B-Trees backward at equal speed; specify `(tenant_id ASC, created_at DESC, id DESC)` only when mixed directions are needed for keyset pagination.
4. **Covering payload via `INCLUDE`**: Columns referenced solely in `SELECT` (never in `WHERE` or `ORDER BY`) belong inside `INCLUDE (...)` so branch nodes stay narrow and fan-out stays high. Remember that Index-Only Scans still hit the heap whenever the Visibility Map (`pg_visibility`) bit is unset—autovacuum must keep up.

## 3. Tuple Padding & Column Ordering Reference

PostgreSQL aligns tuple attributes on CPU word boundaries (typically 8 bytes on x86_64/ARM64):

- **8-byte alignment**: `bigint`, `timestamptz`, `timestamp`, `double precision`, `money`, `interval` (16B)
- **4-byte alignment**: `integer`, `date`, `real`, `oid`
- **2-byte alignment**: `smallint`
- **1-byte alignment**: `boolean`, `char(1)`, `"char"`
- **Variable / 4-byte or 1-byte varlena header**: `text`, `bytea`, `jsonb`, `numeric`, `uuid` (1-byte aligned, 16 bytes fixed)

Interleaving `(boolean, bigint, boolean, bigint)` inserts 14 bytes of alignment padding per row—at 100M rows that wastes **1.4 GB** of heap pages and buffer cache. Placing fixed 8B -> 4B -> 2B -> 1B -> varlena columns eliminates inter-column padding holes.

## 4. Production Diagnostic Queries (Read-Only Catalog Checks)

### A. Find Foreign Keys Missing a Supporting Leftmost Index

```sql
SELECT
  c.conrelid::regclass AS child_table,
  c.conname AS fk_name,
  string_agg(a.attname, ', ' ORDER BY u.ord) AS fk_columns,
  pg_size_pretty(pg_relation_size(c.conrelid)) AS child_size
FROM pg_constraint c
CROSS JOIN LATERAL unnest(c.conkey) WITH ORDINALITY AS u(attnum, ord)
JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = u.attnum
WHERE c.contype = 'f'
  AND NOT EXISTS (
    SELECT 1
    FROM pg_index i
    WHERE i.indrelid = c.conrelid
      AND i.indisvalid
      AND i.indpred IS NULL
      AND (i.indkey::smallint[])[0:array_length(c.conkey, 1) - 1] = c.conkey
  )
GROUP BY c.conrelid, c.conname
ORDER BY pg_relation_size(c.conrelid) DESC;
```

### B. Detect Unused & Prefix-Redundant Indexes

```sql
SELECT
  s.relid::regclass AS table_name,
  s.indexrelid::regclass AS index_name,
  s.idx_scan,
  pg_size_pretty(pg_relation_size(s.indexrelid)) AS index_size,
  pg_get_indexdef(s.indexrelid) AS definition
FROM pg_stat_user_indexes s
JOIN pg_index i ON i.indexrelid = s.indexrelid
WHERE NOT i.indisunique
  AND NOT i.indisprimary
  AND s.idx_scan < 50
  AND pg_relation_size(s.indexrelid) > 10 * 1024 * 1024
ORDER BY pg_relation_size(s.indexrelid) DESC;
```

### C. Monitor HOT Update Ratio, Dead Tuples & Table Bloat

```sql
SELECT
  relid::regclass AS table_name,
  n_live_tup,
  n_dead_tup,
  round(100.0 * n_dead_tup / NULLIF(n_live_tup + n_dead_tup, 0), 2) AS dead_pct,
  n_tup_upd,
  round(100.0 * n_tup_hot_upd / NULLIF(n_tup_upd, 0), 2) AS hot_upd_pct,
  last_autovacuum
FROM pg_stat_user_tables
WHERE n_live_tup + n_dead_tup > 100000
ORDER BY n_dead_tup DESC
LIMIT 20;
```

## 5. Remediation Thresholds

| Metric | Healthy Target | Action Threshold | Online Remediation |
| --- | --- | --- | --- |
| `dead_pct` (`n_dead_tup / total`) | `< 5%` | `> 15%` | Lower `autovacuum_vacuum_scale_factor` to `0.02`, increase `autovacuum_vacuum_cost_limit` |
| `hot_upd_pct` on update-heavy table | `> 75%` | `< 40%` | Drop indexes on churned columns; set `ALTER TABLE t SET (fillfactor = 80)` + `pg_repack` |
| B-Tree leaf density (`pgstatindex.avg_leaf_density`) | `>= 70%` | `< 50%` on `> 256 MB` | `REINDEX INDEX CONCURRENTLY idx_name;` |
| Heap free space (`pgstattuple_approx.approx_free_percent`) | `< 15%` | `> 30%` on `> 512 MB` | Online `pg_repack --table schema.t` (never `VACUUM FULL` during live traffic) |

---

## Skill: ops-docker-multistage-hardening (10-devops-cloud)

# Domain Pack — Distributed Systems, Concurrency & DevOps

Ensure backend services, workers, containers, caches, and deployment pipelines survive partial failures, traffic spikes, restarts, and high concurrency without cascading outages or silent corruption.

## Pre-Flight Inspection Gate

Before authoring services, containers, queues, or deployment configs:

1. **Inspect Runtime & Infra Manifests**: Read existing `Dockerfile`, `docker-compose.yml`, Kubernetes YAML, `.github/workflows/`, and service entrypoints to verify base images, ports, signals, and orchestration topology.
2. **Map External Dependencies & SLAs**: List every downstream network dependency (DB, Redis, queue, third-party HTTP API) along with its timeout budget, retry safety (idempotent vs. non-idempotent), and failure fallback.
3. **Check Resource Limits & Concurrency Model**: Confirm container CPU/RAM limits, DB connection pool size, worker concurrency cap, and graceful shutdown grace period (`terminationGracePeriodSeconds`).

## Deterministic Execution Protocol

Apply these steps during every systems/DevOps milestone (consult [references/resilience-and-concurrency-playbook.md](references/resilience-and-concurrency-playbook.md) and [references/containers-k8s-cicd-observability.md](references/containers-k8s-cicd-observability.md)):

1. **Enforce Stateless Horizontal Scaling**:
   - Keep zero durable session or job state in local process memory or local disk; store shared state in databases, Redis, or object storage so replicas scale and restart safely.
2. **Harden Every Outbound Network Call**:
   - Set explicit connect + request timeouts (`AbortSignal.timeout` / context deadline) on every external call.
   - Retry **only** idempotent operations on transient faults (`429`, `502`, `503`, `504`, network reset) using **capped exponential backoff with full jitter**.
   - Wrap unstable external dependencies in a **circuit breaker** (Closed -> Open -> Half-Open) to prevent thread/pool exhaustion during downstream outages.
3. **Audit Concurrency, Locks & Graceful Shutdown**:
   - Bound parallel work with explicit semaphores/worker pools—never unbounded `Promise.all` over thousands of items.
   - Establish a single deterministic lock acquisition order whenever acquiring > 1 lock to prevent deadlocks.
   - Handle `SIGTERM` and `SIGINT`: mark `/readyz` unhealthy, stop accepting new HTTP/queue work, drain in-flight jobs within the shutdown deadline, close DB/cache pools, and exit `0`.
4. **Ship Production-Grade Containers & Probes**:
   - Author multi-stage Dockerfiles with **pinned image tags/digests** (never `:latest`), minimal runtime stage, non-root `USER`, and explicit `HEALTHCHECK`.
   - Separate `/healthz` (process liveness—no external DB ping) from `/readyz` (dependency readiness—DB/queue reachable and not draining).
5. **Emit Structured Observability**:
   - Output single-line JSON logs containing `timestamp`, `level`, `service`, `correlationId`/`traceId`, `event`, and `durationMs`—never unstructured `console.log` blobs or leaked credentials.
   - Propagate `X-Request-Id` / W3C `traceparent` headers across service and queue boundaries.

## Quantitative & Structural Guardrails

- **Zero Unbounded Calls**: 100% of external HTTP/RPC/DB operations specify explicit timeouts (`<= 30 s`) and bounded concurrency caps.
- **Zero `:latest` or Root Containers**: Every `Dockerfile` pins explicit version tags (or digests) and drops privileges to a non-root user before `ENTRYPOINT`/`CMD`.
- **Distinct Liveness vs. Readiness**: Every networked service exposes separate `/healthz` and `/readyz` endpoints; `/healthz` never fails solely because a downstream cache blips.
- **Deterministic Shutdown Budget**: `SIGTERM` handler drains active requests/jobs cleanly within `< 25 s` (below default K8s `30 s` grace window) and closes all pools.
- **100% Structured Logging**: Zero secrets, JWTs, or passwords in log fields; correlation ID propagated on every request and worker message.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Using `:latest` tags, running production containers as `root`, or copying `.env`/secrets into Docker build layers.
- **Strictly Forbidden**: Retrying non-idempotent requests blindly or retrying in a tight fixed loop without jitter (causing thundering-herd retry storms).
- **Strictly Forbidden**: Putting downstream DB/API checks inside `/healthz` (causing Kubernetes CrashLoopBackOff cascades when a dependency hiccups).
- **Strictly Forbidden**: Launching unbounded concurrent promises (`Promise.all(10000Items.map(...))`) without a concurrency limiter.
- **Strictly Forbidden**: Exiting immediately on `SIGTERM` while in-flight DB transactions or queue leases are mid-commit.

## Progressive References & Worked Example

- Resilience, backoff/jitter, circuit breakers & concurrency playbook: [references/resilience-and-concurrency-playbook.md](references/resilience-and-concurrency-playbook.md)
- Containers, Kubernetes, CI/CD & observability guide: [references/containers-k8s-cicd-observability.md](references/containers-k8s-cicd-observability.md)
- Complete worked example: [examples/resilient-worker-service-example.md](examples/resilient-worker-service-example.md)

### Reference: ops-docker-multistage-hardening/containers-k8s-cicd-observability.md

# Containers, Kubernetes, CI/CD & Observability Guide

## 1. Hardened Multi-Stage Dockerfile Standard

Every production Dockerfile MUST satisfy all six controls:
1. **Pinned Base Image**: Use exact version tags (or `@sha256:...` digests), e.g. `node:22.17.1-alpine3.21`—never `node:latest`.
2. **Multi-Stage Separation**: Install dev/build toolchains in `AS builder`; copy only compiled artifacts and production dependencies into the final slim/distroless runtime stage.
3. **Deterministic Dependency Lock**: Use `npm ci --omit=dev`, `uv sync --frozen`, `cargo build --locked`, or `go build -mod=readonly`.
4. **Non-Root Runtime User**: Create or switch to a dedicated low-privilege user (`USER node` or `USER 10001:10001`).
5. **Clean `.dockerignore`**: Exclude `.git`, `node_modules`, `.env*`, test fixtures, and local artifacts so secrets never enter the build context.
6. **Exec-Form Entrypoint**: Use JSON exec syntax `CMD ["node", "dist/server.js"]` (not shell string `CMD node ...`) so PID 1 receives `SIGTERM` directly!

## 2. Kubernetes Deployment & Probe Checklist

- **Liveness Probe (`/healthz`)**: Checks only that the event loop / process is alive (returns `200 OK` in `< 5 ms`). Never queries Postgres/Redis (prevents cascading restarts during transient DB failovers).
- **Readiness Probe (`/readyz`)**: Verifies DB/queue reachability AND `isDraining === false`. Failing readiness removes the pod from Service endpoints cleanly without killing it.
- **Resource Requests & Limits**: Always define `requests.cpu`, `requests.memory`, and `limits.memory` (avoid aggressive CPU throttling unless strictly needed).
- **SecurityContext**: Set `runAsNonRoot: true`, `allowPrivilegeEscalation: false`, `readOnlyRootFilesystem: true`, and `capabilities.drop: ["ALL"]`.
- **PodDisruptionBudget (PDB)**: Set `minAvailable: 1` (or `maxUnavailable: 1`) for multi-replica stateful/critical services.

## 3. Structured Observability (Logs, Metrics, Traces)

- **Structured JSON Logs**: Emit single-line JSON to `stdout` (never write rotated log files inside ephemeral containers):
  ```json
  {"ts":"2026-12-07T14:22:01.120Z","level":"info","service":"billing-worker","correlationId":"corr_9f21a","event":"job_completed","jobId":"job_482","attempt":1,"durationMs":43}
  ```
- **Secret Redaction**: Explicitly strip `authorization`, `cookie`, `x-api-key`, `password`, and `token` keys at the logger serializer layer.
- **RED / USE Metrics**: Track **Rate**, **Errors**, and **Duration** (p50/p95/p99 histograms) on every inbound endpoint and outbound dependency, plus queue depth and circuit-breaker state gauges.

## 4. CI/CD Pipeline Hygiene

- Run fast deterministic gates first: lint -> typecheck -> stub/secret scan -> unit tests -> container vulnerability scan -> integration tests.
- Pin GitHub Actions by full commit SHA or immutable major tag; grant minimal `permissions:` (`contents: read`) per job.
- Never echo secrets in CI logs; inject credentials via OIDC short-lived tokens rather than static long-lived IAM keys whenever supported.

### Reference: ops-docker-multistage-hardening/resilience-and-concurrency-playbook.md

# Resilience, Backoff/Jitter, Circuit Breakers & Concurrency Playbook

## 1. Exponential Backoff With Full Jitter

Fixed-interval retries synchronize failed clients into synchronized traffic spikes that keep recovering services down. Always apply **Full Jitter**:

```text
capMs   = 15_000
baseMs  = 250
expMs   = min(capMs, baseMs * (2 ** attempt))
sleepMs = randomUniform(0, expMs)
```

### Retry Eligibility Matrix
| Status / Error | Retry? | Notes |
| --- | --- | --- |
| `400`, `401`, `403`, `404`, `422` | **NO** | Client/contract defect; retrying wastes quota |
| `408`, `429`, `502`, `503`, `504` | **YES** (if idempotent) | Honor `Retry-After` header when present and bounded |
| `ECONNRESET`, `ETIMEDOUT`, DNS transient | **YES** (if idempotent) | Require `Idempotency-Key` for mutating POST calls |
| Non-idempotent POST without key | **NO** | Risk of duplicate payments/records; add idempotency key first |

## 2. Circuit Breaker State Machine

Wrap flaky external APIs so failing fast protects local connection pools and worker threads:
- **CLOSED (Normal)**: Track rolling window failure rate or consecutive failures (e.g., `>= 5` consecutive timeouts/5xx).
- **OPEN (Fail Fast)**: Immediately reject calls with `CircuitOpenError` for `cooldownMs` (e.g., `30 s`) without hitting the network.
- **HALF-OPEN (Probe)**: Allow 1–2 probe calls after cooldown. If probes succeed, reset to **CLOSED**; if a probe fails, return to **OPEN** immediately.

## 3. Caching & Stampede Prevention

- **Cache-Aside Safety**: Always set an explicit TTL (`EX` in Redis) plus ±10% TTL jitter so thousands of keys never expire simultaneously (thundering herd).
- **Single-Flight Coalescing**: Deduplicate concurrent cache misses for the same hot key in-flight so 500 simultaneous requests trigger 1 DB query instead of 500.
- **Fail-Open vs. Fail-Closed**: Decide explicitly whether a Redis outage degrades gracefully to DB (bounded by rate limits) or fails closed (e.g., auth token revocation list).

## 4. Concurrency, Deadlock Prevention & Graceful Shutdown

- **Consistent Lock Ordering**: Whenever a transaction or worker must lock multiple entities (e.g., transferring funds between `accountA` and `accountB`), always sort lock IDs lexicographically (`[id1, id2].sort()`) before calling `SELECT ... FOR UPDATE`. Circular wait becomes mathematically impossible.
- **Bounded Worker Pool**: Cap in-flight async tasks (`concurrency = 8..32`) and bound in-memory queues so slow consumers apply backpressure rather than triggering OOM kills.
- **4-Phase Graceful Shutdown Sequence**:
  1. On `SIGTERM` / `SIGINT`, set `isDraining = true` immediately so `/readyz` returns `503` (load balancer stops sending new traffic).
  2. Stop polling new queue jobs and call `server.close()`.
  3. Await all active in-flight handlers/jobs up to a hard drain timeout (e.g., `20 s`).
  4. Close DB pools, Redis clients, and flush OTel spans/logs before exiting `0`.

---

## Skill: sec-owasp-top10-audit (11-security-appsec)

# OWASP Top 10 & ASVS Application Audit

Execute an evidence-backed security assessment across OWASP Top 10 (2021 A01–A10) and OWASP ASVS v4.0.3 verification tiers, converting codebase findings into CVSS v3.1-ranked remediation patches and automated regression checks.

## Pre-Flight Inspection Gate

Before scoring any control or reporting vulnerabilities, gather ground-truth evidence from the workspace:

1. **Enumerate Attack Surface & Entry Points**: Locate every HTTP router, GraphQL resolver, RPC controller, webhook receiver, background consumer, and static asset handler to construct a complete route inventory.
2. **Determine Target ASVS Assurance Level**: Confirm whether the service requires ASVS Level 1 (opportunistic baseline), Level 2 (standard SaaS/B2B handling sensitive data), or Level 3 (high-value financial, medical, or critical infrastructure).
3. **Inspect Middleware Pipeline Order**: Read the bootstrap entry point (`server.ts`, `main.py`, `app.go`) to verify exact execution order of TLS termination, CORS, helmet/security headers, authentication, rate limiting, and error handlers.
4. **Check Existing Security Artifacts**: Review prior audit logs, OpenAPI specifications, `SECURITY.md`, and CI static-analysis configs so findings deduplicate accepted risks with documented expiration dates.

## Deterministic Execution Protocol

Run all six audit stages sequentially and output a structured remediation report using [owasp-asvs-audit-matrix.md](references/owasp-asvs-audit-matrix.md):

1. **Construct the Route-by-Route Access-Control Matrix (A01)**:
   - List every route (`METHOD /path`), required authentication state, permitted roles, object-level tenant/owner predicate (BOLA/IDOR check), and field-level write allowlist (mass-assignment check).
   - Flag any mutating route missing explicit server-side ownership enforcement (`WHERE id = $1 AND tenant_id = $2`).
2. **Audit Cryptographic & Configuration Posture (A02, A05, A07)**:
   - Inspect TLS settings, cookie flags (`HttpOnly`, `Secure`, `SameSite`), password KDF work factors, debug/stack-trace leakage in 4xx/5xx responses, and wildcard CORS (`Access-Control-Allow-Origin: *` paired with credentials).
   - Verify all mandatory HTTP response headers (`Strict-Transport-Security`, `Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options` / `frame-ancestors`).
3. **Evaluate Insecure Design & State Transitions (A04)**:
   - Inspect multi-step workflows (checkout, refund, invitation, password reset, quota checks) for missing server-side state machines, race-prone non-atomic balance decrements, or client-trusted prices/totals.
4. **Sweep High-Risk Sinks, Deserialization & Logging (A03, A06, A08, A09, A10)**:
   - Catalog unparameterized queries, dynamic template renders, unsafe deserialization (`pickle`, `yaml.load`, `node-serialize`), unverified outbound URL fetches, outdated packages with known CVEs, and missing structured audit logs for auth/privilege mutations.
   - Delegate deep sink remediation patches to `sec-injection-xss-ssrf-defense` or SBOM provenance verification to `sec-supply-chain-sbom-audit` when systemic defects emerge.
5. **Score Every Finding with CVSS v3.1 & SLA Priority**:
   - Assign each finding an ID (`AUD-001`), OWASP category (`A01`–`A10`), ASVS control ID (e.g., `V4.2.1`), exact `file:line` citation, full CVSS v3.1 vector string, numeric base score (`0.0`–`10.0`), exploit proof-of-concept request, and remediation SLA.
6. **Verify Remediation with Executable Regression Tests**:
   - For every Critical (`9.0–10.0`) and High (`7.0–8.9`) finding, deliver a minimal code patch and an automated test proving the attack now fails with `401`/`403`/`400` while authorized callers succeed.

## Quantitative & Structural Guardrails

- **100% Route Coverage**: Every discovered HTTP/RPC endpoint must appear in the access-control matrix; unmapped routes fail the audit gate automatically.
- **Exact Evidence Citations**: Zero speculative findings—every reported vulnerability must cite exact `path/to/file:line`, an observed vulnerable symbol, and a concrete reproduction request.
- **Mandatory Header Baseline**: Production HTML/API responses must enforce `X-Content-Type-Options: nosniff`, `Strict-Transport-Security: max-age=31536000; includeSubDomains`, `Referrer-Policy: strict-origin-when-cross-origin`, and a non-empty `Content-Security-Policy` without `unsafe-eval`.
- **CVSS Remediation SLAs**: Critical (`>= 9.0`) blocks merge/release immediately (`<= 24h`); High (`7.0–8.9`) requires patch within `7 days`; Medium (`4.0–6.9`) within `30 days`; Low (`0.1–3.9`) within `90 days`.
- **Error Leakage Ceiling**: Production 5xx responses must expose `0` stack frames, SQL fragments, or internal hostnames, returning only a correlation ID and generic error code.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Issuing generic checklist summaries ("A01 looks okay") without enumerating concrete routes, middleware order, and `file:line` evidence.
- **Strictly Forbidden**: Assigning subjective severity labels ("High-ish") without an explicit CVSS v3.1 vector (`CVSS:3.1/AV:.../AC:.../PR:.../UI:.../S:.../C:.../I:.../A:...`) and numeric score.
- **Strictly Forbidden**: Accepting client-supplied `userId`, `tenantId`, `role`, or `priceCents` from request bodies as authoritative authorization or billing inputs.
- **Strictly Forbidden**: Treating `200 OK` with an empty array or silent fallback as sufficient BOLA/IDOR verification when cross-tenant writes or metadata probes remain accessible.
- **Strictly Forbidden**: Embedding live credentials, customer PII, or unredacted production tokens inside audit reports or PoC transcripts.

## Progressive References & Worked Example

- Full A01–A10 / ASVS matrix, header baselines & CVSS SLA rubric: [references/owasp-asvs-audit-matrix.md](references/owasp-asvs-audit-matrix.md)
- Complete SaaS billing API audit walkthrough with CVSS scores & regression tests: [examples/saas-billing-owasp-audit.md](examples/saas-billing-owasp-audit.md)

### Reference: sec-owasp-top10-audit/owasp-asvs-audit-matrix.md

# OWASP Top 10 (2021) & ASVS v4.0.3 Audit Matrix

Use this reference playbook during codebase inspections to map every observed control gap to standardized OWASP categories, ASVS verification requirements, mandatory HTTP response headers, and CVSS v3.1 remediation SLAs.

## 1. OWASP Top 10 to ASVS v4.0.3 Verification Mapping

| OWASP ID | Category | Key ASVS Controls | Primary Codebase Audit Checks |
| --- | --- | --- | --- |
| **A01** | Broken Access Control | V4.1.1, V4.2.1, V4.3.2 | Server-side object ownership predicate (`tenant_id`), deny-by-default route guards, CORS origin allowlist, no JWT/session trust on client role flags |
| **A02** | Cryptographic Failures | V6.2.1, V6.2.5, V9.1.2 | TLS 1.2+/1.3 enforcement, AEAD (`AES-256-GCM`), Argon2id/scrypt password hashing, `Secure` + `HttpOnly` cookies, no plaintext secrets in DB/logs |
| **A03** | Injection | V5.2.1, V5.3.4, V5.3.8 | Parameterized SQL/ORM queries, static allowlists for dynamic `ORDER BY`/identifiers, no shell interpolation, context-aware output encoding |
| **A04** | Insecure Design | V1.1.4, V11.1.1, V11.1.4 | Atomic state-machine transitions (`SELECT ... FOR UPDATE`), server-computed totals/quotas, idempotency keys on financial mutations, rate limits on expensive ops |
| **A05** | Security Misconfiguration | V14.2.1, V14.3.3, V14.4.1 | Security headers active on all routes, disabled debug/introspection in prod, sanitized 5xx error bodies, least-privilege default accounts |
| **A06** | Vulnerable & Outdated Components | V14.2.1, V14.2.3 | Lockfile pinned, zero unpatched Critical/High CVEs in reachable runtime paths, active dependency update cadence |
| **A07** | Identification & Auth Failures | V2.1.1, V2.2.1, V3.2.1 | Credential-stuffing rate limiting, lockout/backoff, session ID regeneration on privilege change, MFA on admin routes, server-side logout invalidation |
| **A08** | Software & Data Integrity Failures | V1.10.1, V5.5.3, V14.2.4 | Signed CI/CD artifacts, webhook HMAC verification with constant-time compare, banned unsafe deserializers (`pickle`, unguarded YAML, `eval`) |
| **A09** | Security Logging & Monitoring | V7.1.1, V7.2.1, V7.4.1 | Structured JSON audit trail for login fail/success, role changes, exports, and refunds; redaction of tokens/passwords/PANs; tamper-resistant sink |
| **A10** | Server-Side Request Forgery | V12.6.1, V13.2.5 | Strict URL scheme/host allowlist, post-DNS private/link-local CIDR blocking, disabled HTTP redirects or re-validated redirect hops |

## 2. Route-by-Route Access-Control Matrix Template

Record every route before issuing a pass/fail verdict:

| Method & Route | AuthN Required | Allowed Roles | Object Ownership Check (BOLA/IDOR) | Write Allowlist (Mass Assignment) | Status |
| --- | --- | --- | --- | --- | --- |
| `GET /api/v1/invoices/:id` | Session / Bearer | `member`, `billing_admin` | `invoice.org_id === req.auth.orgId` | Read-only | PASS / FAIL |
| `POST /api/v1/invoices/:id/refund` | Session / Bearer | `billing_admin` | `invoice.org_id === req.auth.orgId` + status `PAID` | `{ reason, amountCents }` only | PASS / FAIL |
| `PATCH /api/v1/users/:id` | Session / Bearer | `self`, `org_admin` | `target.id === req.auth.userId` (unless admin) | `{ displayName, locale }` (excludes `role`) | PASS / FAIL |

## 3. Mandatory HTTP Security Header Baseline

Verify response headers on both HTML routes and JSON API endpoints (including 4xx/5xx responses):

| Header | Required Production Value | Purpose & ASVS Ref |
| --- | --- | --- |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` (add `; preload` once verified) | Prevents SSL stripping & protocol downgrade (V14.4.5) |
| `X-Content-Type-Options` | `nosniff` | Blocks MIME-sniffing script execution on uploads/JSON (V14.4.4) |
| `Content-Security-Policy` | HTML: `default-src 'self'; script-src 'nonce-<rand>' 'strict-dynamic'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'` / JSON API: `default-src 'none'; frame-ancestors 'none'` | Mitigates XSS, clickjacking, and data injection (V14.4.3) |
| `Referrer-Policy` | `strict-origin-when-cross-origin` (or `no-referrer` on token URLs) | Stops sensitive URL path/query leakage (V14.4.6) |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=()` | Disables unused browser sensor/API surfaces |
| `Cache-Control` (authenticated API) | `no-store` | Prevents shared proxy/browser disk caching of PII (V8.2.1) |

## 4. CVSS v3.1 Severity & Remediation SLA Matrix

| Severity Band | CVSS v3.1 Base Score | Release Gate Action | Target Fix SLA | Required Verification Artifact |
| --- | --- | --- | --- | --- |
| **Critical** | `9.0 – 10.0` | Hard release blocker (immediate halt) | `<= 24 hours` | Patch + failing-before/passing-after exploit test |
| **High** | `7.0 – 8.9` | Release blocker unless VP/CISO time-boxed waiver | `<= 7 days` | Patch + automated access-control/header regression test |
| **Medium** | `4.0 – 6.9` | Tracked in sprint backlog; no waiver needed for staging | `<= 30 days` | Hardening patch + unit/config check |
| **Low** | `0.1 – 3.9` | Defense-in-depth backlog item | `<= 90 days` | Config assertion or static lint rule |

## 5. High-Yield Audit Commands (Zero-Destructive Local Checks)

```bash
# Inspect live HTTP security headers on both 200 and 404 responses
curl -sSI https://staging.example.internal/api/v1/health | grep -iE 'strict-transport|content-security|x-content-type|referrer-policy|cache-control|access-control'

# Verify CORS rejects untrusted origins with credentials
curl -sSI -H "Origin: https://evil.example" https://staging.example.internal/api/v1/invoices | grep -i 'access-control'

# Audit Express/Fastify route definitions without auth middleware in TypeScript repos
rg -n "(router|app)\.(get|post|put|patch|delete)\(" src/routes/
```

---

## Skill: growth-technical-seo-metadata (18-growth-seo-content)

# Technical SEO & Structured Metadata Engineer

## Pre-Flight Inspection Gate
1. Inspect the routing layer (`app/layout.tsx`, `next.config.*`, `astro.config.*`, `robots.txt`, `sitemap.xml`), HTTP redirect configs, and rendered initial HTML (`curl -s <url>`) to see exactly what crawlers receive before JavaScript runs.
2. Check whether dynamic or parameterized routes (`?sort=`, `?ref=`, `/page/2`, `/staging/`) leak into indexable URLs without `canonical` or `noindex` directives.
3. Verify the canonical production origin (`https://` + `www` vs apex domain + trailing slash policy) so every sitemap URL, `og:url`, and `<link rel="canonical">` matches byte-for-byte.

## Deterministic Execution Protocol
1. **Harden Crawlability & Index Controls**: Configure `robots.txt` (allowing public CSS/JS assets, blocking private `/api/` and `/admin/`, declaring full `Sitemap:` URL) and apply `<meta name="robots" content="noindex, nofollow">` strictly on preview/staging domains and auth-gated pages.
2. **Enforce Self-Referencing Canonicals & Single-Hop Redirects**: Emit absolute HTTPS `<link rel="canonical">` on every indexable page and collapse multi-hop redirects (`http -> https -> www -> /path`) into a single permanent `301`/`308` jump.
3. **Author Page-Unique Title, Meta Description & Social Tags**: Generate distinct `<title>` (`50–60` chars), `<meta name="description">` (`120–155` chars), Open Graph (`og:title`, `og:description`, `og:image` `1200x630`, `og:url`), and `twitter:card` (`summary_large_image`) per route.
4. **Embed Validated Schema.org JSON-LD**: Emit clean `<script type="application/ld+json">` matching visible on-page content (`SoftwareApplication`, `Article`, `FAQPage`, `BreadcrumbList`, `Product`) with zero unrendered spam properties.
5. **Automate Dynamic XML Sitemaps & CI Regression Checks**: Partition sitemaps (`<= 50,000` URLs / `<= 50 MB` uncompressed per file), include accurate `<lastmod>` ISO dates (only `200 OK` canonical URLs), and assert zero broken canonicals or accidental `noindex` tags in CI.

## Quantitative & Structural Guardrails
- Keep `<title>` strictly `30–60` characters and `<meta name="description">` strictly `110–155` characters, unique across `100%` of indexable routes.
- Enforce strictly `1` visible `<h1>` per page matching primary search intent and sequential heading hierarchy (`h1 -> h2 -> h3`, zero skipped levels for visual styling).
- Every XML sitemap MUST include ONLY HTTP `200` self-canonical URLs — `0` redirected (`3xx`), error (`4xx`/`5xx`), or `noindex` URLs allowed inside `sitemap.xml`.
- Keep HTTP redirect chains strictly `<= 1` hop; convert temporary `302` domain/URL migrations into permanent `301`/`308`.
- `100%` of JSON-LD fields (prices, ratings, FAQ answers, author dates) MUST visibly exist in the rendered page DOM to comply with search engine structured-data policies.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Staging `Disallow: /` Deployed to Production**: Shipping a staging `robots.txt` or `X-Robots-Tag: noindex` header to production, de-indexing the entire site overnight.
- **Blocking CSS/JS in `robots.txt`**: Blocking `/_next/static/` or `/assets/`, blinding search engine rendering bots from seeing responsive layouts and text.
- **Client-Only Empty HTML Shells**: Rendering marketing/docs pages with a blank `<div id="root"></div>` where title, canonical, and body text only appear after slow client fetches.
- **Duplicate Faceted Crawl Traps**: Letting infinite filter permutations (`?color=red&sort=asc&utm_source=x`) generate thousands of indexed duplicate pages without canonical normalization.
- **Fabricated Rich-Snippet Schema**: Injecting fake `AggregateRating` `5.0 (999 reviews)` JSON-LD not backed by real visible customer reviews, risking manual search penalties.

## Progressive References & Worked Example
- Technical SEO checklist, JSON-LD templates, and redirect/canonical audit table: [references/technical-seo-audit-checklist.md](references/technical-seo-audit-checklist.md)
- Complete worked example: [examples/nextjs-metadata-and-jsonld.md](examples/nextjs-metadata-and-jsonld.md)

### Reference: growth-technical-seo-metadata/technical-seo-audit-checklist.md

# Technical SEO & Metadata Verification Reference

## 1. Indexability & Crawl Budget Audit Matrix
| Surface | Verification Command / Check | Pass Condition | Common Production Defect |
| --- | --- | --- | --- |
| `robots.txt` | `curl -s https://site/robots.txt` | `200 OK`, allows static assets, lists absolute `Sitemap:` | Staging `Disallow: /` leaked to prod |
| `X-Robots-Tag` | `curl -sI https://site/` | Absent (or `index, follow`) on prod; `noindex` on preview | Vercel/Netlify preview header misapplied to prod |
| Canonical Tag | Inspect initial SSR HTML `<head>` | Single absolute self-referencing `https://` URL | Relative URL `/blog` or missing query-param strip |
| XML Sitemap | Parse `<loc>` URLs and sample HTTP status | `100%` return `200 OK`, `<= 50k` URLs, valid ISO `<lastmod>` | Contains `301` redirects, `404`s, or `noindex` pages |
| Redirect Chains | `curl -sIL http://site.com/old` | `<= 1` hop using `301` or `308` to canonical HTTPS | `http -> https -> www -> trailing-slash` (3 hops) |
| Hreflang (i18n) | Audit `<link rel="alternate" hreflang>` | Bidirectional pairs + `x-default` on every locale page | Missing return tag from `/es/` back to `/en/` |

## 2. Metadata & Open Graph Character/Asset Budgets
| Tag | Recommended Spec | Failure Mode If Violated |
| --- | --- | --- |
| `<title>` | `30–60` chars (`Primary Keyword — Brand`) | Pixel truncation in SERP (`> 580px`) or generic `"Home"` |
| `meta[name=description]` | `110–155` chars, unique per URL | Search engine rewrites with random nav/footer text |
| `og:image` | `1200 x 630 px` (`1.91:1`), `< 300 KB`, absolute HTTPS | Broken blank card on Slack, X, LinkedIn, Discord |
| `og:title` / `og:url` | Matches canonical URL and crisp social headline | Wrong preview URL or UTM parameters cached forever |
| `twitter:card` | `summary_large_image` + `twitter:image:alt` | Tiny square thumbnail killing social CTR |

## 3. High-Value Schema.org JSON-LD Types
Match structured data strictly to visible page content:
- **Homepage / Brand**: `Organization` (`name`, `url`, `logo`, `sameAs`) + `WebSite`.
- **SaaS / DevTool Product Page**: `SoftwareApplication` (`name`, `applicationCategory`, `operatingSystem`, `offers.price`, `offers.priceCurrency`).
- **Blog / Technical Guide**: `TechArticle` or `BlogPosting` (`headline`, `datePublished`, `dateModified`, `author.name`, `image`).
- **Documentation & Deep Pages**: `BreadcrumbList` (`position`, `name`, `item`) mirroring visible UI breadcrumbs.
- **Pricing / Docs Q&A**: `FAQPage` strictly matching visible Q&A accordion items on the page.

## 4. Parameter & Faceted URL Hygiene Rules
- Strip tracking query parameters (`utm_*`, `fbclid`, `gclid`, `ref`) from `<link rel="canonical">` and `og:url`.
- For filter/sort URLs (`/catalog?sort=price_asc&tag=sql`): point `<link rel="canonical">` to the clean category base `/catalog` OR emit `<meta name="robots" content="noindex, follow">` on combinatoric filter states.
- Pagination: use clean self-referencing canonicals on `/blog?page=2` (do NOT point page 2's canonical to page 1, or page 2 articles become uncrawled!).

## 5. Pre-Deploy Automated SEO Smoke Test Checklist
- [ ] Run SSR HTML curl check verifying `<title>`, `meta description`, `canonical`, `<h1>`, and JSON-LD parse cleanly without running JS.
- [ ] Confirm `JSON.parse()` succeeds on every `<script type="application/ld+json">` block (zero unescaped `</script>` or trailing commas).
- [ ] Confirm every `sitemap.xml` entry returns `200 OK` and matches its own `<link rel="canonical">`.
- [ ] Verify staging/preview hostnames emit `X-Robots-Tag: noindex, nofollow` so Google never indexes `staging.example.com`.

---

## Skill: pm-mvp-scope-slicing (17-product-strategy)

# MVP Scope Slicing & Release Sequencing Strategist

## Pre-Flight Inspection Gate
1. Confirm hard constraints upfront: available engineering headcount, fixed calendar deadline (e.g., `4 weeks`, `48-hour hackathon`, `Q3 pilot`), budget ceiling, and the single riskiest business hypothesis the MVP must prove or falsify.
2. Inventory the full unfiltered backlog of stakeholder requests so every cut item is explicitly parked rather than silently forgotten.
3. Identify non-negotiable launch floors (auth/tenant isolation, data backup, legal/privacy baseline) that CANNOT be cut even in a thin v0.

## Deterministic Execution Protocol
1. **Define the Single Core Value Loop**: Distill the product to ONE end-to-end vertical slice (`Trigger -> Core Action -> Observable User Reward`) that delivers standalone utility without secondary modules.
2. **Score Every Candidate Feature Deterministically**: Rank backlog items with transparent **RICE** (`Reach × Impact × Confidence / Effort`) or **Assumption-Risk vs. Build-Effort** scoring so cuts rest on math rather than loudest-voice politics.
3. **Partition Into Now / Next / Later With Hard Cut Lines**: Allocate `<= 60%` of raw calendar capacity to **Now (MVP Must-Have)**, leaving `25%` for integration/QA hardening and `15%` for unknowns; move everything else explicitly to **Next (v1.1)** or **Cut / Park**.
4. **Replace Heavy Engineering With Manual/Concierge Substitutes Where Safe**: For back-office admin panels, custom billing flows, or complex ML automation in v0, prescribe low-code, CLI, or manual ops workarounds that defer 3+ weeks of code until demand is proven.
5. **Attach Concrete Promotion Gates**: Specify the exact real-world usage signal required before unlocking **Next (v1.1)** items so the team validates v0 before building v1.1.

## Quantitative & Structural Guardrails
- MVP **Now** slice MUST contain strictly `<= 5` core capabilities and deliver one complete, shippable vertical user journey from start to finish (never a half-built horizontal layer like "auth + database + empty dashboard").
- Total estimated engineering effort for **Now** MUST stay `<= 70%` of nominal team-days available before deadline to absorb QA, deployment, and unexpected bugs.
- `100%` of deferred items MUST appear in an explicit **Cut / Deferred Ledger** with a 1-line rationale and the exact adoption threshold that triggers reconsidering them.
- Never sacrifice security boundaries (authentication, tenant isolation, parameterized queries, secrets hygiene) in the name of MVP speed; cut *feature breadth*, never *data safety*.
- Every MVP plan MUST state a falsifiable **Kill / Pivot Criterion** (e.g., `"If < 15% of 30 pilot users complete Core Action twice in 14 days, stop v1.1 and interview drop-offs"`).

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Horizontal-Layer "MVP"**: Spending 3 weeks building a custom RBAC admin portal, dark mode, and notification preferences while the core user workflow does not yet work end-to-end.
- **Wishful 100%-Utilization Schedules**: Stuffing 20 engineer-days of features into a 20-day calendar with zero buffer for testing, bug fixes, or rollout.
- **Silent Scope Dropping**: Quietly omitting a stakeholder's pet feature instead of logging it transparently in `Next` or `Cut` with objective scoring.
- **Premature Scale Architecture**: Building multi-region Kafka microservices for 25 beta users instead of a modular monolith that ships in 10 days.
- **Security Corner-Cutting**: Shipping plaintext passwords, disabled auth checks, or shared cross-tenant tables as "temporary MVP shortcuts".

## Progressive References & Worked Example
- Vertical slicing rules, RICE scoring calibration, and concierge substitution catalog: [references/mvp-slicing-and-rice-matrix.md](references/mvp-slicing-and-rice-matrix.md)
- Complete worked example: [examples/saas-invoice-mvp-slice.md](examples/saas-invoice-mvp-slice.md)

### Reference: pm-mvp-scope-slicing/mvp-slicing-and-rice-matrix.md

# Vertical MVP Slicing & RICE Prioritization Matrix

## 1. Horizontal vs. Vertical Slicing Comparison
| Dimension | Horizontal Slice (Anti-Pattern) | Vertical Slice (Required Standard) |
| --- | --- | --- |
| Build Order | Full DB schema -> Full API -> Full UI -> Integration | 1 thin end-to-end flow (UI -> API -> DB -> Test) per milestone |
| Demo Readiness at Week 2 | Zero working user journeys; mockups & curl only | Real user can complete the primary job end-to-end |
| Risk Discovery | Integration & UX flaws discovered 2 days before launch | Highest-risk assumption tested with users in Week 1 |
| Deadline Slip Impact | Everything misses launch simultaneously | Core slice ships on time; secondary slices slip cleanly |

## 2. Calibrated RICE Scoring Scale
Compute `RICE = (Reach * Impact * Confidence) / Effort` using standardized anchors so scores stay comparable:
- **Reach**: Number of target users/accounts impacted per quarter (`integer`).
- **Impact**: `3.0` (Massive — enables core job), `2.0` (High), `1.0` (Medium), `0.5` (Low), `0.25` (Minimal).
- **Confidence**: `1.0` (Validated by live data/LOIs), `0.8` (Strong user interviews), `0.5` (Unvalidated internal hunch).
- **Effort**: Total cross-functional **person-weeks** (engineering + design + QA combined; minimum `0.25`).

## 3. Safe Concierge & Buy-vs-Build Substitutions for v0
| Feature Often Overbuilt in v0 | Fast v0 Substitute | Weeks Saved | When to Graduate to Custom Build |
| --- | --- | --- | --- |
| Custom auth & password reset | Managed auth (Clerk/Auth0/Supabase Auth) | 2–3 wks | Only if enterprise SSO pricing exceeds custom TCO |
| Full admin CRUD back-office | Seeded SQL/CLI scripts + read-only Retool/DB view | 2 wks | Once ops team exceeds 5 manual adjustments/day |
| Multi-tier automated billing UI | Stripe Payment Links / Checkout + webhook sync | 2–3 wks | Once > 50 paying orgs request self-serve proration |
| Real-time collaborative editing | Optimistic save + explicit conflict warning banner | 4–6 wks | When telemetry proves > 5% concurrent edit collisions |
| Custom PDF/report designer | Fixed clean HTML-to-PDF template with logo slot | 2 wks | When > 30% of paying accounts request layout changes |
| Native iOS + Android + Web | Responsive mobile-first PWA or single primary OS | 6–10 wks | After validating weekly retention on primary platform |

## 4. Non-Negotiable MVP Floor (Never Cut These)
Even in a 1-week beta, NEVER strip these four engineering invariants:
1. **Authentication & Tenant Isolation**: Every query scoped to verified `tenant_id` / `user_id` from session token.
2. **Automated Daily Backups**: Verified restore path so early adopters never lose entered work.
3. **Structured Error Telemetry**: Capturing 5xx traces and client crashes from Day 1.
4. **Core Flow Smoke Test**: At least one automated test covering the primary user journey end-to-end.

## 5. Release Gate & Promotion Criteria Template
- **Alpha -> Private Beta**: Core value loop passes E2E test; 0 P0 security flaws; 3 internal dogfood runs completed cleanly.
- **Private Beta (v0) -> Public v1.1**: `>= 20` active pilot users; `>= 35%` Week-2 retention on Core Action; qualitative top-3 friction list ranked.
- **Pivot / Kill Gate**: If `<= 10%` of invited pilot users finish Core Action even after 1 onboarding fix cycle, pause new feature coding and run 10 structured drop-off interviews.

---

## Skill: qa-e2e-playwright-cypress (07-testing-qa)

# Reliable Browser E2E Testing (Playwright & Cypress)

Automate critical user revenue and security journeys through real browsers while treating the UI purely through user-perceivable semantics, deterministic API seeding, and auto-retrying web assertions.

## Pre-Flight Inspection Gate

Before writing or stabilizing any browser E2E spec:

1. **Scope to High-Value Critical Journeys**: Confirm the target scenario crosses multiple layers (auth session, client state, API persistence, UI feedback) rather than duplicating logic already covered by fast unit or API integration tests.
2. **Audit Selector & Wait Hygiene**: Scan existing `e2e/` or `cypress/` specs for chained CSS class selectors (`.btn-primary > span:nth-child(2)`), XPath expressions, `waitForTimeout()`, `cy.wait(3000)`, or `networkidle` dependencies.
3. **Inspect Auth & Seed Endpoints**: Identify backend HTTP endpoints (`POST /api/test/seed`, `POST /auth/login`) capable of creating isolated per-test users, workspaces, and session cookies without walking the login UI repeatedly.
4. **Verify Runner Config & Artifact Storage**: Check `playwright.config.ts` or `cypress.config.ts` for explicit `baseURL`, retry policy (`retries: process.env.CI ? 2 : 0`), `trace: 'on-first-retry'`, and parallel worker isolation.

## Deterministic Execution Protocol

Execute these six stages when building or refactoring browser E2E suites:

1. **Authenticate Once via API Setup & `storageState`**:
   - Create a dedicated `auth.setup.ts` project (or Cypress `cy.session()`) that authenticates each role (`buyer`, `merchant`) through the real HTTP login endpoint and writes cookies/localStorage to `.auth/<role>.json`.
   - Mount pre-authenticated contexts per test project so login forms are tested once explicitly while downstream flows start immediately in-session.
2. **Query Exclusively via User-Facing Semantic Locators**:
   - Follow the locator hierarchy in [references/browser-e2e-reliability-guide.md](references/browser-e2e-reliability-guide.md): `getByRole(role, { name })` > `getByLabel()` > `getByPlaceholder()` / `getByText()` > explicit `data-testid` strictly when no accessible role or label exists.
   - Scope repeated list items using `.filter({ hasText })` or `.locator('article')` containers rather than positional indices (`.first()`, `.nth(2)`).
3. **Replace Every Fixed Delay with Web-First Assertions**:
   - Use auto-retrying matchers (`await expect(locator).toBeVisible()`, `toHaveText()`, `toHaveURL()`, or Cypress `.should(...)`) paired with awaited network intercepts (`page.waitForResponse` / `cy.intercept().as()`).
   - Never poll `.isVisible()` or `.textContent()` imperatively before asserting; imperative snapshots race client hydration and animation frames.
4. **Isolate Data Per Test & Stub Only Third-Party Boundaries**:
   - Provision fresh domain entities (unique cart/order IDs via API fixtures) per test so parallel workers never mutate shared rows.
   - Keep first-party frontend-to-backend calls real; intercept only external third-party vendors (payment iframe gateways, OAuth IdPs, map tiles) via `page.route()` / `cy.intercept()`.
5. **Compose Page Flows Through Fixtures, Not Deep Inheritance**:
   - Encapsulate reusable multi-step actions (`checkoutFlow.completeShipping(...)`) inside Playwright `test.extend` fixtures or focused Cypress custom commands without hiding assertions inside opaque helpers.
6. **Configure Trace-on-Retry & Parallel CI Sharding**:
   - Record full DOM snapshots, console logs, and network HARs on retry (`trace: 'on-first-retry'`, `screenshot: 'only-on-failure'`, `video: 'retain-on-failure'`).
   - Partition suites across CI runners (`--shard=1/4` ... `--shard=4/4`) using the `blob` reporter and merge unified HTML reports post-job.

## Quantitative & Structural Guardrails

- **Zero Fixed Sleeps**: `0` occurrences of `page.waitForTimeout`, `cy.wait(<ms>)`, or `new Promise(r => setTimeout(r, ...))` across all E2E spec files.
- **Semantic Locator Floor**: `>= 85%` of interactions resolve via ARIA roles, form labels, or visible text; `0` XPath selectors and `0` styling-class selectors (Tailwind/BEM utility classes).
- **Per-Spec Duration Budget**: Single E2E spec file `<= 45 s` wall time; total sharded CI job `<= 6 min` across parallel shards.
- **Retry Discipline**: `retries: 0` locally (expose instability immediately) and `retries: 2` maximum in CI with mandatory trace upload on every retried test.
- **Console & Error Hygiene**: Fail tests automatically on uncaught `pageerror` exceptions and unexpected HTTP `5xx` responses from first-party origins.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Adding `waitForTimeout(2000)` or `cy.wait(5000)` to paper over hydration, debounce, or async API latency.
- **Strictly Forbidden**: Relying on `waitUntil: 'networkidle'` in SPAs with WebSockets, SSE streams, analytics heartbeats, or polling intervals.
- **Strictly Forbidden**: Coupling tests to DOM tree depth or styling tokens (`div.flex.gap-4 > button:nth-of-type(2)` or `//div[@id='root']/main/section[3]`).
- **Strictly Forbidden**: Sharing one mutable test user or shopping cart across parallel workers so test A deletes rows needed by test B.
- **Strictly Forbidden**: Executing UI login clicks inside `beforeEach` of every spec instead of reusing API-seeded `storageState` / `cy.session`.

## Progressive References & Worked Example

- Locator hierarchy, auto-wait rules, route boundaries & CI sharding matrix: [references/browser-e2e-reliability-guide.md](references/browser-e2e-reliability-guide.md)
- Complete Playwright TypeScript config, API auth setup, checkout journey & sharded CI workflow: [examples/playwright-checkout-sharded-suite.md](examples/playwright-checkout-sharded-suite.md)

### Reference: qa-e2e-playwright-cypress/browser-e2e-reliability-guide.md

# Browser E2E Reliability & CI Sharding Reference Guide

## 1. Locator Resilience Hierarchy (Playwright & Cypress)

Always pick the highest tier applicable to the interactive control. Moving down tiers requires explicit justification.

| Priority | Locator Strategy | Playwright API | Cypress (`@testing-library/cypress`) | Resilience Rating |
| --- | --- | --- | --- | --- |
| **Tier 1 (Preferred)** | ARIA Role + Accessible Name | `page.getByRole('button', { name: 'Place order' })` | `cy.findByRole('button', { name: /place order/i })` | Survives CSS, DOM restructuring & framework upgrades |
| **Tier 2** | Form Label / Placeholder | `page.getByLabel('Shipping postal code')` | `cy.findByLabelText('Shipping postal code')` | Validates `<label for>` accessibility wiring simultaneously |
| **Tier 3** | Semantic Visible Copy / Alt | `page.getByText('Order #ORD-994 confirmed')` | `cy.findByText(/Order #ORD-994 confirmed/)` | Good for read-only banners, status badges, and images |
| **Tier 4 (Fallback)** | Dedicated Contract Test ID | `page.getByTestId('line-item-row-sku-42')` | `cy.get('[data-testid="line-item-row-sku-42"]')` | Use only for dynamic canvas/chart/table rows lacking unique roles |
| **Tier 5 (Banned)** | CSS Classes / Tree Paths / XPath | `.btn-indigo > span:nth-child(2)` | `cy.get('div.card > ul > li:eq(1)')` | **Prohibited** — breaks on routine styling or layout edits |

## 2. Synchronizing Async UI Transitions Without Sleeps

| Async Scenario | Fragile Anti-Pattern | Deterministic Web-First Replacement |
| --- | --- | --- |
| Form submit persists record and navigates | `click(); await waitForTimeout(1500);` | Start `const res = page.waitForResponse(r => r.url().endsWith('/orders') && r.request().method() === 'POST')` **before** clicking; await both `res` (`status() === 201`) and `expect(page).toHaveURL(/\/orders\/[\w-]+/)` |
| Debounced search table updates | `fill('macbook'); sleep(600); expect(rows)` | Assert the spinner disappears (`expect(spinner).toBeHidden()`) and the expected row appears (`expect(page.getByRole('row', { name: /MacBook/ })).toBeVisible()`) |
| Optimistic UI toggle settles | `click(); expect(await btn.isChecked()).toBe(true)` | `await expect(btn).toBeChecked()` (auto-retries until DOM stabilizes) |
| Hydration race on SSR page load | Immediate click before JS listeners attach | Assert interactive readiness (e.g., button enabled + network hydration complete or hydrated attribute) and rely on Playwright actionability checks |
| File download triggers async report | `click(); fs.existsSync(...)` | `const [download] = await Promise.all([page.waitForEvent('download'), btn.click()])` |

## 3. First-Party Fidelity vs Third-Party Boundary Stubbing

- **Never mock your own backend APIs** in E2E tests—doing so hides serialization mismatches, CORS headers, auth cookie flags (`SameSite`, `HttpOnly`), and database migration breaks.
- **Stub only external boundaries outside your deployment**:
  - Payment processor tokenization iframes / webhooks (`https://js.payments-vendor.example/**`).
  - Third-party OAuth identity providers when testing non-login flows.
  - External analytics beacons (`abort()` them to keep network logs clean and prevent timeout drag).
- Register a fixture-level listener asserting `0` uncaught `pageerror` events and `0` unexpected `>= 500` responses on `baseURL` origin during every test.

## 4. Playwright vs Cypress Architectural Decision Checkpoints

| Capability | Playwright Recommendation | Cypress Recommendation |
| --- | --- | --- |
| **Auth Session Caching** | `setup` project writing `storageState: '.auth/buyer.json'` | `cy.session([email, role], () => cy.request('POST', '/api/login', ...))` |
| **Multi-Tab / Multi-Origin / Multi-Role** | Native multi-`BrowserContext` (`browser.newContext({ storageState })`) in one test | `cy.origin()` for cross-origin redirects; avoid dual-user realtime chat tests |
| **Failure Forensics** | `trace: 'on-first-retry'` + `playwright show-trace trace.zip` | `screenshotOnRunFailure: true` + `video: true` (compress/upload only on failure) |
| **Parallel CI Execution** | Native `--shard=k/N` + `--reporter=blob` + `npx playwright merge-reports` | Matrix split via spec list or orchestrator (`cypress-split`) |
| **Deterministic Clock** | `await page.clock.install({ time: new Date('2026-04-15T12:00:00Z') })` | `cy.clock(Date.UTC(2026, 3, 15, 12, 0, 0), ['Date'])` |

## 5. Sharded CI Pipeline Checklist

1. Cache browser binaries keyed on exact `@playwright/test` version in `package-lock.json` (`npx playwright install --with-deps chromium`).
2. Start the production-built app (`npm run build && npm run start`), not a hot-reloading dev server (`vite dev` / `next dev`), to avoid on-demand compilation stalls causing timeouts.
3. Allocate workers cleanly (`workers: process.env.CI ? 2 : undefined`) so CPU contention never starves headless Chromium frames.
4. Upload `playwright-report/` and `test-results/**/trace.zip` with `if: always()` and a 7-day retention window so engineers debug failures without re-running locally.
5. Merge shard reports in a final fan-in job using `npx playwright merge-reports --reporter=html ./all-blob-reports` so PR reviewers inspect one unified report instead of 4 separate zip archives.

## 6. Fast Triage Matrix for Common E2E Failure Modes

| Failure Symptom | Likely Root Cause | Deterministic Fix |
| --- | --- | --- |
| `locator resolved to 2 elements` (Strict Mode error) | Ambiguous button/heading repeated across modals or rows | Narrow via `.getByRole('dialog')` or `.filter({ hasText: orderId })` |
| Click succeeds in trace, yet nothing happens | SSR hydration race — DOM rendered before click handler bound | Assert hydrated control readiness or await client API/ready marker before click |
| Works locally, times out in CI under `--shard` | Dev server compiling routes lazily or CPU oversubscription (`workers > vCPU`) | Serve pre-built production bundle and cap CI `workers: 2` |
| Intermittent `401` mid-suite | Shared session cookie revoked by another test clicking "Log out" | Isolate destructive logout tests in their own dedicated `test.use({ storageState: ... })` user |
| Action fails with `element is outside of the viewport` or animating | CSS transition shifting hit-target coordinates during click | Disable or reduce motion via `reducedMotion: 'reduce'` in Playwright `use` config |

---

## Skill: gh-actions-cicd (02-github-git-ops)

# GitHub Actions CI/CD Hardening (`gh-actions-cicd`)

Build deterministic, supply-chain-hardened `.github/workflows/*.yml` pipelines that execute with zero static cloud secrets, minimal token scopes, bounded runtime timeouts, and fast cache hit rates.

## Pre-Flight Inspection Gate

Before creating or modifying any workflow YAML under `.github/workflows/`:

1. **Inventory Triggers & Untrusted Inputs**: Inspect `on:` triggers (`pull_request`, `pull_request_target`, `workflow_dispatch`, `issue_comment`, `push`) and classify whether untrusted fork code or user-controlled strings (`issue.title`, `head_ref`, `comment.body`) enter the pipeline.
2. **Audit Action Pinning & Token Defaults**: Check every `uses:` reference for floating mutable tags (`@v4`, `@main`) and inspect whether top-level `permissions:` defaults to broad read/write tokens.
3. **Verify Cloud Auth & Runner Footprint**: Identify any static cloud credentials (`AWS_ACCESS_KEY_ID`, JSON service account keys) slated for migration to short-lived OIDC federation (`id-token: write`), and check existing lockfiles (`package-lock.json`, `pnpm-lock.yaml`, `uv.lock`, `Cargo.lock`) for deterministic cache keys.

## Deterministic Execution Protocol

Author or refactor every workflow through six mandatory hardening layers:

1. **Layer 1 — Top-Level Zero-Privilege Token & Concurrency Lock**:
   - Declare `permissions: {}` (or `permissions: { contents: read }`) at workflow root, then grant only the minimal per-job scopes (`id-token: write`, `packages: write`, `security-events: write`) strictly on jobs that need them.
   - Add `concurrency:` with `group: ${{ github.workflow }}-${{ github.event.pull_request.number || github.ref }}` and `cancel-in-progress: ${{ github.event_name == 'pull_request' }}` (never cancel in-flight production deploys on `main`).
2. **Layer 2 — Full 40-Character Commit SHA Pinning**:
   - Pin EVERY external action (`actions/*` and third-party) to an immutable 40-hex commit SHA accompanied by a trailing semver comment (`uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683 # v4.2.2`).
   - Pass `persist-credentials: false` to `actions/checkout` unless a subsequent step explicitly pushes git commits/tags.
3. **Layer 3 — Script-Injection Defense & Bounded Timeouts**:
   - Never interpolate `${{ github.event.* }}` untrusted strings directly inside `run:` shell commands; bind them through step `env:` variables and double-quote `"$VAR"` in POSIX bash with `shell: bash` and `set -euo pipefail`.
   - Set an explicit `timeout-minutes:` on every job (`10`–`20` min for unit/lint, `30` min max for builds/E2E) instead of GitHub's 360-minute default.
4. **Layer 4 — Deterministic Dependency Caching & Matrix Strategy**:
   - Key caches off OS + runtime version + `hashFiles('**/lockfile')`, install with strict frozen-lockfile flags (`npm ci`, `pnpm install --frozen-lockfile`, `uv sync --frozen`, `cargo test --locked`), and configure `strategy.fail-fast: false` on cross-OS matrices so all platform failures surface in one pass.
5. **Layer 5 — Keyless OIDC Cloud Federation**:
   - Replace static IAM keys with `permissions: { id-token: write, contents: read }` + environment protection rules (`environment: production`) and cloud role trust policies scoped to exact `repo:org/name:environment:production` subject claims (see [references/actions-hardening-and-oidc.md](references/actions-hardening-and-oidc.md)).
6. **Layer 6 — Artifact Hygiene & Static Validation**:
   - Bound every `actions/upload-artifact` step with explicit `retention-days:` (`5`–`14` days for CI diagnostics) and exclude `.env` or secret files.
   - Lint every modified workflow with `actionlint` (and `zizmor` if installed) and confirm exit code `0`.

## Quantitative & Structural Guardrails

- **100% Immutable SHA Pinning**: `0` mutable `@main`, `@master`, or floating `@vN` tags on external `uses:` lines across `.github/workflows/`.
- **Zero Static Cloud Secrets**: `0` long-lived cloud IAM access keys or service-account JSON blobs in workflows targeting AWS, GCP, or Azure—use OIDC federation exclusively.
- **Explicit Job Timeouts**: 100% of jobs declare `timeout-minutes <= 30` (never fall back to the 6-hour default that burns runner minutes on hung processes).
- **Minimal Token Scope**: Root workflow `permissions:` never grants `write-all` or implicit write access; `id-token: write` lives strictly on the deploy job with an explicit `environment:` gate.
- **Bounded Artifact Retention**: Every uploaded diagnostic/coverage artifact specifies `retention-days <= 14` (`<= 90` only for signed release bundles).

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Checking out untrusted fork head code inside a `pull_request_target` workflow that holds write tokens or repository secrets (classic pwn-request vulnerability).
- **Strictly Forbidden**: Interpolating `${{ github.event.pull_request.title }}`, `${{ github.head_ref }}`, or `${{ github.event.comment.body }}` directly inside a `run:` shell script.
- **Strictly Forbidden**: Canceling concurrent production deployment jobs (`cancel-in-progress: true` on `push: branches: [main]` deploy pipelines), which leaves cloud state half-applied.
- **Strictly Forbidden**: Running `npm install` or `pip install` without lockfile enforcement (`--frozen-lockfile` / `npm ci` / `--require-hashes`), breaking reproducible builds.
- **Strictly Forbidden**: Uploading entire workspace directories (`.` or `**/*`) as build artifacts, risking accidental `.git` credential or `.env` exposure.

## Progressive References & Worked Example

- SHA-pinning rules, OIDC trust-policy claims, injection defenses, and `actionlint` checks: [references/actions-hardening-and-oidc.md](references/actions-hardening-and-oidc.md)
- Complete hardened CI matrix + AWS OIDC deployment workflow with validation log: [examples/hardened-ci-oidc-deploy.md](examples/hardened-ci-oidc-deploy.md)

### Reference: gh-actions-cicd/actions-hardening-and-oidc.md

# GitHub Actions Supply-Chain Hardening & OIDC Federation Reference

## 1. Workflow Security Threat & Defense Matrix

| Threat Vector | Vulnerable Pattern | Hardened Control |
| --- | --- | --- |
| Mutable tag hijack | `uses: third-party/action@v2` | Pin to 40-char commit SHA + version comment (`@<40-hex-sha> # v2.4.1`) |
| Shell script injection | `run: echo "${{ github.event.issue.title }}"` | Pass via `env: ISSUE_TITLE: ${{ github.event.issue.title }}` and quote `"$ISSUE_TITLE"` |
| Fork pwn-request exploit | `on: pull_request_target` + `actions/checkout` of PR head + `npm test` | Never execute untrusted PR code under `pull_request_target`; use `pull_request` (read-only token, zero secrets) |
| Over-privileged token | Omitting `permissions:` (defaults to read/write in legacy repos) | Set workflow-level `permissions: {}` and grant minimal job-level scopes only |
| Leaked git credential | Default `actions/checkout` (`persist-credentials: true`) | Set `with: persist-credentials: false` on every read-only CI checkout |
| Static IAM key theft | Long-lived cloud keys stored as repo secrets | Use `permissions: { id-token: write }` + OIDC role scoped to `repo:org/repo:environment:prod` |
| Hung job billing drain | Omitting `timeout-minutes` (defaults to 360 minutes) | Declare `timeout-minutes: 15` on CI jobs and `timeout-minutes: 20` on deploys |

## 2. Least-Privilege `permissions:` Scope Guide

| Job Archetype | Exact Required `permissions:` Block |
| --- | --- |
| Lint, typecheck, unit tests | `contents: read` |
| PR comment / coverage summary bot | `contents: read`, `pull-requests: write` |
| SARIF code scanning upload | `contents: read`, `security-events: write` |
| OCI container publish to GHCR | `contents: read`, `packages: write`, `attestations: write`, `id-token: write` |
| AWS / GCP / Azure OIDC deploy | `contents: read`, `id-token: write` (paired with protected `environment:`) |

## 3. OIDC Subject Claim Scoping (AWS & GCP)

Restrict the cloud IAM trust policy to an exact repository and protected deployment environment—never wildcard `repo:my-org/*`:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Federated": "arn:aws:iam::123456789012:oidc-provider/token.actions.githubusercontent.com"
      },
      "Action": "sts:AssumeRoleWithWebIdentity",
      "Condition": {
        "StringEquals": {
          "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
          "token.actions.githubusercontent.com:sub": "repo:acme/payments-api:environment:production"
        }
      }
    }
  ]
}
```

For Google Cloud Workload Identity Federation, enforce matching CEL attribute conditions:
`assertion.repository == 'acme/payments-api' && assertion.environment == 'production'`.

## 4. Concurrency & Caching Decision Rules

| Trigger Type | `cancel-in-progress` Value | Rationale |
| --- | --- | --- |
| `pull_request` CI checks | `true` | Immediately frees runners when author pushes a newer commit |
| `push` to `main` (CI tests) | `false` | Preserves per-commit test history for bisect attribution |
| Production / staging deploy | `false` | Serializes rollouts cleanly without aborting Terraform/Helm mid-apply |

Deterministic cache key formula:
`key: ${{ runner.os }}-node-${{ matrix.node }}-${{ hashFiles('**/package-lock.json') }}`

Always run lockfile-strict installers:
- Node (npm): `npm ci --ignore-scripts` (or `npm ci` when lifecycle builds are audited)
- Node (pnpm): `pnpm install --frozen-lockfile`
- Python (`uv`): `uv sync --frozen`
- Go: `go test -race ./...` (Go checksum database verified via `go.sum`)
- Rust: `cargo test --locked`

## 5. Static Workflow Verification Commands

```bash
# Resolve exact 40-char commit SHA for an action tag before pinning
gh api repos/actions/checkout/git/ref/tags/v4.2.2 --jq '.object.sha'

# Validate workflow syntax, expressions, shellcheck integration, and matrix typing
actionlint -color .github/workflows/*.yml

# Audit supply-chain security findings (unpinned actions, template injection, excessive permissions)
zizmor .github/workflows/
```

---

## Skill: doc-rfc-adr-decisions (16-docs-architecture)

# RFC & ADR Architecture Decision Author

## Pre-Flight Inspection Gate
1. Scan `docs/adr/`, `docs/rfcs/`, or `architecture/` to read the highest existing sequential ID (e.g., `ADR-0014`) and status taxonomy (`Proposed`, `Accepted`, `Deprecated`, `Superseded`).
2. Inspect the current codebase manifests, infrastructure configs, and incident tickets referenced by the proposal so claims cite verified line paths and metrics.
3. Confirm decision authority: identify the DRI (Directly Responsible Individual), required approvers, and review deadline before drafting.

## Deterministic Execution Protocol
1. **Assign Immutable Metadata Header**: Allocate the next zero-padded identifier (`ADR-NNNN` or `RFC-NNNN`), UTC date, `Status`, `Deciders`, and bidirectional `Supersedes` / `Superseded-by` links.
2. **Frame the Problem Without Premature Solutions**: Quantify the operational or engineering constraint driving the decision (latency ceiling, cost overrun, team coupling, compliance obligation) using measurable baselines.
3. **Evaluate At Least 3 Distinct Options**: Document the status quo ("Do Nothing"), the recommended design, and at least one viable alternative with concrete latency, migration effort, and failure-blast-radius comparisons.
4. **Declare Explicit Reversal & Rollback Triggers**: Specify the exact measurable conditions (error rate threshold, p99 degradation, cost cap) that force revisiting or reverting the decision.
5. **Attach Concrete Consequences & Ownership**: Separate positive gains, negative operational taxes, and dated follow-up tasks with named owners so accepted decisions translate into scheduled engineering work.

## Quantitative & Structural Guardrails
- Never modify the historical rationale of an `Accepted` ADR; record reversals only by publishing a newer ADR that sets `Supersedes: ADR-NNNN` and flipping the older record's status line to `Superseded by ADR-MMMM`.
- Every RFC/ADR MUST compare `>= 3` options (including maintaining status quo) across `>= 4` quantitative criteria (engineering weeks, runtime overhead, operational toil, reversibility).
- Decision drivers MUST be capped at `<= 5` prioritized bullets so reviewers can spot conflicting goals immediately.
- Open questions inside a `Proposed` RFC MUST each carry an owner and target resolution date; zero unresolved blockers may remain when transitioning status to `Accepted`.
- Target length: `60–140` lines for an ADR and `150–350` lines for a multi-team RFC; move raw benchmark dumps into linked appendices.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Disguised Advocacy Memo**: Listing two absurd strawman options alongside one fleshed-out favorite instead of steelmanning realistic alternatives.
- **Silent History Rewriting**: Editing an old accepted ADR's recommendation in place, destroying institutional memory of why legacy systems exist.
- **Vague Cost Claims**: Writing "negligible latency impact" or "easy to maintain" without p95 millisecond budgets, engineer-week estimates, or on-call burden counts.
- **Orphaned Decisions**: Marking an RFC `Accepted` without updating the index table (`docs/adr/README.md`) or linking implementation tracking issues.
- **Missing Non-Goals**: Failing to state what the proposal deliberately leaves out, inviting scope creep during async review comments.

## Progressive References & Worked Example
- ADR/RFC schema, status lifecycle, and review checklist: [references/adr-rfc-governance.md](references/adr-rfc-governance.md)
- Complete worked example: [examples/adr-event-bus-migration.md](examples/adr-event-bus-migration.md)

### Reference: doc-rfc-adr-decisions/adr-rfc-governance.md

# ADR & RFC Governance Playbook

## 1. Document Type Selection Matrix
| Attribute | Architecture Decision Record (ADR) | Request for Comments (RFC) |
| --- | --- | --- |
| Primary Audience | Current & future repo maintainers | Cross-functional teams & staff reviewers |
| Typical Lifecycle | Drafted alongside PR, frozen once Accepted | Async comment window (5–10 business days) |
| Scope | Single cohesive technical decision | Multi-service design, protocol, or org shift |
| Length Budget | 60–140 lines (single screen scannable) | 150–350 lines + benchmark appendix |
| Storage Path | `docs/adr/NNNN-kebab-title.md` | `docs/rfcs/NNNN-kebab-title.md` |
| Supersession | Never deleted; marked `Superseded by` | Outcome summarized into 1+ final ADRs |

## 2. Mandatory Status State Machine
1. `Proposed`: Under review; comments open; implementation MUST NOT merge to default branch unless behind a disabled feature flag.
2. `Accepted`: Approved by designated deciders; immutable rationale; implementation proceeds.
3. `Rejected`: Explicitly declined with recorded reasoning so teams do not re-propose the same dead end 12 months later.
4. `Deprecated`: Still present in legacy systems, but forbidden for newly created services or modules.
5. `Superseded`: Replaced by a newer numbered record; header MUST contain a clickable relative link to the successor file.

## 3. Quantitative Tradeoff Rubric
Score each candidate option on a strict 1–5 scale backed by concrete numbers:
- **Reversibility (Type 1 vs Type 2 Door)**:
  - `5`: Reversible via config flag in `< 15 min` with zero schema changes.
  - `3`: Reversible via dual-write migration over `1–2 sprints`.
  - `1`: One-way door requiring breaking client contract changes or full data backfill.
- **Operational Toil**: Measure expected on-call pages/quarter, stateful components added, and upgrade cadence.
- **Latency & Throughput Budget**: Cite measured or calculated p50/p99 latency overhead in milliseconds and peak RPS ceiling.
- **Total Cost of Ownership (12-Month)**: Combine cloud infrastructure spend (USD/month) + initial build weeks + recurring maintenance hours/month.

## 4. Pre-Approval Review Gate Checklist
- [ ] Sequential ID verified against `docs/adr/README.md` with zero duplicate numbers.
- [ ] Problem statement cites at least two verified internal metrics, logs, or incident postmortems.
- [ ] Status quo option is analyzed honestly, including what happens if growth reaches 3x current load.
- [ ] Security, PII, and multi-tenant isolation boundaries are explicitly addressed (or marked N/A with rationale).
- [ ] Rollback procedure is testable and specifies exact alert thresholds that trigger abort.
- [ ] Every negative consequence has either an accepted-risk sign-off or a linked mitigation ticket.
- [ ] Index file `docs/adr/README.md` is updated in the same commit as the new ADR/RFC.

## 5. Async RFC Review Cadence
- **Day 0**: Publish PR with RFC draft; tag DRI, domain reviewers, and affected downstream consumers.
- **Days 1–4**: Collect inline technical objections; resolve clarifications by updating the document and summarizing deltas in PR comments.
- **Day 5**: Hold a timeboxed 30-minute synchronous review ONLY for unresolved blocking disagreements.
- **Day 6**: Finalize status to `Accepted` or `Rejected`, freeze text, and create follow-up implementation milestones.

