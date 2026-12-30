# OmniBoost v2.0.0 — Knowledge Pack (fullstack)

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

## Skill: ui-accessibility-wcag (03-web-design-uiux)

# UI Accessibility WCAG

## Pre-Flight Inspection Gate

Before editing markup, ARIA attributes, or focus handlers, capture an objective accessibility baseline:

1. **Map Document Landmarks & Heading Outline**: Inspect `<header>`, `<nav>`, `<main>`, `<aside>`, `<footer>`, and `<h1>`–`<h6>` hierarchy. Verify every page exposes exactly one `<main>` landmark, one `<h1>`, and zero skipped heading levels.
2. **Audit Interactive Semantics**: Flag every `<div onClick>`, `<span role="button">`, or anchor lacking `href` that duplicates native `<button>`, `<a href>`, `<input>`, or `<dialog>` behavior.
3. **Evaluate Contrast & Target Geometries**: Measure foreground/background luminance ratios on default, hover, focus, and disabled controls, plus interactive hit-box dimensions against WCAG 2.2 SC 2.5.8 (`>= 24x24 CSS px`).
4. **Trace Keyboard Tab Sequence**: Walk the page exclusively with `Tab`, `Shift+Tab`, `Enter`, `Space`, `Escape`, and arrow keys to uncover invisible focus rings, keyboard traps, or unreachable popovers.

## Deterministic Execution Protocol

Apply native HTML semantics first and WAI-ARIA Authoring Practices Guide (APG) state machines second:

1. **Landmarks, Skip Links & Accessible Names**:
   - Insert `<a class="skip-link" href="#main-content">Skip to main content</a>` as the first focusable DOM node; visually conceal off-screen until `:focus-visible`, then bring cleanly into viewport with `>= 4.5:1` contrast.
   - Give duplicate landmarks distinct names (`<nav aria-label="Primary">`, `<nav aria-label="Breadcrumbs">`).
   - Require every icon-only control to expose an accessible name via `aria-label` or `.sr-only` text, and mark decorative `<svg>` elements `aria-hidden="true" focusable="false"`.
2. **APG Composite Widget Keyboard Contracts**:
   - **Modal Dialogs**: Prefer native `<dialog>` opened with `.showModal()` (automatic inert backdrop + Escape close). For custom dialogs, apply `role="dialog" aria-modal="true" aria-labelledby`, set `inert` on background siblings, trap `Tab`/`Shift+Tab` inside focusable nodes, and restore focus to `previouslyFocusedElement` on close.
   - **Tabs (`tablist` / `tab` / `tabpanel`)**: Implement roving `tabindex` (`0` on active tab, `-1` on inactive tabs), horizontal `ArrowLeft`/`ArrowRight` (or `ArrowUp`/`ArrowDown` for vertical tabs), `Home`, and `End` movement, syncing `aria-selected` and `aria-controls`.
   - **Combobox / Autocomplete**: Bind `role="combobox"`, `aria-expanded`, `aria-controls`, `aria-autocomplete="list"`, and track highlighted option via `aria-activedescendant` while keeping DOM focus on the text input.
3. **Focus Visibility & Live Announcements**:
   - Never strip outlines with `outline: none` without a replacement `:focus-visible` indicator meeting WCAG 2.2 SC 2.4.11/2.4.13 (`>= 2px` perimeter, `>= 3:1` contrast against adjacent colors, zero occlusion behind sticky headers via `scroll-margin-top`).
   - Route non-blocking status feedback (saved toast, filter count change) to a pre-mounted `role="status" aria-live="polite" aria-atomic="true"` node; reserve `role="alert"` exclusively for urgent blocking faults.
4. **Automated & Manual Verification**:
   - Run `@axe-core/playwright` (or `axe-core`) with `['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']` tags and verify `0` critical/serious violations plus scripted keyboard tab/escape assertions.

## Quantitative & Structural Guardrails

| WCAG 2.1/2.2 Criterion | Numeric Requirement | Mechanical Check |
| --- | --- | --- |
| SC 1.4.3 Contrast (Normal Text) | `>= 4.5:1` luminance ratio (`< 18pt` / `< 24px`, or `< 14pt` bold) | Relative luminance formula check on computed colors |
| SC 1.4.3 Contrast (Large Text) | `>= 3.0:1` luminance ratio (`>= 24px` regular or `>= 18.66px` bold) | Automated contrast audit across themes |
| SC 1.4.11 Non-Text Contrast | `>= 3.0:1` for input borders, focus rings, icons, active toggles, chart bars | Computed border/outline vs adjacent surface check |
| SC 2.4.11 / 2.4.13 Focus Appearance | `>= 2px` visible `:focus-visible` ring, `0%` obscured by sticky bars | `scroll-margin-block-start` >= sticky header height |
| SC 2.5.8 Target Size (Minimum) | `>= 24x24 CSS px` interactive hit box (target `44x44px` on touch controls) | Bounding box assertion in Playwright |
| SC 1.4.4 / 1.4.12 Resize & Spacing | Readable at `200%` zoom + `1.5x` line-height, `0.12em` letter-spacing without clipping | Zero `overflow: hidden` fixed-height text wrappers |

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Clickable `<div>` or `<span>` Controls**: Attaching `onClick` to non-interactive elements strips Enter/Space activation, Tab reachability, and screen-reader role announcements; always render `<button type="button">` or `<a href>`.
- **Blanket `outline: none` / `outline: 0` Resets**: Erasing browser focus indicators breaks sighted keyboard navigation; customize `:focus-visible` with high-contrast `outline` + `outline-offset`.
- **Positive `tabindex` Values (`tabindex="1"`, `"5"`)**: Hardcoding positive tab indices hijacks natural DOM order and creates disorienting jumps; use only `tabindex="0"` (natural order) or `tabindex="-1"` (programmatic/roving focus).
- **Redundant or Conflicting ARIA Over Native HTML**: Writing `<button role="button" tabindex="0">` or `<a role="button" href="/x">` duplicates or contradicts implicit semantics; follow the First Rule of ARIA.
- **Unrestored Focus After Modal Dismissal**: Leaving focus stranded on `document.body` after closing a modal or drawer forces keyboard users to tab through the entire header again.
- **Color-Only State Signaling**: Communicating error, success, or selected states exclusively through red/green hue shifts fails colorblind users (SC 1.4.1); always pair hue with an icon, text label, or pattern.

## Progressive References & Worked Example

- Read [references/wcag-apg-keyboard-contrast-checklist.md](references/wcag-apg-keyboard-contrast-checklist.md) for the WAI-ARIA APG keyboard matrix (Dialog, Tabs, Combobox, Menu, Disclosure), relative luminance math, and WCAG 2.2 AA audit checklist.
- Read [examples/accessible-command-dialog-and-tabs.md](examples/accessible-command-dialog-and-tabs.md) for a complete accessible modal dialog with focus trapping/restoration, roving-tabindex tabs, skip link, and a passing `@axe-core/playwright` verification suite.

### Reference: ui-accessibility-wcag/wcag-apg-keyboard-contrast-checklist.md

# WCAG 2.1/2.2 AA & WAI-ARIA APG Keyboard Contract Reference

## 1. WAI-ARIA Authoring Practices (APG) Widget Matrix

| Widget | Required Roles & Attributes | Mandatory Key Bindings | Focus Management Rule |
| --- | --- | --- | --- |
| **Modal Dialog** | `<dialog>` or `role="dialog" aria-modal="true" aria-labelledby` | `Tab`/`Shift+Tab` cycle inside; `Escape` closes | Focus initial interactive element (or heading `tabindex="-1"`); restore exact opener button on close |
| **Tabs** | `role="tablist"`, `role="tab"` (`aria-selected`, `aria-controls`), `role="tabpanel"` (`aria-labelledby`) | `ArrowLeft`/`ArrowRight` (or Up/Down), `Home`, `End`; `Tab` exits tablist to panel | Roving `tabindex`: active tab `0`, inactive tabs `-1` |
| **Combobox** | `role="combobox"` (`aria-expanded`, `aria-controls`, `aria-activedescendant`), `role="listbox"`, `role="option"` | `ArrowDown`/`ArrowUp` highlight option; `Enter` selects; `Escape` collapses | DOM focus stays on `<input>`; active option announced via `aria-activedescendant` |
| **Action Menu** | Trigger `aria-haspopup="menu" aria-expanded aria-controls`; list `role="menu"`, items `role="menuitem"` | `ArrowDown`/`ArrowUp`, `Home`, `End`, `Enter`/`Space` invoke, `Escape` closes | Move focus into menu on open; return focus to trigger button on dismiss |
| **Disclosure / Accordion** | Native `<details>/<summary>` or `<button aria-expanded aria-controls>` | `Enter` or `Space` toggles target region | Keep focus on toggle button; never auto-jump focus away |
| **Live Status Region** | `role="status" aria-live="polite" aria-atomic="true"` (or `role="alert"` for critical errors) | None (non-interactive) | Mount empty container on initial page load BEFORE injecting text so AT registers mutations |

---

## 2. Relative Luminance & WCAG Contrast Verification Math

Per WCAG 2.1 SC 1.4.3 & 1.4.11, compute relative luminance $L$ from normalized sRGB channels $R_{sRGB}, G_{sRGB}, B_{sRGB} \in [0, 1]$:

1. Linearize each channel $C \in \{R, G, B\}$:
   - If $C_{sRGB} \le 0.04045$: $C_{lin} = C_{sRGB} / 12.92$
   - Else: $C_{lin} = ((C_{sRGB} + 0.055) / 1.055)^{2.4}$
2. Luminance: $L = 0.2126 R_{lin} + 0.7152 G_{lin} + 0.0722 B_{lin}$
3. Contrast Ratio: $CR = (L_{lighter} + 0.05) / (L_{darker} + 0.05)$

| Surface / Control Category | WCAG AA Minimum | WCAG AAA Target | Common Failure Case |
| --- | --- | --- | --- |
| Body & Label Copy (`< 24px`) | `4.5 : 1` | `7.0 : 1` | Muted `#94a3b8` placeholder/helper text on `#ffffff` (`2.56:1` FAIL) |
| Large Display Copy (`>= 24px` or `>= 18.66px` bold) | `3.0 : 1` | `4.5 : 1` | Light accent headline over tinted hero gradient |
| Input Borders, Switch Tracks, Focus Rings, Active Icons | `3.0 : 1` | `4.5 : 1` | `#e2e8f0` 1px input borders on `#ffffff` (`1.24:1` FAIL — use `>= #767676` or `#64748b` border) |
| Disabled Controls (`disabled` / `aria-disabled`) | Exempt per SC 1.4.3 | Recommend `>= 2.5:1` | Never disable form submit without explaining why via `aria-describedby` |

---

## 3. WCAG 2.2 New Success Criteria Engineering Checklist

- [ ] **SC 2.4.11 Focus Not Obscured (Minimum — AA)**: Ensure focused elements scrolled into view are never hidden underneath sticky headers or floating cookie bars by setting `html { scroll-padding-block-start: calc(var(--header-height) + 1rem); }`.
- [ ] **SC 2.5.7 Dragging Movements (AA)**: Every drag-and-drop reorder list, slider, or kanban card MUST expose a single-pointer + keyboard alternative (e.g., Move Up / Move Down buttons or numeric input).
- [ ] **SC 2.5.8 Target Size Minimum (AA)**: Interactive controls measure at least `24x24 CSS px` (or have sufficient spacing so a `24px`-diameter circle centered on the target does not intersect another target); prefer `44x44px` on touch surfaces.
- [ ] **SC 3.2.6 Consistent Help (A)**: Help links, chat launchers, or contact channels appear in the same relative order across templates.
- [ ] **SC 3.3.7 Redundant Entry (A)**: Auto-populate previously entered user data within the same session workflow instead of forcing re-entry.
- [ ] **SC 3.3.8 Accessible Authentication (Minimum — AA)**: Never block password managers (`autocomplete="current-password"` enabled, paste events permitted) and avoid cognitive-puzzle CAPTCHAs without WebAuthn/passkey or email-link alternatives.

---

## 4. Screen-Reader Only Utility & Forced-Colors Hardening

```css
/* Visually hidden while preserving accessibility tree exposure */
.sr-only {
  position: absolute;
  inline-size: 1px;
  block-size: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
}

/* Windows High Contrast Mode (forced-colors) focus and border preservation */
@media (forced-colors: active) {
  button,
  a,
  input {
    border: 1px solid CanvasText;
  }

  :focus-visible {
    outline: 3px solid Highlight;
    outline-offset: 2px;
  }
}
```

---

## 5. Pre-Merge Accessibility Gate Commands

| Check Layer | Tool / Command | Blocking Threshold |
| --- | --- | --- |
| Static JSX / HTML Lint | `eslint-plugin-jsx-a11y` (`recommended` + `strict`) | `0` errors |
| DOM Runtime Rules | `@axe-core/playwright` (`wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa`) | `0` violations across light & dark modes |
| Keyboard Journey Test | Playwright `page.keyboard.press('Tab' \| 'ArrowRight' \| 'Escape')` | `100%` of dialogs/tabs reachable & restorable |
| Text Zoom Reflow | Playwright `page.evaluate(() => document.documentElement.style.fontSize = '200%')` | `0` clipped text boxes or horizontal overflow |

---

## Skill: ui-forms-validation-ux (03-web-design-uiux)

# UI Forms & Validation UX

Eliminate form abandonment and input anxiety by pairing native HTML form semantics, WHATWG `autocomplete` tokens, blur/submit validation timing, accessible error summaries, preserved input values, and double-submit protection.

## Pre-Flight Inspection Gate

Inspect the form's backend contract and client stack before writing input components:

1. **Inspect Validation Schema & Server Error Shape**: Locate Zod/Valibot/JSON Schema rules or API `400`/`422` field error payloads so client and server validation rules share exact length, format, and error-key mappings.
2. **Check Existing Form Libraries**: Inspect `package.json` for `react-hook-form`, `@tanstack/react-form`, Formik, or native progressive-enhancement `<form action>` handlers to prevent mixing competing uncontrolled/controlled input registries.
3. **Catalog Sensitive & Mobile-Keyboard Fields**: Identify emails, phones, postal codes, OTPs, currency amounts, and passwords to assign exact `type`, `inputMode`, `enterKeyHint`, and `autocomplete` attributes.
4. **Verify Idempotency & Partial Failure Paths**: Confirm how the submit endpoint behaves on network retry or `422` validation rejection so user-typed values never wipe on server errors.

## Deterministic Execution Protocol

Build or remediate every form using these six sequential rules:

1. **Enforce Native Programmatic Labels & Grouping**:
   - Pair every input with a visible `<label htmlFor="field-id">` positioned above the control (never relying on `placeholder` as a substitute for labels).
   - Wrap related radio groups, checkbox clusters, and address blocks inside `<fieldset>` with a concise `<legend>`.
   - Assign explicit WHATWG `autocomplete` tokens (`given-name`, `email`, `billing postal-code`, `one-time-code`, `new-password`) plus matching `inputMode` (`numeric`, `decimal`, `email`) for mobile keyboards.
2. **Implement "Punish Late, Reward Early" Validation Timing**:
   - Never display a red error while the user is still typing their first attempt (`touched === false`).
   - Validate an individual field on `blur` (once touched) and validate all fields on `submit`.
   - Once a field enters an invalid state, re-validate eagerly on `change` so the red border and error copy clear the instant the user fixes the mistake.
3. **Wire Programmatic Field Errors (`aria-invalid` + `aria-describedby`)**:
   - Link each input to both its hint text and its inline error message via space-separated `aria-describedby="hint-id error-id"`, setting `aria-invalid="true"` strictly when an active error exists.
   - Phrase errors as concrete recovery steps ("Enter a 5-digit US ZIP code, e.g. 94107") rather than blame ("Invalid input").
4. **Add Focus-Managed Error Summary on Failed Submit**:
   - When submit fails with `>= 1` errors (client or server `422`), render an alert summary (`role="alert"`, `tabIndex={-1}`) at the top of the form listing clickable anchor links (`<a href="#field-id">`) for every invalid field, and programmatically move focus either to the summary or the first invalid input.
5. **Preserve Every Character on Failure**:
   - Retain all user-entered field values across failed client validation, HTTP `422`/`500` responses, and offline timeouts (except clearing sensitive CVV/OTP only if PCI rules explicitly demand it).
6. **Guard Submissions with In-Flight Locks & Accessible Busy State**:
   - Disable duplicate submissions via a synchronous `isSubmitting` ref/state guard (preventing double Enter presses), keep the submit button focusable using `aria-disabled="true"` + `aria-busy="true"` instead of abruptly dropping focus with native `disabled` while announcing `"Submitting order..."`.

## Quantitative & Structural Guardrails

- **100% Explicit Labeling**: `0` inputs without an associated visible `<label htmlFor>` (or verified `aria-label` only on single-input search bars with a visible magnifier button).
- **Zero Keystroke-1 Scolding**: Inline error count equals `0` after typing `1..N` incomplete characters into an untouched field prior to `blur` or `submit`.
- **Single-Column Cognitive Budget**: Multi-field transactional forms use a 1-column layout (`max-width: 34rem`), placing fields side-by-side ONLY for tightly coupled atomic pairs (First/Last Name, Expiry/CVC, City/State/ZIP).
- **Actionable Error Pairing**: Every error displays icon + red semantic token + explanatory text (`>= 4.5:1` contrast)—never color alone (`1.4.1 Use of Color`).
- **Double-Submit Zero-Leak**: Rapidly clicking Submit or pressing `Enter` 5 times within `200 ms` dispatches strictly `1` network request until the active promise settles.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Using `placeholder="Email address"` as the sole label, causing users to lose context the moment they focus or type.
- **Strictly Forbidden**: Disabling the Submit button up front before the user attempts submission without explaining why, which traps keyboard and screen-reader users who cannot discover missing fields.
- **Strictly Forbidden**: Validating on `onChange` from the very first keystroke (shouting `"Invalid email"` when the user has only typed `"a"`).
- **Strictly Forbidden**: Resetting form state or clearing password/address fields when a server returns HTTP `422` or network timeout.
- **Strictly Forbidden**: Relying on browser default `required` tooltips alone without `noValidate` + custom accessible inline errors, which produce inconsistent, non-persistent, unstyled OS bubbles.

## Progressive References & Worked Example

- Validation timing state machine, WHATWG `autocomplete` token matrix & ARIA wiring guide: [references/accessible-form-validation-playbook.md](references/accessible-form-validation-playbook.md)
- Complete accessible billing form with blur/submit state machine, error summary & double-submit lock: [examples/checkout-billing-form-ux.md](examples/checkout-billing-form-ux.md)

### Reference: ui-forms-validation-ux/accessible-form-validation-playbook.md

# Accessible Form Semantics & Validation Timing Playbook

Reference rules for HTML5 input affordances, WHATWG autofill tokens, reward-early/punish-late validation transitions, and accessible error recovery.

## 1. Validation Timing State Machine

```mermaid
stateDiagram-v2
    [*] --> Pristine
    Pristine --> DirtyTyping : "onChange (no error shown)"
    DirtyTyping --> Valid : "onBlur / onSubmit (passes)"
    DirtyTyping --> Invalid : "onBlur / onSubmit (fails)"
    Pristine --> Invalid : "onSubmit (required empty)"
    Invalid --> Invalid : "onChange (still fails)"
    Invalid --> Valid : "onChange (passes - clears immediately)"
    Valid --> Valid : "onChange / onBlur (passes)"
    Valid --> Invalid : "onBlur / onSubmit (fails)"
```

### Why This Timing Eliminates Abandonment
- **Never punish while typing untouched values**: Showing `"Must be at least 12 characters"` on character 1 triggers defensive error fatigue.
- **Reward immediately during recovery**: Once a field is flagged invalid, validating on every `onChange` clears the error border the exact millisecond the requirement is satisfied.
- **Allow Submit clicks on incomplete forms**: Keep the Submit button clickable (never permanently `disabled` before submit) so clicking Submit triggers the error summary and moves focus straight to the first missing requirement.

## 2. Input Affordance & WHATWG `autocomplete` Reference Matrix

| Field | `type` | `inputMode` | `autocomplete` | Extra UX Rules |
| --- | --- | --- | --- | --- |
| Full Name | `text` | `text` | `name` | Allow hyphens, apostrophes, diacritics, and single-word names |
| Work Email | `email` | `email` | `email` | Trim leading/trailing whitespace on blur; disable `autoCapitalize="none"` |
| Phone Number | `tel` | `tel` | `tel` | Accept spaces, parentheses, `+` prefix; normalize server-side |
| Street Address | `text` | `text` | `street-address` | Never split house number and street into separate inputs |
| Postal / ZIP Code | `text` | `text` | `postal-code` | Never use `type="number"` (strips leading zeros in NJ/MA/UK/CA) |
| One-Time Passcode | `text` | `numeric` | `one-time-code` | Single `<input maxLength={6}>` beats 6 fragmented boxes for paste + iOS SMS autofill |
| New Password | `password` | `text` | `new-password` | Always provide an accessible `"Show password"` toggle button (`aria-pressed`) |
| Monetary Amount | `text` | `decimal` | `off` | Avoid `type="number"` scroll-wheel mutation bugs; validate regex `/^\d+(\.\d{1,2})?$/` |

## 3. ARIA Error & Hint Wiring Blueprint

Every input field requiring helper guidance and validation must connect up to three deterministic IDs:

```html
<div class="field">
  <label for="org-slug">Workspace URL slug <span aria-hidden="true">*</span></label>
  <p id="org-slug-hint" class="field-hint">Lowercase letters, numbers, and hyphens (3–32 chars).</p>
  <input
    id="org-slug"
    name="orgSlug"
    type="text"
    required
    aria-required="true"
    aria-invalid="true"
    aria-describedby="org-slug-error org-slug-hint"
    autocomplete="off"
    spellcheck="false"
  />
  <p id="org-slug-error" class="field-error" role="status">
    Workspace slug must contain at least 3 lowercase characters.
  </p>
</div>
```

### Key Screen-Reader Rules
1. Place `org-slug-error` **first** in `aria-describedby` so NVDA/JAWS/VoiceOver announces the actionable error before re-reading the static hint.
2. Mark optional fields explicitly (`"Company VAT ID (optional)"`) when most fields are required, OR mark required fields with both visual `*` (`aria-hidden="true"`) and `aria-required="true"`.
3. Never use `placeholder` for formatting constraints (`"MM/YY"` or `"Min 12 chars"`) because placeholders disappear upon typing and typically fail `4.5:1` contrast.

## 4. Server Error & In-Flight Submit Lock Protocol

| Scenario | Required UX Behavior |
| --- | --- |
| Client validation fails (`N >= 1` errors) | Prevent network call, render error summary at form top with jump links (`#field-id`), call `summaryRef.current.focus()`, preserve all inputs. |
| Submit in flight (`POST /api/...`) | Flip synchronous `submittingRef.current = true` immediately, set `aria-disabled="true"` + `aria-busy="true"` on submit button, display inline spinner + `"Saving..."`, ignore duplicate clicks/Enter keystrokes. |
| Server returns `422 Unprocessable Entity` | Map server `fieldErrors` directly onto corresponding inputs (`aria-invalid="true"`), focus the error summary, preserve 100% of entered values. |
| Server returns `429` / `503` / network offline | Show recoverable top-level banner (`role="alert"`) with retry action, unlock submit button, preserve every typed character. |
| Unsaved multi-step form navigation | Persist non-sensitive draft fields to `sessionStorage` keyed by form ID and clear draft strictly upon confirmed `2xx` completion. |

---

## Skill: ui-async-states-skeletons (03-web-design-uiux)

# UI Async States & Skeletons

Guarantee every asynchronous surface explicitly implements all four UI states—Loading, Empty, Error, and Populated—with geometry-locked skeletons (`CLS <= 0.01`), rollback-safe optimistic mutations, and assistive `aria-live` feedback.

## Pre-Flight Inspection Gate

Audit every asynchronous view before coding spinners, skeletons, or mutation handlers:

1. **Map All Async Boundaries**: Identify every data-fetching component (lists, tables, detail panes, filter bars, mutation controls) and verify whether each currently handles `pending`, `empty`, `error`, `revalidating`, and `populated` states.
2. **Measure Populated Row Geometry**: Record exact rendered height, padding, font line-height, border width, and avatar/media `aspect-ratio` of loaded items so skeletons replicate identical box dimensions.
3. **Classify Empty-State Subtypes**: Distinguish *First-Time Zero Data* (onboarding CTA) from *Filtered/Search Zero Matches* ("Clear filters" CTA) and *Cleared Inbox/Success Zero* (confirmation message).
4. **Verify Request Latency & Cancellation**: Check whether requests pass `AbortSignal` on filter change and whether stale cached data can remain visible during background refreshes instead of flashing skeletons again.

## Deterministic Execution Protocol

Execute these six steps across every asynchronous UI region:

1. **Build Geometry-Matched Zero-CLS Skeletons**:
   - Mirror the loaded component's outer grid, border, padding, and exact row height (`height: 68px` loaded -> `height: 68px` skeleton) using `aspect-ratio` placeholders for media.
   - Delay skeleton appearance by `150–200 ms` on fast cached transitions (`< 150 ms` responses render directly without jitter), and once shown, hold for a minimum `250 ms` floor to eliminate strobe flashes.
   - Animate shimmer strictly via GPU-composited `transform: translateX(...)` or subtle `opacity` pulse, disabling motion automatically under `@media (prefers-reduced-motion: reduce)`.
2. **Render Stale-While-Revalidating Subtly**:
   - Never destroy populated tables or lists with a full-screen skeleton during pagination, sorting, or background refetch; preserve visible rows with a slim `2px` top progress indicator or `opacity: 0.72` + `aria-busy="true"`.
3. **Craft Informative, Actionable Empty States**:
   - Include a concise headline stating *why* the region is empty, a 1-sentence explanation, and **1 primary recovery CTA** (e.g., `"Create first invoice"` for first-time empty vs. `"Reset 3 active filters"` for filtered empty).
4. **Build Scoped, Recoverable Error States**:
   - Contain failures to the failing widget/panel rather than crashing the entire page shell.
   - Pair human-readable cause + concrete retry button (`onClick={refetch}` with retry count / backoff feedback) + support reference ID when available.
5. **Implement Optimistic Mutations with Deterministic Rollback**:
   - Snapshot prior immutable state before applying optimistic UI updates (toggle bookmark, archive item, reorder row), mark the affected row subtly as pending, and on server rejection restore the exact snapshot plus announce the rollback error in an `aria-live="assertive"` toast/banner.
6. **Wire Persistent `aria-live` Regions Correctly**:
   - Mount empty `<div role="status" aria-live="polite" aria-atomic="true">` and `<div role="alert" aria-live="assertive">` containers in the DOM **before** async updates occur (never conditionally mount the live region simultaneously with its message, which NVDA/VoiceOver often ignore).

## Quantitative & Structural Guardrails

- **Zero Layout Shift (CLS)**: Skeleton-to-loaded transition produces `CLS <= 0.01` (`<= 2px` vertical height delta per row/card).
- **4-State Completeness**: 100% of data-fetching surfaces render dedicated `loading`, `empty`, `error`, and `data` branches; `0` views return `null` or a blank white box while loading.
- **Anti-Flash Timing Window**: Loading skeletons respect a `150 ms` onset delay (skipping fast cache hits) and `>= 250 ms` minimum display hold once triggered.
- **Reduced-Motion Compliance**: Shimmer animations halt under `@media (prefers-reduced-motion: reduce)` and degrade to a static low-contrast tonal fill (`>= 1.2:1` against card surface).
- **Live-Region Discipline**: `aria-live="polite"` handles loading completion ("Loaded 12 invoices") and optimistic confirmations; `aria-live="assertive"` is reserved strictly for failed mutations and blocking error alerts.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Rendering a generic centered `32px` spinning circle in an empty `40px` container that later jumps open to `900px` when data arrives, causing severe CLS.
- **Strictly Forbidden**: Wiping already-loaded data back to a blank skeleton screen whenever the user types a search character or triggers a background refetch.
- **Strictly Forbidden**: Showing a raw `"No data"` string or empty table headers without explaining whether the workspace is new or filtered, and without a recovery CTA.
- **Strictly Forbidden**: Performing optimistic UI mutations without snapshotting prior state and rolling back cleanly with visible error feedback when the server returns `4xx`/`5xx`.
- **Strictly Forbidden**: Mounting an `aria-live` node conditionally inside `{error && <div role="alert">{error}</div>}` without a persistent live container or explicit focus handoff, causing dropped screen-reader announcements.

## Progressive References & Worked Example

- Four-state UI anatomy, CLS geometry matching, optimistic rollback & `aria-live` timing table: [references/four-state-async-ui-patterns.md](references/four-state-async-ui-patterns.md)
- Complete zero-CLS invoice feed component covering all 4 states, optimistic archive rollback & Playwright CLS verification: [examples/zero-cls-invoice-feed-states.md](examples/zero-cls-invoice-feed-states.md)

### Reference: ui-async-states-skeletons/four-state-async-ui-patterns.md

# Four-State Async UI & Zero-CLS Skeleton Reference

Architectural decision guide for loading geometry parity, empty-state classification, scoped error recovery, optimistic rollbacks, and assistive live regions.

## 1. Complete Async State Matrix

| State | Visual Representation | Interactive Controls | Accessibility Semantics |
| --- | --- | --- | --- |
| Initial Loading (`> 150 ms`) | Geometry-matched skeleton rows (`aria-hidden="true"`) | Disable dependent sort/bulk triggers | Container `aria-busy="true"`; persistent polite region announces `"Loading invoices..."` |
| Background Refetch (has stale data) | Keep existing items visible; show `2px` top progress bar | Keep items readable; debounce redundant refetch | `aria-busy="true"` without unmounting focused rows |
| Empty — First-Time Zero | Compact illustration (`aria-hidden="true"`), value headline, 1-line guide | 1 primary creation CTA (`"Create invoice"`) | Polite announcement `"No invoices yet"` |
| Empty — Filtered Zero | Restate active query/filter count | 1 primary `"Reset filters"` button + optional query edit | Polite announcement `"0 invoices match your filters"` |
| Error — Scoped Failure | Inline tinted alert panel inside widget bounds | `"Retry"` button with cooldown + error correlation ID | `role="alert"` / `aria-live="assertive"` announcing failure |
| Optimistic Pending | Subtle opacity `0.75` or inline sync badge on mutated row only | Prevent conflicting mutation on same row | Polite status `"Archiving INV-1042..."` |
| Optimistic Rollback | Restore exact pre-mutation row order and values | Actionable `"Retry archive"` button inside error banner | Assertive announcement `"Could not archive INV-1042; restored to list."` |

## 2. Zero-CLS Skeleton Geometry Rules

To hold Cumulative Layout Shift at `0.00`:

1. **Lock Row Height Explicitly**: If a populated list row has `padding-block: 14px`, a `20px` title line (`line-height: 1.25`), `4px` gap, and `16px` subtitle (`line-height: 1.333`), total content height is `68px`. Give each skeleton row identical `padding-block: 14px`, a `20px` bone, `4px` gap, and `16px` bone.
2. **Use Fixed `aspect-ratio` for Media**: Every thumbnail, chart card, or avatar placeholder declares `aspect-ratio: 16 / 9` or `width: 40px; height: 40px; border-radius: 9999px; flex-shrink: 0`.
3. **Preserve Container Chrome**: Render static table `<thead>`, toolbar height (`min-height: 48px`), and pagination bar frame immediately so only the dynamic rows transition from skeleton to content.
4. **Match Realistic Line Width Variance**: Vary skeleton bar widths (`62%`, `48%`, `74%`) across rows so loading layouts approximate organic text density rather than rigid identical bricks.

### GPU-Safe Shimmer Keyframes (With Reduced-Motion Fallback)

```css
.skeleton-bone {
  position: relative;
  overflow: hidden;
  border-radius: 0.375rem;
  background-color: var(--skeleton-base, oklch(0.91 0.004 260));
}

.skeleton-bone::after {
  content: '';
  position: absolute;
  inset: 0;
  transform: translateX(-100%);
  background: linear-gradient(
    90deg,
    transparent 0%,
    var(--skeleton-highlight, oklch(0.97 0.002 260 / 0.75)) 50%,
    transparent 100%
  );
  animation: skeleton-sweep 1.4s ease-in-out infinite;
}

@keyframes skeleton-sweep {
  100% {
    transform: translateX(100%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .skeleton-bone::after {
    animation: none;
    display: none;
  }
}
```

## 3. Anti-Flash Latency Timing Budget

| Network Response Time | Optimal UI Transition | Rationale |
| --- | --- | --- |
| `0 – 150 ms` | Render nothing new -> paint real data directly | Avoids jarring single-frame skeleton flicker on warm cache hits |
| `150 – 1,500 ms` | Display geometry-matched skeleton (hold `>= 250 ms` once shown) | Feels instantaneous and cohesive without strobe jitter |
| `1,500 – 8,000 ms` | Keep skeleton + surface polite status `"Still loading..."` after `3,000 ms` | Reassures user the request is alive |
| `> 8,000 ms` / Timeout | Abort via `AbortController`, transition cleanly to Error state with `"Retry"` | Never trap users in an infinite shimmer loop |

## 4. Optimistic Mutation Rollback Checklist

1. **Cancel Overlapping Reads**: Abort any in-flight list refetch (`AbortController`) before applying an optimistic patch so a stale response cannot overwrite the optimistic state.
2. **Capture Deep Snapshot**: Store previous array (`const snapshot = items`) and per-row pending IDs (`Set<string>`) before mutating UI state.
3. **Scope Pending Lock Per Item**: Disable duplicate clicks on item `id` only—never freeze unrelated rows in the list.
4. **Restore Exact Position on Error**: On rejection, restore `snapshot` (preserving original scroll offset and sort index), surface the server reason in the persistent `aria-live="assertive"` banner, and expose a direct Retry action.

---

## Skill: fe-react-architecture (04-frontend-web)

# React 18/19 Component Architecture

Design predictable, resilient React component trees that compute derived values inline during render, localize volatile state via composition, isolate failures with Error Boundaries, and tear down external subscriptions cleanly under React StrictMode.

## Pre-Flight Inspection Gate

Inspect the workspace before creating or refactoring any `.tsx` / `.jsx` component:

1. **Check React Runtime & Compiler**: Read `package.json` for `react` and `react-dom` major versions (`18.x` vs `19.x`) and check whether `babel-plugin-react-compiler` is active in Vite, Next, or Babel configs.
2. **Verify StrictMode & Error Boundary Topology**: Locate the application root (`main.tsx` or `layout.tsx`) to confirm `<React.StrictMode>` is enabled in development and map existing `ErrorBoundary` fallback scopes.
3. **Trace Re-Render & Effect Hotspots**: Audit target components for `useEffect` calls that invoke `setState` synchronously, prop chains deeper than two component hops, and list `.map()` calls keyed by array index.
4. **Confirm Test Harness**: Identify Vitest/Jest + `@testing-library/react` commands so every architectural refactor is verified against user-visible DOM behavior.

## Deterministic Execution Protocol

Follow this exact sequence when authoring or refactoring React components (see [references/react-18-19-component-playbook.md](references/react-18-19-component-playbook.md)):

1. **Eliminate Mirror State & Sync Effects**:
   - Compute filtered lists, totals, formatted labels, and validity flags directly in the render body from props or primary state.
   - When child state must reset upon switching an entity ID, pass `key={entityId}` from the parent rather than writing a prop-watching `useEffect`.
2. **Isolate High-Frequency State with Composition Slots**:
   - Push ephemeral state (hover tooltips, search input text, modal toggles) down into leaf components.
   - Lift expensive static subtrees out of stateful wrappers by accepting them via `children` or named ReactNode slot props so parent state commits skip re-rendering static subtrees.
3. **Lock Reconciliation Keys & Pure Render Paths**:
   - Assign deterministic entity IDs to every iterated element; never compute `Math.random()` or `crypto.randomUUID()` inside JSX render.
   - Keep component bodies idempotent under StrictMode's double-invocation: zero mutations to module globals, DOM nodes, or prop objects during render.
4. **Harden External Effects with Deterministic Teardown**:
   - Reserve `useEffect` strictly for synchronizing React with non-React systems (DOM listeners, timers, `IntersectionObserver`, manual fetch when a cache library is absent).
   - Attach an `AbortController` (or boolean `cancelled` closure guard) and return a cleanup function that aborts requests, clears timers, and unsubscribes listeners.
5. **Wrap Independent Panels in Class Error Boundaries**:
   - Place granular `<ErrorBoundary>` components around isolated widgets, tabs, and lazy routes with actionable retry callbacks (`resetKeys`) instead of letting one chart crash the entire viewport.
6. **Profile Before Memoizing**:
   - Measure actual commit duration using React DevTools Profiler or `<React.Profiler onRender={...}>`.
   - Apply `React.memo`, `useMemo`, or `useCallback` only when a measured render exceeds `16ms` (1 frame at 60fps), iterates over `>= 1,000` items, or stabilizes a prop passed to a profiled memoized child / external effect dependency.

## Quantitative & Structural Guardrails

- **Zero Sync-State `useEffect` Chains**: `0` instances of `useEffect(() => { setDerived(...); }, [source])` for values computable from props or existing state.
- **Prop-Drilling Ceiling**: Maximum **2 intermediate pass-through components** before switching to `children`/named slots or scoped React Context.
- **Component Scope Cap**: Keep individual presentation/container modules under **250 lines** and **<= 3** distinct stateful responsibilities; split independent domains into cohesive subcomponents.
- **Effect Cleanup Coverage**: `100%` of `useEffect` hooks registering listeners, timers, subscriptions, or raw `fetch()` calls must return an explicit teardown function verified under `<React.StrictMode>`.
- **Memoization Justification Threshold**: Require profiler evidence (`commitTime > 16ms`, `>= 1,000` derived rows, or referential stability for a verified effect/memoized child) before adding `useMemo`/`useCallback`/`React.memo`.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Using array indices (`key={index}`) on lists that support insertion, deletion, reordering, or inline form inputs.
- **Strictly Forbidden**: Declaring nested component functions (`function InnerRow() { ... }`) inside another component's render body, which forces full DOM unmount/remount on every parent commit.
- **Strictly Forbidden**: Calling `setState` conditionally inside render loops without a guarded previous-prop sentinel or triggering infinite `useEffect` feedback loops by omitting dependencies with `// eslint-disable-next-line react-hooks/exhaustive-deps`.
- **Strictly Forbidden**: Triggering user-initiated mutations (form submits, button clicks, checkout calls) inside `useEffect` instead of direct event handlers or React 19 `useActionState` transitions.
- **Strictly Forbidden**: Wrapping every trivial primitive calculation (`a + b`, string interpolation) in `useMemo` or wrapping unprofiled leaf components in `React.memo` while passing fresh inline object/array literals.

## Progressive References & Worked Example

- React 18/19 architecture matrix, hook decision tree & StrictMode audit checklist: [references/react-18-19-component-playbook.md](references/react-18-19-component-playbook.md)
- Complete worked refactor (eliminating effect cascades, prop drilling & unguarded crashes): [examples/refactored-order-workbench.md](examples/refactored-order-workbench.md)

### Reference: fe-react-architecture/react-18-19-component-playbook.md

# React 18/19 Component Architecture Playbook

Use this reference when auditing component boundaries, replacing effect cascades with pure render derivations, wiring React 19 primitives, or deciding whether memoization is empirically warranted.

## 1. Replace-`useEffect` Decision Matrix

| Anti-Pattern Observed | Why It Breaks Under React 18/19 | Deterministic Replacement |
| --- | --- | --- |
| `useEffect` computing filtered/sorted items into `useState` | Triggers redundant second render pass, stale intermediate frame, and wasted reconciliation | Compute inline (`const visible = items.filter(...)`); add `useMemo` only if `items.length >= 1000` or profiler shows `> 16ms` |
| `useEffect` resetting child inputs when `props.userId` changes | Renders one stale frame with old user's draft before clearing | Pass `key={userId}` on the child element from the parent so React mounts a fresh instance atomically |
| `useEffect` firing analytics or POST on `isSubmitted` boolean | Re-fires on StrictMode double-mount or unrelated dependency updates | Invoke mutation/event directly inside `onSubmit` or React 19 `useActionState` |
| `useEffect` chaining 3 sequential `setState` hops | Cascading commits, impossible intermediate states, hard-to-trace waterfalls | Collapse into one `useReducer` transition or derive downstream fields inline |
| `useEffect` calling `onSelectionChange(selected)` | Forces parent commit after child commit, breaking synchronous event flow | Call `onSelectionChange(next)` directly inside the click/change event handler |

## 2. Composition vs Context vs Prop Drilling

1. **0–2 Hops**: Pass explicit typed props directly. Keep interfaces flat and narrow (`onSelect(id: string)` instead of passing entire `setState` dispatchers).
2. **Container Wrapping Heavy Static Tree**: Accept `children` or named slots (`header`, `sidebar`, `toolbar`). Because React creates the child element in the grandparent's render scope, changing state inside the layout shell preserves element reference identity and skips re-rendering `children`.
3. **Compound Components (`Tabs`, `Accordion`, `Dialog`)**: Share minimal coordination state (`activeValue`, `registerTrigger`) through a private Context created with `createContext<T | null>(null)` and a runtime-asserting hook (`useTabsContext`) that throws a descriptive error if rendered outside its provider.
4. **High-Frequency vs Low-Frequency Context Split**: Never combine a rarely changing `dispatch`/`actions` object and a rapidly changing `value` inside one Context provider; split into `StateContext` and `ActionsContext` so trigger-only buttons never re-render when state changes.

## 3. React 18 & React 19 Concurrency Primitives

| Primitive | React Version | Concrete Use Case | Pitfall to Avoid |
| --- | --- | --- | --- |
| `useTransition` | 18+ (async actions in 19) | Keep typing responsive while filtering large lists or switching heavy tabs | Do not wrap controlled `<input>` text state inside `startTransition`; keep input synchronous |
| `useDeferredValue` | 18+ (`initialValue` in 19) | Defer expensive downstream chart/table rendering behind urgent keystrokes | Pair with `React.memo` on the expensive consumer so urgent renders actually bail out |
| `useId` | 18+ | Deterministic SSR-safe IDs linking `<label htmlFor>` and `aria-describedby` | Never use `useId()` to generate React list `key` attributes |
| `useActionState` | 19+ | Progressive form submission with built-in `isPending` and structured error state | Always return serializable action result objects rather than mutating external refs |
| `use(promise)` | 19+ | Unwrap cached promises inside `<Suspense>` boundaries | Never construct a new `fetch()` promise directly inside render; create/cache the promise above render |
| `ref` as regular prop | 19+ | Pass `ref` directly in function props without `forwardRef` boilerplate | Verify `package.json` is `react >= 19.0.0` before dropping `forwardRef` |

## 4. `AbortController` & StrictMode Teardown Checklist

In development, `<React.StrictMode>` mounts -> unmounts -> remounts every component to surface missing cleanup logic:

- **Raw Fetch Inside Effect** (when TanStack Query/SWR is not used):
  - Instantiate `const controller = new AbortController()` at the start of the effect.
  - Pass `{ signal: controller.signal }` to `fetch()`.
  - Catch `AbortError` explicitly (`err instanceof DOMException && err.name === 'AbortError'`) and exit cleanly without writing to state.
  - Return `() => controller.abort()`.
- **Timers & RAF**: Store handle returned by `setTimeout` / `setInterval` / `requestAnimationFrame` and cancel inside cleanup.
- **External Store Subscriptions**: Prefer `useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)` over manual `useEffect` + `addEventListener` to avoid tearing during concurrent renders.

## 5. Error Boundary Placement & Recovery Contract

React function components still cannot catch render errors natively; author or reuse a minimal class `ErrorBoundary` implementing `static getDerivedStateFromError(error)` and `componentDidCatch(error, info)`:

- **Tier 1 — App Shell Boundary**: Catches fatal layout errors with full-page reload CTA.
- **Tier 2 — Route / Tab Boundary**: Resets automatically when `resetKey` (e.g., `pathname` or `orderId`) changes.
- **Tier 3 — Isolated Widget Boundary**: Wraps third-party charts, rich-text editors, or maps so failures degrade only that card.
- **Boundary Limitation**: Error Boundaries do **not** catch errors thrown in event handlers, `setTimeout`, or async promises—catch those explicitly in the handler and transition local error state.

## 6. Profiling Gate Before Applying Memoization

1. Open React DevTools Profiler -> enable **"Record why each component rendered"** and **"Highlight updates"**.
2. Interact with the slowest user flow (typing, filtering, tab switch) and inspect **Commit flamegraph**:
   - Commit `<= 8ms`: Do **not** add `useMemo`/`useCallback`/`React.memo`; keep code simple.
   - Commit `> 16ms`: First check whether **lifting `children` slots** or **pushing state down** removes the re-render completely (cheaper and less fragile than memoization).
   - If the subtree still re-renders unnecessarily with unchanged inputs, apply `React.memo` to the expensive child and stabilize only the exact callback/object props passed to it—or rely on React Compiler if enabled in the build pipeline.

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

## Skill: fe-typescript-strict-types (04-frontend-web)

# Strict TypeScript Modeling & Boundary Narrowing

Eliminate runtime `undefined` crashes, cross-entity ID mix-ups, and silent schema drift by encoding domain invariants directly in TypeScript's type system and validating every external `unknown` payload at runtime.

## Pre-Flight Inspection Gate

Audit compiler configuration and escape-hatch density before modifying TypeScript modules:

1. **Inspect `tsconfig.json` Compiler Flags**: Check `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noFallthroughCasesInSwitch`, `verbatimModuleSyntax`, and `target`/`moduleResolution`.
2. **Count Existing Escape Hatches**: Search the target module directory for `: any`, `as any`, `as unknown as`, `@ts-ignore`, `@ts-expect-error`, and non-null `!` assertions to establish a strict reduction baseline.
3. **Identify Untrusted I/O Boundaries**: Locate every `fetch().json()`, `JSON.parse()`, `localStorage.getItem()`, URL search param read, and `postMessage` listener—each must enter as `unknown` and exit parsed through a runtime schema or type predicate.
4. **Verify Typecheck Command**: Confirm `npx tsc --noEmit` (or project references `tsc -b`) executes cleanly.

## Deterministic Execution Protocol

Follow this six-step modeling protocol for all domain models and boundary modules (see [references/strict-tsconfig-type-patterns.md](references/strict-tsconfig-type-patterns.md)):

1. **Lock Compiler Strictness Flags**:
   - Enable `strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitOverride: true`, `noFallthroughCasesInSwitch: true`, and `verbatimModuleSyntax: true` in `tsconfig.json` (plus `exactOptionalPropertyTypes: true` on new packages).
   - Handle `T | undefined` explicitly on every array/record index access (`items[0]`, `map[key]`) rather than suppressing with `!`.
2. **Replace Boolean Flag Bags with Discriminated Unions**:
   - Never model lifecycle state as `{ isLoading: boolean; isError: boolean; data?: T; error?: string }`.
   - Model disjoint variants sharing a literal discriminant (`kind` or `status`) so impossible combinations (e.g., `loading` + `error` + `data`) fail to compile.
   - Terminate every `switch (state.status)` with an `assertNever(state): never` exhaustiveness guard.
3. **Brand Nominal Identifiers & Units**:
   - Wrap primitive IDs and physical/currency units in nominal brands (`type CustomerId = string & { readonly [brand]: 'CustomerId' }`, `type Cents = number & { readonly [brand]: 'Cents' }`) constructed exclusively via validated factory helpers (`parseCustomerId`).
   - Prevent accidental argument transposition (`transfer(accountId, invoiceId)`) at compile time.
4. **Use `satisfies` to Validate Without Widening**:
   - Annotate lookup tables, route registries, and theme configs with `as const satisfies Record<RouteKey, RouteConfig>` so TypeScript validates every entry structurally while preserving narrow literal keys and tuple types.
5. **Narrow Every External Boundary From `unknown`**:
   - Type `JSON.parse` wrappers, `response.json()`, and `catch (err: unknown)` strictly as `unknown`.
   - Narrow via Zod/Valibot `.safeParse()` for complex payloads or explicit user-defined type predicates (`function isEventEnvelope(x: unknown): x is EventEnvelope`) checking every runtime property before returning `true`.
6. **Separate Public DTOs From Internal Types with Utility Precision**:
   - Prefer `readonly` properties and `ReadonlyArray<T>` on shared domain models; use `Pick`/`Omit` intentionally on stable interfaces and prefer `import type` (enforced by `verbatimModuleSyntax`) for type-only imports.

## Quantitative & Structural Guardrails

- **Zero `any` Policy**: `0` explicit `any` annotations or implicit `any` diagnostics in authored or modified files (`@typescript-eslint/no-explicit-any: "error"`).
- **Zero Unchecked Index Dereferences**: `noUncheckedIndexedAccess: true` enforced; `0` blind `arr[i]!` non-null assertions without a preceding bounds or existence check.
- **100% Switch Exhaustiveness**: Every `switch` over a discriminated union includes a compile-time `never` exhaustiveness check (`assertNever`).
- **100% Runtime Boundary Validation**: Every `fetch().json()`, `JSON.parse()`, `localStorage`, and `window.postMessage` ingress passes through a runtime validator or verified type predicate before entering typed domain code.
- **Zero Double-Cast Escape Hatches**: `0` occurrences of `as unknown as Target` or `@ts-ignore` in production source modules.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Casting raw `await res.json() as UserProfile` without runtime schema verification, which lies to the compiler whenever backend fields drift or return error payloads.
- **Strictly Forbidden**: Using `@ts-ignore` to silence compiler errors (if a third-party `.d.ts` bug is genuinely unavoidable, only `@ts-expect-error` with an upstream issue link is acceptable).
- **Strictly Forbidden**: Modeling multi-state workflows with 3+ orthogonal booleans (`isLoading`, `isSubmitting`, `isSuccess`, `hasError`) instead of a single tagged discriminated union.
- **Strictly Forbidden**: Using `enum` when a `as const` union object (`const Role = { Admin: 'admin' } as const`) provides zero runtime bloat, better tree-shaking, and full `erasableSyntaxOnly` (Node 22+ native TS strip-types) compatibility.
- **Strictly Forbidden**: Writing unsound type predicates (`function isFoo(x: unknown): x is Foo { return Boolean(x); }`) that claim narrow types without checking required discriminant and property shapes.

## Progressive References & Worked Example

- Hardened `tsconfig.json` flags, discriminated union catalog, branding & `satisfies` guide: [references/strict-tsconfig-type-patterns.md](references/strict-tsconfig-type-patterns.md)
- Complete worked example (strict payment state machine + branded IDs + boundary narrowing): [examples/typed-payment-state-machine.md](examples/typed-payment-state-machine.md)

### Reference: fe-typescript-strict-types/strict-tsconfig-type-patterns.md

# Strict TypeScript Compiler & Domain Modeling Reference

Concrete configuration baselines, type-level patterns, and boundary narrowing templates for TypeScript 5.5–5.8 frontend codebases.

## 1. Hardened `tsconfig.json` Flag Matrix

| Flag | Default Under `strict: true`? | Bug Class Eliminated |
| --- | --- | --- |
| `strict: true` | Master switch | Enables `strictNullChecks`, `noImplicitAny`, `strictFunctionTypes`, `strictBindCallApply`, `strictPropertyInitialization`, `useUnknownInCatchVariables` |
| `noUncheckedIndexedAccess: true` | **No** (must opt in) | Forces `T \| undefined` on `arr[i]` and `record[key]` lookups, stopping `TypeError: Cannot read properties of undefined` |
| `exactOptionalPropertyTypes: true` | **No** (must opt in) | Distinguishes omitted property `{}` from explicit `{ name: undefined }` during PATCH serialization |
| `noFallthroughCasesInSwitch: true` | **No** (must opt in) | Blocks accidental `switch` case fallthrough |
| `noImplicitOverride: true` | **No** (must opt in) | Forces `override` keyword when subclassing Error or custom classes |
| `verbatimModuleSyntax: true` | **No** (must opt in) | Enforces explicit `import type`, preventing accidental runtime imports of types or broken bundler tree-shaking |
| `noUncheckedSideEffectImports: true` | **No** (TS 5.6+) | Flags typos in side-effect imports (`import './nonexistent.css'`) |
| `erasableSyntaxOnly: true` | **No** (TS 5.8+) | Bans runtime-emitting TS-only syntax (`enum`, `namespace`, parameter properties) for native Node strip-types compatibility |

## 2. Modeling Patterns: Weak vs Strict Replacement

| Problem Domain | Fragile Pattern | Strict TypeScript Pattern |
| --- | --- | --- |
| Async fetch lifecycle | `{ loading: boolean; data?: T; error?: Error }` (8 states, 5 impossible) | `{ status: 'idle' } \| { status: 'loading' } \| { status: 'ready'; data: T } \| { status: 'error'; error: AppError }` |
| Multi-tenant IDs | `function assign(userId: string, orgId: string)` (easily swapped) | `declare const brand: unique symbol; type Brand<T, B extends string> = T & { readonly [brand]: B };` |
| Config / route maps | `const ROUTES: Record<string, RouteDef> = ...` (loses literal autocomplete) | `const ROUTES = { ... } as const satisfies Record<string, RouteDef>;` |
| Catch blocks | `catch (e: any) { log(e.message); }` | `catch (err: unknown) { const msg = err instanceof Error ? err.message : String(err); }` |
| Enum-like constants | `enum Status { Open, Closed }` (reverse mapping & nominal quirks) | `export const STATUSES = ['open', 'closed'] as const; export type Status = (typeof STATUSES)[number];` |

## 3. Exhaustiveness Guard Pattern

Place one shared utility in `src/lib/assert-never.ts`:

```ts
export function assertNever(value: never, context = 'Unexpected union variant'): never {
  throw new Error(`${context}: ${JSON.stringify(value)}`);
}
```

Whenever a new variant is added to a discriminated union (for example, `status: 'refunded'`), every `switch` statement ending in `default: return assertNever(state);` immediately fails `tsc --noEmit` until updated.

## 4. Boundary Narrowing Hierarchy

1. **Schema Parser (Preferred for API/JSON/Form Boundaries)**: Use Zod or Valibot `.safeParse(raw)` to produce a typed `Result<T, ValidationError>` directly from `unknown`. One source of truth generates both runtime checks and `z.infer<typeof Schema>`.
2. **Zero-Dependency Type Predicate (Preferred for Tiny Bundles / Libraries)**:
   - Check `typeof x === 'object' && x !== null`.
   - Verify discriminant literal (`'kind' in x && x.kind === 'payment.settled'`).
   - Verify every required field's runtime `typeof` or `Array.isArray` invariant.
3. **Inferred Type Predicates (TS 5.5+)**: Simple `.filter((item) => item !== undefined)` now automatically narrows `(T | undefined)[]` to `T[]` without manual type guards—verify `typescript >= 5.5` before relying on it.

## 5. Safe Record & Array Lookup Under `noUncheckedIndexedAccess`

- Prefer `for (const item of items)` or `.map()` / `.reduce()` over manual `for (let i = 0; i < items.length; i++)` indexing.
- When indexing a lookup dictionary by an arbitrary string key, wrap in a narrow guard:
  - `const entry = table[key]; if (!entry) return fallback;`
- For fixed finite key domains (`type Tier = 'free' | 'pro' | 'enterprise'`), check `Object.hasOwn(TIER_MAP, key)` or map via a `Record<Tier, Config>` typed strictly with `Tier` keys so valid accesses remain non-nullable when the key is already narrowed to `Tier`.

---

## Skill: fe-server-state-caching (04-frontend-web)

# Server-State Caching (TanStack Query & SWR)

Treat remote API responses as cached asynchronous snapshots—not mutable client state—using deterministic query-key factories, domain-calibrated `staleTime`/`gcTime` budgets, abort-aware fetchers, and snapshot-rollback optimistic mutations.

## Pre-Flight Inspection Gate

Inspect the project setup before writing query hooks, mutations, or cache providers:

1. **Identify Library & Major Version**: Inspect `package.json` for `@tanstack/react-query` (`v5` uses `gcTime`, `placeholderData: keepPreviousData`, `initialPageParam`, single-object signatures) or `swr` (`v2`).
2. **Audit `QueryClient` / `SWRConfig` Instantiation**: Verify the client instance is created inside component state (`useState(() => new QueryClient(...))`) or a per-request server factory—never a module-level singleton shared across SSR requests.
3. **Map API Error & Freshness Contracts**: Review backend HTTP status codes (`400/401/403/404/422` non-retryable vs `429/503` retryable) and entity volatility budgets (financial ledger vs static catalog).
4. **Confirm Test Utilities**: Verify MSW (Mock Service Worker) or fetch mocks and Vitest/RTL are available to assert cache rollback and deduplication behavior.

## Deterministic Execution Protocol

Follow this six-step caching contract across all remote read/write hooks (see [references/tanstack-query-swr-cache-playbook.md](references/tanstack-query-swr-cache-playbook.md)):

1. **Centralize Hierarchical Query-Key Factories**:
   - Export one typed key factory per domain entity (`orderKeys.all`, `orderKeys.lists()`, `orderKeys.list(filters)`, `orderKeys.detail(id)`).
   - Include every reactive input that alters the response (`tenantId`, `filters`, `cursor`) inside the tuple so cache collisions and stale cross-tenant reads become impossible.
2. **Calibrate `staleTime`, `gcTime` & Retry Policies Explicitly**:
   - Set `staleTime` per data volatility tier instead of leaving `0` everywhere (causing burst refetches on mount/focus) or setting `Infinity` on mutable collaborative resources.
   - Keep `gcTime >= staleTime` (typically `5 * 60_000` to `30 * 60_000` ms) so inactive back-navigation views return instantly from cache.
   - Configure smart `retry`: return `false` immediately on `4xx` client errors (`400`, `401`, `403`, `404`, `422`), and cap transient `429`/`5xx` retries at `2–3` attempts with capped exponential backoff.
3. **Forward `AbortSignal` & Leverage Automatic Deduplication**:
   - Accept `{ signal }` in every `queryFn` and pass `{ signal }` into `fetch()` so unmounted components or superseded filter keys abort in-flight HTTP sockets cleanly.
   - Share identical `queryOptions(...)` definitions across sibling components and hover/route prefetchers (`queryClient.prefetchQuery`) to trigger automatic in-flight request deduplication.
4. **Enforce the 4-Step Optimistic Mutation Rollback Contract**:
   - `onMutate`: `await queryClient.cancelQueries({ queryKey })` to block stale background responses from overwriting the optimistic patch -> capture previous snapshot via `getQueryData` -> write immutable patch via `setQueryData` -> return `{ previous }`.
   - `onError`: Restore the exact `context.previous` snapshot via `setQueryData`.
   - `onSettled`: Call `queryClient.invalidateQueries({ queryKey })` so client cache converges deterministically with authoritative server state.
5. **Implement Cursor Pagination & Memory-Bounded Infinite Feeds**:
   - Use `placeholderData: keepPreviousData` on offset/page queries to prevent skeleton flicker during page switches.
   - Use `useInfiniteQuery` with explicit `initialPageParam`, deterministic `getNextPageParam`, and `maxPages` cap on long-lived feeds to prevent unbounded browser heap growth.
6. **Hydrate SSR Cleanly Without Cache Cross-Contamination**:
   - Construct one `QueryClient` per SSR request, dehydrate with `<HydrationBoundary state={dehydrate(queryClient)}>`, and ensure client `staleTime > 0` (e.g., `30_000` ms) so hydrated queries do not immediately double-fetch on client mount.

## Quantitative & Structural Guardrails

- **Zero Ad-Hoc String Keys**: `100%` of `useQuery`, `useInfiniteQuery`, `prefetchQuery`, and `invalidateQueries` calls reference a centralized typed key factory (`0` inline string-literal arrays duplicated across components).
- **100% Rollback Parity on Optimistic Mutations**: Every `setQueryData` call inside `onMutate` is paired with `await cancelQueries(...)`, a saved snapshot, an `onError` restoration branch, and an `onSettled` invalidation.
- **Zero Retries on Deterministic `4xx`**: Custom `retry` predicate immediately aborts retries (`0` extra network requests) for HTTP `400`, `401`, `403`, `404`, and `422`.
- **100% `AbortSignal` Forwarding**: Every `queryFn` calling `fetch` or `axios` passes the framework-provided `signal` so cancelled queries release network sockets immediately.
- **Bounded Infinite Cache**: Infinite scroll views exceeding 200 items specify `maxPages` (e.g., `<= 10` pages retained in memory) or virtualization.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Copying `useQuery().data` into local `useState` via `useEffect`, creating stale dual sources of truth and breaking background refetch updates.
- **Strictly Forbidden**: Performing optimistic `setQueryData` updates without calling `await queryClient.cancelQueries(...)` first, letting an already in-flight GET response silently clobber the user's edit milliseconds later.
- **Strictly Forbidden**: Calling `queryClient.invalidateQueries()` with an empty filter (nuking the entire application cache) after a single-row mutation when targeted prefix keys suffice.
- **Strictly Forbidden**: Exporting `export const queryClient = new QueryClient()` at module top level in SSR applications (Next.js/Remix), leaking cached authenticated data across users.
- **Strictly Forbidden**: Mutating objects returned by `getQueryData()` or `setQueryData((old) => { old.items.push(x); return old; })` in place, which breaks referential equality change detection and leaves subscribers stale.

## Progressive References & Worked Example

- TanStack Query v5 & SWR v2 freshness matrix, key-factory blueprint & retry policy guide: [references/tanstack-query-swr-cache-playbook.md](references/tanstack-query-swr-cache-playbook.md)
- Complete worked example (hierarchical key factory + optimistic Kanban move with rollback): [examples/optimistic-kanban-tanstack-query.md](examples/optimistic-kanban-tanstack-query.md)

### Reference: fe-server-state-caching/tanstack-query-swr-cache-playbook.md

# TanStack Query v5 & SWR v2 Server-State Playbook

Operational reference for query-key architecture, `staleTime`/`gcTime` tuning, optimistic rollback guarantees, pagination, and SSR hydration boundaries.

## 1. Hierarchical Query-Key Factory Convention

Organize keys from coarsest scope to finest parameters so prefix invalidation works cleanly at every granularity:

```ts
export const boardKeys = {
  all: ['boards'] as const,
  lists: () => [...boardKeys.all, 'list'] as const,
  list: (orgId: string, filters: { status?: string; q?: string }) =>
    [...boardKeys.lists(), orgId, filters] as const,
  details: () => [...boardKeys.all, 'detail'] as const,
  detail: (orgId: string, boardId: string) =>
    [...boardKeys.details(), orgId, boardId] as const,
};
```

- **Invalidate one board**: `queryClient.invalidateQueries({ queryKey: boardKeys.detail(orgId, id) })`.
- **Invalidate all filtered board lists**: `queryClient.invalidateQueries({ queryKey: boardKeys.lists() })`.
- **Reset on tenant switch / logout**: `queryClient.removeQueries({ queryKey: boardKeys.all })` or `queryClient.clear()`.
- **Multi-tenant rule**: Always include `orgId` / `userId` in keys if users can switch workspaces without a full document reload.

## 2. `staleTime` vs `gcTime` Calibration Matrix

| Domain Data Class | `staleTime` | `gcTime` | `refetchOnWindowFocus` | Rationale |
| --- | --- | --- | --- | --- |
| Live balances, inventory stock, booking locks | `0` – `5_000` ms | `5 * 60_000` ms | `true` | Must verify freshness on mount and tab focus |
| Collaborative tasks, comments, Kanban boards | `15_000` – `30_000` ms | `10 * 60_000` ms | `true` | Balances snappy navigation with background sync |
| User profile, workspace settings, permissions | `2 * 60_000` ms | `15 * 60_000` ms | `false` | Mutated via explicit actions that invalidate target keys |
| Reference tables (countries, currencies, static plans) | `30 * 60_000` ms | `60 * 60_000` ms | `false` | Near-immutable during a browser session |
| SSR hydrated initial queries | `>= 30_000` ms | `5 * 60_000` ms | domain-dependent | Prevents redundant immediate client refetch right after SSR hydration |

## 3. Smart HTTP Retry & Error Policy

```ts
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

export function shouldRetryHttpQuery(failureCount: number, error: unknown): boolean {
  if (error instanceof HttpError) {
    if (error.status >= 400 && error.status < 500 && error.status !== 408 && error.status !== 429) {
      return false; // Never retry deterministic 400/401/403/404/422 errors
    }
  }
  return failureCount < 2;
}
```

## 4. TanStack Query v5 vs SWR v2 Feature Equivalence

| Pattern | TanStack Query v5 | SWR v2 |
| --- | --- | --- |
| Key deduplication | Automatic across same `queryKey` | Automatic within `dedupingInterval` (default `2000ms`) |
| Optimistic mutation + rollback | `useMutation` (`onMutate` / `onError` / `onSettled`) | `useSWRMutation` or `mutate(key, fn, { optimisticData, rollbackOnError: true, revalidate: true })` |
| Keep previous page on transition | `placeholderData: keepPreviousData` | `keepPreviousData: true` |
| Infinite cursor scroll | `useInfiniteQuery` (`initialPageParam`, `getNextPageParam`, `maxPages`) | `useSWRInfinite(getKey, fetcher)` |
| Type-safe shared options | `queryOptions({ queryKey, queryFn, staleTime })` | Typed key factory + shared fetcher helper |
| Abort on unmount | `queryFn: ({ signal }) => fetch(url, { signal })` | Manual `AbortController` or custom fetcher middleware |

## 5. Optimistic Mutation Concurrency Pitfall (Overlapping Edits)

When a user rapidly triggers two mutations against the same list (e.g., dragging card A, then card B 100ms later):

- Only call `invalidateQueries` in `onSettled` when `queryClient.isMutating({ mutationKey }) === 1` (the last in-flight mutation for that resource) so the first mutation settling does not trigger a refetch that briefly snaps card B back before card B's POST finishes.
- Always return a fresh top-level object/array reference in `setQueryData((prev) => ...)` so structural sharing notifies every subscribed component cleanly.

---

## Skill: be-rest-openapi-contracts (05-backend-apis)

# OpenAPI 3.1 Schema-First REST Contract Engineering

Treat the OpenAPI 3.1 document as the single source of truth that drives server validators, typed client SDKs, and CI compatibility gates before route controllers are written.

## Pre-Flight Inspection Gate

Inspect the repository before drafting or altering any HTTP endpoint contract:

1. **Locate Existing Specs & Tooling**: Check for `openapi.yaml`, `openapi.json`, `redocly.yaml`, `spectral.yaml`, `oasdiff` configs, or codegen scripts (`openapi-typescript`, `orval`, `oapi-codegen`) in manifests.
2. **Verify Existing URL & Media Conventions**: Audit live paths (`/v1/...`, plural nouns, `application/problem+json` support) and confirm whether consumers pin URI versions or `Accept` vendor headers.
3. **Inspect Pagination & Identifier Formats**: Confirm whether primary keys are UUIDv7, ULID, or monotonic 64-bit integers so cursor tokens encode a deterministic total order `(sort_key, tie_breaker_id)`.
4. **Baseline Compatibility Snapshot**: Identify the last released OpenAPI artifact (`git show origin/main:api/openapi.yaml` or registry tag) against which `oasdiff breaking` must run.

## Deterministic Execution Protocol

Follow this exact sequence (see [references/openapi-rfc9457-pagination-guide.md](references/openapi-rfc9457-pagination-guide.md) for status matrices and lint rules):

1. **Author OpenAPI 3.1 Spec First**:
   - Declare `openapi: 3.1.0`, JSON Schema Draft 2020-12 types (`type: ["string", "null"]` instead of legacy `nullable: true`), `additionalProperties: false` on request objects, and explicit `minLength`/`maxLength`/`minimum`/`maximum`/`maxItems` constraints on every input field.
   - Assign a unique lowerCamelCase `operationId` and explicit `tags` to every path operation.
2. **Standardize RFC 9457 Problem Details Error Envelopes**:
   - Define a reusable `#/components/schemas/ProblemDetails` served with `Content-Type: application/problem+json` containing `type` (URI reference), `title`, `status` (integer matching HTTP response code), `detail`, `instance`, and optional structured `errors[]` (`pointer`, `code`, `message`) for `400`/`422` field failures.
3. **Mandate Opaque Cursor Pagination for Collections**:
   - Replace `offset`/`page` on mutable collections with opaque base64url-encoded cursors (`cursor`, `limit` bounded `1..100`, default `25`) returning `{ data: [...], page: { nextCursor, prevCursor, hasMore, limit } }`.
   - HMAC-sign or strictly schema-validate decoded cursors; reject malformed tokens with `400` Problem Details (`invalid-cursor`).
4. **Lock HTTP Method, Status & Conditional Semantics**:
   - `POST` creation returns `201 Created` with `Location` header (or `202 Accepted` + status polling URI for async work); `DELETE` returns `204 No Content` with empty body; `PATCH` uses RFC 7396 Merge Patch (`application/merge-patch+json`) or RFC 6902 JSON Patch.
   - Expose weak/strong `ETag` on mutable representations and honor `If-Match` (`412 Precondition Failed` on stale updates) and `If-None-Match` (`304 Not Modified`).
5. **Enforce Versioning & Additive Evolution**:
   - Keep major versions coarse (`/v1/...`) and evolve non-breaking fields additively (new optional request fields, new response properties, new enum values documented as extensible).
   - Emit `Deprecation: true`, `Sunset: <HTTP-date>`, and `Link: <docs>; rel="sunset"` headers at least 90 days before removing deprecated operations.
6. **Gate Every Change with Lint + Breaking Diff**:
   - Run `redocly lint` / `spectral lint`, `oasdiff breaking base.yaml head.yaml --fail-on ERR`, and regenerate server/client schema types so handler signatures cannot drift from the spec.

## Quantitative & Structural Guardrails

- **100% Bounded Inputs**: Zero unbounded `string` or `array` properties in request bodies or query schemas; collection `limit` strictly clamped to `1 <= limit <= 100`.
- **Zero Legacy Error Shapes**: 100% of `4xx` and `5xx` responses declare `application/problem+json` referencing `ProblemDetails`; zero plain-text or ad-hoc `{ error: "msg" }` responses.
- **Zero Breaking Spec Regressions**: `oasdiff breaking` reports `0` `ERR`-level changes within an existing major version (`/v1`).
- **Deterministic Sort Tie-Breaker**: Every cursor-paginated query orders by `(primary_sort_col, unique_id)` and fetches `limit + 1` rows to compute `hasMore` without running `SELECT COUNT(*)`.
- **Strict Content Negotiation**: Endpoints reject unexpected `Content-Type` headers with `415 Unsupported Media Type` and unknown request body keys with `400` (`additionalProperties: false`).

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Returning HTTP `200 OK` with `{ "ok": false, "error": "..." }` instead of proper `4xx`/`5xx` status codes and `application/problem+json`.
- **Strictly Forbidden**: Exposing SQL `OFFSET` pagination on high-write feeds where concurrent inserts cause duplicate or skipped records and O(N) table scans.
- **Strictly Forbidden**: Mutating server state inside `GET`, `HEAD`, or `OPTIONS` handlers, or inventing RPC verbs in URLs like `POST /v1/deleteOrderById`.
- **Strictly Forbidden**: Changing a field's JSON type, narrowing a response enum, deleting a field, or marking an optional request parameter `required: true` without bumping the major API version.
- **Strictly Forbidden**: Leaking raw database exception strings, stack frames, or internal SQL column names inside Problem Details `detail` fields.

## Progressive References & Worked Example

- Status semantics, RFC 9457 catalog, cursor wire format & `oasdiff` CI rules: [references/openapi-rfc9457-pagination-guide.md](references/openapi-rfc9457-pagination-guide.md)
- Complete OpenAPI 3.1 + RFC 9457 + cursor pagination walkthrough: [examples/orders-openapi-contract-walkthrough.md](examples/orders-openapi-contract-walkthrough.md)

### Reference: be-rest-openapi-contracts/openapi-rfc9457-pagination-guide.md

# OpenAPI 3.1, RFC 9457 & Cursor Pagination Reference

## 1. OpenAPI 3.1 vs 3.0 Schema Syntax Delta

| Feature | OpenAPI 3.0 (Legacy) | OpenAPI 3.1 (Draft 2020-12 Required) |
| --- | --- | --- |
| Nullable field | `type: string` + `nullable: true` | `type: ["string", "null"]` |
| Constant discriminator | `enum: ["card"]` | `const: "card"` |
| Exclusive bounds | `minimum: 0`, `exclusiveMinimum: true` | `exclusiveMinimum: 0` |
| Binary payloads | `type: string`, `format: binary` | `contentMediaType: application/pdf` or `contentEncoding: base64` |
| Example values | `example: "usd"` (single) | `examples: ["usd", "eur"]` (array) |
| Webhook declarations | Unsupported natively | Top-level `webhooks:` map |

## 2. Canonical HTTP Status Code Decision Matrix

| Scenario | Exact Status | Required Headers / Body Semantics |
| --- | --- | --- |
| Resource created synchronously | `201 Created` | `Location: /v1/orders/{id}`, full created representation |
| Long-running mutation accepted | `202 Accepted` | `Location: /v1/operations/{opId}`, `Retry-After` hint |
| Successful delete / empty ack | `204 No Content` | Strictly zero response bytes; omit `Content-Type` |
| Conditional `GET` unchanged | `304 Not Modified` | Matching `ETag`, `Cache-Control`, empty body |
| Malformed JSON / bad cursor / unknown field | `400 Bad Request` | `application/problem+json`, `errors[]` JSON Pointers |
| Missing or invalid credentials | `401 Unauthorized` | `WWW-Authenticate: Bearer realm="api"` |
| Authenticated but forbidden | `403 Forbidden` | Generic `detail` preventing object-existence oracle leaks |
| Unknown resource or hidden tenant object | `404 Not Found` | `application/problem+json` |
| Duplicate unique key / state transition conflict | `409 Conflict` | `type: .../problems/state-conflict` |
| Optimistic lock `If-Match` mismatch | `412 Precondition Failed` | Include current `ETag` if authorized |
| Unsupported request `Content-Type` | `415 Unsupported Media Type` | List accepted media types in `detail` |
| Semantically invalid domain payload | `422 Unprocessable Content` | `errors[]` with RFC 6901 `pointer` (e.g., `/items/0/qty`) |
| Request exceeds rate/concurrency quota | `429 Too Many Requests` | `Retry-After` and `RateLimit` headers |
| Upstream timeout / transient outage | `503 Service Unavailable` | `Retry-After` (delta seconds), zero stack trace |

## 3. RFC 9457 Problem Details Canonical Schema

Every non-2xx JSON response MUST conform to `application/problem+json`:

- `type` (`uri`): Stable machine-readable URI identifying the error class (e.g., `https://api.example.com/problems/validation-failed`). Never use `about:blank` when custom extension fields like `errors` are attached.
- `title` (`string`): Short human-readable summary invariant across occurrences of the same `type`.
- `status` (`integer`): Exact HTTP status code (`400`–`599`), mirroring the transport status line.
- `detail` (`string`): Occurrence-specific explanation safe for end-user or developer logs (never SQL text or internal hostnames).
- `instance` (`uri-reference`): Request trace or occurrence URI (e.g., `/requests/req_01J9Z4K7V0X8B`).
- `errors` (`array`, extension): Optional list of `{ "pointer": "/shipping/postalCode", "code": "pattern_mismatch", "message": "Must match 5-digit ZIP." }`.

## 4. Opaque Keyset Cursor Wire Contract

Avoid leaking raw SQL column names or letting callers forge arbitrary `WHERE` clauses:

1. **Payload**: `{ "v": 1, "k": "2026-04-12T18:22:09.120Z", "id": "01962b4a-8d7c-7f10-8a11-4f0b7c2d9e10", "d": "next" }`
2. **Integrity**: Compute `sig = HMAC-SHA256(cursorSecret, canonicalJson).subarray(0, 16)` (128-bit truncated MAC) or verify strictly against typed schema + allowlisted sort order.
3. **Encoding**: `base64url(canonicalJson + "." + sig)` — opaque to clients; documented as `maxLength: 256`.
4. **Query Execution**:
   - Forward (`d: "next"`): `WHERE (created_at, id) < ($1, $2) ORDER BY created_at DESC, id DESC LIMIT $limit_plus_1`
   - Set `hasMore = rows.length > limit`, slice to `rows.slice(0, limit)`, and generate `nextCursor` from the last returned item only when `hasMore === true`.
   - Never execute `COUNT(*)` on large tables by default; if an approximate count is explicitly needed, make it opt-in behind a separate stats endpoint.

## 5. Breaking vs. Non-Breaking Evolution Matrix (`oasdiff`)

| Change Type | Classification | CI Policy |
| --- | --- | --- |
| Add optional query param or optional request body property | Additive (Safe) | PASS |
| Add new property to response object | Additive (Safe) | PASS |
| Add new HTTP status code or new endpoint path | Additive (Safe) | PASS |
| Add `required` request property without default | **Breaking** | FAIL (`oasdiff ERR`) |
| Remove response property or tighten `maxLength` on request | **Breaking** | FAIL (`oasdiff ERR`) |
| Change integer to string or rename path parameter | **Breaking** | FAIL (`oasdiff ERR`) |
| Remove value from request enum or add value to closed response enum | **Breaking** | FAIL (`oasdiff ERR`) |
| Mark operation `deprecated: true` + emit `Sunset` header | Deprecation | WARN (90-day clock) |

## 6. Mandatory CI Verification Commands

```bash
redocly lint api/openapi.yaml --extends=recommended
oasdiff breaking origin/main:api/openapi.yaml api/openapi.yaml --fail-on ERR --severity-levels-file .oasdiff-severity.yaml
npx openapi-typescript api/openapi.yaml -o src/generated/api-types.ts
git diff --exit-code src/generated/api-types.ts
```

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

## Skill: be-webhooks-idempotency (05-backend-apis)

# Inbound & Outbound Webhook Reliability Engineering

Guarantee cryptographic authenticity, exact-once business effect under duplicate deliveries, and zero SSRF exposure across untrusted customer callback endpoints.

## Pre-Flight Inspection Gate

Inspect the service before wiring inbound receivers or outbound dispatchers:

1. **Verify Raw Request Body Access**: Confirm the HTTP framework preserves the unparsed raw byte buffer (`req.rawBody` / `Buffer`) before JSON middleware deserializes and re-serializes whitespace or key ordering.
2. **Audit Event Persistence & Deduplication Tables**: Check whether an `inbound_webhook_events(provider, event_id)` unique table and an `outbound_webhook_outbox` table already exist inside the primary relational database.
3. **Check Egress Network Posture**: Determine whether outbound webhook dispatch runs through a dedicated egress proxy (Smokescreen/Envoy) or direct Node/Go HTTP clients requiring pinned-IP socket dialing.
4. **Locate Secret Rotation Strategy**: Verify how dual active signing secrets (`current`, `previous` with grace TTL) are stored in KMS or environment config so secret rotation never drops in-flight deliveries.

## Deterministic Execution Protocol

Execute these six engineering invariants (detailed CIDR deny lists, backoff schedules, and schema DDL live in [references/hmac-ssrf-outbox-replay-guide.md](references/hmac-ssrf-outbox-replay-guide.md)):

1. **Authenticate Inbound Webhooks on Raw Bytes**:
   - Compute `HMAC-SHA256(secret, "${timestamp}.${rawBodyBytes}")` across all active secret versions (supporting zero-downtime key rotation) and compare digests strictly with `crypto.timingSafeEqual` after verifying equal byte lengths.
   - Reject timestamps older than `300s` (5 minutes) or more than `60s` in the future with HTTP `401` to neutralize replay attacks.
2. **Acknowledge Fast & Deduplicate Atomically**:
   - Insert `(provider, event_id, received_at)` via `INSERT ... ON CONFLICT DO NOTHING` inside the receiver transaction; if conflict occurs (0 rows inserted), return `200 OK` immediately without re-executing side effects.
   - Offload heavy processing asynchronously and reply `200`/`202` within `< 2s` so upstream providers never trigger cascading retries.
3. **Write Outbound Events via Transactional Outbox**:
   - Commit domain state changes and the corresponding `webhook_outbox` row inside the **same ACID database transaction**; never emit outbound HTTP webhooks directly inside a request handler or after an uncommitted write.
4. **Eliminate SSRF & DNS-Rebinding on Outbound Callbacks**:
   - Require `https://` URLs with default port `443` (rejecting raw IP literals, credentials in URL, and redirects `redirect: 'manual'`).
   - Resolve DNS once via a custom `lookup`/dialer hook, reject every resolved IPv4/IPv6 address matching loopback, RFC 1918 private ranges, CGNAT (`100.64.0.0/10`), link-local/cloud metadata (`169.254.0.0/16`, `fe80::/10`), or IPv4-mapped IPv6 (`::ffff:127.0.0.1`), and connect directly to the validated socket IP with original SNI `Host`.
5. **Retry with Full Jitter & Circuit-Break Dead Endpoints**:
   - Retry only `408`, `429` (honoring `Retry-After` capped at `1h`), `5xx`, and network timeouts using exponential backoff with full jitter (`delay = random(0, min(cap, base * 2^attempt))`), capping total delivery attempts at `8` over ~`24h`.
   - Treat non-retryable `4xx` (`400`, `401`, `403`, `404`, `410`) as terminal failures; pause endpoint subscriptions automatically after `50` consecutive failures and alert the tenant.
6. **Provide Auditable Dead-Letter Replay**:
   - Persist every delivery attempt (HTTP status, latency ms, truncated 1 KiB response body, error code) and expose a scoped replay operation that re-signs payloads with fresh timestamps while preserving the original `Webhook-Id` for consumer deduplication.

## Quantitative & Structural Guardrails

- **Replay Window Ceiling**: Inbound timestamp tolerance strictly bounded to `<= 300s` past and `<= 60s` future clock skew.
- **Inbound Ack Latency**: Receiver HTTP endpoint completes signature check + dedup insert and returns `2xx` in `p99 <= 500ms` (hard ceiling `< 2s`).
- **Outbound Per-Attempt Timeout**: Strict `connectTimeout <= 3s`, total `requestTimeout <= 10s`, response body read capped at `4 KiB`, `maxRedirects = 0`.
- **Dual-Key Rotation Support**: Inbound verifiers and outbound signers support `>= 2` simultaneous active secrets (Standard Webhooks multi-signature header `v1,<sigA> v1,<sigB>`) during `>= 24h` rotation windows.
- **Zero Dual-Write Event Loss**: 100% of outbound domain events originate from the same DB transaction as the state mutation via an outbox table.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Comparing HMAC hex strings with `===` / `!=` (timing side-channel) or signing `JSON.stringify(req.body)` instead of raw HTTP request bytes.
- **Strictly Forbidden**: Validating a callback URL with `dns.lookup()` and then passing the hostname separately to `fetch()` (vulnerable to time-of-check/time-of-use DNS rebinding onto `169.254.169.254`).
- **Strictly Forbidden**: Following HTTP `301`/`302`/`307` redirects automatically on outbound webhook requests (lets attackers bounce requests into internal VPC services).
- **Strictly Forbidden**: Firing `await fetch(webhookUrl)` inline inside a checkout/mutation HTTP route without an outbox or durable retry mechanism.
- **Strictly Forbidden**: Retrying immediately in a tight loop without jitter, or generating a brand-new `Webhook-Id` on every retry attempt (breaks consumer idempotency).

## Progressive References & Worked Example

- Standard Webhooks headers, SSRF CIDR deny table, outbox DDL & jitter retry schedule: [references/hmac-ssrf-outbox-replay-guide.md](references/hmac-ssrf-outbox-replay-guide.md)
- Complete inbound HMAC verifier + pinned-IP SSRF-safe outbox dispatcher walkthrough: [examples/stripe-outbound-webhook-walkthrough.md](examples/stripe-outbound-webhook-walkthrough.md)

### Reference: be-webhooks-idempotency/hmac-ssrf-outbox-replay-guide.md

# Webhook Signatures, SSRF Guard & Transactional Outbox Reference

## 1. Standard Webhooks Wire Format & Signature Construction

Follow the Standard Webhooks convention for predictable interoperability and zero-downtime key rotation:

- Headers sent on every outbound delivery (including retries and replays):
  - `webhook-id`: Stable immutable event UUID (`msg_01J9Z8...`) — identical across every retry of the same event.
  - `webhook-timestamp`: Unix epoch seconds at dispatch time (refreshed on each retry/replay so replay windows stay valid).
  - `webhook-signature`: Space-delimited signatures across active secret versions: `v1,<base64_sig_curr> v1,<base64_sig_prev>`.
- Canonical Signed Input:
  ```text
  signed_payload = "${webhook-id}.${webhook-timestamp}.${raw_utf8_body}"
  signature_b64  = Base64(HMAC-SHA256(secret_bytes, signed_payload))
  ```
- Inbound Verification Steps:
  1. Parse `webhook-id`, integer `webhook-timestamp`, and split `webhook-signature` on spaces.
  2. Assert `Math.abs(nowEpochSec - ts) <= 300` (and optionally reject `ts > nowEpochSec + 60`).
  3. Compute expected `Buffer` digest for each active secret; verify at least one `v1,<b64>` entry matches via `crypto.timingSafeEqual(expectedBuf, providedBuf)`.

## 2. Mandatory SSRF & DNS-Rebinding IP Deny Ranges

Every resolved address (both A and AAAA records) MUST be checked before opening the TCP socket, and the exact checked IP MUST be passed to the socket connect call (`lookup` callback pinning):

| IP Family | Blocked CIDR | Risk Mitigated |
| --- | --- | --- |
| IPv4 | `0.0.0.0/8` | Current network / unspecified interface |
| IPv4 | `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16` | RFC 1918 internal VPC & Kubernetes pod CIDRs |
| IPv4 | `100.64.0.0/10` | Shared CGNAT / Tailscale / cloud mesh interfaces |
| IPv4 | `127.0.0.0/8` | Loopback local services |
| IPv4 | `169.254.0.0/16` | AWS/GCP/Azure IMDSv1/v2 instance metadata (`169.254.169.254`) |
| IPv4 | `192.0.0.0/24`, `198.18.0.0/15`, `224.0.0.0/4`, `240.0.0.0/4` | IETF protocol, benchmark, multicast, reserved |
| IPv6 | `::/128`, `::1/128` | Unspecified & IPv6 loopback |
| IPv6 | `fc00::/7` | Unique local addresses (ULA internal mesh) |
| IPv6 | `fe80::/10` | Link-local & IPv6 cloud metadata (`fd00:ec2::254`) |
| IPv6 | `::ffff:0:0/96` | IPv4-mapped IPv6 bypass (`::ffff:169.254.169.254`) — unwrap and apply IPv4 rules |

## 3. Transactional Outbox Schema (PostgreSQL)

```sql
CREATE TABLE webhook_endpoints (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL,
  target_url TEXT NOT NULL,
  signing_secret_enc BYTEA NOT NULL,
  prev_secret_enc BYTEA,
  consecutive_failures INT NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('active', 'paused_auto', 'disabled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE webhook_outbox (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL,
  endpoint_id UUID NOT NULL REFERENCES webhook_endpoints(id),
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'delivered', 'dead_letter')),
  attempt_count INT NOT NULL DEFAULT 0,
  next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  locked_until TIMESTAMPTZ,
  last_http_status INT,
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_webhook_outbox_due
  ON webhook_outbox (next_attempt_at, id)
  WHERE status = 'pending';
```

## 4. Retry Schedule (Exponential Backoff + Full Jitter)

Formula: `sleepSec = Math.floor(Math.random() * Math.min(21600, 15 * (2 ** attempt)))` (capped at `6h` per hop, `8` attempts max over ~24 hours):

| Attempt | Upper Window (`15 * 2^attempt`) | Classification |
| --- | --- | --- |
| 1 | Immediate (`0s`) | Initial transactional outbox flush |
| 2 | `0..30s` | Fast transient glitch recovery |
| 3 | `0..60s` | Rolling deploy restart absorption |
| 4 | `0..2m` | Short upstream saturation |
| 5 | `0..4m` | Regional hiccup |
| 6 | `0..30m` (or `2^attempt` scaled) | Extended outage window |
| 7 | `0..2h` | Multi-hour maintenance window |
| 8 | `0..6h` -> transition to `dead_letter` | Terminal DLQ + tenant alert |

## 5. HTTP Response Disposition Rules

- `200..299`: Mark `delivered`; reset `consecutive_failures = 0`.
- `300..399`: Do **not** follow redirect; record `redirect_disallowed` and mark retryable or misconfigured endpoint.
- `408`, `429`, `500..599`, DNS/TLS/socket timeout: Increment `attempt_count`, schedule jittered retry (honor `Retry-After` on `429`/`503` clamped to `<= 3600s`).
- `400`, `401`, `403`, `404`, `410`, `422`: Transition straight to `dead_letter` without burning retry budget; `410 Gone` immediately pauses the endpoint.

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

## Skill: db-orm-hygiene-n-plus-one (06-databases-storage)

# ORM Query Hygiene & N+1 Elimination

Keep ORM convenience from turning into silent database meltdowns by proving `O(1)` statement budgets with automated spies, separating multi-collection batched loads from Cartesian joins, pruning wide column fetches, and sizing pools for real concurrency.

## Pre-Flight Inspection Gate

Before modifying ORM models, repositories, or resolvers:

1. **Identify ORM Version, Driver & Pooler Topology**: Inspect `package.json`, `pyproject.toml`, `prisma/schema.prisma`, or `settings.py` for exact ORM major version (Prisma v5/v6, Drizzle, SQLAlchemy 2.0, TypeORM, Django ORM) and whether connections pass through PgBouncer (`transaction` vs `session` mode) or RDS Proxy.
2. **Audit Implicit Lazy-Loading Defaults**: Check SQLAlchemy `relationship(..., lazy=...)`, TypeORM `Promise<Entity[]>` relations, and Django foreign-key/reverse-relation accesses inside templates or serializers.
3. **Locate SQL Spy Hook**: Confirm the exact instrumentation mechanism (`prisma.$on('query')`, Drizzle custom logger, SQLAlchemy `event.listen(engine, "before_cursor_execute")`, Django `assertNumQueries`).
4. **Measure Row Width & Cardinality**: Identify tables carrying wide `TEXT`, `JSONB`, `BYTEA`, or `VECTOR` columns (> 4 KB avg) that must be omitted from list queries.

## Deterministic Execution Protocol

Follow this five-step discipline across every ORM data-access layer (consult [references/orm-query-budget-and-pool-guide.md](references/orm-query-budget-and-pool-guide.md)):

1. **Gate Collection Queries With Dual-Scale Query-Count Spies**:
   - Write an integration test executing the repository/endpoint against `N = 5` parent records and again against `N = 50` parent records.
   - Assert that total issued SQL statements remain **identical and `<= 3`** (or `<= 1 + M` where `M` is the fixed number of independent child collections) across both `N = 5` and `N = 50`.
2. **Choose Between Join-Eager and Batched `IN`/`ANY` Loading Deliberately**:
   - **Many-to-One / One-to-One**: Use SQL `JOIN` eager loading (`joinedload` in SQLAlchemy, `select_related` in Django, Prisma `relationLoadStrategy: 'join'`, Drizzle `leftJoin`) so parent and single child arrive in 1 round-trip.
   - **One-to-Many / Many-to-Many (especially 2+ sibling collections)**: Use batched `WHERE parent_id = ANY($1)` loading (`selectinload` in SQLAlchemy, `prefetch_related` in Django, Prisma default two-query `include`, Drizzle relational queries or manual `inArray`) to prevent `A × B` Cartesian row multiplication.
   - **GraphQL / Heterogeneous Trees**: Request-scoped `DataLoader` batching (`new DataLoader(...)` per HTTP request, never global singleton).
3. **Restrict Column Projections Explicitly (`select` / `only` / `load_only`)**:
   - Enumerate exact columns needed by the DTO on every list query, background worker scan, and existence check (`SELECT 1 ... LIMIT 1` instead of hydrating full entities).
   - Ban implicit full-row hydration on tables holding audit blobs, HTML bodies, embeddings, or encrypted payloads.
4. **Size Connection Pools & Pooler Flags Explicitly**:
   - Compute per-instance pool size from database capacity: `pool_size = floor((max_connections - admin_reserve) / max_app_replicas)`.
   - Set finite acquire timeout (`<= 5,000 ms`), idle eviction (`<= 60 s`), and `max_lifetime` (`<= 30 min`). When using PgBouncer in `transaction` mode, disable client-side prepared statement caching (`?pgbouncer=true` in Prisma, `prepare_threshold=None` / `statement_cache_size=0` in psycopg/asyncpg).
5. **Drop to Parameterized Raw SQL Escape Hatches When ORM Abstractions Leak**:
   - Replace ORM loops for bulk upserts (`INSERT ... SELECT * FROM UNNEST($1::uuid[], ...)`), top-K-per-group (`LATERAL JOIN`), recursive hierarchies (`WITH RECURSIVE`), and complex window analytics with typed parameterized raw SQL (`Prisma.sql`, Drizzle `sql`, SQLAlchemy `text().bindparams()`).
   - Enforce SQLAlchemy `lazy="raise"` globally on relationships so accidental lazy loads fail loudly in CI instead of issuing silent queries in production.

## Quantitative & Structural Guardrails

- **Invariant `O(1)` Query Ceiling**: List/collection endpoints execute `<= 3` SQL statements (or `1 + M` fixed child batches) invariant between `N = 5` and `N = 50` rows.
- **Zero Cartesian Join Blowups**: `0` queries joining two or more independent `1:N` child tables in a single SQL `SELECT`.
- **Narrow Payload Projection**: `100%` of list endpoints over tables with wide columns (`> 12` columns or `JSONB`/`TEXT`/`BYTEA` blobs) specify explicit `select` / `load_only` / `only` field lists.
- **Bounded Connection Budget**: `max_replicas * (pool_size + max_overflow) <= 0.80 * db_max_connections`; acquire timeout `<= 5,000 ms`; PgBouncer transaction poolers explicitly disable prepared statement caches.
- **100% Parameterized Raw Escape Hatches**: `0` calls to `$queryRawUnsafe`, string-concatenated `raw()`, or unescaped f-strings in ORM raw-SQL blocks.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Executing `await prisma.item.findMany(...)`, `session.get(...)`, or `obj.related_set.all()` inside a `for`/`map`/`Promise.all` loop over parent rows.
- **Strictly Forbidden**: Eager-joining multiple sibling `one-to-many` collections (`joinedload(Order.items), joinedload(Order.shipments)`) in a single query, causing quadratic network serialization and duplicate memory hydration.
- **Strictly Forbidden**: Using `findMany()` without `take`/`limit` or counting rows via `(await repo.findAll()).length` instead of database-side `COUNT(*)` or cursor pagination.
- **Strictly Forbidden**: Leaving default SQLAlchemy `lazy="select"` or Django implicit FK traversals active without CI query-count assertions (`assertNumQueries` / query spy).
- **Strictly Forbidden**: Sharing a single module-level `DataLoader` instance across HTTP requests, leaking cached tenant records between users and serving stale data indefinitely.

## Progressive References & Worked Example

- Cross-ORM loading strategy matrix, Cartesian math, pool sizing formulas & PgBouncer flags: [references/orm-query-budget-and-pool-guide.md](references/orm-query-budget-and-pool-guide.md)
- Complete worked example (Prisma + SQLAlchemy 2.0 N+1 remediation with dual-scale query-count spy tests): [examples/prisma-sqlalchemy-n-plus-one-remediation.md](examples/prisma-sqlalchemy-n-plus-one-remediation.md)

### Reference: db-orm-hygiene-n-plus-one/orm-query-budget-and-pool-guide.md

# ORM Query Budget, Loading Strategy & Connection Pool Reference

Cross-framework reference for eliminating N+1 queries, avoiding Cartesian join blowups, projecting narrow column sets, configuring connection pools behind PgBouncer, and deploying parameterized raw SQL escape hatches.

## 1. Cross-ORM Eager Loading & Spy Matrix

| ORM / Framework | Default N+1 Trap | Many-to-One (1 SQL `JOIN`) | One-to-Many (Batched `IN`/`ANY`) | Narrow Column Projection | Automated Query-Count Spy |
| --- | --- | --- | --- | --- | --- |
| **Prisma v5/v6** | Looping `findUnique` / `findMany` per parent | `include` + `relationLoadStrategy: 'join'` | Default `include: { items: true }` (batches `WHERE id IN (...)`) | `select: { id: true, totalCents: true }` | `prisma.$on('query', fn)` with `log: [{ emit: 'event', level: 'query' }]` |
| **Drizzle ORM** | `Promise.all(rows.map(r => db.select()...))` | `db.select({ ... }).from(a).innerJoin(b, ...)` | `db.query.orders.findMany({ with: { items: true } })` or `inArray(col, ids)` | Explicit column map in `db.select({ id: orders.id })` | Custom `logger: { logQuery(q) { counter++; } }` |
| **SQLAlchemy 2.0** | `relationship(lazy="select")` (default!) | `options(joinedload(Order.customer))` | `options(selectinload(Order.items))` + model default `lazy="raise"` | `options(load_only(Order.id, Order.status))` or `select(Order.id, ...)` | `event.listen(engine, "before_cursor_execute", counter)` |
| **Django ORM** | Accessing `order.customer` or `order.items.all()` in serializer | `select_related("customer")` | `prefetch_related(Prefetch("items", queryset=...))` | `.only("id", "status")` or `.values("id", "status")` | `self.assertNumQueries(2)` or `CaptureQueriesContext(connection)` |
| **TypeORM** | `relations` omitted + `Promise<T>` lazy properties | `leftJoinAndSelect` for single `ManyToOne` | Separate `In(parentIds)` batch query or `relationLoadStrategy: 'query'` | `.select(["o.id", "o.status"])` | Custom `Logger.logQuery` spy attached to `DataSource` |

## 2. Cartesian Explosion Math: Why Multiple `LEFT JOIN`s Fail

Consider fetching `50` orders, each with `20` line items and `15` shipment events:

| Strategy | SQL Statements | Rows Returned Over Wire | Memory / Deserialization Cost |
| --- | --- | --- | --- |
| Naive N+1 loop | `1 + 50 + 50 = 101` | `50 + 1,000 + 750 = 1,800` | `101` network RTTs (`> 100 ms` latency even at `1 ms` RTT) |
| Dual `LEFT JOIN` eager load | `1` | `50 × 20 × 15 = 15,000` | `8.3x` wire amplification; ORM deduplicates `15,000` tuples in CPU/RAM |
| Batched `IN` / `selectinload` | `3` (`orders`, `items`, `events`) | `50 + 1,000 + 750 = 1,800` | `3` RTTs, zero duplicate parent rows, linear `O(P + C1 + C2)` |

**Rule of thumb**: Use `JOIN` for `N:1` and `1:1` relations; use batched `IN` / `ANY` (`selectinload`, `prefetch_related`, manual `inArray`) for every `1:N` or `M:N` relation when `>= 2` sibling collections or `LIMIT`/`OFFSET` pagination on the parent table are involved.

## 3. Connection Pool Sizing & PgBouncer Compatibility

### Direct Connection Formula (No External Pooler)

```text
app_pool_max = floor((db_max_connections - reserved_super_and_repl) / max_autoscale_replicas)
```

- Example: `db_max_connections = 200`, `reserved = 20` (migrations, metrics, superuser), `max_autoscale_replicas = 15` -> `app_pool_max <= 12` per replica (`pool_size = 8`, `max_overflow = 4`).
- Never leave SQLAlchemy defaults (`pool_size=5, max_overflow=10` = `15` conns) or Prisma defaults (`num_cpus * 2 + 1`) unverified across `30` Kubernetes pods (`30 × 15 = 450` -> `FATAL: sorry, too many clients already`).

### PgBouncer Transaction-Mode Checklist

| Driver / ORM | Required Setting for PgBouncer `pool_mode = transaction` | Symptom If Missing |
| --- | --- | --- |
| **Prisma** | Append `?pgbouncer=true&connection_limit=10` to `DATABASE_URL`; keep separate `DIRECT_URL` for migrations | `ERROR: prepared statement "s0" already exists` |
| **SQLAlchemy + `psycopg` (v3)** | `connect_args={"prepare_threshold": None}` | Intermittent `DuplicatePreparedStatement` under load |
| **SQLAlchemy + `asyncpg`** | `connect_args={"statement_cache_size": 0, "prepared_statement_cache_size": 0}` | `InvalidSQLStatementNameError` on connection reuse |
| **Django** | `CONN_MAX_AGE = 0` or `DISABLE_SERVER_SIDE_CURSORS = True` | `cursor "_django_curs_..." does not exist` |
| **node-postgres (`pg`)** | Avoid named prepared statements (`query({ name: ... })`) on pooled connections | Prepared statement collision across tenants |

## 4. Parameterized Raw SQL Escape Hatch Criteria

Drop cleanly from ORM query builders to typed parameterized SQL whenever the workload matches any of these profiles:

1. **Bulk Upserts (`> 100` rows)**: Use `INSERT INTO table (col1, col2) SELECT * FROM UNNEST($1::uuid[], $2::int[]) ON CONFLICT (col1) DO UPDATE ...` (1 round-trip, constant plan cache entry regardless of batch size).
2. **Top-K Per Group**: Use `CROSS JOIN LATERAL (SELECT ... WHERE child.parent_id = parent.id ORDER BY created_at DESC LIMIT 3)` instead of loading all child rows and slicing in JS/Python.
3. **Recursive Trees / Bill of Materials**: Use `WITH RECURSIVE` with depth cap (`WHERE depth < 20`) instead of `D` sequential ORM round-trips.
4. **Existence & Count Probes**: Use `SELECT EXISTS(SELECT 1 FROM ... WHERE ...)` rather than `findFirst()` fetching 25 columns just to coerce to boolean.

