# OmniBoost v2.0.0 — Knowledge Pack (productivity)

Upload this file to your ChatGPT Custom GPT / ChatGPT Project / Claude Project knowledge base alongside the companion instructions file. Contains complete protocols and deep reference playbooks for **14 curated skills**.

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

## Skill: prod-legacy-code-refactoring (20-productivity-career)

# Safe Legacy Code Refactoring Engineer

## Pre-Flight Inspection Gate
1. Verify test coverage around the exact target module BEFORE touching a single production line — if unit/integration coverage is `0%`, writing characterization tests is MANDATORY Step 1.
2. Map all inbound callers (`rg "<symbolName>"`), implicit side effects (global mutable state, env vars, hidden DB writes, reflection/dynamic imports), and external wire contracts (JSON keys, HTTP status codes, exit codes) that MUST remain identical.
3. Confirm whether the refactor is **strictly behavior-preserving** (same outputs & edge quirks) or intentionally changing behavior — NEVER mix behavior changes and structural refactors in the same commit!

## Deterministic Execution Protocol
1. **Lock Existing Behavior With Characterization Tests First**: Capture the legacy module's current real outputs across normal, boundary, and quirky inputs (Golden Master / snapshot assertions) and verify tests pass `100%` BEFORE refactoring.
2. **Introduce Minimal Testable Seams Without Rewriting Core Logic**: Break hard-coded globals (`Date.now()`, `Math.random()`, direct `fetch()`/`fs` calls, static DB singletons) via thin constructor/parameter dependency injection with backward-compatible defaults so existing callers keep working untouched.
3. **Apply Strangler Fig or Branch-by-Abstraction in Tiny Atomic Steps**: Extract one cohesive helper/service at a time (`<= 3` files per commit), run the full characterization + typecheck suite after EVERY extraction, and keep `main` shippable after every single commit.
4. **Shadow-Verify High-Risk Replacements (Scientist Pattern)**: For critical billing, pricing, or permission logic, run the old and new implementations side-by-side in shadow mode (returning old output while logging any diff mismatches) until `0` mismatches occur over real traffic before flipping the primary path.
5. **Delete Dead Code Cleanly Only After Cutover Proof**: Remove legacy branches, compatibility shims, and feature flags in a dedicated final cleanup PR once production metrics confirm zero remaining legacy invocations.

## Quantitative & Structural Guardrails
- `0` production lines refactored before a green baseline test command is observed and recorded.
- Strictly separate **Pure Refactor Commits** (zero intentional behavior changes) from **Feature / Bugfix Commits** so `git bisect` and reviewers can verify behavioral invariance cleanly.
- Cap each incremental refactor PR/cycle at `<= 300` changed lines across `<= 5` files; decompose multi-thousand-line God classes across sequential safe milestones rather than one unreviewable mega-PR.
- Preserve `100%` of public signatures, serialized field names, error types, and quirk compatibility until downstream callers are proven migrated.
- Every refactor cycle MUST leave cyclomatic complexity, duplication, or coupling demonstrably lower while keeping test runtime stable.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Big-Bang Rewrite Hubris**: Throwing away a battle-tested 5-year-old module to rewrite it "cleanly from scratch" in a 4-week unmerged branch, silently dropping 37 obscure production edge cases.
- **Refactoring Without a Safety Net**: Rearranging untested 800-line business logic based on "visual inspection" and hoping callers don't break.
- **Trojan Horse Commits**: Sneaking a subtle business-logic tweak inside a 600-line file-rename/reformat PR where reviewers cannot spot it.
- **Premature Abstraction Over-Engineering**: Replacing one readable 90-line function with 7 single-implementation `AbstractFactoryStrategyManager` classes.
- **Half-Finished Dual Paths Left Forever**: Introducing a new Strangler Fig module and never deleting the old path, doubling permanent maintenance burden.

## Progressive References & Worked Example
- Feathers seam techniques, Strangler Fig steps, and Scientist shadow-diff checklist: [references/safe-legacy-refactoring-playbook.md](references/safe-legacy-refactoring-playbook.md)
- Complete worked example: [examples/god-function-seam-and-extract.md](examples/god-function-seam-and-extract.md)

### Reference: prod-legacy-code-refactoring/safe-legacy-refactoring-playbook.md

# Safe Legacy Refactoring & Strangler Fig Playbook

## 1. Characterization Test (Golden Master) Protocol
When legacy code has zero tests and messy logic:
1. Identify the narrowest callable boundary (`function`, HTTP handler, CLI subcommand).
2. Feed a diverse matrix of `15–30` inputs (normal cases, null/empty, negative numbers, boundary dates, error cases).
3. Assert the **exact current observed output** (even quirky rounding or legacy formatting) without assuming it is "right".
4. Once green, treat this characterization suite as an ironclad regression lock throughout structural extraction.

## 2. Five Minimal Dependency-Breaking Seam Techniques
| Legacy Coupling Blocker | Minimal Safe Seam | Backward-Compatible Default |
| --- | --- | --- |
| Direct `new Date()` / `time.time()` | Add optional `clock = () => new Date()` parameter | Existing callers pass nothing and behave identically |
| Direct `fetch()` / HTTP client call | Extract tiny `httpGet` collaborator argument | Default points to real `fetch` |
| Static DB singleton (`db.query(...)`) | Pass optional `repo = defaultRepo` object | Unit tests inject in-memory map fake; prod uses real DB |
| Hard-coded `process.env.FOO` scattered everywhere | Parse once into a passed `config` struct at module edge | Default reads `process.env` at top-level wrapper |
| 600-line God function mixing I/O + pure math | Extract pure calculation helpers first (`Extract Function`) | Keep original outer function orchestrating I/O + calling pure helpers |

## 3. Strangler Fig vs. Branch-by-Abstraction Decision Matrix
| Pattern | Best When | Rollout Mechanism | Final Cleanup Gate |
| --- | --- | --- | --- |
| **Strangler Fig** | Replacing whole routes, endpoints, or legacy services | Edge router / facade redirects 1 route at a time to new service | Decommission old service when legacy hits `0` requests/14d |
| **Branch by Abstraction** | Swapping an internal library/ORM/algorithm in a monolith | Define thin interface -> wrap old -> build new -> flip flag | Delete interface wrapper & old impl once new holds 100% cleanly |
| **Scientist Shadow Diff** | High-stakes billing, pricing, tax, or auth logic | Run old (authoritative) + new (shadow async), log diffs | Promote new only after `>= 7` days with `0` unexplained diffs |

## 4. Commit Hygiene & Reviewability Budget
Split multi-step refactors into independently reviewable commits in this strict order:
1. `test(legacy): add characterization tests locking current pricing behavior` (0 prod lines touched)
2. `refactor(legacy): inject clock & repository seams with default fallbacks` (behavior identical)
3. `refactor(legacy): extract pure discount & tax calculators from processOrder` (behavior identical)
4. `feat/fix(pricing): fix rounding edge case on split coupons` (isolated behavior delta + explicit unit test!)
5. `chore(legacy): remove deprecated compat shim after 100% migration`

## 5. Pre-Merge Legacy Refactor Gate Checklist
- [ ] Baseline characterization tests existed and passed BEFORE any structural edit.
- [ ] Zero behavior changes mixed into structural refactor commits.
- [ ] All public exports, serialized JSON keys, and error codes verified unchanged.
- [ ] Every introduced feature flag or compat shim has a linked removal ticket and date.
- [ ] Full existing suite + linter + typechecker pass with exit code `0`.

---

## Skill: prod-codebase-archaeology (20-productivity-career)

# Codebase Archaeology & Forensic Mapping Analyst

## Pre-Flight Inspection Gate
1. Operate in **strictly read-only reconnaissance mode**: NEVER modify source files, lockfiles, or git history while building the forensic map.
2. Inspect repository root metadata first (`package.json`, `pyproject.toml`, `go.mod`, `Cargo.toml`, `Dockerfile`, `docker-compose.yml`, `.github/workflows/`, `Makefile`) to determine true build/runtime entry points instead of trusting stale `README.md` prose.
3. Verify Git history depth (`git rev-list --count HEAD`); note clearly if inspecting a shallow clone where churn/blame forensics are truncated.

## Deterministic Execution Protocol
1. **Locate True Execution Entry Points & Runtime Boundaries**: Trace from process entry (`Dockerfile CMD`, `package.json scripts/main`, `main.go`, `wsgi.py`, cron/Lambda handlers) inward to routers, queues, DB connections, and outbound external APIs.
2. **Run Git Churn × Complexity Hotspot Forensics**: Identify the top `10–15` files combining highest recent commit frequency (`git log --since="6 months ago" --name-only`) with largest line count and multi-author coupling — that exact intersection reveals the repo's real architectural load-bearing walls and defect magnets.
3. **Trace 2–3 Critical End-to-End Business Flows With Exact `file:line` Citations**: Follow concrete runtime chains (e.g., Auth verification -> Core write path -> Background worker) recording exact files, symbols, tables read/written, and hidden side effects (monkey patches, global middleware, signals/triggers).
4. **Surface Implicit Contracts, Temporal Coupling & Ghost Code**: Run `git log -S` / `git blame` on surprising invariants to understand *why* strange guardrails exist (Chesterton's Fence!), flag co-changing file pairs, and separate live modules from unreferenced dead code.
5. **Deliver a Single Scannable Forensic Dossier**: Output a compact Architecture Reality Map (`Mermaid` topology + Entry-Point Table + Top Hotspots + Hidden Traps / Chesterton's Fences + Safe First Intervention Targets).

## Quantitative & Structural Guardrails
- `100%` of file paths, symbol names, table names, and git commit references in the archaeology report MUST be observed directly via read/search/git commands — zero inferred or guessed filenames.
- Distinguish **Verified Runtime Facts** (observed in code/CI/Docker) from **Unverified Hypotheses** (marked `[INFERRED — VERIFY AT RUNTIME]`, e.g., dynamic reflection or prod env flags).
- Always investigate **Chesterton's Fence** via `git log -n 3 -p <file>` before labeling weird legacy code "useless" or "safe to delete".
- Limit hotspot analysis to the top `10–15` highest-churn/largest files so the reader sees critical leverage points instead of an unreadable 500-file dump.
- Keep the final forensic dossier compact (`<= 220` lines) with clickable file references and a `<= 15`-node Mermaid runtime map.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Trusting Stale READMEs Over Code**: Repeating outdated 2022 README architecture claims when `Dockerfile` and CI actually boot a completely different service directory.
- **Premature Deletion Without Blame Context**: Recommending deletion of an odd sleep, retry, or null-check without checking `git log -S` to discover it prevents a known third-party API race condition.
- **Reading Files Alphabetically From `a.ts`**: Wasting context reading 40 trivial utility files instead of tracing outward from real entry points and top churn hotspots.
- **Confusing Static Imports With Live Reachability**: Missing dynamic plugin loaders, cron jobs, DB triggers, or webhook routes registered via string reflection.
- **Jumping Into Edits Mid-Discovery**: Modifying files before understanding downstream callers, shared mutable tables, and test-harness invariants.

## Progressive References & Worked Example
- Forensic git/ripgrep one-liner toolkit, hotspot matrix, and Chesterton's Fence protocol: [references/codebase-forensics-toolkit.md](references/codebase-forensics-toolkit.md)
- Complete worked example: [examples/legacy-monolith-archaeology-dossier.md](examples/legacy-monolith-archaeology-dossier.md)

### Reference: prod-codebase-archaeology/codebase-forensics-toolkit.md

# Codebase Archaeology & Git Forensics Command Toolkit

## 1. Five-Minute Reconnaissance Command Sequence
Run these read-only inspection commands in exact order when inheriting any unknown repository:
| Step | Goal | Command (POSIX / Git) | What It Reveals |
| --- | --- | --- | --- |
| 1 | True runtime & CI truth | Inspect `Dockerfile`, `Makefile`, `.github/workflows/*.yml`, `package.json` | Real commands that build, test, and run prod |
| 2 | High-churn defect magnets | `git log --since="180 days ago" --format=format: --name-only \| sort \| uniq -c \| sort -nr \| head -n 20` | Exact files touched most often by bugs & features |
| 3 | Largest complexity sinks | Sort source files by line count (excluding `lock` / `dist` / `vendor`) | Monolithic God files needing seam extraction |
| 4 | Bus-factor & ownership | `git shortlog -sn --since="1 year ago"` + `CODEOWNERS` | Who holds institutional memory per subsystem |
| 5 | External I/O & secret seams | `rg "(process\.env\|os\.environ\|os\.Getenv\|http://\|https://)" src/` | Hidden external APIs, env flags, and implicit config |

## 2. Temporal Coupling & Chesterton's Fence Forensics
- **Temporal Coupling Check**: Find files that repeatedly change together in the same commits (`git log --name-only --pretty=format:"---" -n 200`). If `billing/calc.ts` and `reports/export.ts` change together in 80% of commits despite zero direct imports, they share hidden duplicated business rules!
- **Chesterton's Fence Check**: Before questioning a bizarre conditional or magic constant:
  1. Run `git log -S "<weird_constant>" -p -n 2` to retrieve the exact commit message, PR number, and incident ticket that introduced it.
  2. Document the discovered rationale in your dossier (`"DO NOT REMOVE: guards Stripe v2023 webhook replay race — see commit a1b2c3d"`).

## 3. Hidden Control-Flow Surfaces Frequently Missed by Static Scans
Check all 6 implicit execution surfaces in every archaeology audit:
1. **Database Triggers & Stored Procedures**: Search `migrations/` for `CREATE TRIGGER`, `CREATE FUNCTION`, `ON DELETE CASCADE`.
2. **Global Middleware / Monkey Patches / Interceptors**: Inspect app bootstrap (`app.use`, Axios interceptors, Django `MIDDLEWARE`, Rails `before_action`).
3. **Scheduled Jobs & Queue Consumers**: Search `cron`, `celery`, `bullmq`, `sqs`, `EventBridge`, Kubernetes `CronJob` YAML.
4. **Feature Flags & Runtime Config**: Search `LAUNCHDARKLY`, `flag`, `FEATURE_`, `process.env` toggles altering live branches.
5. **Dynamic / Reflection Registration**: Auto-loaded route folders, decorator registries, `importlib.import_module`, `require(dynamicPath)`.
6. **Shared Persistence Coupling**: Two "independent" services reading/writing the exact same database table directly.

## 4. Hotspot Risk Quadrant Classification
| Churn (6 mo) | File Size / Complexity | Classification | Strategic Action |
| --- | --- | --- | --- |
| **High** | **High** | **Red Hotspot (Active Pain)** | Top priority for characterization tests & modular seams |
| **Low** | **High** | **Stable Legacy Fossil** | Leave untouched unless business rules force changes! |
| **High** | **Low** | **Config / Registry Hub** | Check if data-driven registry or codegen cuts churn |
| **Low** | **Low** | **Healthy Leaf Module** | Zero intervention needed |

## 5. Archaeology Dossier Quality Gate
- [ ] Zero source files modified during reconnaissance.
- [ ] Every cited path, entry point, and table verified directly from source/CI (not README hearsay).
- [ ] Top 5–10 Churn × Size hotspots tabulated with bus-factor and coupling notes.
- [ ] At least 2 non-obvious Chesterton's Fences documented with commit SHAs.
- [ ] Concrete ranked list of "Safe First Refactors" vs. "Do-Not-Touch Fossils".

---

## Skill: career-resume-github-portfolio (20-productivity-career)

# Technical Resume & GitHub Portfolio Strategist

## Pre-Flight Inspection Gate
1. Collect the candidate's real raw facts: current resume/CV, actual GitHub repositories/commits, internships/work roles, real shipped artifacts, and 1–3 target job descriptions (`New Grad SWE`, `Backend Engineer`, `ML Engineer`, `DevOps/SRE`).
2. Extract ONLY true, defensible skills and achievements — NEVER invent percentages (`"improved latency by 47%"`), fake user counts, or unlisted tools. Where a metric is missing, insert an explicit bracketed prompt (`[INSERT MEASURED % OR BEFORE->AFTER MS]`) and ask the candidate to measure or recall it.
3. Verify formatting constraints: 1-page ceiling for `< 8` years experience (2 pages max for Staff/Senior `8+` years), single-column ATS-parseable layout, zero tables/graphics/skill-progress bars that scramble resume parsers.

## Deterministic Execution Protocol
1. **Align Skills & Section Hierarchy to Target Role**: Order sections by strongest signal (`Experience -> Projects -> Skills -> Education` for professionals; `Education -> Experience -> Projects -> Skills` for students/new grads) and mirror exact truthful keywords from target job descriptions inside grouped skill categories (`Languages`, `Frameworks`, `Data & Infra`).
2. **Rewrite Every Bullet Using the Google XYZ Formula**: Transform duty-based descriptions (`"Worked on backend APIs"`) into `Accomplished [X concrete outcome], measured by [Y real metric/scale], by doing [Z specific technical mechanism]` — starting every bullet with a strong past/present engineering verb (`Engineered`, `Reduced`, `Automated`, `Migrated`, `Eliminated`).
3. **Eliminate Fluff & Generic Clone Projects**: Replace tutorial clones (`"Todo App"`, `"Netflix UI Clone"`) with 2–4 deployed, tested, non-trivial engineering projects showing architecture tradeoffs, CI verification, live demo/benchmarks, and real problem ownership.
4. **Audit GitHub Profile & Top 6 Pinned Repositories**: Configure a crisp 8-line profile README, pin 4–6 flagship repositories matching the target role, ensure every pinned repo has a 1-sentence description, relevant topics, visual screenshot/GIF, architecture diagram, and passing CI badge.
5. **Run the 6-Second Recruiter & ATS Verification Pass**: Audit scannability (`<= 2` lines per bullet, bolded core tech or key delta sparingly, clean reverse-chronological dates, zero typos, zero clickable-link breaks).

## Quantitative & Structural Guardrails
- Strictly `1 page` for students, new grads, and engineers with `< 8` years of experience; `<= 2` pages max for `8+` years.
- Limit bullets to `3–5` per recent work role and `2–3` per featured project; keep every single bullet `<= 2` lines (`18–32` words) to pass the 6-second recruiter scan.
- `0` fabricated percentages, user numbers, or revenue figures — ALWAYS mark unmeasured deltas with `[MEASURE: before -> after]` or use verifiable structural scope (`"across 14 REST endpoints"`, `"covering 94 unit/integration tests"`, `"eliminating 3 manual deploy steps"`).
- `0` subjective self-ratings (`"Python: 4/5 stars"`, `"90% proficient in React"`), multi-column graphic templates, headshots (for US/UK/global tech ATS), or `"Objective: Seeking a challenging role..."` filler paragraphs.
- `100%` of technical skills listed in the Skills block MUST appear naturally inside at least one Experience or Project bullet proving real usage (zero keyword-stuffing dumps!).

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Fabricated AI Metrics**: Hallucinating `"Boosted user engagement by 63% and saved $240k/year"` on a college hackathon project, which instantly gets exposed and rejected during technical screening.
- **Duty-List Bullets**: Writing `"Responsible for developing React components and fixing bugs"` with zero scope, mechanism, or verifiable engineering complexity.
- **Visual ATS-Killer Templates**: Using two-column Canva infographics, icons instead of text headers, or progress bars that parse into garbled plain text in Greenhouse/Lever/Workday.
- **Ghost GitHub Pins**: Linking a GitHub profile on the resume whose pinned repos are forked tutorials with empty READMEs and broken setup commands.
- **Unbacked Tech-Stack Word Clouds**: Listing 45 languages/tools (`Kubernetes, Rust, Blockchain, TensorFlow, Cobol...`) when the candidate cannot answer a basic interview question on half of them.

## Progressive References & Worked Example
- XYZ bullet calibration formulas, truthful quantification patterns, and GitHub pin checklist: [references/ats-resume-and-github-rubric.md](references/ats-resume-and-github-rubric.md)
- Complete worked example: [examples/backend-resume-and-github-rewrite.md](examples/backend-resume-and-github-rewrite.md)

### Reference: career-resume-github-portfolio/ats-resume-and-github-rubric.md

# ATS-Safe Technical Resume & GitHub Portfolio Rubric

## 1. Truthful Quantification Patterns (When You Lack Corporate Revenue Numbers)
Students and engineers often think they have "no metrics" — use these 100% verifiable, measurable engineering proxies instead of fabricating percentages:
| Weak Unquantified Claim | Truthful Verifiable Engineering Proxy (Measure Locally!) |
| --- | --- |
| "Made API faster" | Run `k6`/`wrk` locally: `"Cut p95 response time from 410ms to 38ms on 50k seeded rows via composite B-tree index"` |
| "Wrote good tests" | Read test runner output: `"Achieved 88% branch coverage across 64 automated integration & unit tests in GitHub Actions"` |
| "Built a scalable backend" | State exact load/data scale: `"Processed 12,000 webhook events/min in local load benchmark with 0 dropped jobs"` |
| "Improved code quality" | Count real artifacts: `"Reduced Docker image size from 1.1 GB to 118 MB via multi-stage Alpine build"` |
| "Built a CLI tool" | Measure exact scope: `"Shipped zero-dependency Node.js CLI validating 202 Markdown skills across 6 automated checks in < 1.2s"` |
| "Helped team ship faster" | Count manual steps removed: `"Automated lint, schema validation, and release tagging in CI, eliminating 5 manual pre-release checks"` |

## 2. Weak Duty Bullet -> Strong XYZ Bullet Transformations
| Weak Bullet (Avoid) | Strong XYZ Engineering Bullet |
| --- | --- |
| "Worked on authentication for web app" | "Implemented JWT access/refresh rotation and role-based middleware across 18 REST routes, closing 4 IDOR access gaps verified by integration tests." |
| "Used Docker and GitHub Actions for CI/CD" | "Built multi-stage non-root Docker pipeline and GitHub Actions matrix (Node 20/22), shrinking image size 78% (890 MB -> 195 MB) and catching regressions pre-merge." |
| "Built ML model to classify support tickets" | "Trained leakage-free TF-IDF + LightGBM ticket router across 14,500 labeled tickets, raising macro-F1 from 0.71 baseline to 0.84 with < 12ms CPU inference." |
| "Helped fix database performance bugs" | "Eliminated 6 N+1 ORM queries on order-history endpoints using batch eager loading and `EXPLAIN ANALYZE`, cutting query count from 52 to 2 per request." |

## 3. Single-Column ATS Layout Contract
- **Format**: PDF exported from LaTeX (`Jake's Resume` / clean Typst), Google Docs, or Word — NEVER scanned PNGs or multi-column Canva grids.
- **Fonts**: Standard clean sans/serif (`Inter`, `Calibri`, `Helvetica`, `Computer Modern`, `Georgia`), `10–11pt` body, `0.5–0.7 in` margins.
- **Standard Section Headers**: Strictly `Experience`, `Projects`, `Technical Skills`, `Education` (avoid clever headers like `"My Journey"` or `"Toolbox"` that confuse ATS parsers).
- **Header Links**: Name + City/Remote + Email + Phone + clickable `GitHub`, `LinkedIn`, and `Portfolio` URLs (plain readable text URLs, not hidden image icons).

## 4. Six-Point Flagship GitHub Repository Audit (For Pinned Repos)
Every pinned repository linked from a resume MUST pass all 6 checks within 30 seconds of a hiring manager clicking it:
1. **Crisp Repo Description & Topics**: 1-sentence value summary + `5–8` searchable GitHub topics + live demo link if web app.
2. **Visual Proof Above the Fold**: High-resolution screenshot, terminal GIF, or rendered Mermaid architecture diagram visible without scrolling past 1 screen.
3. **Engineering Tradeoffs Section**: 4–6 bullets explaining *why* you chose Postgres over Mongo, fixed-timestep vs variable, or cache strategy (separates real engineers from tutorial copiers!).
4. **One-Command Local Run & Verification**: Clean `git clone -> run -> test` commands that work cleanly with zero leaked `.env` secrets.
5. **Passing CI Badge & Clean Git History**: Real `.github/workflows/ci.yml` passing green + meaningful commit messages (no 20 commits titled `"fix"` / `"asdf"`).
6. **Zero Dead Boilerplate**: Delete unused template files (`create-react-app` default README, stale comments, `node_modules/`).

---

## Skill: career-tech-interview-prep (20-productivity-career)

# Technical Interview & Mock Rubric Coach

## Pre-Flight Inspection Gate
1. Confirm exact target level (`Intern/New Grad L3`, `Mid-Level L4`, `Senior L5`, `Staff L6+`), interview round type (**DSA Coding**, **System Design / Architecture**, **Debugging / Machine Coding**, or **Behavioral / Leadership**), and time limit (`45` or `60` minutes).
2. Clarify coaching mode: **Interactive Mock Interview** (ask clarifying prompts, let the candidate lead, withhold full solution until debrief) vs. **Structured Prep / Debrief** (provide framework, back-of-the-envelope math, calibrated feedback, and concrete upgrades).
3. Ground behavioral STAR stories strictly in the candidate's real past projects and conflicts — NEVER invent fake workplace crises or heroic leadership anecdotes.

## Deterministic Execution Protocol
1. **Enforce Timed Round Pacing (Eliminate Running Out of Time)**:
   - **45-Min DSA Coding**: `0–5m` Clarify & edge cases -> `5–12m` Brute force + optimal invariant & Big-O -> `12–32m` Clean modular code -> `32–40m` Manual line-by-line dry-run trace + edge cases -> `40–45m` Follow-ups & Q&A.
   - **45-Min System Design**: `0–6m` Scope FR/NFR & back-of-the-envelope capacity -> `6–14m` API contract & data model -> `14–24m` High-level working architecture -> `24–40m` 2–3 deep dives (bottlenecks, consistency, failure modes) -> `40–45m` Monitoring & tradeoffs.
2. **Drive Signal-Rich Communication Habits**: Coach candidates to narrate tradeoffs aloud *before* typing/drawing (`"Approach A takes O(N^2) time; because N <= 2e5 we need O(N log N) via a monotonic stack because..."`), checking alignment with the interviewer before diving deep.
3. **Run Calibrated Back-of-the-Envelope Capacity Math (System Design)**: Anchor designs in simple powers-of-10 math (`1 day ~= 86,400s ~= 10^5s`, `1M QPS` vs `1k QPS`, `1 KB` row × `10^8` rows = `100 GB`) so sharding, caching, and storage decisions follow numbers rather than buzzword guessing.
4. **Build a Compact 6-Story Behavioral STAR Bank (Cross-Mapped)**: Map `6` real candidate experiences (`Conflict`, `Failure/Mistake`, `Ambiguous Ownership`, `Technical Tradeoff`, `Tight Deadline`, `Mentorship/Influence`) strictly as `Situation (15%) -> Task (10%) -> Action — "I", not "We" (60%) -> Result & Lesson (15%)`.
5. **Deliver Objective Hire-Bar Calibration Feedback**: Score mock answers explicitly across `4` hiring axes (**Problem Solving / Tradeoffs**, **Technical Execution / Rigor**, **Communication & Collaboration**, **Edge-Case / Production Awareness**) with specific level-calibrated upgrade actions (`L4 -> L5`).

## Quantitative & Structural Guardrails
- In **Mock Mode**, NEVER dump the full answer before the candidate attempts clarification and approach design; provide graduated Socratic hints (`Hint 1: constraint nudge -> Hint 2: data structure cue`) only when stuck `> 3` minutes.
- In **DSA Coding**, `100%` of solutions MUST undergo an explicit manual dry-run trace on `>= 2` inputs (1 normal + 1 tricky edge case like empty/duplicate/tie) tracking variable values step by step BEFORE declaring "done".
- In **System Design**, keep back-of-the-envelope estimation strictly `<= 4` minutes and `<= 5` clean rounded numbers (QPS, peak QPS = `3x` avg, 5-year storage GB/TB, bandwidth MB/s) — never burn 15 minutes doing long division.
- In **Behavioral STAR**, keep spoken stories strictly `2–3 minutes` (`~300–420` words), dedicating `>= 55%` of words to **individual `Action` decisions and tradeoffs** (replacing vague `"we did X"` with `"I proposed X, tested Y, and aligned Z"`).
- Every critique MUST name at least `2` concrete strengths and `2–3` highest-leverage level-gap fixes tied to exact timestamps/answers.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Silent Code-Dumping**: Jumping straight into typing code at Minute 1 without confirming input bounds, nullability, mutability, or duplicate handling.
- **Buzzword Bingo System Design**: Throwing Kafka, Kubernetes, Cassandra, Redis, and microservices onto a whiteboard for a `50 QPS` internal tool without justifying a single bottleneck.
- **Skipping the Dry Run**: Finishing code and saying `"Looks good to me!"` while leaving an obvious off-by-one or uninitialized variable bug for the interviewer to point out.
- **7-Minute Rambling Behavioral Backstory**: Spending 5 minutes setting up company org-chart history and rushing through the candidate's actual technical action in 20 seconds.
- **False Flattery Debriefs**: Telling a candidate `"Great job, Strong Hire!"` when they missed sharding keys, spoke in vague `"we"` pronouns, or forgot failure handling.

## Progressive References & Worked Example
- Pacing budgets, back-of-the-envelope cheat sheet, and L3–L6 calibration rubric: [references/interview-rubrics-and-pacing.md](references/interview-rubrics-and-pacing.md)
- Complete worked example: [examples/l5-system-design-and-star-debrief.md](examples/l5-system-design-and-star-debrief.md)

### Reference: career-tech-interview-prep/interview-rubrics-and-pacing.md

# Technical Interview Pacing, Estimation & Level Calibration Reference

## 1. Back-of-the-Envelope Powers-of-10 Cheat Sheet
Memorize these 8 rounded anchors so capacity math takes `< 3 minutes`:
| Constant | Exact / Practical Anchor | Quick Use |
| --- | --- | --- |
| Seconds per day | `86,400 ~= 10^5` sec (`2.5e6`/mo, `3e7`/yr) | `100M req/day ~= 1,000 avg QPS` (`3,000` peak) |
| Peak-to-Average Multiplier | `2x–3x` typical (`5x–10x` flash events) | Always size caches/DBs for peak QPS |
| RAM vs SSD vs Network | L1 `1 ns` \| RAM `100 ns` \| SSD `100 us` \| Same-AZ Net `0.5 ms` \| Cross-Region `50–150 ms` | Justify cache vs DB vs multi-region tradeoffs |
| Single Postgres Primary | `~5k–15k` simple writes/sec, `~30k+` indexed reads/sec, `1–4 TB` comfortable single node | Proves when you do NOT need premature sharding! |
| Single Redis Node | `~80k–100k` ops/sec, `64–256 GB` RAM | Sizes hot-key cache and rate-limit throughput |
| Typical Row / Payload | Metadata row `~0.5–1 KB` \| Tweet/Event `~1 KB` \| Compressed Image `~200 KB` \| 1-min 1080p Video `~50 MB` | `100M` rows × `1 KB` = `100 GB` (`500 GB` over 5 yrs) |

## 2. Hiring Level Calibration Matrix (L3 -> L6)
| Signal Axis | L3 (New Grad) | L4 (Mid-Level) | L5 (Senior) | L6 (Staff) |
| --- | --- | --- | --- | --- |
| **DSA Coding** | Solves optimal cleanly with minor hint; catches basic edge cases | Optimal without hints; clean modular code + thorough self-trace | Optimal + proactively handles scale, concurrency, API ergonomics | Connects algorithm choices to production memory/CPU realities |
| **System Design** | Basic working web + DB + cache components | Solid API, schema, indexes, caching, async queues | Drives round proactively; deep-dives bottlenecks, consistency, failures | Aligns multi-team org tradeoffs, migrations, cost & operational simplicity |
| **Behavioral (STAR)** | Clear ownership of tasks; learns fast from feedback | Owns features end-to-end; navigates peer disagreements cleanly | Resolves ambiguity, influences cross-team tradeoffs, prevents repeat failures | Shapes org strategy, mentors seniors, balances short-term vs multi-year risk |

## 3. Six Reusable Behavioral STAR Story Slots
Prepare exactly `6` crisp real stories (`2–3` min each) that flexibly answer `90%` of behavioral prompts:
1. **Hardest Technical Problem / Ambiguity**: Undefined root cause or scaling bottleneck you diagnosed systematically.
2. **Productive Disagreement / Influence Without Authority**: Disagreed with a peer/PM/lead using data/prototypes, reached alignment cleanly.
3. **Mistake, Outage, or Missed Deadline**: Honest accountability (zero blaming teammates!) + concrete systemic fix preventing recurrence.
4. **High-Stakes Tradeoff Under Tight Deadline**: Deliberate scope cut + tech debt tracked & paid down later.
5. **Cross-Team Collaboration / Unblocking Others**: Unstuck a dependent team or resolved misaligned API contracts.
6. **Mentorship / Raising Engineering Bar**: Code review culture, automated tooling, or onboarding a teammate effectively.

## 4. DSA Coding 5-Step Verbal Protocol
1. **Clarify (`0–5m`)**: Bounds (`N`, negatives, duplicates), mutability, return format on ties/empty input.
2. **Approach (`5–12m`)**: State brute-force Big-O in 20s -> pivot cleanly to optimal invariant + time/space complexity -> confirm alignment before writing code.
3. **Code (`12–32m`)**: Meaningful variable names, helper decomposition, zero pseudo-code hand-waving.
4. **Trace (`32–40m`)**: Walk through normal case + 2 edge cases updating a compact variable table line by line.
5. **Extend (`40–45m`)**: Answer streaming/concurrency/memory follow-ups calmly.

---

## Skill: prod-workflow-api-automation (20-productivity-career)

# Resilient Workflow & Cross-App API Automation Engineer

## Pre-Flight Inspection Gate
1. Inspect every connected API's actual contract: auth mechanism (`OAuth2`, scoped API token in env/secret manager — NEVER hardcoded), rate-limit headers (`Retry-After`, `X-RateLimit-Remaining`), pagination cursor shape, and payload schema.
2. Verify idempotency & side-effect severity: classify each step as **Read-Only**, **Idempotent Upsert**, or **Irreversible External Side-Effect** (sending customer emails, charging cards, posting public Slack/social messages, deleting rows).
3. Confirm execution cadence, state-checkpoint storage (JSON cursor file, SQLite state DB, KV store), and exact failure notification destination (Slack/Discord/email alert) before wiring triggers.

## Deterministic Execution Protocol
1. **Build Dry-Run Mode (`--dry-run`) Before Enabling Live Writes**: Every automation script or no-code flow MUST support a safe read-only preview mode logging exact intended mutations (`CREATE`, `UPDATE`, `SKIP_DUPLICATE`) without touching destination SaaS state.
2. **Enforce Idempotency & Checkpoint Watermarks**: Track processed `(source_id, event_hash)` in a durable deduplication store so re-running a failed cron job or receiving duplicate SaaS webhooks NEVER sends duplicate Slack notifications, duplicate invoices, or duplicate CRM leads.
3. **Add Bounded Retries, Rate-Limit Pacing & Circuit Breakers**: Wrap every outbound HTTP call with explicit request timeouts (`<= 15s`), jittered exponential backoff on `429`/`5xx` (honoring `Retry-After`), zero retries on `400`/`401`/`403`, and an upper batch ceiling per run so a glitch cannot wipe or flood a workspace.
4. **Isolate Poison Records Into a Dead-Letter Log**: When record #47 of 200 fails schema validation or destination API constraints, log `(record_id, redacted_payload, error_code)` to a dead-letter file/sheet and continue processing valid records cleanly instead of crashing the whole sync loop silently.
5. **Emit End-of-Run Summary Telemetry & Failure Alerts**: Output a single structured run summary (`scanned`, `created`, `skipped_duplicate`, `failed`, `duration_ms`) and trigger an immediate alert if `failed > 0` or `scanned == 0` when volume is normally non-zero (silent broken-trigger detection!).

## Quantitative & Structural Guardrails
- `100%` of external HTTP calls MUST specify explicit connect/read timeouts (`<= 15 seconds`) and parse HTTP status codes explicitly — never swallow non-2xx responses silently.
- `100%` of automations with external write/send actions MUST implement a persistent **deduplication key** (`source_id + action_type`) preventing duplicate sends across reruns.
- Enforce a **Blast-Radius Circuit Cap** (`MAX_WRITES_PER_RUN`, e.g., `<= 50` emails or `<= 250` CRM mutations per scheduled tick) requiring an explicit override flag if exceeded, preventing runaway loop incidents.
- Store `0` API keys, webhook URLs, or OAuth tokens inline in scripts or exported workflow JSON; inject strictly via environment variables or platform secret vaults.
- Include an explicit **Dead-Man's-Switch / Silent-Failure Check** so broken expired OAuth tokens alert within 1 cycle instead of failing silently for 3 weeks.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Infinite Webhook Echo Loops**: Syncing Notion <-> Linear or Slack <-> Jira bidirectionally without a `source_bot` / `origin_tag` filter, creating an infinite ping-pong storm that exhausts API quotas in 60 seconds.
- **Unchecked Fire-and-Forget Cron Scripts**: Running a nightly script with `|| true` or swallowed `catch` blocks so an expired token breaks reporting silently for a month.
- **No-Dry-Run Live Mutation**: Testing a brand-new bulk CRM/email sync directly against 2,000 real customer records on the first execution.
- **Offset Pagination Drift**: Using `?page=1,2,3` over a live changing inbox/CRM list while records insert/delete mid-sync, silently skipping or double-processing items instead of using `updated_since` cursors.
- **Hardcoded Credentials in Workflow JSON**: Exporting n8n/Make/Zapier or Apps Script files containing plaintext Bearer tokens and committing them to Git.

## Progressive References & Worked Example
- Build-vs-no-code decision matrix, webhook loop guards, and idempotency patterns: [references/resilient-automation-patterns.md](references/resilient-automation-patterns.md)
- Complete worked example: [examples/idempotent-github-to-slack-sync.md](examples/idempotent-github-to-slack-sync.md)

### Reference: prod-workflow-api-automation/resilient-automation-patterns.md

# Resilient Workflow & Cross-App API Automation Reference

## 1. Code Script vs. Visual Orchestrator Decision Matrix
| Automation Trait | Choose Code Script (Node/Python + Cron/GH Actions) | Choose Visual Orchestrator (n8n / Make / Zapier) |
| --- | --- | --- |
| Complex pagination, deduplication, or transforms | **Strong Fit** (unit-testable, clean diffs) | Fragile spaghetti visual branches |
| Non-technical ops team needs to edit copy/routing | Poor fit (requires Git PRs) | **Strong Fit** (visual edit + run history UI) |
| High volume (`> 10,000` events/month) | **Strong Fit** (`~$0` compute cost) | Expensive per-task SaaS overage bills |
| Simple 2–3 step webhook glue (`Form -> Slack + Sheet`) | Overkill if zero custom state needed | **Strong Fit** (ships in 10 minutes) |
| Strict version control, secret hygiene & CI testing | **Strong Fit** | Requires JSON export discipline + vaulting |

## 2. Five Mandatory Resilience Guards for Every Automation
| Guard | Failure Mode Prevented | Concrete Implementation Pattern |
| --- | --- | --- |
| **1. Deduplication Ledger** | Duplicate emails/tickets on cron retry or webhook replay | SQLite/JSON table `processed_events(event_key PK, processed_at)` |
| **2. Origin / Echo Guard** | Bidirectional A <-> B sync infinite feedback loop | Stamp synced metadata `sync_origin=bot` OR compare normalized content hash before write |
| **3. Blast-Radius Cap** | Buggy query sending 5,000 alerts or deleting all rows | Abort before executing if `plannedActions.length > MAX_ACTIONS_PER_RUN` unless `--allow-large-batch` |
| **4. Retry-After Backoff** | HTTP `429` bans or transient `502/503` drops | Retry max `3` times on `429/5xx` only; sleep `Retry-After` or `2^n * 1000ms + jitter` |
| **5. Dead-Letter Queue + Summary** | One malformed record halting 199 valid rows | Append failed item + reason to `dlq.jsonl`; emit single run summary + alert if `failed > 0` |

## 3. Cursor & Watermark Syncing Rules
- **Overlap Window Safety**: When polling `updated_since = last_cursor`, subtract a small safety overlap (`last_cursor - 5 minutes`) to catch clock skew and late-committing remote transactions — then let the **Deduplication Ledger** cleanly ignore already-processed IDs!
- **Advance Cursor Atomically**: Persist the new watermark ONLY AFTER the batch commits cleanly (never advance watermark before writing destination records).
- **Empty-Run Anomaly Guard**: If a daily sync that normally sees `20–200` items suddenly sees `0` items for 2 consecutive runs, alert the owner to check expired OAuth scopes or upstream schema renames.

## 4. Secret & PII Hygiene Checklist
- [ ] All tokens read strictly from `process.env.*` / secret manager; zero inline strings in source or exported workflow JSON.
- [ ] Error logs and dead-letter payloads redact `Authorization` headers, cookies, API keys, and sensitive PII fields before writing to disk or Slack.
- [ ] OAuth tokens request **least-privilege scopes** (e.g., `issues:read` instead of full `repo` admin).
- [ ] Dry-run mode (`--dry-run`) executed and inspected on real read-only source data before turning on live writes.
- [ ] Explicit run-lock file / concurrency group prevents overlapping cron ticks from racing when a run runs slow.

## 5. Observability, Concurrency Locks & Safe Rollout Matrix
| Operational Concern | Common Failure Mode | Concrete Guardrail |
| --- | --- | --- |
| **Overlapping Cron Runs** | Slow 12-min job collides with 10-min cron tick, duplicating mutations | Acquire exclusive lockfile (`flock` / GitHub Actions `concurrency: cancel-in-progress: false`) |
| **Schema Drift Upstream** | Third-party webhook renames `user.email` -> `user.primary_email`, passing `undefined` | Validate inbound payloads with explicit strict schema check before mutating target app |
| **Partial Outage Recovery** | Target API returns 503 halfway through 80-item batch | Commit dedup ledger per-item (or atomic batch) so next tick resumes cleanly from item 41 |
| **Rate-Limit Quota Burn** | Polling every 60s burns 43,200 API calls/month needlessly | Prefer event-driven webhooks with infrequent 6-hour reconciliation poll fallback |
| **Silent Credential Expiry** | Refresh token revoked; job fails quietly for 2 weeks | Route non-zero exit codes & `0`-item anomaly alerts directly to monitored ops channel |

---

## Skill: prod-meeting-to-spec-actions (20-productivity-career)

# Meeting-to-Spec & Action Distillation Specialist

## Pre-Flight Inspection Gate
1. Read the complete raw input (meeting transcript, rough bullet notes, or multi-person Slack thread) and capture exact metadata: meeting title, date, attendees present, and speaker labels.
2. Distinguish strictly between **Explicitly Agreed Decisions** (`"Okay, let's go with Option B"`), **Tentative Proposals / Brainstorming** (`"Maybe we could try X?"`), and **Unresolved Disagreements** — NEVER promote a passing suggestion into a committed decision!
3. Identify missing accountability fields (actions with no named owner or no due date) and tag them visibly as `[OWNER_NEEDED]` or `[DUE_DATE_NEEDED]` rather than silently guessing names or dates.

## Deterministic Execution Protocol
1. **Write a 3-Line Executive TL;DR**: Summarize the meeting's primary outcome, biggest blocker, and next checkpoint date in strictly `<= 60` words so absent stakeholders get the full picture in 10 seconds.
2. **Extract the Immutable Decisions Ledger**: List every confirmed decision (`D-01..D-N`) with its 1-line rationale, key rejected alternative mentioned in the room, and deciding speaker(s).
3. **Compile the Single-Owner Action Matrix**: Convert every concrete commitment (`A-01..A-N`) into an imperative verb task starting with a verifiable deliverable (`"Publish OpenAPI diff PR"`, NOT `"Look into API"`), assigned to **strictly ONE owner**, an explicit due date (resolving relative dates like `"next Friday"` against the meeting date!), and exact dependency link if blocked.
4. **Isolate Open Questions, Parking Lot & Disagreements**: Separate unresolved debates (`Q-01..Q-N`) from decided items, noting who needs to weigh in and by when so lingering ambiguity does not masquerade as alignment.
5. **Generate Ready-to-Paste Downstream Artifacts**: When technical or product commitments emerged, emit compact copy-pasteable ticket stubs (Jira/Linear/GitHub Issue format) or follow-up Slack recap ready to post within 15 minutes of the call.

## Quantitative & Structural Guardrails
- `0` invented commitments, hallucinated attendees, or fabricated deadlines absent from the transcript; mark missing owners/dates explicitly as `[OWNER_NEEDED]` / `[DATE_NEEDED]`.
- Every action item MUST start with a concrete verifiable deliverable verb (`Draft`, `Merge`, `Benchmark`, `Email`, `Approve`, `Disable`) — forbid vague verbs (`Think about`, `Explore`, `Sync on`, `Follow up on`) unless paired with a concrete output artifact.
- Assign strictly `1` primary owner per action item (never `"Team"`, `"All"`, or `"Alice & Bob"` — pick the DRI and put collaborators in notes).
- Resolve relative dates (`"tomorrow"`, `"EOW"`, `"next Tuesday"`) into explicit ISO/calendar dates (`YYYY-MM-DD`) whenever the meeting date is known.
- Compress output ruthlessly: keep the recap to `<= 15%` of transcript length (`<= 120` lines for a 60-minute meeting) by cutting small talk, tangents, and chronological play-by-play narration.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Chronological Play-by-Play Bloat**: Summarizing `"First Sarah greeted everyone, then Dave talked about Postgres for 10 minutes, then Maya agreed..."` instead of grouping cleanly by Decisions, Actions, and Open Questions.
- **Hallucinated Consensus**: Turning one person's unanswered brainstorm (`"What if we rewrite it in Rust?"`) into `Decision D-03: Migrate backend to Rust`.
- **Ownerless Orphan Actions**: Writing `"Action: Fix staging webhook timeouts"` with no single DRI and no target date, guaranteeing nobody touches it before next week's sync.
- **Mixing Brainstorm Ideas Into Scope**: Folding parked `"nice-to-have later"` remarks into active sprint tickets without marking them `[PARKING LOT]`.
- **Leaving Vague Relative Timestamps**: Writing `"Due: Friday"` on a recap read 10 days later when nobody remembers which Friday was meant.

## Progressive References & Worked Example
- Transcript-to-artifact extraction rubric, status tags, and ticket-stub generator: [references/meeting-distillation-protocol.md](references/meeting-distillation-protocol.md)
- Complete worked example: [examples/sync-transcript-to-action-pack.md](examples/sync-transcript-to-action-pack.md)

### Reference: prod-meeting-to-spec-actions/meeting-distillation-protocol.md

# Meeting-to-Spec & Action Distillation Protocol

## 1. Signal Classification Filter (Separate 4 Utterance Types)
Every statement in a transcript belongs in strictly ONE bucket (or gets discarded as noise):
| Bucket | Transcript Linguistic Cue | Target Output Section |
| --- | --- | --- |
| **Confirmed Decision** | `"Agreed"`, `"Let's lock Option B"`, `"So we're shipping X without Y"` | **Decisions Made (`D-NN`)** |
| **Committed Action** | `"I'll send the PR by Thursday"`, `"Can you check X before EOD?"` + verbal yes | **Action Items (`A-NN`)** |
| **Open / Unresolved** | `"We need Legal to confirm"`, `"Not sure yet, let's check prod numbers"` | **Open Questions & Risks (`Q-NN`)** |
| **Parked Idea / Tangent** | `"Eventually we could also..."`, `"Cool idea for Q4"` | **Parking Lot (Out of Scope Now)** |
| **Noise (Discard)** | Greetings, audio checks, repeated status recitals, anecdotes | **Omit Completely** |

## 2. Weak -> Verifiable Action Item Transformation Table
| Vague Transcript Line | Weak Action (Forbidden) | Crisp Deliverable Action (Required) |
| --- | --- | --- |
| "Let's look into why search is slow." | "Team: Look into search slowness" | "DRI: Priya — Capture `EXPLAIN ANALYZE` for top 5 slow queries & post in `#perf` by `2026-06-18`" |
| "We should probably talk to Legal soon." | "Follow up with Legal" | "DRI: `[OWNER_NEEDED]` — Send draft DPA clauses to Legal requesting sign-off by `[DATE_NEEDED]`" |
| "Alex and Sam will fix onboarding." | "Alex & Sam: Fix onboarding" | "DRI: Alex (w/ Sam reviewing) — Open PR removing mandatory Slack step from onboarding wizard by `2026-06-19`" |
| "Maybe add dark mode?" (no confirmation) | "Add dark mode" *(Hallucinated!)* | Move to **Parking Lot**: "Dark mode mentioned by Sam; deferred — not prioritized for Q3." |

## 3. Canonical 5-Section Meeting Recap Layout (`<= 120` Lines)
1. **Header & 3-Line TL;DR**: Date, Attendees, Absentees needing visibility, 3-sentence outcome summary.
2. **Decisions Made (`D-01..D-N`)**: Table with `ID | Decision | Rationale & Rejected Option | Deciders`.
3. **Action Items (`A-01..A-N`)**: Table with `ID | Single DRI | Verifiable Deliverable | Due Date (ISO) | Dependency`.
4. **Open Questions & Escalations (`Q-01..Q-N`)**: Table with `ID | Unresolved Question | Blocking What? | DRI to Resolve | Target Date`.
5. **Parking Lot + Draft Ticket / Slack Snippet**: 3–5 parked bullets + ready-to-paste issue stubs or async channel update.

## 4. Handling Ambiguity & Contradictions Honestly
- **Interrupted / Reversed Decisions**: If attendees agreed on X at Minute 12 and reversed it to Y at Minute 42, record ONLY Y as the active decision (noting `"Reversed earlier X due to Z"` in rationale).
- **Silent Non-Commitment**: If someone asked `"Could DevOps spin up a cluster?"` and nobody from DevOps was in the room, NEVER assign DevOps an action item — log it under **Open Questions / External Requests** (`"Needs DevOps confirmation"`).
- **Ambiguous Pronouns / Garbled ASR**: When automated speech-to-text mangles a technical term or metric (`"forty or fourteen"`), quote the uncertainty transparently as `[TRANSCRIPT UNCLEAR: 40 vs 14 — CONFIRM]` instead of guessing.

## 5. Post-Meeting Distribution & Follow-Through Checklist
- [ ] Recap posted in the team channel or doc within `30 minutes` while context is fresh (delayed recaps lose alignment value).
- [ ] Every missing attendee explicitly tagged in the header (`FYI / Input Needed: @sre-lead on Q-02`) rather than spamming `@channel`.
- [ ] All relative dates (`"next Friday"`, `"tomorrow"`) converted into unambiguous `YYYY-MM-DD` dates.
- [ ] Every `[OWNER_NEEDED]` and `[DATE_NEEDED]` gap highlighted boldly at the top of the channel post so stakeholders claim ownership immediately.
- [ ] Every confirmed `D-NN` decision that changes product/technical architecture linked directly into the repo's `docs/adr/` or PRD tracker.

---

## Skill: prod-decision-tradeoff-matrix (20-productivity-career)

# Weighted Decision & Tradeoff Matrix Analyst

## Pre-Flight Inspection Gate
1. Lock the **decision statement, decision deadline, budget ceiling, and reversibility class** (Type 1 one-way door vs. Type 2 reversible door) BEFORE comparing vendors or stacks.
2. Separate **Hard Pass/Fail Dealbreakers (Non-Negotiable Gates)** from **Weighted Tradeoff Criteria** — an option that violates a mandatory compliance, budget, or latency hard cap MUST be disqualified outright rather than rescued by a high UX score!
3. Verify that **Status Quo ("Do Nothing / Keep Current")** is included as a baseline candidate alongside `2–4` realistic alternatives.

## Deterministic Execution Protocol
1. **Define 4–7 Mutually Independent Criteria & Weights Summing to 100%**: Choose non-overlapping dimensions (avoid double-counting "Cost" as both "License Price" and "Budget Fit") and lock weights BEFORE scoring any candidate to stop post-hoc rigging.
2. **Anchor Every 1–5 Score to Observable Facts**: Define concrete anchors (`1 = fails SLA / > $50k`, `3 = meets target / $20k–$35k`, `5 = exceeds target / < $10k`) and attach a verifiable 1-line rationale or `[VERIFY]` flag to every single cell.
3. **Apply Hard Dealbreaker Gate First**: Mark any option failing a mandatory requirement (e.g., `"Requires EU data residency"`, `"Must run offline"`) as `DISQUALIFIED (Failed Gate G-N)` before summing weighted totals.
4. **Compute Weighted Totals & Run a Sensitivity / Flip Test**: Calculate `Sum(Weight_i * Score_i)` cleanly, then test whether shifting the top 2 subjective weights by `±10%` changes the winner — if a tiny weight tweak flips #1 and #2, declare the choice a **Near-Tie** and recommend a cheap 48-hour proof-of-concept spike instead of fake numerical certainty!
5. **Emit a Clear Recommendation With Pre-Committed Reversal Trigger**: State the winning choice, its top 2 acknowledged downsides + mitigations, and the exact observable signal that would trigger switching to the runner-up.

## Quantitative & Structural Guardrails
- Weights MUST sum to strictly `100%` (`1.00`), contain `4–7` independent criteria, and be justified explicitly against business/engineering priorities before scoring begins.
- Compare `>= 3` realistic options (including Status Quo / Build-In-House where applicable); zero strawman filler options.
- Every cell score (`1–5`) MUST include an objective evidence cue (dollar figure, benchmark ms, hours/week, feature fact) — bare magic numbers with zero evidence are strictly forbidden.
- Mandatory **Sensitivity Check**: If `#1` beats `#2` by `< 0.30` weighted points (on a `5.00` scale), explicitly warn that the margin lies inside scoring noise and prescribe a timeboxed tie-breaker experiment (`<= 2 days`).
- Account for **12-to-24-Month Total Cost of Ownership** (engineering maintenance hours + vendor lock-in migration cost + license scaling at 3x volume), never Month-1 sticker price alone.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Post-Hoc Weight Rigging**: Tweaking criteria weights secretly until your pre-picked favorite wins by `0.05` points (decision-matrix theater).
- **Double-Counting Biased Criteria**: Giving `"Developer Experience"`, `"Ecosystem"`, and `"Community Popularity"` 60% combined weight while burying `"24-Month Cost & Lock-In"` at 5%.
- **Averaging Away a Fatal Dealbreaker**: Letting a vendor that fails SOC2/HIPAA or exceeds budget by 3x score `4.1/5` overall because its UI scored `5/5`.
- **False Precision Illusion**: Declaring Option A (`3.84`) "scientifically superior" to Option B (`3.79`) when subjective 1–5 scores carry `±0.5` uncertainty.
- **Month-1 Price Myopia**: Choosing a `$0` free-tier vendor that hits a `$4,000/mo` cliff at 10,000 users without modeling 12-month projected scale.

## Progressive References & Worked Example
- Dealbreaker gating, weight-independence check, and sensitivity-test math: [references/weighted-decision-methodology.md](references/weighted-decision-methodology.md)
- Complete worked example: [examples/auth-build-vs-buy-matrix.md](examples/auth-build-vs-buy-matrix.md)

### Reference: prod-decision-tradeoff-matrix/weighted-decision-methodology.md

# Weighted Decision Matrix & Sensitivity Analysis Methodology

## 1. Two-Stage Evaluation Architecture
Never dump dealbreakers into a weighted average; run two strictly separate stages:
- **Stage 1 — Binary Dealbreaker Gates (`PASS` / `FAIL`)**: Hard compliance, security, runtime, budget ceiling, or data-residency requirements. Failing ANY gate disqualifies the candidate immediately (note what would be needed to re-qualify).
- **Stage 2 — Weighted Tradeoff Matrix (`1.00–5.00` Scale)**: Compares ONLY surviving candidates across `4–7` independent criteria whose weights sum strictly to `100%`.

## 2. Criterion Independence & Anti-Double-Counting Audit
| Redundant Pair (Avoid Splitting) | Clean Consolidated Criterion |
| --- | --- |
| `License Price` + `Infra Spend` + `Maintenance Hours` | **24-Month TCO (Cash + Eng Hours at 3x Scale)** |
| `Easy Setup` + `Good Docs` + `SDK Quality` | **Time-to-Production & Integration Ergonomics** |
| `Export Formats` + `Open Source` + `Migration Pain` | **Reversibility & Low Lock-In** |
| `Uptime SLA` + `Latency` + `Scaling Headroom` | **Production Reliability & Performance Headroom** |

## 3. Standardized 1–5 Anchor Calibration Scale
Anchor every criterion explicitly before viewing vendor marketing pages:
- **`5` (Exceptional)**: Measurably exceeds target requirement with zero workarounds or scaling cliffs.
- **`4` (Strong)**: Cleanly meets requirement; minor non-blocking quirks easily handled.
- **`3` (Acceptable Baseline)**: Meets minimum bar with moderate operational toil or manageable tradeoff.
- **`2` (Weak)**: Significant workaround, hidden pricing cliff, or maintenance burden required.
- **`1` (Severe Friction)**: Barely passes dealbreaker gate; high likelihood of regret within 12 months.

## 4. Mandatory Sensitivity & Tie-Breaker Rules
Compute `Score(Option) = Sum(Weight_i * AnchorScore_i)` rounded to 2 decimals, then apply:
1. **Clear Winner (`Delta >= 0.50`)**: Proceed directly if no high-uncertainty `[VERIFY]` cells can flip the lead.
2. **Moderate Lead (`0.30 <= Delta < 0.50`)**: Perturb the two highest weights by `±10%` (rebalancing others proportionally). If winner remains unchanged across perturbations, proceed; otherwise spike the decisive criterion.
3. **Statistical Tie (`Delta < 0.30`)**: Do NOT pretend `3.92 > 3.81` is objective proof! Design a **48-hour hands-on spike** testing the single criterion with the highest uncertainty (`auth migration`, `p99 latency`, `real pricing quote`) and decide from live evidence.

## 5. Pre-Decision Bias & Quality Audit Checklist
- [ ] Hard dealbreakers separated cleanly from weighted preferences.
- [ ] Criteria weights sum to strictly `100%` and zero criteria double-count the same underlying trait.
- [ ] Status Quo / Build-In-House included as an honest baseline option.
- [ ] Every numeric score accompanied by a concrete factual anchor (cost at 3x scale, build weeks, verified spec).
- [ ] Sensitivity perturbation run explicitly, plus top 2 accepted risks and a concrete reversal trigger documented.

---

## Skill: prod-study-active-recall (20-productivity-career)

# Active Recall & Spaced-Repetition Study Designer

## Pre-Flight Inspection Gate
1. Inspect the exact source study material (chapter notes, lecture PDF/transcript, certification syllabus, codebase concepts) plus the learner's target horizon (`3 days before exam` vs. `8-week deep mastery`) and current familiarity level.
2. Identify the **high-yield conceptual core** (mechanisms, causal tradeoffs, failure modes, formulas, edge distinctions) versus low-yield trivia (arbitrary dates, redundant boilerplate) so study energy focuses on transferable mastery.
3. Confirm output mode: **Interactive Socratic / Feynman Testing** (pose 1 question at a time, grade the learner's explanation strictly for hidden gaps, never give away the answer prematurely) vs. **Anki-Ready Card Pack & Schedule Generation**.

## Deterministic Execution Protocol
1. **Deconstruct Material Into a 3-Tier Concept Dependency Map**: Separate **Foundational Primitives** (definitions & invariants), **Causal Mechanisms** (how/why step A causes B), and **Applied Edge/Contrast Cases** (distinguishing easily confused concepts like `MVCC` vs `2PL` or `TCP` vs `UDP` congestion).
2. **Generate Atomic Active-Recall Cards (Strictly One Concept per Card)**: Formulate crisp Q&A and cloze-deletion cards testing **retrieval and application** (why/compare/predict/debug), NOT passive recognition or bloated 6-paragraph back-sides.
3. **Design Interleaved Application & Discriminative Questions**: Mix distinct subtopics inside problem sets and include `"What breaks if constraint X is violated?"` diagnostic prompts so the learner practices choosing the right mental model without chapter-title hints.
4. **Apply the Feynman Precision Check (Interactive Mode)**: Ask the learner to explain a core mechanism in plain words without jargon; pinpoint the exact sentence where hand-waving occurs, clarify ONLY that gap with a concrete counterexample, and re-test retrieval cleanly.
5. **Emit a Concrete Spaced-Repetition Schedule**: Map review sessions cleanly to the learner's real calendar (`Day 0 -> Day 1 -> Day 3 -> Day 7 -> Day 14 -> Day 30`, or compressed pre-exam blocks) pairing daily new-card caps with mandatory cumulative retrieval reviews.

## Quantitative & Structural Guardrails
- Enforce the **Minimum Information Principle**: every flashcard prompt MUST test strictly **1 atomic fact, distinction, or mechanism**, with the answer side kept strictly `<= 35` words (or 1 compact formula/diagram) so cards review in `<= 10 seconds` each.
- `>= 50%` of generated recall items MUST be **Higher-Order Retrieval** (`Why?`, `Compare X vs Y`, `Predict output`, `Spot the bug`) rather than shallow verbatim vocabulary definitions.
- Never produce passive re-reading plans (`"Re-read Chapter 4 twice and highlight key lines"`); `100%` of study blocks MUST require closed-book retrieval, problem solving, or explanation from memory.
- Cap daily new flashcards at `15–25` cards/day for multi-week mastery (preventing review-backlog burnout at Day 14!) and explicitly separate **New Learning** from **Interleaved Review**.
- Export Anki-compatible decks in clean tab/semicolon CSV or Markdown table format with explicit `Tags` (`topic::subtopic`) so learners can import in 10 seconds.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Encyclopedia Flashcards**: Putting `"Explain all 7 layers of the OSI model and their protocols"` on one card — impossible to grade pass/fail and guaranteed to cause spaced-repetition failure ("ease hell").
- **Passive Illusion-of-Competence Plans**: Telling students to highlight notes, watch lectures at 2x speed again, or copy textbook summaries verbatim instead of testing closed-book recall.
- **Ambiguous Orphan Prompts**: Writing `"What is the complexity?"` without naming the exact algorithm, operation, and worst vs. amortized case, creating frustrating false failures.
- **Blocked Single-Topic Cramming**: Giving 15 identical derivative problems in a row so the learner applies muscle memory without ever practicing *identifying which technique applies*.
- **Giving Answers Immediately in Interactive Quiz Mode**: Revealing the full explanation right underneath the question before the learner attempts to retrieve it from memory.

## Progressive References & Worked Example
- Minimum-information card rules, Bloom retrieval ladder, and exam-horizon schedules: [references/spaced-repetition-and-feynman-rules.md](references/spaced-repetition-and-feynman-rules.md)
- Complete worked example: [examples/postgres-isolation-active-recall-pack.md](examples/postgres-isolation-active-recall-pack.md)

### Reference: prod-study-active-recall/spaced-repetition-and-feynman-rules.md

# Active Recall, Spaced Repetition & Feynman Mastery Rules

## 1. Minimum Information Principle (Good vs. Bad Flashcards)
| Weak "Encyclopedia" Card (Forbidden) | Atomic High-Retention Replacement (Required) |
| --- | --- |
| Q: Explain PostgreSQL MVCC and all 4 SQL isolation levels. | Split into 5 atomic cards: (1) How MVCC avoids reader-writer blocks; (2) Which anomaly `Read Committed` still permits; (3) What `Repeatable Read` prevents vs. `Write Skew`; (4) What `Serializable` adds (SSI); (5) Why `VACUUM` is needed. |
| Q: What is the time complexity of heaps? *(Ambiguous!)* | Q: What is the **worst-case** time complexity of `build-heap` (`heapify` from an unsorted array of `N` items) vs. `N` sequential insertions? -> A: `O(N)` for bottom-up `heapify` vs. `O(N log N)` for `N` pushes. |
| Q: List the 6 causes of thrashing. *(Long unanchored list)* | Convert to causal mechanism + cloze: Q: Why does adding more processes during OS thrashing *decrease* CPU utilization? -> A: Working sets exceed RAM -> continuous page faults -> processes block waiting on disk I/O. |

## 2. Four-Level Retrieval Ladder (Target `>= 50%` at Levels 3–4)
1. **Level 1 — Atomic Definition / Fact (`<= 20%`)**: Precise formula, invariant, or threshold.
2. **Level 2 — Discriminative Contrast (`~30%`)**: `"How does X differ from Y under condition Z?"` (destroys exam confusion between siblings!).
3. **Level 3 — Causal Mechanism / Failure Mode (`~30%`)**: `"What breaks if step K is omitted?"` or `"Why does A cause B?"`.
4. **Level 4 — Applied Prediction / Mini-Debug (`~20%`)**: Concrete 4-line code/SQL/math trace asking learner to predict output or spot the single flaw.

## 3. Spaced-Repetition Horizon Schedules
| Horizon | Daily Split | Review Spacing Cadence | Hard Focus Rule |
| --- | --- | --- | --- |
| **Emergency (`3–5` Days to Exam)** | `20%` high-yield gaps / `80%` timed interleaved practice | `4h -> Day 1 -> Day 2 -> Day 4` | Focus strictly on past-paper weak spots & contrasts; skip obscure fringe trivia |
| **Sprint (`2–3` Weeks)** | `20` new cards/day + interleaved problem sets | `Day 1 -> 3 -> 7 -> 14` | End every session with 10-min closed-book blank-sheet Feynman dump |
| **Deep Mastery (`6+` Weeks)** | `15` new cards/day (Anki/FSRS scheduler) | `1d -> 4d -> 10d -> 25d -> 60d` | Build 1 real applied mini-project or teaching note per major module |

## 4. The 4-Step Feynman Gap-Detection Protocol
1. **Explain Simply (Closed-Book)**: Learner writes/speaks a 5-sentence explanation of concept `C` without consulting notes or hiding behind buzzwords.
2. **Pinpoint the Hand-Wave**: Coach highlights the exact phrase where jargon masked a missing causal link (e.g., `"and then the OS handles memory safely"`).
3. **Targeted Micro-Repair**: Supply ONE crisp concrete counterexample or diagram fixing ONLY that broken link.
4. **Re-State + Transfer Test**: Learner re-explains cleanly and answers one novel transfer scenario confirming genuine understanding.

## 5. Anki-Ready Import & Hygiene Checklist
- [ ] Every card tests ONE unambiguous question (`<= 35` words on answer side).
- [ ] Zero verbatim multi-sentence textbook copy-pastes.
- [ ] Every concept cluster contains at least 1 **Compare/Contrast** card and 1 **What Breaks If...** card.
- [ ] Delimiter-safe export (`TAB` or `;` separated, no unescaped newlines) tagged cleanly (`db::isolation`, `os::vm`).
- [ ] Review schedule caps daily new cards (`<= 25/day`) and schedules cumulative interleaved practice.

## 5. Self-Grading Calibration Rubric (Preventing Self-Deception)
Grade every closed-book recall attempt strictly on an honest binary pass/fail scale (`Again` vs. `Good`):
- **Pass (`Good`)**: Recalled the exact causal mechanism, contrast, or edge case cleanly from memory without peeking at hints.
- **Partial / Hand-Waved (`Again`)**: Recognized the answer *after* flipping the card (`"Oh right, I knew that!"`) — that is **recognition**, NOT recall! Always grade `Again` so spaced repetition resurfaces it tomorrow.
- **Card Rewrite Trigger (Leeches)**: Any card failed `>= 4` times (`leech`) is almost always poorly worded or tests 2+ ideas at once -> split immediately into 2 simpler atomic cards plus a concrete counterexample.
- **Interleaving Rule**: Never review a deck sorted strictly in textbook chapter order; enable shuffled mixed-tag review once `>= 2` chapters are unlocked.

