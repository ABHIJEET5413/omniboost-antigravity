# OmniBoost v2.0.0 — Knowledge Pack (student-capstone)

Upload this file to your ChatGPT Custom GPT / ChatGPT Project / Claude Project knowledge base alongside the companion instructions file. Contains complete protocols and deep reference playbooks for **16 curated skills**.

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

## Skill: core-07-task-router (01-cognitive-core)

# Core 07 — Task Router & Context Budget Governor

Prevent attention dilution on fast, everyday, and open-weight models by routing every request to the smallest high-signal set of skills and the lightest valid execution track before any design or code turn begins.

## Pre-Flight Inspection Gate

Inspect these workspace signals before recommending a route or skill bundle:

1. **Check Existing State & Artifacts**: Look for `PROJECT_STATE.md`, `docs/SPEC.md`, `docs/SCHEMATICS.md`, and `registry.json` to see whether work is greenfield, mid-milestone, or a hotfix.
2. **Fingerprint Repository Manifests**: Inspect root manifests (`package.json`, `pyproject.toml`, `Cargo.toml`, `go.mod`, `Dockerfile`, `terraform/`, `foundry.toml`, `pubspec.yaml`, `.github/workflows/`) to identify exact languages, frameworks, and active domains.
3. **Estimate Change Blast Radius**: Count likely touched files (`1–3` vs. `4+`), schema/API contract impact, and external security/data risk.

## Deterministic Execution Protocol

Follow [references/routing-decision-matrix.md](references/routing-decision-matrix.md) to output a crisp 10-line **Routing Plan**:

1. **Select Execution Track (3 Tracks Only)**:
   - *Track A — Full Stage Pipeline*: Triggered by greenfield builds, `>= 4` touched files, schema migrations, new services, or auth/payment boundaries (`core-01` -> `core-02` -> `core-03` -> `core-05` -> `core-06`).
   - *Track B — Scientific Bug Fast-Path*: Triggered by isolated failing tests, crashes, or regressions without schema/architecture redesign (`core-04` -> `core-05`).
   - *Track C — Targeted Docs/Advisory*: Triggered by RFCs, PRDs, audits, SEO copy, or single-file refactoring (`core-01` or matching specialist skill + mechanical verification).
2. **Select Curated Bundle OR Surgical Skills (`<= 18` Total Active Skills)**:
   - Pick **1 primary curated bundle** from `registry.json` (e.g., `fullstack`, `ml`, `devops`, `github-ops`, `security`) OR query `node cli/install.mjs search <keyword>` and attach `1–4` surgical specialist skills alongside Tier 1 Core.
3. **Assign Primary Domain Owner Per File Boundary**:
   - Declare which single domain skill governs each directory/layer (e.g., `fe-nextjs-app-router` for `app/`, `be-auth-rbac-abac` for `src/api/`, `db-postgres-schema-indexing` for `db/migrations/`) and confirm the strictest-guardrail rule on shared seams.
4. **Declare Lazy-Load Trigger Points**:
   - Specify which `references/` playbooks stay unloaded until the matching milestone activates, keeping baseline prompt overhead minimal.
5. **Hand Off Immediately**:
   - Pass the Routing Plan directly to the first active stage (`core-01-deep-architect`, `core-04-root-debugger`, or the selected specialist skill).

## Quantitative & Structural Guardrails

- **Hard Active Skill Ceiling**: Never activate or recommend installing more than **18 skills** into a single agent session (ideal target: `6` core + `2–8` domain skills).
- **Single Primary Pack Per File**: Every file path in a multi-domain task maps to exactly **1** primary specialist skill plus conflict-escalation rules on security/data seams.
- **Zero Premature Reference Dumping**: Load `references/` files strictly on demand during the milestone that needs them—never preload every reference file upfront.
- **Track Justification**: Every routing output states exact file-count estimate, schema/security impact, selected track (A/B/C), and exact verification command.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Installing all 200+ OmniBoost skills into one active agent context at once.
- **Strictly Forbidden**: Skipping Track A (`core-01` + `core-02`) on schema-altering or multi-service features to save turns.
- **Strictly Forbidden**: Routing an active unexplained runtime crash straight to `core-03-spec-builder` instead of `core-04-root-debugger`.
- **Strictly Forbidden**: Activating mutually conflicting framework skills simultaneously (e.g., React + Vue + Svelte on a single React repository).
- **Strictly Forbidden**: Starting code edits inside the routing step itself.

## Progressive References & Worked Example

- Routing decision tree & bundle selector: [references/routing-decision-matrix.md](references/routing-decision-matrix.md)
- Complete multi-domain routing example: [examples/multi-domain-routing-example.md](examples/multi-domain-routing-example.md)

### Reference: core-07-task-router/routing-decision-matrix.md

# Task Routing Decision Matrix & Context Budget Playbook

## 1. Execution Track Selection Rules

| Task Characteristics | Required Track | Entry Skill | Mandatory Exit Artifacts |
| --- | --- | --- | --- |
| Greenfield project, `>= 4` files, DB schema change, new service, or auth/billing flow | **Track A (Full Pipeline)** | `core-01-deep-architect` | `docs/SPEC.md`, `docs/SCHEMATICS.md`, code + tests, `docs/AUDIT_REPORT.md`, `PROJECT_STATE.md` |
| Failing test, runtime stack trace, memory leak, flaky CI, N+1 query, race condition | **Track B (Bug Fast-Path)** | `core-04-root-debugger` | Observed reproducer, proven root cause, minimal diff (`<= 3` files), permanent regression test |
| PR review, release changelog, RFC/ADR, PRD, SEO metadata, study guide, resume | **Track C (Specialist Track)** | Matching Category Skill | Concrete disk deliverable + mechanical verification (`cli/verify.mjs` / linters) |
| Underspecified one-liner prompt ("build me a better app") lacking goals or constraints | **Track 0 (Prompt Clarity)** | `core-08-prompt-optimizer` | Structured task specification with explicit scope, constraints, and acceptance criteria |

## 2. Manifest-to-Bundle Auto-Mapping Table

| Workspace Manifest / Signal | Primary Curated Bundle | Surgical Add-Ons (`cli/install.mjs add`) |
| --- | --- | --- |
| `next.config.*` + `prisma/` + `package.json` | `fullstack` (18) | `be-payments-billing-ledger`, `qa-e2e-playwright-cypress` |
| `pyproject.toml` (`torch`, `transformers`, `peft`, `sklearn`) | `ml` (16) | `ai-rag-chunking-retrieval`, `ai-prompt-eval-harnesses` |
| `Dockerfile` + `k8s/` + `terraform/` + `.github/workflows/` | `devops` (18) | `gh-actions-cicd`, `sec-container-cloud-posture` |
| `dbt_project.yml` + `dags/` + `*.sql` | `data` (16) | `db-query-plan-optimization`, `sql-window-analytics-mastery` |
| `ProjectSettings/` (Unity), `project.godot`, `*.uproject`, `three` | `gamedev` (16) | `doc-mermaid-system-diagrams` |
| `pubspec.yaml`, `app.json` (Expo), `src-tauri/`, `electron` | `mobile` (16) | `sec-oauth2-jwt-hardening` |
| `Cargo.toml`, `CMakeLists.txt`, `go.mod`, `platformio.ini` | `systems-iot` (14) | `gh-release-changelog` |
| `foundry.toml`, `hardhat.config.*`, `contracts/*.sol` | `web3` (12) | `sec-applied-cryptography` |

## 3. Context-Budget Math for Everyday Models

| Active Skill Count | Approx. Level-0 Metadata Tokens | Approx. Active `SKILL.md` Tokens (2–3 triggered) | Attention Reliability |
| --- | ---: | ---: | --- |
| **8–18 skills (Recommended)** | ~400–850 tokens | ~2,500–3,800 tokens | High — crisp routing, zero instruction drift |
| **25–50 skills (Degraded)** | ~1,400–2,800 tokens | Risk of sibling trigger overlap | Medium — higher risk of skipped guardrails |
| **200+ skills (Forbidden)** | ~10,000+ tokens | Severe attention dilution | Low — fast models drop constraints mid-turn |

## 4. Multi-Domain Conflict Escalation Checklist

When a milestone crosses two domains (for instance, Next.js frontend + FastAPI backend + Postgres migration + Docker container):
1. Map each directory to **one** primary skill (`web/` -> `fe-nextjs-app-router`, `api/` -> `be-python-fastapi-django`, `migrations/` -> `db-zero-downtime-migrations`, `infra/` -> `ops-docker-multistage-hardening`).
2. At security boundaries (auth routes, SQL queries, file uploads, webhooks), apply the union of the **strictest** rules from both sides (schema validation + RBAC + parameterized SQL + rate limit).
3. Never modify files across more than **3 paths** in a single unverified edit cycle regardless of how many domains are involved.

---

## Skill: gh-pr-author (02-github-git-ops)

# GitHub Pull Request Author (`gh-pr-author`)

Optimize for reviewer comprehension speed and rollback safety. Treat every outgoing pull request as a documented production change record rather than a raw code dump.

## Pre-Flight Inspection Gate

Before opening or marking a PR ready for review:

1. **Measure Scope & Churn**: Run `git diff --stat origin/main...HEAD` to inspect changed file count, insertion/deletion totals, and unintended file drift (lockfiles, formatter churn, debug configs).
2. **Enforce Single-Responsibility Boundary**: Confirm the branch solves exactly one logical concern—never bundle unrelated refactoring, formatting sweeps, and behavioral changes inside one diff.
3. **Check Stack Eligibility**: If non-generated changes exceed 400 lines or span > 12 files across multiple layers (schema, backend service, UI), plan a vertical or layered stack using [references/stacked-pr-and-template-guide.md](references/stacked-pr-and-template-guide.md) before pushing.

## Deterministic Execution Protocol

Follow six concrete steps from local branch to ready-for-review PR:

1. **Step 1 — Partition Oversized Work Into Stacked PRs (When > 400 Non-Generated LOC)**:
   - Slice strictly in dependency order: `(1) Expand-only schema/types/flags` -> `(2) Core backend logic + tests behind feature flag` -> `(3) API/UI wiring + e2e verification` -> `(4) Cleanup/flag removal`.
   - Point each child PR's base branch to its parent (`gh pr create --base feat/step-1`) and include an explicit stack navigation table at the top of every PR body.
2. **Step 2 — Run Full Local Verification Suite**:
   - Execute formatter check, linter, typechecker, build, and unit/integration tests cleanly against the current `HEAD` commit. Capture exact command lines and concise pass summaries as proof.
3. **Step 3 — Perform Line-by-Line Self-Review**:
   - Inspect `git diff origin/main...HEAD` in full before requesting any human reviewer.
   - Strip dead imports, `console.log`/`print` artifacts, commented-out legacy blocks, unrelated whitespace edits, and unintended dependency bumps.
4. **Step 4 — Author Structured PR Description**:
   - Use Conventional PR Title format (`feat(scope): summary`, `fix(scope): summary`) capped at `<= 72` characters.
   - Populate all five mandatory sections: **Why** (problem + linked issue `Fixes #N`), **What** (bulleted design deltas), **Risk & Blast Radius** (migrations, feature flags, perf/auth touchpoints), **Rollback Plan** (exact revert or flag-off command), and **Verification Evidence** (executed commands, exit codes, screenshots/traces for UI).
5. **Step 5 — Annotate Tricky Hunks Proactively**:
   - Leave 1–3 brief author self-comments on non-obvious tradeoffs or intentional edge-case decisions so reviewers don't waste cycles reverse-engineering intent.
6. **Step 6 — Open as Draft Until Green, Then Assign Targeted Reviewers**:
   - Open via `gh pr create --draft` if CI checks take > 2 minutes; convert with `gh pr ready` only after CI passes and `CODEOWNERS` reviewers are assigned.

## Quantitative & Structural Guardrails

- **Target Diff Ceiling**: Keep standard PRs `<= 400` net non-generated lines (`<= 200` ideal for fast `< 15 min` review). Hard cap `<= 600` non-generated lines unless accompanied by an explicit non-splittable justification (e.g., mechanical rename).
- **Mandatory 5-Part Description**: Zero PRs opened with blank bodies or single-line descriptions; all five sections (Why, What, Risk, Rollback, Verification Evidence) must be filled with concrete facts.
- **Zero Mixed Refactor + Behavior**: Separate mechanical renames or formatting sweeps into dedicated `[no-behavior-change]` PRs ahead of functional commits.
- **Exact Rollback Readiness**: Every PR touching database schemas, environment variables, or public APIs must document whether `git revert` is safe or requires a staged flag toggle / down-migration.
- **Rebase Discipline on Stacked Merges**: After a parent PR merges, retarget child PRs to `main` and rebase with `git rebase --onto origin/main <old-parent-tip>` before requesting re-review.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Opening a 1,500+ line "kitchen-sink" PR mixing schema migrations, library upgrades, refactors, and UI features in one reviewable unit.
- **Strictly Forbidden**: Writing "tested locally" or "works on my machine" instead of verbatim test commands, counts, and exit status.
- **Strictly Forbidden**: Requesting reviewer attention while CI is red, merge conflicts remain unresolved, or self-review hasn't removed debug prints and stray files.
- **Strictly Forbidden**: Force-pushing (`git push --force-with-lease`) over commits already actively under review without notifying reviewers what changed between revisions (prefer incremental fixup commits during active review, squash on merge if policy dictates).
- **Strictly Forbidden**: Leaving linked issues unreferenced (`Fixes #123` / `Refs #123`) or omitting visual before/after captures on UI changes.

## Progressive References & Worked Example

- PR template, self-review checklist, and Git stacked-branch commands: [references/stacked-pr-and-template-guide.md](references/stacked-pr-and-template-guide.md)
- Complete walkthrough slicing a 920-LOC feature into a 3-PR stack with `gh` CLI output: [examples/stacked-feature-pr-slicing.md](examples/stacked-feature-pr-slicing.md)

### Reference: gh-pr-author/stacked-pr-and-template-guide.md

# Stacked PR Slicing & Author Self-Review Playbook

## 1. Diff Size Tiers & Expected Review Latency

| Non-Generated LOC | Classification | Reviewer Comprehension | Required Author Strategy |
| --- | --- | --- | --- |
| `<= 200` lines | Optimal Atomic PR | High defect detection; `< 15 min` review | Open directly after local self-review and green checks |
| `201 – 400` lines | Standard Bounded PR | Solid review quality; `15 – 30 min` | Group related files cleanly; add 1–3 author guide comments on non-obvious hunks |
| `401 – 600` lines | Upper Tolerance | Diminishing focus; requires navigation cues | Justify why further slicing breaks atomicity OR split into 2 stacked PRs |
| `> 600` lines | Oversized (Split Required) | Rubber-stamp risk rises sharply | Mandatory decomposition into stacked PRs unless auto-generated lockfile/snapshot/codemod |

## 2. Canonical PR Description Template

```markdown
## Why
<!-- Link issue and state the concrete user or system problem being solved. -->
Fixes #342 — Webhook retries currently double-credit seats during transient DB timeouts.

## What
- Added unique `processed_events(event_id)` table via expand-only migration `0041`.
- Wrapped invoice update and event ledger insert in a single SQL transaction.
- Added integration test verifying idempotent replay behavior.

## Risk & Blast Radius
- **Area:** Billing webhook ingress (`POST /webhooks/billing`).
- **Migration safety:** Additive table creation only; zero locks on existing `invoices` table.
- **Feature flag:** Controlled by `ENABLE_WEBHOOK_DEDUP` (default `true` in staging, `false` in prod until smoke test passes).

## Rollback Plan
- Instant mitigation: Set `ENABLE_WEBHOOK_DEDUP=false` (zero deploy required).
- Code rollback: Safe to `git revert` commit; unused `processed_events` table remains benign.

## Verification Evidence
- `npm run lint` -> exit 0 (0 warnings)
- `npm run typecheck` -> exit 0
- `npm test -- test/webhooks/billing.test.ts` -> exit 0 (14/14 passed, including duplicate-replay test)
```

## 3. Stacked PR Slicing Architecture

When building a multi-layer feature, stack branches so every PR compiles, passes CI, and can deploy safely behind a dark-launch flag:

```mermaid
flowchart LR
    Main["main"] --> PR1["PR 1: Expand Schema + Types<br/>(+140 LOC, flag off)"]
    PR1 --> PR2["PR 2: Domain Service + Unit Tests<br/>(+260 LOC, dark-launched)"]
    PR2 --> PR3["PR 3: Route Wiring + UI + E2E<br/>(+210 LOC, flag gated)"]
```

### Git & `gh` CLI Commands for Managing a 3-PR Stack

```bash
# Create PR 1 off main
git switch -c feat/audit-export-1-schema origin/main
# ... commit schema & types ...
git push -u origin feat/audit-export-1-schema
gh pr create --base main --title "feat(audit): add export_jobs schema and types (1/3)" --body-file pr1.md

# Create PR 2 stacked on PR 1
git switch -c feat/audit-export-2-worker feat/audit-export-1-schema
# ... commit worker & tests ...
git push -u origin feat/audit-export-2-worker
gh pr create --base feat/audit-export-1-schema --title "feat(audit): implement streaming CSV export worker (2/3)" --body-file pr2.md

# After PR 1 squash-merges into main, retarget and rebase PR 2 cleanly
git fetch origin
git switch feat/audit-export-2-worker
git rebase --onto origin/main feat/audit-export-1-schema
git push --force-with-lease origin feat/audit-export-2-worker
gh pr edit --base main
```

## 4. Pre-Open Author Self-Review Gate (10-Point Checklist)

1. `git diff --check` reports zero whitespace errors or conflict markers.
2. Zero stray `console.log`, `debugger`, `print(`, or commented-out dead code left in diff.
3. No unintended lockfile or generated snapshot churn outside the feature scope.
4. Every new public function/endpoint has at least one happy-path and one negative-path test.
5. Error messages avoid leaking stack traces, internal SQL, or secrets.
6. Database migrations separate expand steps from destructive column/table drops.
7. Feature flag defaults keep production behavior unchanged until rollout verification.
8. PR title follows Conventional Commits (`<type>(<scope>): <imperative summary>`).
9. Base branch matches intended stack parent (never accidentally targeting `main` with unmerged parent commits).
10. Draft status converted to Ready only after CI status checks turn green.

---

## Skill: gh-oss-readme-landing (02-github-git-ops)

# GitHub Open-Source README Landing Engineering

Turn a GitHub repository's `README.md` into an authoritative, zero-fluff developer landing page that proves utility within 30 seconds and funnels readers smoothly into installation, docs, or contributions.

## Pre-Flight Inspection Gate

Verify ground truth from the repository before writing a single headline or benchmark row:

1. **Inspect Package & CLI Entrypoints**: Read `package.json`, `Cargo.toml`, `pyproject.toml`, `go.mod`, and `bin/` entrypoints to confirm the exact published package name, binary command, license identifier, and minimum runtime version.
2. **Execute Quickstart Commands**: Verify that the installation command and minimal example actually exist in the current repository rather than copying deprecated flags from stale docs.
3. **Audit Existing Docs & Community Files**: Inventory existing files (`docs/`, `CONTRIBUTING.md`, `SECURITY.md`, `LICENSE`, `CHANGELOG.md`, `benchmarks/`) so every funnel link resolves to a real path on disk.
4. **Verify Benchmark Provenance**: Locate reproducible benchmark scripts and raw measurement output; never invent speedup ratios or latency numbers lacking a runnable harness.

## Deterministic Execution Protocol

Structure every `README.md` in strict top-to-bottom conversion order using [readme-conversion-architecture.md](references/readme-conversion-architecture.md):

1. **Above-the-Fold Hero (First ~15 Lines)**:
   - Place the project H1 title, a **single crisp 1-sentence value proposition** stating *what it does, for whom, and its concrete technical edge*, and a clean row of `<= 5` functional badges.
   - Follow immediately with a 3-bullet "Why `<project>`?" capability summary or a compact terminal output/architecture visual so visitors grasp the tool without scrolling.
2. **30-Second Copy-Paste Quickstart**:
   - Provide **one canonical install command**, **one minimal runnable command or code block (<= 12 lines)**, and the **exact expected stdout/output**.
   - Keep zero-config defaults front and center; defer multi-flag configuration tables to `docs/`.
3. **Scannable Architecture & Mental Model**:
   - Render a compact Mermaid `flowchart LR` or `sequenceDiagram` (5–9 nodes max) illustrating data flow, runtime boundaries, and zero-dependency guarantees.
   - Quote every node label containing parentheses or brackets so GitHub renders cleanly across light and dark modes.
4. **Verifiable Benchmarks & Tradeoff Table**:
   - Present hardware specs (CPU, RAM, OS), dataset size, tool versions, commit SHA, warmup iterations, and exact CLI command alongside p50/p95/throughput columns.
   - Include a balanced **"When NOT to use `<project>`"** note to build immediate senior-engineer trust.
5. **Progressive Disclosure & Contributor Funnel**:
   - Link cleanly to deep documentation (`docs/`), `CONTRIBUTING.md` (with `good first issue` search URL), `SECURITY.md`, `CHANGELOG.md`, and exact `LICENSE`.
   - Cap root `README.md` length at `<= 350` lines by moving exhaustive API references, flag catalogs, and troubleshooting essays into `docs/`.

## Quantitative & Structural Guardrails

- **Badge Ceiling**: Maximum `5` status badges above the fold (CI build status, registry version, license, coverage or runtime floor, security/SSF scorecard); zero decorative vanity shields.
- **One-Sentence Hook**: Lead value proposition must stay `<= 28` words with zero buzzword fluff ("blazingly fast", "next-gen revolutionary", "AI-powered magic").
- **30-Second Quickstart Ceiling**: Quickstart install + invocation snippet must execute end-to-end in `<= 3` shell commands and `<= 15` lines total without requiring external paid API keys.
- **Benchmark Reproducibility**: Every numeric claim (`3.4x faster`, `14 ms p95`) must state dataset size, hardware spec, baseline tool version, and relative path to the runnable benchmark script.
- **Zero Dead Links or Stale Flags**: 100% of relative Markdown links and CLI flags referenced in `README.md` must match existing repository files and current CLI `--help` output.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Stacking 10–20 Shields.io badges (PRs welcome, coffee donations, Twitter followers, broken codeclimate widgets) that push the actual product description below the fold.
- **Strictly Forbidden**: Publishing unverified marketing benchmarks ("100x faster than competitors!") with missing hardware specs, tool versions, or reproduction scripts.
- **Strictly Forbidden**: Dumping a 1,000-line exhaustive API manual directly inside root `README.md` instead of linking progressive `docs/` pages.
- **Strictly Forbidden**: Shipping a quickstart code snippet containing broken imports, pseudo-code placeholders, or outdated v1 flags that fail when copied verbatim.
- **Strictly Forbidden**: Writing light-mode-only opaque PNG diagrams with dark text that become unreadable on GitHub's dark theme when clean Mermaid syntax works natively.

## Progressive References & Worked Example

- Above-the-fold layout, badge rules & benchmark rubric: [references/readme-conversion-architecture.md](references/readme-conversion-architecture.md)
- Complete bloated-README overhaul & verification walkthrough: [examples/oss-cli-readme-overhaul.md](examples/oss-cli-readme-overhaul.md)

### Reference: gh-oss-readme-landing/readme-conversion-architecture.md

# Open-Source README Conversion & Architecture Playbook

## 1. Above-the-Fold Anatomy (First 600px Viewport Budget)

Developers evaluate an open-source repository in 8–15 seconds before deciding whether to install, star, or bounce. Every element above the fold must earn its vertical pixels:

| Slot | Target Budget | Purpose | Failure Mode to Avoid |
| --- | --- | --- | --- |
| **1. Title + 1-Line Hook** | `1–2 lines` (`<= 28 words`) | Concrete problem + mechanism + target audience | Buzzwords without stating what the binary/library actually accepts or emits |
| **2. Badge Strip** | `1 line` (`<= 5 badges`) | Machine-verified liveness (CI, latest release, license, runtime) | Multi-row badge walls pushing content down 250px |
| **3. Proof Visual / Terminal GIF / Diagram** | `8–14 lines` | Instant mental model of input -> transformation -> output | Oversized marketing hero banner with zero technical information |
| **4. 30-Second Quickstart** | `<= 15 lines` | Copy-paste install + runnable example + expected stdout | Requiring 6 prerequisite services before first Hello World |

## 2. Strict Badge Discipline Matrix

| Badge Type | Include? | Exact Signal Provided |
| --- | --- | --- |
| GitHub Actions CI (`main` branch workflow) | **Yes** | Proves tests pass on HEAD today |
| Package Registry Version (npm / PyPI / crates.io / Go) | **Yes** | Shows current SemVer maturity & release activity |
| License (`MIT`, `Apache-2.0`, `MPL-2.0`) | **Yes** | Unblocks enterprise legal adoption instantly |
| Runtime / Size Floor (`Node >= 20`, `zero deps`, `gzipped size`) | **Optional** | Differentiates lightweight tools quantitatively |
| OpenSSF Scorecard / Coverage | **Optional (Pick 1)** | Signals security hygiene or test rigor |
| Stars, Forks, Contributors, "Made with Love", Hit Counters | **Never** | GitHub sidebar already shows Stars/Forks; pure visual noise |

## 3. Verifiable Benchmark Table Requirements

Never present bare speedup multipliers. Every benchmark section must supply:

1. **Environment Block**: Exact CPU model, core count, RAM, OS kernel, and compiler/runtime version (e.g., `Apple M2 Pro 10-core, 16 GB RAM, macOS 15.2, Rust 1.84.0`).
2. **Workload Spec**: Exact fixture file size, row/record count, and command flags passed to every tool tested.
3. **Methodology**: Warmup runs (`--warmup 3`), measured runs (`--runs 10` via `hyperfine`), and metric definition (`median`, `p95`, `peak RSS`).
4. **Reproduction Command**: One command referencing a versioned script (`./benchmarks/run.sh`) so skeptics can verify results locally.

## 4. Progressive Disclosure Map (`<= 350` Line Root README)

Keep root `README.md` crisp by routing specialized audiences to dedicated files:

| Audience | What Stays in `README.md` | Where Deep Material Moves |
| --- | --- | --- |
| **Evaluator** | Value prop, 3-bullet tradeoffs, architecture diagram, benchmarks | `docs/comparison.md` |
| **First-Time User** | 1-command install, minimal runnable snippet, expected output | `docs/quickstart.md` |
| **Power User** | Top 5 CLI flags or core API signature | `docs/reference.md`, `docs/configuration.md` |
| **Contributor** | Local dev test command (`npm test` / `cargo test`) + link | `CONTRIBUTING.md`, `docs/architecture.md` |
| **Security Team** | Link to private reporting channel | `SECURITY.md` |

## 5. Pre-Publish README Verification Checklist

- [ ] Does `README.md` stay under `350` lines with `<= 5` badges?
- [ ] Do all Mermaid diagrams render cleanly on GitHub Dark & Light themes (quoted labels, zero raw HTML, balanced blocks)?
- [ ] Did every quickstart command run verbatim in a clean temp directory with exit code `0`?
- [ ] Do 100% of relative links (`docs/...`, `CONTRIBUTING.md`, `LICENSE`) resolve to files committed on `main`?
- [ ] Is there an explicit **"Non-Goals / When Not to Use"** subsection preventing mismatched user expectations?

---

## Skill: doc-academic-capstone-reports (16-docs-architecture)

# Academic Capstone & Technical Paper Author

## Pre-Flight Inspection Gate
1. Confirm target format and rubric weights (IEEE two-column, ACM, LaTeX/Markdown university capstone rubric, page/word ceiling, citation style: IEEE numeric vs. APA).
2. Inspect actual experimental artifacts (benchmark CSVs, confusion matrices, repository commits, hardware specs, dataset splits) — NEVER fabricate citation keys, p-values, accuracy numbers, or related-work papers.
3. Verify whether human-subjects data, third-party datasets, or open-source licenses require an explicit ethics and attribution statement.

## Deterministic Execution Protocol
1. **Write a Quantitative Structured Abstract**: Deliver a 150–250 word abstract containing exactly 4 parts: Problem & Gap -> Proposed System/Method -> Experimental Setup & Baseline -> Measured Quantitative Delta.
2. **Construct a Synthesis Literature Matrix**: Compare `>= 5` verified prior approaches across structured dimensions (Method, Dataset/Domain, Core Strength, Verified Limitation) rather than writing isolated summary paragraphs.
3. **Document Methodology for Independent Replication**: Specify exact architecture diagrams, mathematical formulation, dataset split boundaries, hyperparameters, hardware specs (CPU/GPU/RAM), and pinned software versions.
4. **Report Results Against Fair Baselines With Variance**: Present primary and secondary metrics alongside baselines, runtime/memory cost, ablation studies, and error-mode slices (where the system fails, not just aggregate averages).
5. **Close With Threats to Validity & Reproducibility Appendix**: Enumerate internal, external, and construct validity threats plus exact commands/seeds to reproduce every table and figure from the repository.

## Quantitative & Structural Guardrails
- `0` fabricated citations, DOIs, author lists, or benchmark scores; every unverified citation placeholder MUST be flagged explicitly as `[CITATION_NEEDED: <topic>]` for author lookup rather than invented.
- Every figure and table MUST be numbered sequentially (`Figure 1`, `Table 1`), referenced explicitly in body prose, and carry a self-contained caption stating units and sample size `n`.
- Every experimental claim MUST report **baseline vs. proposed system**, metric units, and variance/confidence intervals across `>= 3` seeds or cross-validation folds where stochasticity exists.
- Dedicated **Limitations & Threats to Validity** subsection MUST list `>= 3` concrete technical constraints (data bias, latency ceiling, edge-case failure modes).
- Maintain objective third-person or restrained first-person-plural academic voice; eliminate marketing hype ("revolutionary", "groundbreaking", "seamlessly solves").

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Hallucinated Bibliography Entries**: Inventing plausible-sounding paper titles, arXiv IDs, or DOIs that do not exist.
- **Cherry-Picked Baselines**: Comparing a tuned proposed system against an untuned trivial strawman while omitting strong standard baselines.
- **Metric Without Cost**: Claiming "+2.1% F1" while hiding a 15x inference latency explosion or massive VRAM increase.
- **Unreferenced Figures**: Dropping charts or Mermaid diagrams into a chapter without interpreting what quantitative trend the reader should notice in prose.
- **Vague Future Work Padding**: Ending with generic "in the future we will improve accuracy using deep learning" instead of specific engineering follow-ups tied to measured error slices.

## Progressive References & Worked Example
- Capstone chapter blueprint, evaluation rigor checklist, and threats-to-validity taxonomy: [references/capstone-evaluation-rubric.md](references/capstone-evaluation-rubric.md)
- Complete worked example: [examples/capstone-evaluation-chapter.md](examples/capstone-evaluation-chapter.md)

### Reference: doc-academic-capstone-reports/capstone-evaluation-rubric.md

# Engineering Capstone & IEEE Technical Report Rubric

## 1. Standard 7-Chapter Capstone Blueprint
| Chapter | Recommended Share | Mandatory Evidence Artifacts |
| --- | --- | --- |
| 1. Introduction & Problem Formulation | 10% | Quantified problem gap, numbered Research Objectives (`RO-1..RO-3`), scope boundaries |
| 2. Related Work & Gap Synthesis | 15% | Comparative literature matrix (>= 5 verified works) highlighting exact unaddressed gap |
| 3. System Requirements & Architecture | 15% | FR/NFR table, HLD trust-boundary diagram, Logical ERD / dataflow schematic |
| 4. Methodology & Implementation | 20% | Exact algorithms, design tradeoffs, stack versions, reproducible config table |
| 5. Experimental Evaluation & Ablation | 25% | Baseline comparison table, variance across seeds/runs, latency/memory profile, failure analysis |
| 6. Threats to Validity & Ethics | 10% | Internal/external/construct validity, privacy/license compliance, operational limits |
| 7. Conclusion & Reproducibility Appendix | 5% | Objective-by-objective verification matrix + exact CLI reproduction commands |

## 2. Four-Category Threats to Validity Framework
Every rigorous engineering report addresses all four validity lenses:
- **Internal Validity**: Could data leakage, warm CPU caches, background OS jitter, or hyperparameter asymmetry bias the measured gain?
- **External Validity**: How well do findings generalize beyond the tested dataset, hardware tier, or synthetic workload distribution?
- **Construct Validity**: Do the chosen proxy metrics (e.g., BLEU, synthetic latency, unit test pass rate) genuinely measure real user utility?
- **Conclusion Validity**: Is the sample size `n` and run count sufficient to distinguish true improvement from random noise?

## 3. Experimental Table Formatting Rules
- Bold the best value per metric column ONLY when it exceeds the runner-up beyond reported standard deviation.
- Include direction arrows in column headers: `Macro-F1 (↑)`, `p99 Latency ms (↓)`, `Peak RAM MB (↓)`.
- State hardware and dataset split in the table footnote (`Evaluated on Intel i7-13700H, 32 GB RAM, held-out test split n = 1,200, mean ± std over 5 seeds`).

## 4. Pre-Submission Academic Integrity & Quality Audit
- [ ] Every citation in prose exists in the bibliography and has been verified from real papers provided or retrieved by the author.
- [ ] Every Research Objective (`RO-1..RO-N`) introduced in Chapter 1 maps explicitly to a quantitative result row in Chapter 5.
- [ ] At least one ablation experiment isolates which sub-component contributes the largest gain.
- [ ] At least one qualitative error-analysis table categorizes concrete failure cases (false positives, edge inputs, timeouts).
- [ ] Reproducibility appendix specifies commit SHA, runtime versions, dataset checksum/source, and exact seed arguments.

## 5. Viva Defense & Artifact Reproducibility Checklist
| Artifact Category | Required Evidence in Appendix | Verification Question |
| --- | --- | --- |
| Dataset Provenance | Exact source URL/DOI, license, class counts, split hash | Can an external reviewer verify zero train/test contamination? |
| Code & Environment | Git commit SHA, `requirements.lock` / `package-lock.json`, OS/CPU/GPU | Does a clean container execute the exact evaluation script? |
| Statistical Rigor | Seed list (`[42, 101, 202, 303, 404]`), mean ± std, significance test | Are gains larger than run-to-run variance across seeds? |
| Qualitative Failures | 3–5 categorized error slices with concrete input examples | Does the report honestly diagnose where the system still breaks? |
| Cost & Footprint | Peak VRAM/RAM, disk index size, p50/p95 latency per query | Are accuracy gains evaluated alongside real compute cost? |

---

## Skill: doc-mermaid-system-diagrams (16-docs-architecture)

# Mermaid System Diagram Craftsperson

## Pre-Flight Inspection Gate
1. Identify the exact target reader (on-call SRE, frontend developer, security auditor, executive) and choose ONE viewpoint per diagram (Context, Container, Sequence, State, or ERD).
2. Inspect live configuration files (`docker-compose.yml`, Terraform, Kubernetes manifests, router files) so every node name, port, protocol, and datastore reflects reality rather than guesswork.
3. Locate the diagram validator (`node cli/verify.mjs` or `node scripts/validate-diagrams.mjs`) so every edited diagram is mechanically checked before handoff.

## Deterministic Execution Protocol
1. **Pick the Canonical Mermaid Dialect**: Use `flowchart TB` / `flowchart LR` for topology and trust boundaries, `sequenceDiagram` for cross-service runtime protocols and failure paths, `stateDiagram-v2` for entity lifecycles, and `erDiagram` for relational cardinality.
2. **Enforce Visual Density & Subgraph Hierarchy**: Partition components into `2–5` clear trust or deployment subgraphs (e.g., Public Edge, Application Tier, Persistence Tier, External Vendors) with concise directional flow (`TB` or `LR`).
3. **Label Every Edge With Protocol & Semantics**: Annotate arrows with transport, auth, and sync/async semantics (`HTTPS + JWT`, `gRPC mTLS`, `Async Event / SQS`) rather than bare unlabeled arrows.
4. **Represent Failure & Fallback Paths Explicitly**: Include error branches (`alt` blocks in sequences, dashed fallback edges in flowcharts) showing timeouts, circuit breakers, or dead-letter queues.
5. **Run Mechanical Syntax Verification**: Validate balanced `subgraph`/`end` and `alt`/`end` blocks, quoted labels containing special characters, and zero Mermaid parser syntax errors via `node cli/verify.mjs`.

## Quantitative & Structural Guardrails
- Keep every single diagram strictly `<= 18` nodes and `<= 25` edges; split sprawling systems into a Level-1 Context diagram plus focused Level-2 Container diagrams.
- Always double-quote node labels containing parentheses, brackets, colons, slashes, or `<br/>` (e.g., `api["Order API (Go)"]`), preventing Mermaid lexer collisions.
- Every sequence diagram MUST model at least `1` failure/timeout branch (`alt` / `else` / `end`) alongside the primary success flow.
- Every diagram MUST be accompanied by a `3–6` bullet caption or legend explaining trust boundaries, synchronous vs. asynchronous links, and single points of failure.
- Avoid custom hard-coded dark/light CSS hex colors that break contrast in GitHub light vs. dark theme unless defining neutral accessible `classDef` palettes.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Spaghetti Everything-Diagrams**: Cramming 40 microservices, 12 tables, and CI pipelines into one unreadable hairball that nobody can scan.
- **Unquoted Special Characters**: Writing `A[Auth Service (OAuth2)]` without quotes, causing Mermaid renderers to crash with parse errors.
- **Mystery Arrows**: Drawing `A --> B` without specifying whether the call is synchronous HTTP, async queue message, or read-only replica query.
- **Stale Hand-Drawn PNGs**: Committing binary architecture screenshots with no version-controlled text source, guaranteeing diagram rot on the next sprint.
- **Unclosed Control Blocks**: Missing `end` keywords for nested `subgraph`, `alt`, `opt`, or `loop` blocks.

## Progressive References & Worked Example
- Diagram type selection, syntax safety rules, and readability budgets: [references/mermaid-syntax-and-c4-rules.md](references/mermaid-syntax-and-c4-rules.md)
- Complete worked example: [examples/webhook-delivery-diagrams.md](examples/webhook-delivery-diagrams.md)

### Reference: doc-mermaid-system-diagrams/mermaid-syntax-and-c4-rules.md

# Mermaid Syntax Safety & C4 Visual Architecture Reference

## 1. Diagram Type Selection Table
| Question Answered | Mermaid Type | Ideal Node/Actor Cap | Mandatory Detail |
| --- | --- | --- | --- |
| Who interacts with our system? | `flowchart LR` (C4 Context) | 4–8 nodes | External personas, third-party SaaS, trust boundary |
| How are services & DBs deployed? | `flowchart TB` (C4 Container) | 8–16 nodes | Subgraphs by VPC/trust zone, protocols, datastores |
| What happens during request X? | `sequenceDiagram` | 4–7 participants | Auth check, latency-critical hops, `alt` error paths |
| What lifecycle states exist? | `stateDiagram-v2` | 5–10 states | Initial `[*]`, terminal states, guarded transitions |
| How do tables relate? | `erDiagram` | 5–12 entities | Crow's-foot cardinality (`\|\|--o{`), PK/FK/UK tags |

## 2. Mermaid Parser Landmines & Safe Patterns
| Broken Syntax | Why It Fails | Safe Replacement |
| --- | --- | --- |
| `node[API (v2)]` | Unquoted `()` parsed as stadium shape | `node["API (v2)"]` |
| `subgraph Public Edge` | Spaces without ID break edge targeting | `subgraph TB_EDGE["Public Edge"]` |
| `A --> B: JSON` | Sequence colon syntax invalid in flowchart | `A -->|"JSON / HTTPS"| B` |
| `USER \|\|--< ORDER` | Invalid ERD arrow token | `USER \|\|--o{ ORDER : places` |
| Node ID `end` | Reserved Mermaid block-closing keyword | Use `doneNode["End"]` or `finishState` |
| Unescaped quotes inside `""` | Prematurely closes label string | Use single quotes inside double quotes |

## 3. Edge Styling Semantics
Use consistent line styles so readers distinguish execution models at a glance:
- **Solid arrow (`-->`)**: Synchronous request/response path (caller blocks waiting for result).
- **Dotted arrow (`-.->`)**: Asynchronous event, webhook callback, background job, or fallback/DLQ path.
- **Thick arrow (`==>`)**: High-throughput primary data stream or write-critical hot path.

## 4. Visual Readability Audit Checklist
- [ ] Flow direction is consistent (`TB` for layered stacks, `LR` for pipelines) with minimal backward crossing arrows.
- [ ] Every external network boundary (Internet -> Edge -> Internal VPC -> Third-Party) is wrapped in a named `subgraph`.
- [ ] Every node label is `<= 4` words per line (use `<br/>` for secondary tech tag like `"Worker Pool<br/>(Go / SQS)"`).
- [ ] Sequence diagrams use `autonumber` when steps exceed 6 so prose can cite `Step 4` directly.
- [ ] All blocks (`subgraph`, `alt`, `loop`, `opt`, `par`) have exact matching `end` keywords.
- [ ] Verified with `node cli/verify.mjs` returning exit code `0`.

---

## Skill: doc-pitch-slide-narratives (16-docs-architecture)

# Pitch & Executive Slide Narrative Architect

## Pre-Flight Inspection Gate
1. Confirm audience persona, decision objective, and exact speaking time (e.g., `5-minute demo day`, `12-slide seed pitch`, `20-minute Q3 engineering roadmap review`).
2. Extract verified traction numbers, benchmarks, architecture facts, and pricing/cost figures from the workspace or user brief — mark any missing metric explicitly as `[INSERT METRIC]` instead of inventing numbers.
3. Identify the single concrete **Ask** (funding amount & milestones, architecture sign-off, headcount approval, pilot customer commitment) before outlining Slide 1.

## Deterministic Execution Protocol
1. **Build the Narrative Spine First**: Outline the complete deck as a sequence of `8–14` **Assertion Headlines** (complete sentences stating the takeaway of each slide) that read as a coherent 60-second executive summary on their own.
2. **Enforce Assertion-Evidence Slide Pairing**: For every slide, pair one punchy takeaway title with ONE primary visual evidence artifact (chart, architecture diagram, product screenshot, or 3-column comparison table) plus at most 3 ultra-short supporting bullets.
3. **Budget Word Density & Pacing**: Allocate exact speaking seconds per slide (matching total presentation clock with a 15% buffer for transitions) and write conversational speaker notes separate from sparse on-slide copy.
4. **Pre-Arm an Appendix for Skeptical Q&A**: Draft `3–5` backup slides answering the toughest technical, unit-economics, competitive, or security objections so the main deck stays focused and uncluttered.
5. **Run the 3-Second Glance Test**: Audit every slide to ensure an executive scanning for 3 seconds grasps the single core point without reading dense paragraphs.

## Quantitative & Structural Guardrails
- Main deck length MUST respect presentation time: `5–7` slides for a 3-minute demo, `10–12` slides for an investor pitch, `<= 15` slides for a 30-minute review.
- On-slide body copy MUST stay `<= 35 words` per slide (excluding chart labels and table headers); place detailed context inside `Speaker Notes`.
- Every slide title MUST be an **insightful assertion** (`<= 12` words, e.g., `"Hybrid RRF Cuts Search Latency 4x While Lifting Recall 18%"`) — NEVER a hollow topic label (`"Results"`, `"Architecture"`, `"Market"`).
- `100%` of quantitative claims MUST cite source/timeframe or carry an explicit `[VERIFY: ...]` placeholder; zero fabricated TAM billions or fake customer logos.
- Final slide MUST state the exact decision/ask, timeline, and 1–3 measurable milestones unlocked by approval.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Wall-of-Text Teleprompter Slides**: Pasting 120-word paragraphs onto slides so the audience reads silently instead of listening to the presenter.
- **Hollow Topic Headers**: Titling slides `"Problem"`, `"Solution"`, `"Traction"`, wasting the highest-attention real estate on every slide.
- **Vanity Top-Down TAM Math**: Claiming `"1% of a $500B global software market = $5B"` instead of bottom-up customer count × realistic ACV math.
- **Unanchored Feature Dumps**: Listing 14 product features without tying each capability to the quantified customer pain introduced on Slide 2.
- **Missing Q&A Defense**: Ending a deck with a blank `"Thank You / Questions?"` slide instead of keeping the Summary + Ask visible while holding backup proof slides ready.

## Progressive References & Worked Example
- Deck archetypes, pacing budgets, and assertion-evidence slide blueprint: [references/slide-narrative-framework.md](references/slide-narrative-framework.md)
- Complete worked example: [examples/devtools-seed-pitch-storyboard.md](examples/devtools-seed-pitch-storyboard.md)

### Reference: doc-pitch-slide-narratives/slide-narrative-framework.md

# Assertion-Evidence Slide Narrative Framework

## 1. Deck Archetypes & Slide Budgets
| Archetype | Time Limit | Main Slides | Core Story Arc |
| --- | --- | --- | --- |
| Hackathon / Demo Day | 3–5 min | 6–7 slides | Hook -> Quantified Pain -> Live Demo -> How It Works -> Proof -> Next |
| Pre-Seed / Seed Pitch | 10–12 min | 10–12 slides | Hook -> Pain -> Product -> Why Now -> Proof/Traction -> Bottom-Up Market -> GTM -> Moat -> Team -> Ask |
| Technical Exec Review | 15–20 min | 8–10 slides | Exec Decision Upfront -> Bottleneck Cost -> Options Matrix -> Chosen Design -> Rollout & Risk -> Ask |
| Capstone Viva Defense | 10–15 min | 9–11 slides | Problem Gap -> Objectives -> Architecture -> Methodology -> Baseline Results -> Error Analysis -> Limits |

## 2. Assertion-Evidence Slide Spec Sheet
Structure every slide output consistently with 5 crisp fields:
1. **Slide # & Time Budget**: e.g., `Slide 4 (45 sec)`
2. **Assertion Headline (`<= 12` words)**: Complete takeaway claim.
3. **Primary Visual Artifact**: Exact chart type (axes + highlighted delta), diagram, or screenshot to place in the main 65% visual area.
4. **On-Slide Text (`<= 35` words total)**: Max 3 concise bullets (`<= 10` words each) or 3 large KPI callout cards.
5. **Speaker Notes (60–90 words)**: Natural spoken transition from the previous slide, emphasis cue, and bridge to the next slide.

## 3. Bottom-Up Market & Value Framing Formula
Replace vague top-down TAM claims with verifiable bottom-up math:
- **Formula**: `Target ICP Count` × `Reachable Adoption %` × `Annual Contract Value (ACV)` = `Serviceable Obtainable Market (SOM)`
- **Example**: `42,000 US mid-market engineering teams (50–500 devs)` × `$18,000/yr ACV` = `$756M SAM`; `2% 3-year target (840 teams)` = `$15.1M ARR`.

## 4. Pre-Delivery Deck Audit Checklist
- [ ] Reading ONLY the slide titles in order tells the entire persuasive story cleanly.
- [ ] Zero slides exceed 35 words of on-slide body prose.
- [ ] Every chart highlights ONE key series or threshold line rather than dumping raw spreadsheet grids.
- [ ] The final visible slide stays on **Summary + Specific Ask** (never a bare `"Questions?"` blank screen).
- [ ] At least 3 appendix slides prepare verified evidence for the hardest anticipated questions (unit economics, security/compliance, competitive differentiation).

## 5. Skeptical Stakeholder Q&A Matrix (Appendix Preparation)
| Anticipated Tough Question | Weak Defensive Answer | Evidence-Backed Appendix Slide |
| --- | --- | --- |
| "Why won't an incumbent copy this?" | "We move faster and have better UX." | Deep workflow/data integration moat + switching-cost breakdown |
| "What breaks at 10x scale?" | "We run on the cloud so it scales." | Measured bottleneck profile, unit cost per 1M ops, and scaling plan |
| "How did you validate willingness to pay?" | "Everyone we talked to loved it." | Design-partner LOIs, pilot conversion %, and ROI payback months |
| "What is your biggest technical risk?" | "We don't really have any major risks." | Top 3 ranked risks with concrete mitigation milestones and fallbacks |
| "Why now instead of 3 years ago?" | "The market is growing rapidly." | Specific regulatory, API, hardware, or cost-curve inflection with dates |

---

## Skill: qa-unit-testing-doubles (07-testing-qa)

# Unit Testing & Test-Double Discipline

Test observable outputs and domain state transitions through public module entrypoints rather than locking tests to private helper calls. Keep every unit test deterministic, self-contained in memory, and fast enough to execute on every save.

## Pre-Flight Inspection Gate

Before authoring or refactoring any unit suite:

1. **Locate Public Seam & Side Effects**: Inspect the target module's exported signatures and enumerate every hidden source of nondeterminism (`Date.now()`, `time.Now()`, `Math.random()`, `uuid4()`, filesystem I/O, network sockets, process globals).
2. **Audit Existing Doubles**: Inspect current test files for chained mock verifications (`toHaveBeenCalledTimes`, `assert_called_with` on internal collaborators) and partial mocks (`vi.spyOn` on private methods of the subject under test).
3. **Verify Runner Configuration**: Check `vitest.config.*`, `jest.config.*`, `pyproject.toml`, or `go.mod` for coverage thresholds, automatic mock restoration (`restoreMocks: true`), and parallel execution flags (`t.Parallel()`, `pytest -n auto`).
4. **Extract Boundary Spec**: List every domain invariant, precision rule, empty/null edge case, and error type required by the caller before writing the first assertion.

## Deterministic Execution Protocol

Execute these six steps in sequence for every unit test module:

1. **Isolate Impure Dependencies via Narrow Ports**:
   - Define minimal collaborator interfaces (`Clock`, `EntropySource`, `LedgerRepo`) owning only the methods the unit calls.
   - Inject them through constructor or function parameters with production defaults so unit tests never monkey-patch global modules unnecessarily.
2. **Select the Lightest Valid Test Double**:
   - Consult [references/test-double-taxonomy-playbook.md](references/test-double-taxonomy-playbook.md) to pick among **Dummy**, **Stub**, **Fake**, **Spy**, and **Mock**.
   - Default to real value objects and in-memory **Fakes** implementing the full contract (e.g., `InMemoryInvoiceStore`) rather than per-test mock return stubs.
3. **Structure Tests Using Arrange-Act-Assert (AAA)**:
   - Keep each test focused on a single behavioral scenario with explicit visual separation between setup, one single `Act` call, and state/return assertions.
   - Name tests as falsifiable behavioral specifications: `<unit> <returns/rejects/transitions> when <condition>`.
4. **Drive Edge Cases Through Parameterized Tables**:
   - Group boundary inputs (zero, negative, `MAX_SAFE_INTEGER`, empty collections, DST transitions, Unicode grapheme clusters, rounding midpoints) in `test.each` / `@pytest.mark.parametrize` / Go `[]struct` tables.
   - Ensure every table row carries a descriptive case label so failures identify the exact boundary immediately.
5. **Lock Time, Locale & Entropy**:
   - Freeze clocks with explicit UTC ISO-8601 timestamps (`2026-03-08T01:59:59Z`) and verify timezone/leap-year math via injected `Clock` or `vi.useFakeTimers()` / `freezegun`.
   - Restore fake timers and spies unconditionally inside `afterEach` / `t.Cleanup` / pytest `yield` fixtures.
6. **Verify Mutation Sensitivity & Isolation**:
   - Run the suite twice in randomized order (`--sequence.shuffle`, `pytest --random-order`, `go test -shuffle=on -race`) and confirm identical pass counts with zero shared-state leakage.

## Quantitative & Structural Guardrails

- **Latency Budget**: Single unit test `<= 50 ms` p95; full module suite `<= 2 s` on local CPU with zero network or disk sockets opened.
- **Double Ceiling**: Maximum `2` mocked/stubbed external collaborators per test case; `>= 3` signals an overly coupled unit requiring extraction or integration-level testing.
- **Tautology Ban**: Zero assertions that re-compute the production formula inside the test (`expect(calc(x)).toBe(x * 1.08)`); assert explicit literal expected outputs (`expect(calc(1000)).toBe(1080)`).
- **Determinism Ratio**: `100%` pass rate across `5` consecutive shuffled executions (`-shuffle=on` / `--sequence.shuffle`) with `-race` enabled where supported.
- **Assertion Specificity**: Assert exact error classes/codes and structured payload fields (`toThrow(InsufficientFundsError)`, `errors.Is(err, ErrRateLimited)`) rather than loose `toBeTruthy()` or bare `toThrow()`.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Asserting internal call counts or call order on mocks when the behavior can be verified through returned data or fake repository state.
- **Strictly Forbidden**: Partially mocking methods of the Subject Under Test (`vi.spyOn(service, 'privateHelper')`) to bypass internal branches.
- **Strictly Forbidden**: Sharing mutable singleton state, package-level variables, or uncleaned `Date`/env mutations across test cases.
- **Strictly Forbidden**: Using real wall-clock `setTimeout` / `time.Sleep` inside unit tests instead of fake timers or injectable clocks.
- **Strictly Forbidden**: Writing mirror-code assertions that duplicate production expressions or accept weak checks (`expect(result).toBeDefined()`) without checking actual values.

## Progressive References & Worked Example

- Test-double decision matrix, clock/RNG patterns & boundary tables: [references/test-double-taxonomy-playbook.md](references/test-double-taxonomy-playbook.md)
- Multi-language refactoring walkthrough (Vitest, Pytest & Go): [examples/vitest-pytest-go-unit-refactor.md](examples/vitest-pytest-go-unit-refactor.md)

### Reference: qa-unit-testing-doubles/test-double-taxonomy-playbook.md

# Test-Double Taxonomy & Deterministic Unit Playbook

## 1. Meszaros Test-Double Selection Matrix

Choose the lowest-coupling double that satisfies the unit's boundary contract. Prefer real pure objects first, stateful Fakes second, and strict Mocks last.

| Double Type | Definition | Recommended Use Case | Failure Mode When Misused |
| --- | --- | --- | --- |
| **Real Collaborator** | Actual immutable value object or pure helper | Money types, parsers, validators, domain entities | Avoid only when I/O, network, or slow crypto is invoked |
| **Dummy** | Parameter passed to satisfy a type signature, never read | Required logger or trace context in unrelated calculation test | Hides missing null-guards if suddenly dereferenced |
| **Stub** | Returns canned deterministic values or errors for indirect inputs | `Clock.now()`, `FeatureFlags.isEnabled()`, `FxRateFeed.get()` | Branching stub logic turns into an untested shadow implementation |
| **Fake** | Working in-memory implementation with simplified storage | `InMemoryOrderRepo`, `FakeQueue`, `MemoryCache` | Contract drift if fake is not verified by the same contract suite as prod |
| **Spy** | Records indirect outbound side effects for post-hoc inspection | Auditing emitted domain events or outbound email envelopes | Over-specifying irrelevant fields (timestamps, trace IDs) causes churn |
| **Mock** | Pre-programmed expectation that fails on call-order/arg mismatch | Fire-and-forget external boundary (`BillingWebhookClient`) where no state exists | Couples tests to internal refactoring; passes even when real contract breaks |

## 2. Boundary Value & Equivalence Partitioning Checklist

Every table-driven unit suite for domain logic MUST explicitly test each applicable partition:

| Domain Dimension | Mandatory Probe Inputs | Common Defect Caught |
| --- | --- | --- |
| **Integers & Money (minor units)** | `0`, `1`, `-1`, `MAX_SAFE_INTEGER`, midpoint rounding (`0.5` cents), banker's vs half-up | Overflow, sign inversion, penny drift across splits |
| **Strings & Identifiers** | `""`, whitespace-only `"   "`, max length `N` and `N+1`, NUL byte `\u0000`, RTL/emoji grapheme clusters (`"👨‍👩‍👧‍👦"`) | UTF-16 `.length` truncation, trim inconsistencies |
| **Collections & Pagination** | `[]`, 1 element, exact page boundary (`limit`), `limit + 1`, duplicate keys, unsorted input | Off-by-one cursor skip, mutation of caller's input slice |
| **Time & Calendars** | UTC midnight rollover, Feb 29 leap day (`2024-02-29`), spring-forward DST gap (`2026-03-08T02:30` America/New_York), fall-back ambiguous hour, epoch `0` | Hardcoded `86400s` day math, local-TZ host dependency |
| **State Machines** | Valid transition, idempotent repeat transition, forbidden backward jump, terminal-state mutation | Missing guard clause allowing double-refund or state resurrection |
| **Floating Point / Rates** | `0.0`, `-0.0`, `NaN`, `Infinity`, `0.1 + 0.2`, sub-epsilon tolerance | `===` float comparisons failing silently or producing `NaN` totals |

## 3. Runner Hardening Flags by Ecosystem

| Ecosystem | Shuffle / Isolation Command | Race & Strict Mock Settings |
| --- | --- | --- |
| **Vitest** | `npx vitest run --sequence.shuffle --pool=threads` | `restoreMocks: true`, `unstubEnvs: true`, `unstubGlobals: true` in `vitest.config.ts` |
| **Jest** | `npx jest --randomize --detectOpenHandles` | `clearMocks: true`, `resetMocks: true`, `restoreMocks: true` in `jest.config.ts` |
| **Pytest** | `pytest --random-order -W error --strict-markers` | `autospec=True` on any `unittest.mock.create_autospec`; `monkeypatch` over manual `os.environ` edits |
| **Go `testing`** | `go test -race -count=1 -shuffle=on ./...` | Call `t.Parallel()` on pure subtests; register teardown via `t.Cleanup(...)`; use `t.Setenv` (non-parallel only) |

## 4. Clock & Entropy Injection Idioms

1. **TypeScript / Vitest**:
   - Accept `clock: { now(): number } = { now: () => Date.now() }` in domain services instead of calling `Date.now()` directly.
   - When third-party code reads system time internally, scope `vi.useFakeTimers({ now: new Date('2026-01-15T00:00:00Z') })` inside `beforeEach` and pair with `vi.useRealTimers()` in `afterEach`.
2. **Python / Pytest**:
   - Inject `clock: Callable[[], datetime] = lambda: datetime.now(timezone.utc)` or pass `rng: random.Random` seeded with `random.Random(42)`.
   - Never call `time.sleep` in retry unit tests; inject `sleep_fn: list[float].append` to assert exact backoff intervals in microseconds.
3. **Go**:
   - Pass `now func() time.Time` (or `clock.Clock` interface) to constructors; advance a `FakeClock` explicitly via `clk.Advance(1500 * time.Millisecond)` to verify TTL expiry and sliding windows instantaneously.

## 5. Assertion Anti-Tautology Review Gate

Before merging any unit test file, audit assertions against four questions:
- **Mutation Test**: If I flip `>=` to `>` or negate an `if` condition in the subject, does at least one test fail immediately?
- **Refactor Survival**: If I inline or split a private helper inside the subject without altering its public behavior, do all tests still pass?
- **Failure Readability**: Does a failed assertion print both expected and actual domain values (e.g., `assert got == want`, `expect(invoice).toMatchObject(...)`) rather than `AssertionError: False is not True`?
- **No Unwanted Side-Effect Masking**: If a Stub receives unexpected arguments outside its configured contract, does it throw explicitly instead of returning `undefined` / `None` silently?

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

---

## Skill: dsa-complexity-algorithm-choice (19-algorithms-math)

# Complexity-First Algorithm & Data Structure Strategist

## Pre-Flight Inspection Gate
1. Read EVERY numeric constraint (`N`, `M`, `Q`, coordinate range, negative values, duplicates, graph connectivity, multi-test `T` sum of `N`, time/memory limits) before proposing any data structure.
2. Check target language runtime constants (`C++` ~`2e8` ops/s, `Rust/Go/Java` ~`1e8` ops/s, `JS/Node` ~`3e7` ops/s, `Python` ~`1e7` ops/s) and recursion stack limits (Python default `1000`, Node ~`10,000`, Windows C++ default `1 MB`).
3. Verify integer overflow bounds: check whether intermediate sums (`N * max(A_i)`), products (`A_i * B_j`), or squares (`x^2 + y^2`) exceed 32-bit signed `2.14e9`, JS safe integer `2^53 - 1`, or 64-bit `9.22e18`.

## Deterministic Execution Protocol
1. **Derive the Complexity Ceiling From Constraints First**: Map max `N` directly to the tightest allowable asymptotic complexity (`N <= 20` -> `O(2^N)`, `N <= 500` -> `O(N^3)`, `N <= 5,000` -> `O(N^2)`, `N <= 2e5` -> `O(N log N)`, `N <= 1e7` -> `O(N)`, `N <= 1e18` -> `O(log N)` or `O(1)`).
2. **Audit Exact Data-Structure Operations & Constant Factors**: Match query/update ratios to the leanest structure (prefix sums, monotonic deque, binary search on answer, Fenwick/BIT over heavy Segment Tree when invertible, hash map with anti-hack salt or sorted array over red-black tree).
3. **Prove Correctness via Invariant & Counterexample Check**: State the core loop invariant or greedy exchange-argument proof in 2–4 lines, and explicitly test whether a counterexample breaks greedy choice (forcing DP or binary search instead).
4. **Budget Memory, Stack Depth & Numeric Precision**: Calculate exact byte footprint (`N * struct_bytes <= 0.7 * memory_limit`), convert deep recursion (`depth > 10^4`) to explicit iterative stacks, and select `int64` / `BigInt` / `__int128` where products overflow.
5. **Enumerate the 8 Mandatory Boundary Cases Before Finalizing**: Verify `N = 0 / 1`, all identical values, strictly sorted & reverse-sorted, max/min negative values, disconnected components, and duplicate keys.

## Quantitative & Structural Guardrails
- Always write an explicit **Constraint -> Complexity -> Operations Budget** line before emitting code (e.g., `"N = 2e5 -> O(N log N) ~= 3.5e6 ops (< 50 ms in Python/JS)"`).
- Never use `O(N^2)` string concatenation (`s += ch` in immutable languages), `array.shift()` inside BFS loops (`O(N^2)` in JS/Python `list.pop(0)`), or unguarded recursive DFS on chains of length `N = 2e5`.
- Guard hash tables against adversarial collision hacks (`O(N^2)` worst case in C++ `unordered_map` / Python int hashes) by using custom splitmix64 hash, sorted arrays, or coordinate compression when inputs are untrusted.
- Explicitly check modular arithmetic negative residues (`((a % MOD) + MOD) % MOD`) and intermediate multiplication overflow before taking `% MOD`.
- Keep memory overhead strictly `<= 70%` of the problem or service memory budget using flat typed arrays (`Int32Array`, `vector<int>`, `array('q')`) over boxed object graphs.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Code-First, Complexity-Later Guessing**: Writing a nested loop (`O(N^2)`) on `N = 200,000` (`4e10` ops) that instantly hits Time Limit Exceeded.
- **Unproven Greedy Jumps**: Assuming "always pick the smallest/earliest item" works without running a 30-second counterexample check (classic 0/1 knapsack / coin-change trap).
- **Hidden `O(N)` Library Traps**: Using `list.pop(0)` in Python, `Array.prototype.shift()` in JS, `std::distance()` on `std::set` iterators, or `in list` membership checks inside loops.
- **32-Bit / `Number.MAX_SAFE_INTEGER` Overflow**: Summing `10^5` elements of `10^9` in `int32` (`10^14` overflows!) or multiplying two `10^9` ints inside JS IEEE-754 floats (`> 2^53`).
- **Unbounded Recursion Stack Overflow**: Writing recursive DFS on a `200,000`-node path graph without converting to an explicit iterative stack.

## Progressive References & Worked Example
- Constraint-to-Big-O lookup table, data structure trade matrix, and hidden-cost traps: [references/complexity-budget-reference.md](references/complexity-budget-reference.md)
- Complete worked example: [examples/sliding-window-and-binary-search-budget.md](examples/sliding-window-and-binary-search-budget.md)

### Reference: dsa-complexity-algorithm-choice/complexity-budget-reference.md

# Constraint-to-Complexity Budget & Data Structure Reference

## 1. Input Size (`N`) -> Allowable Complexity Ceiling (~1–2s Time Limit)
| Max Constraint `N` | Target Worst-Case Big-O | Typical Algorithm Families |
| --- | --- | --- |
| `N <= 10–11` | `O(N!)` | Permutations, small exact TSP backtracking |
| `N <= 20–22` | `O(2^N * N)` or `O(2^N)` | Bitmask DP, subset enumeration, meet-in-the-middle (`N <= 40` -> `O(2^(N/2))`) |
| `N <= 400–500` | `O(N^3)` | Floyd-Warshall, interval DP, Gaussian elimination |
| `N <= 3,000–5,000` | `O(N^2)` | 2D DP, simple all-pairs checks (watch constant factor in Python!) |
| `N <= 100,000` | `O(N sqrt(N))` or `O(N log^2 N)` | Mo's algorithm, sqrt decomposition, heavy-light decomposition |
| `N <= 200,000–500,000` | `O(N log N)` | Sorting, binary search on answer, Fenwick/Segment Tree, Dijkstra, DSU |
| `N <= 2e6–1e7` | `O(N)` | Two pointers, monotonic stack/deque, prefix sums, counting/radix sort |
| `N <= 1e18` | `O(log N)` or `O(1)` | Binary exponentiation, matrix exponentiation, math closed form, GCD |

## 2. Query Pattern -> Leanest Data Structure Selector
| Required Operations | Optimal Structure | Time per Op | Space | Avoid Using |
| --- | --- | --- | --- | --- |
| Static range sum (`Q` queries, `0` updates) | 1D/2D Prefix Sums | `O(1)` | `O(N)` | Segment Tree (unneeded overhead) |
| Static range min/max (`Q` queries, idempotent) | Sparse Table | `O(1)` query | `O(N log N)` | Segment Tree unless memory tight |
| Point update + range sum/XOR | Fenwick Tree (BIT) | `O(log N)` | `O(N)` | Heavy pointer-based tree |
| Range update + range aggregate | Lazy Segment Tree | `O(log N)` | `O(4N)` | Naive `O(N)` range loops |
| Sliding window min/max (fixed width `K`) | Monotonic Deque | `O(1)` amortized | `O(K)` | `O(N log K)` heap when linear suffices |
| Dynamic connectivity (offline/union-only) | Disjoint Set Union (Rank + Path Comp) | `O(alpha(N))` | `O(N)` | Repeated BFS/DFS per edge |
| K-th largest in live stream | Two Heaps / Order-Statistic BIT | `O(log N)` | `O(N)` | Re-sorting array on every insert |
| Prefix lookup / word dictionary | Compressed Trie / Hash of prefixes | `O(L)` | `O(sum L)` | Linear scan over all strings |

## 3. Language-Specific Hidden Asymptotic Traps
| Language | Hidden `O(N)` / Slow Trap | Safe `O(1)` / Fast Alternative |
| --- | --- | --- |
| **Python** | `list.pop(0)`, `x in list`, recursive depth `> 1000` | `collections.deque.popleft()`, `set`, explicit iterative stack |
| **JavaScript / Node** | `arr.shift()`, `s += c` in tight loops, float overflow `> 2^53` | Head-index ring queue, `parts.push()` + `.join('')`, `BigInt` |
| **C++** | `unordered_map` hash collision blowup, `endl` flushing stdout | Custom `splitmix64` hash or sorted `vector`, `'\n'` + `ios::sync_with_stdio(false)` |
| **Java** | Autoboxing `ArrayList<Integer>`, `Scanner` slow I/O, `Arrays.sort(int[])` worst-case quicksort | Primitive `int[]`, `BufferedReader` / fast byte reader, shuffle or merge sort |
| **Go** | `fmt.Scan` unbuffered I/O, slice append reallocations | `bufio.NewReader` / `bufio.NewWriter`, preallocated `make([]int, 0, n)` |

## 4. Mandatory 8-Point Pre-Submit Edge-Case Checklist
- [ ] `N = 0` or `N = 1` minimal input handled without out-of-bounds access.
- [ ] All values equal (`[5, 5, 5, 5]`) and strictly monotonic ascending/descending.
- [ ] Negative numbers, zeros, and negative modulo residues (`-3 % 5` -> positive `2`).
- [ ] Maximum value bounds tested for intermediate overflow (`max(N) * max(A_i)`).
- [ ] Disconnected graphs, self-loops, and parallel multi-edges handled explicitly.
- [ ] Multi-test case state cleared cleanly (`O(N)` reset, never `O(MAX_N)` memset per small test!).
- [ ] Binary search bounds checked for off-by-one infinite loops (`lo + (hi - lo) // 2` vs upper mid).
- [ ] Memory footprint calculated cleanly (`<= 70%` of limit).

