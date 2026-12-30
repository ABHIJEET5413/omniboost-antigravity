# OmniBoost v2.0.0 — Knowledge Pack (devops)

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

## Skill: ops-kubernetes-probes-manifests (10-devops-cloud)

# Kubernetes Workload Manifests & Pod Hardening

Engineer Kubernetes Deployments, StatefulSets, and scheduling guardrails so pods survive node drains, cold starts, traffic bursts, and container breakout attempts without cascading restarts or silent evictions.

## Pre-Flight Inspection Gate

Inspect the cluster and workload profile before writing or modifying YAML:

1. **Cluster Version & Admission Policy**: Confirm target Kubernetes minor version (`kubectl version`), Pod Security Admission namespace labels (`restricted` vs `baseline`), and installed CRDs (`autoscaling/v2`, `policy/v1`, Gateway/Ingress controller).
2. **Workload Boot & Drain Profile**: Measure cold-start P99 duration, in-flight request drain duration, temporary scratch paths required under a read-only root filesystem, and whether the service is CPU-bound, memory-bound, or I/O-bound.
3. **Topology & Failure Domains**: Verify node pool zones (`topology.kubernetes.io/zone`), available allocatable CPU/RAM per node, and minimum replica count required to tolerate voluntary evictions (cluster upgrades, spot preemptions).

## Deterministic Execution Protocol

Follow this sequence and consult [references/kubernetes-workload-hardening-guide.md](references/kubernetes-workload-hardening-guide.md) for exact probe timing formulas and PSS matrices:

1. **Split Probe Semantics Across Three Lifecycles**:
   - Configure `startupProbe` for slow-booting workloads (JVM, ML model warm-up, migration check) with `failureThreshold * periodSeconds >= 2 * P99_cold_start` so `livenessProbe` never kills initializing pods.
   - Bind `livenessProbe` strictly to an in-process deadlock check (`/healthz`) that never queries databases, caches, or upstream HTTP services.
   - Bind `readinessProbe` to `/readyz` so traffic routes only when connection pools are warm and the pod has not entered drain mode.
2. **Lock Down Pod & Container `securityContext`**:
   - Set pod-level `runAsNonRoot: true`, `runAsUser` (`>= 10000`), `runAsGroup`, `fsGroup`, and `seccompProfile.type: RuntimeDefault`.
   - Set container-level `allowPrivilegeEscalation: false`, `readOnlyRootFilesystem: true`, and `capabilities.drop: ["ALL"]`; mount bounded `emptyDir` (`sizeLimit`) volumes for `/tmp` or cache paths.
   - Set `automountServiceAccountToken: false` unless the workload explicitly calls the Kubernetes API with a dedicated least-privilege `ServiceAccount`.
3. **Size Compute Budgets & Scheduling Resilience**:
   - Define `resources.requests` (CPU + memory) for deterministic scheduling and `resources.limits.memory` equal to `requests.memory` (`Guaranteed` memory class) to avoid OOM-killer surprises during node contention; omit or generously size CPU limits on latency-sensitive services only after profiling CFS throttling.
   - Pair every multi-replica workload (`replicas >= 2`) with a `PodDisruptionBudget` (`minAvailable` or `maxUnavailable: 1`, never blocking drains on `replicas: 1`) and `topologySpreadConstraints` across `topology.kubernetes.io/zone` and `kubernetes.io/hostname`.
4. **Configure Bounded Autoscaling & Clean Pod Termination**:
   - Use `autoscaling/v2` `HorizontalPodAutoscaler` with explicit `minReplicas >= 2`, `maxReplicas`, and `behavior.scaleDown.stabilizationWindowSeconds >= 300` to prevent replica thrashing.
   - Attach a `lifecycle.preStop` delay (`sleep 5` to `10` seconds) before `SIGTERM` reaches the process so kube-proxy/EndpointSlice propagation finishes removing the pod IP from load balancers; size `terminationGracePeriodSeconds` to `preStop_delay + max_inflight_drain + 10s`.
5. **Validate Manifests Mechanically Before Merge**:
   - Pin container images by immutable SHA-256 digest (`image@sha256:...`), validate schema with `kubeconform -strict`, and run dry-run admission checks (`kubectl apply --dry-run=server`).

## Quantitative & Structural Guardrails

- **Immutable Image Digests**: 100% of pod templates pin explicit version tags plus `@sha256:` digests and set `imagePullPolicy: IfNotPresent` (never `:latest`).
- **Probe Separation Budget**: `livenessProbe.timeoutSeconds <= 3`, `failureThreshold >= 3`, and zero external network calls inside the liveness handler.
- **Drain Timing Invariant**: `terminationGracePeriodSeconds >= preStopSeconds + appDrainTimeoutSeconds + 10` (minimum `45s` for standard HTTP APIs).
- **Restricted PSS Compliance**: Zero privileged containers, zero `hostNetwork`/`hostPID`/`hostIPC`, zero writable root filesystems, and `capabilities.drop: ["ALL"]` on every container including `initContainers`.
- **Resilience Floor**: Production stateless services run `replicas >= 2`, `PodDisruptionBudget` allowing `>= 1` voluntary disruption, and `topologySpreadConstraints` with `maxSkew: 1`.
- **Ephemeral Storage Cap**: Every `emptyDir` volume specifies `sizeLimit` (e.g., `64Mi`) and containers declare `ephemeral-storage` requests/limits to prevent node disk pressure evictions.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Pointing `livenessProbe` at `/readyz` or checking PostgreSQL/Redis connectivity inside `livenessProbe` (turns transient DB hiccups into cluster-wide `CrashLoopBackOff` storms).
- **Strictly Forbidden**: Setting `PodDisruptionBudget` with `minAvailable: 100%` or `maxUnavailable: 0` (permanently deadlocks node drains and cluster autoscaler upgrades).
- **Strictly Forbidden**: Deploying pods without `resources.requests` and `resources.limits.memory` (places pods in `BestEffort` QoS class, first evicted under node pressure).
- **Strictly Forbidden**: Leaving `automountServiceAccountToken` enabled with the `default` ServiceAccount or omitting `readOnlyRootFilesystem: true` and `capabilities.drop: ["ALL"]`.
- **Strictly Forbidden**: Omitting `lifecycle.preStop` while terminating immediately on `SIGTERM` (causes HTTP `502`/`503` spikes during kube-proxy/IPVS endpoint removal race windows).

## Progressive References & Worked Example

- Probe timing math, Pod Security Standards matrix, QoS tiers & HPA stabilization reference: [references/kubernetes-workload-hardening-guide.md](references/kubernetes-workload-hardening-guide.md)
- Complete hardened Deployment, Service, HPA, PDB & verification walkthrough: [examples/hardened-checkout-api-manifests.md](examples/hardened-checkout-api-manifests.md)

### Reference: ops-kubernetes-probes-manifests/kubernetes-workload-hardening-guide.md

# Kubernetes Workload Hardening & Probe Engineering Guide

## 1. Probe Lifecycle Matrix & Sizing Formulas

| Probe | Purpose | Allowed Checks | Recommended Starting Formula | Failure Action |
| --- | --- | --- | --- | --- |
| `startupProbe` | Protects slow initialization from premature liveness kills | Local listener bound, config parsed, warm cache ready | `periodSeconds: 5`, `timeoutSeconds: 2`, `failureThreshold: ceil((2 * P99_boot_s) / 5)` | Kubelet restarts container |
| `livenessProbe` | Detects wedged event loops, deadlocked thread pools, corrupted heap | Local `/healthz` returning `200` within `< 100 ms`; **zero** DB/RPC calls | `periodSeconds: 10`, `timeoutSeconds: 2`, `failureThreshold: 3` (30 s failure budget) | Kubelet kills & restarts container |
| `readinessProbe` | Controls EndpointSlice membership for Service/Ingress traffic | Local `/readyz`: pool healthy, warm-up done, `isDraining == false` | `periodSeconds: 5`, `timeoutSeconds: 2`, `failureThreshold: 2`, `successThreshold: 1` | Pod IP removed from Endpoints (no restart) |

### Graceful Termination Timing Equation

Because kubelet sends `SIGTERM` concurrently with the control plane removing the Pod IP from `EndpointSlice` objects and kube-proxy/Cilium/ALB updating iptables/eBPF/target groups, a race condition of 2–8 seconds exists where live traffic still arrives at a terminating pod.

```text
terminationGracePeriodSeconds >= preStopSleepSeconds + inFlightDrainSeconds + safetyMarginSeconds
Example: 60s >= 10s (EndpointSlice propagation) + 35s (HTTP/gRPC drain + pool close) + 15s buffer
```

During `preStopSleepSeconds`:
1. App keeps serving existing connections and any stray packets still routed by stale load balancers.
2. App switches `/readyz` to `503` (or kubelet already marked pod NotReady on deletion timestamp).
3. After `preStop` exits, kubelet delivers `SIGTERM`; app stops accepting new sockets, finishes in-flight requests, closes DB/queue clients, and exits with code `0`.

## 2. Pod Security Standards (`restricted` Profile Checklist)

| Control Field | Scope | Required `restricted` Value | Threat Mitigated |
| --- | --- | --- | --- |
| `runAsNonRoot` | Pod / Container | `true` | Blocks UID 0 container breakout |
| `runAsUser` / `runAsGroup` | Pod / Container | Non-zero explicit ID (e.g., `10001`) | Deterministic non-root file ownership |
| `seccompProfile.type` | Pod / Container | `RuntimeDefault` (or `Localhost`) | Cuts ~40+ risky Linux syscalls |
| `allowPrivilegeEscalation` | Container | `false` | Sets `no_new_privs` bit (blocks setuid binaries) |
| `readOnlyRootFilesystem` | Container | `true` | Stops runtime binary tampering & dropper writes |
| `capabilities.drop` | Container | `["ALL"]` | Strips `NET_RAW`, `CHOWN`, `SETUID`, etc. |
| `automountServiceAccountToken` | Pod | `false` (unless K8s API access required) | Eliminates stolen JWT token abuse on RCE |
| `hostNetwork` / `hostPID` / `hostIPC` | Pod | `false` (omitted) | Isolates host namespaces & node metadata |

## 3. QoS Classes, CFS Throttling & Resource Sizing

| QoS Class | Specification Rule | OOM Eviction Priority | Recommended Workload Fit |
| --- | --- | --- | --- |
| `Guaranteed` | `requests.cpu == limits.cpu` AND `requests.memory == limits.memory` on every container | Lowest eviction risk | Stateful databases, payment ledgers, latency-critical APIs |
| `Burstable` (Memory-Pinned) | `requests.memory == limits.memory`, `requests.cpu` set, `limits.cpu` unset or `>= 2x–4x` request | Medium (safe from memory overcommit) | Burst-heavy HTTP services avoiding Linux CFS 100ms quota throttling |
| `BestEffort` | No requests or limits set | First evicted under node pressure | **Banned in production namespaces** |

### Memory Limit Rule of Thumb
- Measure P99 working set (`container_memory_working_set_bytes`) under peak load test, add 25–35% headroom for GC spikes, and set `requests.memory == limits.memory`.
- For JVM/Go/Node.js runtimes, pass explicit runtime memory caps (`-XX:MaxRAMPercentage=75.0`, `GOMEMLIMIT`, `--max-old-space-size`) set to 75–80% of `limits.memory` so runtime GC triggers before the kernel OOM-killer (`Exit Code 137`).

## 4. HPA v2 & PDB Production Parameters

- **HPA `behavior` Guardrails**:
  - `scaleUp.stabilizationWindowSeconds: 0` to `30`, `policies` capping sudden spikes (e.g., `100%` or `+4 Pods` per `60s`) so traffic surges scale promptly without starving cluster autoscaler.
  - `scaleDown.stabilizationWindowSeconds: 300`, `policies` capped at `10%` or `1 Pod` per `60s` to prevent oscillation when burst traffic ebbs.
  - Set `averageUtilization: 65`–`70` on CPU (or custom RPS/queue-depth metrics) so headroom exists while new pods pull images and pass `startupProbe`.
- **PDB Safety Formula**:
  - When `replicas == 2`, set `minAvailable: 1` (or `maxUnavailable: 1`).
  - When `replicas >= 4`, set `maxUnavailable: 25%` (or `minAvailable: 75%`).
  - Never create a PDB for `replicas: 1` unless `maxUnavailable: 1`, otherwise cluster upgrades stall indefinitely.

## 5. Static & Server-Side Verification Toolchain

```bash
# 1. Strict OpenAPI schema validation against target Kubernetes version
kubeconform -strict -kubernetes-version 1.30.0 -summary deploy/k8s/

# 2. Pod Security & securityContext policy audit
trivy config --severity HIGH,CRITICAL --exit-code 1 deploy/k8s/

# 3. Server-side admission & Pod Security Admission dry-run
kubectl apply --dry-run=server -f deploy/k8s/
```

---

## Skill: ops-terraform-opentofu-iac (10-devops-cloud)

# Safe Terraform & OpenTofu Infrastructure-as-Code

Deliver reproducible, auditable cloud infrastructure where concurrent runs cannot corrupt state, provider upgrades cannot silently mutate resources, and production blast radii stay cleanly segmented.

## Pre-Flight Inspection Gate

Audit repository state and backend topology prior to modifying HCL:

1. **Inventory State Topology & Lock Mechanism**: Inspect `backend` blocks (`s3` with native `use_lockfile = true` / DynamoDB, `gcs`, `azurerm`), KMS encryption keys, bucket versioning, and whether prod/staging/shared networking live in isolated state files.
2. **Audit Constraints & Lockfile Integrity**: Verify `required_version`, `required_providers`, `.terraform.lock.hcl` presence in Git, and every `module` source pin (immutable Git commit SHA or exact registry version).
3. **Inspect Lifecycle & Stateful Resources**: Identify databases, KMS keys, S3 buckets, and VPCs requiring `prevent_destroy = true`, `create_before_destroy = true`, or explicit `moved`/`import` blocks before refactoring resource addresses.

## Deterministic Execution Protocol

Execute changes through this locked pipeline (reference [references/terraform-state-locking-drift-playbook.md](references/terraform-state-locking-drift-playbook.md)):

1. **Isolate Blast Radius by Directory & State File**:
   - Separate environments (`dev`, `staging`, `prod`) and change frequencies (`00-bootstrap`, `10-network`, `20-data`, `30-compute`) into distinct root directories with independent remote state keys—avoid overloading mutable CLI workspaces (`terraform workspace`) as the sole boundary between dev and prod.
   - Exchange cross-stack values via `terraform_remote_state` (read-only IAM role) or SSM/Secret/Data lookups rather than merging unrelated tiers into a monolithic state.
2. **Harden Remote State & Provider Pinning**:
   - Enforce server-side encryption (`encrypt = true` + KMS CMK), bucket versioning, public-access block, and active state locking (`use_lockfile = true` on Terraform >= 1.10 / OpenTofu >= 1.10 or DynamoDB lock table on earlier engines).
   - Pin `required_version` and every provider using pessimistic minor constraints (`~> 5.82.0`) and commit `.terraform.lock.hcl` with multi-platform hashes (`providers lock -platform=linux_amd64 -platform=darwin_arm64`).
   - Pin remote modules to exact versions (`version = "5.16.0"`) or full 40-character Git commit SHAs—never `?ref=main` or open `>=` ranges.
3. **Enforce Two-Stage Saved Plan (`plan -out`) Gates**:
   - Format, validate, and lint locally/CI (`fmt -check -recursive`, `validate`, `tflint`, `checkov`/`trivy config`).
   - Generate an immutable binary plan artifact: `tofu plan -input=false -lock-timeout=5m -out=tfplan.bin`.
   - Inspect summary counts (`to add`, `to change`, `to destroy`) and JSON diff (`tofu show -json tfplan.bin`); fail CI automatically if unexpected `delete` or `replace` actions hit stateful resources.
   - Apply **only** the reviewed plan artifact: `tofu apply -input=false -lock-timeout=5m tfplan.bin`—never run blind `apply -auto-approve` against an unreviewed working tree.
4. **Refactor Safely & Detect Out-of-Band Drift**:
   - Use declarative `moved {}`, `import {}`, and `removed {}` blocks instead of manual `state mv`/`state rm` CLI mutations so refactors are code-reviewed and repeatable across environments.
   - Run scheduled read-only drift checks (`tofu plan -detailed-exitcode -refresh-only`) on a cron schedule; exit code `2` pages/opens a drift ticket before the next deployment compounds manual console edits.

## Quantitative & Structural Guardrails

- **Zero Local State**: 0 `.tfstate` or `.tfstate.backup` files committed to Git; `.gitignore` blocks `*.tfstate*` and `*.tfvars` holding sensitive inputs.
- **100% Pinned Versions**: Every root stack pins engine `required_version`, every provider uses `~> X.Y` (with `.terraform.lock.hcl` tracked), and every module pins an exact version or 40-char commit SHA.
- **Mandatory Lock & Encryption**: Remote backend enforces TLS + at-rest KMS encryption, object versioning (`>= 30` day retention), and lock timeout `>= 3m`.
- **Stateful Deletion Shield**: 100% of RDS/CloudSQL instances, KMS keys, and durable object buckets declare `lifecycle { prevent_destroy = true }`.
- **Saved Plan Fidelity**: 100% of CI/CD production applies consume a signed/artifacted `plan -out` file generated from the exact approved commit SHA.
- **Bounded Stack Size**: Keep single state files under `<= 250` managed resources so `plan` refreshes finish in `< 90s` and failure blast radius remains narrow.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Running `terraform apply -auto-approve` in production without an inspected `plan -out` file from the same commit.
- **Strictly Forbidden**: Referencing mutable Git branches (`?ref=main` or `?ref=master`) in `module.source` or leaving provider versions unconstrained.
- **Strictly Forbidden**: Storing secrets, DB passwords, or TLS private keys in plaintext `.tfvars` files or unmasked `output` blocks (omit `sensitive = true` or better: generate/fetch via cloud secret manager ephemeral/data references).
- **Strictly Forbidden**: Sharing one remote state file across `prod` and `staging` or bypassing state locks with `-lock=false` during concurrent incidents.
- **Strictly Forbidden**: Editing state JSON by hand or running destructive `terraform destroy` against shared network/data roots without a documented state backup snapshot.

## Progressive References & Worked Example

- State backend security matrix, lockfile mechanics, `moved`/`import` blocks & drift exit codes: [references/terraform-state-locking-drift-playbook.md](references/terraform-state-locking-drift-playbook.md)
- Complete blast-radius-isolated OpenTofu RDS/VPC root stack, CI plan-out workflow & drift check: [examples/isolated-vpc-rds-opentofu-stack.md](examples/isolated-vpc-rds-opentofu-stack.md)

### Reference: ops-terraform-opentofu-iac/terraform-state-locking-drift-playbook.md

# Terraform & OpenTofu State, Locking, Pinning & Drift Playbook

## 1. Remote Backend Security & Locking Matrix

| Cloud Backend | Encryption at Rest | Locking Mechanism | Versioning / Recovery | Minimum Hardening Flags |
| --- | --- | --- | --- | --- |
| AWS S3 (`s3`) | SSE-KMS CMK (`kms_key_id`, `encrypt = true`) | S3 native `use_lockfile = true` (TF/Tofu >= 1.10) or `dynamodb_table` (`LockID` S) | S3 bucket versioning + 90d noncurrent expiration | `block_public_acls = true`, TLS-only bucket policy (`aws:SecureTransport`) |
| GCP GCS (`gcs`) | CMEK (`encryption_key` / bucket KMS) | Built-in GCS object generation precondition locks | Object versioning + soft delete (`>= 14d`) | Uniform bucket-level access, PAP enforced |
| Azure Storage (`azurerm`) | CMK via Key Vault + HTTPS only | Built-in Azure Blob Lease locking | Blob soft delete + container versioning | `use_oidc = true`, `min_tls_version = "TLS1_2"` |
| OpenTofu State Encryption | Client-side AES-GCM via AWS KMS / GCP KMS / OpenBao `encryption {}` block | Combined with backend lock | Encrypted prior to backend upload | Protects sensitive attributes even from bucket read-only admins |

## 2. Blast-Radius Directory Layout (Preferred Over CLI Workspaces)

```text
infra/
├── modules/                        # Pure reusable modules (zero backend blocks)
│   ├── vpc-baseline/
│   └── postgres-cluster/
└── envs/
    ├── staging/
    │   ├── 10-network/             # state key: staging/10-network/terraform.tfstate
    │   └── 20-data/                # state key: staging/20-data/terraform.tfstate
    └── prod/
        ├── 10-network/             # state key: prod/10-network/terraform.tfstate
        ├── 20-data/                # state key: prod/20-data/terraform.tfstate
        └── 30-eks-workloads/       # state key: prod/30-eks-workloads/terraform.tfstate
```

### Why Separate Directories Beat Shared Workspaces for Prod/Dev
1. **IAM Isolation**: Production CI role grants `s3:GetObject`/`PutObject` strictly on prefix `prod/*`; staging role cannot read or lock prod state.
2. **Version Promotion**: Staging upgrades provider or module versions first; prod upgrades only after staging passes soak testing.
3. **Failure Containment**: A bad change in `30-eks-workloads` cannot accidentally plan destructive diffs on `20-data` RDS clusters.

## 3. Declarative State Refactoring Blocks (TF >= 1.5 / OpenTofu >= 1.6)

| Operation | Legacy Imperative CLI (Fragile) | Declarative HCL Block (Code-Reviewed & Repeatable) |
| --- | --- | --- |
| Rename resource/module | `terraform state mv a b` | `moved { from = aws_s3_bucket.logs  to = module.audit.aws_s3_bucket.logs }` |
| Adopt existing cloud object | `terraform import aws_kms_key.k id` | `import { to = aws_kms_key.state  id = "arn:aws:kms:us-east-1:123456789012:key/..." }` |
| Detach without deleting cloud object | `terraform state rm aws_iam_role.legacy` | `removed { from = aws_iam_role.legacy  lifecycle { destroy = false } }` |
| Validate preconditions pre-apply | Manual review | `lifecycle { precondition { condition = var.backup_retention_days >= 14  error_message = "..." } }` |

## 4. Plan-Out Inspection & Automated Policy Gate

| Command / Check | Purpose | Pass Condition |
| --- | --- | --- |
| `tofu fmt -check -recursive -diff` | Canonical formatting | Exit `0` |
| `tofu init -backend=false && tofu validate` | Syntax & type checking without credentials | Exit `0` |
| `tflint --recursive` | Provider-aware lint (invalid instance types, missing pins) | Exit `0` |
| `trivy config --severity HIGH,CRITICAL --exit-code 1 .` | IaC misconfiguration scan (public S3, unencrypted EBS/RDS) | Exit `0` |
| `tofu plan -input=false -lock-timeout=5m -out=tfplan.bin` | Freeze exact diff against locked remote state | Exit `0` |
| `tofu show -json tfplan.bin \| jq '[.resource_changes[] \| select(.change.actions \| index("delete")) \| .address]'` | Enumerate every destructive replacement/deletion before human approval | `[]` or explicitly approved ticket |

## 5. Drift Detection Exit-Code Semantics

Run `tofu plan -refresh-only -detailed-exitcode -input=false -lock-timeout=3m`:
- **Exit `0`**: Real cloud configuration matches state cleanly; no drift.
- **Exit `1`**: Execution error (auth expiry, lock timeout, provider API error) — alert platform engineering.
- **Exit `2`**: Out-of-band drift detected — serialize JSON diff, open high-priority drift issue, and reconcile via PR (either codify the emergency console fix in HCL or re-apply desired HCL state). Never silently overwrite undocumented console fixes without confirming incident context.

---

## Skill: ops-cloud-iam-least-privilege (10-devops-cloud)

# Cloud IAM & RBAC Least-Privilege Engineering

Eliminate over-privileged identities, static cloud keys, and privilege-escalation paths across AWS IAM, GCP IAM, and Azure RBAC by binding every principal to exact actions, explicit resource identifiers, short-lived OIDC federation, and hard permission boundaries.

## Pre-Flight Inspection Gate

Audit identity topology and caller intent before drafting any policy document:

1. **Map Principal & Execution Context**: Identify who assumes the identity (CI pipeline, Kubernetes pod via IRSA/WIF, serverless function, human break-glass admin), target account/project/subscription IDs, and required session TTL (`<= 1h` for CI/workloads).
2. **Inventory Exact API Operations**: Collect the minimal API call list from CloudTrail, GCP Audit Logs, Azure Activity Logs, or SDK source calls—split read-only (`Get*`, `List*`) from mutating (`Put*`, `Create*`, `Delete*`) statements.
3. **Inspect Guardrail Hierarchy**: Verify active AWS Organizations SCPs, IAM Permission Boundaries, GCP Organization Policies, or Azure Management Group Deny Assignments that intersect with effective permissions.

## Deterministic Execution Protocol

Execute this 5-step policy workflow (consult [references/multicloud-iam-federation-matrix.md](references/multicloud-iam-federation-matrix.md) for cross-cloud OIDC claims and escalation traps):

1. **Replace Long-Lived Keys with OIDC Federated Workload Identity**:
   - Configure short-lived token exchange: AWS IAM OIDC Provider (`sts:AssumeRoleWithWebIdentity` / EKS Pod Identity), GCP Workload Identity Federation (WIF), or Azure Managed Identity / Federated Credentials.
   - Lock trust-policy conditions tightly: enforce exact `sub` claim matching (`repo:org/repo:environment:prod`, exact Kubernetes `namespace:serviceaccount`) and `aud` match—never wildcard `repo:org/*` for production roles.
2. **Scope Every Statement to Exact Actions & Resource Identifiers**:
   - Enumerate concrete actions (`s3:GetObject`, `s3:PutObject`, `kms:Decrypt`) and exact resource ARNs/URIs (`arn:aws:s3:::acme-artifacts-prod/releases/*`), avoiding `Action: "*"` and `Resource: "*"` except for cloud actions that physically do not support resource-level permissions (document each exception inline).
   - Separate bucket-level ARNs (`arn:aws:s3:::bucket`) from object-level ARNs (`arn:aws:s3:::bucket/*`) so policies neither fail silently nor over-grant.
3. **Attach Conditions & Escalation Guards**:
   - Bind `aws:ResourceTag`, `aws:RequestedRegion`, `aws:PrincipalOrgID`, `aws:SecureTransport: true`, and `iam:PassedToService` whenever granting `iam:PassRole`.
   - Apply IAM Permission Boundaries on all developer-created or CI-created roles so no automation can mint an administrator role or detach its own boundary.
4. **Block Known Privilege-Escalation Primitives**:
   - Never grant unconstrained `iam:PassRole`, `iam:PutRolePolicy`, `iam:AttachRolePolicy`, `iam:UpdateAssumeRolePolicy`, `sts:AssumeRole` on `*`, GCP `iam.serviceAccounts.actAs` at project scope, or Azure `Owner`/`User Access Administrator` to workload identities.
5. **Prove Policy Bounds Mechanically**:
   - Validate syntax and security warnings via `aws accessanalyzer validate-policy --policy-type IDENTITY_POLICY`, then execute positive AND negative assertions via `aws iam simulate-custom-policy` (or GCP Policy Troubleshooter / Azure `az role assignment list` + What-If tests).

## Quantitative & Structural Guardrails

- **Zero Wildcard Admin Statements**: 0 occurrences of `"Action": "*"` or `"Action": "*:*"` paired with `"Resource": "*"` across workload and CI policies.
- **Zero Static Workload Credentials**: 0 long-lived IAM User access keys, GCP JSON service account key files, or Azure Service Principal client secrets for CI/CD or compute workloads.
- **Short-Lived Session Ceiling**: OIDC assumed role `MaxSessionDuration <= 3600s` (1 hour) for CI/CD deploy roles; human elevated sessions `<= 4h` with MFA enforced.
- **Mandatory `PassRole` Scoping**: 100% of `iam:PassRole` statements restrict both explicit target role ARN(s) AND `Condition.StringEquals."iam:PassedToService"`.
- **Dual-Polarity Simulator Proof**: Every policy PR includes at least 2 positive (`allowed`) and 2 negative (`implicitDeny`/`explicitDeny`) simulator assertions proving least-privilege boundaries.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Issuing static AWS IAM User keys, GCP downloadable JSON keys, or Azure client secrets when OIDC federation or Managed Identity is available.
- **Strictly Forbidden**: Using wildcard OIDC trust subjects (`repo:org/*:*` or `system:serviceaccount:*:*`), which lets any branch or compromised dev namespace assume production roles.
- **Strictly Forbidden**: Attaching broad managed policies (`AdministratorAccess`, `PowerUserAccess`, GCP `roles/editor`, Azure `Contributor` at subscription root) to application services or CI pipelines.
- **Strictly Forbidden**: Granting `iam:PassRole` on `Resource: "*"` without `iam:PassedToService` restriction (enables instant lateral privilege escalation via Lambda/EC2/ECS task creation).
- **Strictly Forbidden**: Shipping IAM policy changes without running Access Analyzer validation and negative deny simulations.

## Progressive References & Worked Example

- Cross-cloud OIDC trust claims, privilege-escalation primitives & Policy Simulator playbook: [references/multicloud-iam-federation-matrix.md](references/multicloud-iam-federation-matrix.md)
- Complete GitHub OIDC -> AWS deploy role with permission boundary, trust policy & simulator output: [examples/oidc-ci-deploy-role-policy.md](examples/oidc-ci-deploy-role-policy.md)

### Reference: ops-cloud-iam-least-privilege/multicloud-iam-federation-matrix.md

# Multi-Cloud IAM Federation, Escalation Defense & Verification Matrix

## 1. Cross-Cloud Workload Identity Comparison

| Dimension | AWS IAM | GCP IAM | Azure RBAC / Entra ID |
| --- | --- | --- | --- |
| Compute Workload Identity | EKS Pod Identity / IRSA / EC2 IMDSv2 Instance Profile | GKE Workload Identity Federation / Compute Service Account | User-Assigned Managed Identity (UAMI) |
| CI/CD Keyless Auth | IAM OIDC Identity Provider (`sts:AssumeRoleWithWebIdentity`) | Workload Identity Pool + OIDC Provider (`sts.googleapis.com`) | App Registration Federated Identity Credential |
| Required Exact Subject Claim | `token.actions.githubusercontent.com:sub = repo:org/app:environment:prod` | `assertion.sub == 'repo:org/app:environment:prod'` + `attribute_condition` | `subject = repo:org/app:environment:prod` + `audience = api://AzureADTokenExchange` |
| Max Guardrail Ceiling | AWS Organizations SCP + IAM Permission Boundary | Organization Policy + IAM Deny Policy (`v2`) | Management Group Azure Policy + Deny Assignments |
| Automated Policy Verifier | `aws accessanalyzer validate-policy` + `aws iam simulate-custom-policy` | `gcloud policy-troubleshoot iam` + IAM Recommender | `az rest` Check Access API + Privileged Identity Management |

## 2. High-Risk Privilege-Escalation Primitives to Block

| Cloud | Dangerous Action / Role | Escalation Path | Mandatory Mitigation |
| --- | --- | --- | --- |
| AWS | `iam:PassRole` + `ecs:RunTask` / `lambda:CreateFunction` | Pass a higher-privilege execution role to a new container/function | Pin exact target role ARN + `Condition: { StringEquals: { "iam:PassedToService": "ecs-tasks.amazonaws.com" } }` |
| AWS | `iam:CreatePolicyVersion` / `iam:PutRolePolicy` | Overwrite own inline policy with `*:*` | Deny `iam:*` mutators in Permission Boundary unless target role carries boundary |
| AWS | `iam:UpdateAssumeRolePolicy` | Alter an admin role's trust policy to allow self-assumption | Restrict exclusively to dedicated identity-governance pipeline |
| GCP | `iam.serviceAccounts.getAccessToken` / `actAs` at project level | Mint OAuth token for privileged default Compute/Editor SA | Grant `roles/iam.serviceAccountTokenCreator` only on single target SA resource |
| Azure | `Microsoft.Authorization/roleAssignments/write` | Assign `Owner` to self on subscription | Scope custom role via ABAC `Condition` limiting assignable role definition GUIDs |

## 3. AWS Policy Evaluation Precedence (Mental Model)

Effective decision for any non-root API call evaluates strictly in order:
1. **Explicit Deny** anywhere (SCP, Resource Policy, Permission Boundary, Session Policy, Identity Policy) -> **DENY** (wins unconditionally).
2. **Organizations SCP** must allow (for member accounts).
3. **Resource-Based Policy** (for same-account S3/KMS/SQS, explicit Allow can satisfy identity check; cross-account requires BOTH identity Allow and resource Allow).
4. **IAM Permission Boundary** (if attached) must allow.
5. **Session Policy** (if passed during `AssumeRole`) must allow.
6. **Identity-Based Policy** must explicitly allow -> otherwise **Implicit DENY**.

## 4. Mandatory Condition Keys Checklist

- **Transport Security**: `"Bool": { "aws:SecureTransport": "true" }` on all S3 bucket policies and SQS/SNS resource policies.
- **Region Guardrail**: `"StringEquals": { "aws:RequestedRegion": ["us-east-1", "us-west-2"] }` to block shadow crypto-mining or exfiltration buckets in unmonitored regions.
- **Confused Deputy Prevention**: Include `"aws:SourceAccount"` and `"aws:SourceArn"` on every service-principal trust policy (CloudTrail, SNS, EventBridge, Lambda triggers).
- **KMS ViaService Lock**: Pair `"kms:Decrypt"` / `"kms:GenerateDataKey"` with `"StringEquals": { "kms:ViaService": "s3.us-east-1.amazonaws.com" }` so compromised credentials cannot decrypt arbitrary ciphertexts outside the intended AWS service.

## 5. Verification CLI Playbook

```bash
# 1. Lint & security-check IAM JSON document via IAM Access Analyzer
aws accessanalyzer validate-policy \
  --policy-type IDENTITY_POLICY \
  --policy-document file://iam/deploy-policy.json \
  --query 'findings[?findingType==`ERROR` || findingType==`SECURITY_WARNING`]'

# 2. Positive & negative simulation against custom policy + boundary
aws iam simulate-custom-policy \
  --policy-input-list file://iam/deploy-policy.json \
  --permissions-boundary-policy-input-list file://iam/ci-boundary.json \
  --action-names ecs:UpdateService iam:PassRole s3:DeleteBucket iam:CreateAccessKey \
  --resource-arns arn:aws:ecs:us-east-1:111122223333:service/prod-cluster/checkout-api \
  --query 'EvaluationResults[].{Action:EvalActionName,Decision:EvalDecision}' \
  --output table
```

---

## Skill: ops-observability-otel-logs (10-devops-cloud)

# OpenTelemetry Tracing, Bounded Metrics & Redacted Structured Logging

Build correlated telemetry across traces, metrics, and JSON logs so engineers diagnose latency and error spikes in seconds without triggering Prometheus TSDB cardinality explosions, alert fatigue, or credential leaks.

## Pre-Flight Inspection Gate

Inspect the telemetry pipeline and cost boundaries before writing instrumentation or alert configs:

1. **Map Signal Topology & Resource Attributes**: Confirm OTLP gRPC/HTTP Collector endpoints, semantic resource attributes (`service.name`, `service.version`, `deployment.environment.name`), and whether tail-based sampling runs at a gateway Collector.
2. **Audit Label Cardinality & Retention**: Inventory every metric attribute candidate and compute its upper bound (`distinct_values = product of label cardinalities`) against TSDB active-series budgets (`<= 50,000` series per service).
3. **Verify Compliance & Redaction Scope**: Identify regulated fields (emails, PANs, SSNs, JWTs, OAuth tokens, session cookies, API keys) that must be scrubbed at both the application logger and the centralized OTel Collector `transform`/`redaction` processor.

## Deterministic Execution Protocol

Apply this 5-stage telemetry architecture (consult [references/otel-telemetry-cardinality-slo-guide.md](references/otel-telemetry-cardinality-slo-guide.md) for W3C header specs, RED/USE tables, and Google SRE multi-window burn-rate math):

1. **Propagate W3C Trace Context Across Every Boundary**:
   - Configure `W3CTraceContextPropagator` (`traceparent`, `tracestate`) and `W3CBaggagePropagator` on all HTTP servers/clients, gRPC interceptors, and message queue producers/consumers.
   - Inject `trace_id` and `span_id` automatically into every structured JSON log record so log queries pivot directly to distributed flame graphs.
2. **Enforce Strict Cardinality Bounds on Metrics**:
   - Instrument request-driven services with **RED** metrics (`http.server.request.duration` histogram + status/route attributes) and infrastructure saturation with **USE** metrics (Utilization, Saturation, Errors on CPU, memory, DB pool, queue lag).
   - Normalize HTTP paths to parameterized route templates (`http.route="/v1/orders/:id"`, never raw `/v1/orders/9842123`); attach high-cardinality IDs (`user_id`, `order_id`, `request_id`, `ip_address`) **exclusively** to span attributes and structured logs—never metric labels.
3. **Configure Collector Memory Safety & Tail Sampling**:
   - Place `memory_limiter` as the **first** processor in every OTel Collector pipeline, followed by `batch` (`send_batch_size`, `timeout`), to prevent OOM crashes during traffic storms.
   - Apply head/tail sampling so 100% of error spans (`status == ERROR`) and slow outlier traces (`latency > P99`) are retained while healthy baseline traffic samples at `1%–10%`.
4. **Replace Static Threshold Pages with Multi-Window SLO Burn-Rate Alerts**:
   - Define user-facing SLIs (`good_requests / total_requests` within latency/status threshold) and alert on **multi-window, multi-burn-rate** consumption (e.g., `14.4x` burn over `5m` AND `1h` pages immediately; `6x` burn over `30m` AND `6h` pages; `1x` over `3d` creates a ticket) instead of noisy raw CPU > 80% pages.
   - Attach `runbook_url`, `severity`, and `service` annotations to every paging alert rule.
5. **Enforce Defense-in-Depth PII & Credential Redaction**:
   - Emit single-line JSON logs with canonical keys (`timestamp`, `severity`, `service`, `trace_id`, `span_id`, `event`, `duration_ms`, `error_code`).
   - Scrub sensitive headers (`authorization`, `cookie`, `x-api-key`) and sensitive JSON fields in both the application logger serializer AND an OTel Collector OTTL `transform` processor before exporting to external log backends.

## Quantitative & Structural Guardrails

- **Bounded Series Cap**: Every custom metric limits total label combinations to `<= 1,000` per metric name; 0 unbounded IDs (`user_id`, `session_id`, `email`, raw URL path, UUID) in metric labels.
- **100% Trace-Log Correlation**: Every JSON log line emitted inside a request or worker context includes valid 32-hex-char `trace_id` and 16-hex-char `span_id`.
- **Collector Backpressure Protection**: 100% of OTel Collector pipelines start with `memory_limiter` (`limit_mib` set to `<= 80%` of container memory limit) and finish with `batch` + bounded `sending_queue`.
- **Actionable Paging Ratio**: Every paging alert satisfies a multi-window burn-rate condition (`short_window == 1/12 * long_window`) AND embeds an explicit `runbook_url` annotation.
- **Zero Secret/PII Leakage**: Unit/integration assertions verify `Authorization`, `Cookie`, password, email, and bearer credentials appear as `[REDACTED]` in emitted log streams.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Placing `user_id`, `tenant_uuid`, `trace_id`, raw URLs with path parameters, or client IP addresses into Prometheus/OTel metric labels (causes TSDB OOM and astronomical cardinality bills).
- **Strictly Forbidden**: Logging full HTTP request/response bodies, `Authorization` headers, cookies, connection strings, or raw PII fields without explicit allowlist/redaction filters.
- **Strictly Forbidden**: Paging on-call engineers for raw symptom-free utilization spikes (`CPU > 75%` for 5m) or single-window transient error blips instead of multi-window SLO burn rates.
- **Strictly Forbidden**: Running an OTel Collector pipeline without `memory_limiter` or with `100%` unsampled trace ingestion on high-RPS services.
- **Strictly Forbidden**: Emitting multi-line free-text `printf`/`console.log` blobs or breaking W3C `traceparent` continuity across async message queues.

## Progressive References & Worked Example

- W3C Trace Context spec, RED/USE formulas, cardinality ceiling math & Google SRE burn-rate table: [references/otel-telemetry-cardinality-slo-guide.md](references/otel-telemetry-cardinality-slo-guide.md)
- Complete OTel Collector config with OTTL PII redaction, Prometheus burn-rate alerts & correlated logger verification: [examples/otel-collector-burnrate-logging-setup.md](examples/otel-collector-burnrate-logging-setup.md)

### Reference: ops-observability-otel-logs/otel-telemetry-cardinality-slo-guide.md

# OpenTelemetry Signals, Cardinality Governance & SLO Burn-Rate Reference

## 1. W3C Trace Context Header Contract (W3C Recommendation)

```text
traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01
             ^^ ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^ ^^^^^^^^^^^^^^^^ ^^
             |  |                                |                +-- trace-flags (01 = sampled)
             |  |                                +------------------- parent-id (16 hex chars / 8 bytes)
             |  +---------------------------------------------------- trace-id (32 hex chars / 16 bytes, non-zero)
             +------------------------------------------------------- version (00)
```

- **Async Queue Propagation**: Serialize `traceparent` and `tracestate` into Kafka headers, SQS `MessageAttributes`, or RabbitMQ AMQP headers on publish; extract with `propagation.extract()` and create a `SpanKind.CONSUMER` span linked (or childed) on consume.
- **Exemplars**: Attach `trace_id` to Prometheus/OpenMetrics histogram buckets as **exemplars** (not labels!) so p99 latency spikes link straight to representative traces with zero series explosion.

## 2. RED vs. USE Instrumentation Blueprint

| Methodology | Target Layer | Signals | Mandatory Bounded Attributes |
| --- | --- | --- | --- |
| **RED** (Rate, Errors, Duration) | Request-driven APIs, gRPC services, workers | `http.server.request.duration` (histogram), `rpc.server.duration`, error counter (`http.response.status_code >= 500`) | `http.request.method`, `http.route` (template), `http.response.status_code` (or class `2xx`/`5xx`) |
| **USE** (Utilization, Saturation, Errors) | Nodes, DB pools, disks, queues, caches | `db.client.connections.usage`, `process.cpu.utilization`, queue consumer lag, `container_cpu_cfs_throttled_periods_total` | `db.system`, `pool.name`, `state` (`used`/`idle`), `queue.name` |

### Label Cardinality Budget Rules

| Attribute Example | Expected Cardinality | Allowed on Metrics? | Correct Signal Destination |
| --- | --- | --- | --- |
| `http.request.method` (`GET`, `POST`, ...) | `<= 8` | Yes | Metrics, Spans, Logs |
| `http.route` (`/v1/orders/:id`) | `<= 150` | Yes (route template only) | Metrics, Spans, Logs |
| `http.response.status_code` | `<= 25` | Yes | Metrics, Spans, Logs |
| `user_id`, `order_id`, `email`, `client_ip` | `10^5 – 10^8` (unbounded) | **NO (Banned)** | Span attributes & Logs (redacted if PII) |
| `error.message` (free-form string) | Unbounded | **NO (Banned)** | Span exception event & JSON log `error_msg` |

## 3. Multi-Window, Multi-Burn-Rate SLO Alerting Matrix (30-Day Window)

For an availability SLO of `99.9%` (`error_budget = 1 - 0.999 = 0.001`, i.e., `43.2` minutes/month):

| Severity | Budget Consumed | Burn Rate | Long Window | Short Window (`1/12` Long) | Notification Channel |
| --- | --- | --- | --- | --- | --- |
| **Page (Fast Burn)** | `2%` in `1h` | `14.4x` | `1h` | `5m` | Immediate PagerDuty / Opsgenie SEV1-2 |
| **Page (Medium Burn)** | `5%` in `6h` | `6x` | `6h` | `30m` | Immediate PagerDuty SEV2 |
| **Ticket (Slow Burn)** | `10%` in `3d` | `1x` | `3d` | `6h` | Async issue tracker / Slack engineering triage |

### Why Both Long AND Short Windows Must Fire (`AND` Condition)
- Requiring the **short window** to also exceed the burn-rate threshold achieves fast alert auto-resolution (~5 minutes after mitigation instead of staying stuck firing for 1–6 hours after recovery).
- Requiring the **long window** filters brief 30-second transient spikes that do not materially burn monthly error budget.

## 4. OTel Collector Processor Ordering Contract

Always assemble pipeline processors in this strict order:
1. `memory_limiter`: Rejects/drops gracefully before container OOM (`check_interval: 1s`, `limit_mib`, `spike_limit_mib`).
2. `k8sattributes` / `resourcedetection`: Enriches pod/node/cloud metadata cleanly.
3. `transform` / `redaction`: Masks PII, emails, JWTs, auth headers, and drops disallowed high-cardinality metric attributes.
4. `tail_sampling` (gateway tier traces only): Keeps 100% of error spans, 100% of slow spans (`> 1500ms`), and probabilistic sample of healthy spans.
5. `batch`: Groups telemetry into compressed OTLP batches (`send_batch_size: 2048`, `timeout: 5s`).

## 5. Verification & Lint Commands

```bash
# Validate OTel Collector YAML schema without starting exporters
otelcol-contrib validate --config=deploy/otel/collector-config.yaml

# Validate Prometheus recording + burn-rate alerting rules & unit tests
promtool check rules deploy/prometheus/slo-burnrate-rules.yaml
promtool test rules deploy/prometheus/slo-burnrate-tests.yaml
```

---

## Skill: ops-incident-response-runbooks (10-devops-cloud)

# Actionable On-Call Incident Runbooks & Severity Response

Turn 3:00 AM pages into calm, deterministic recoveries: every runbook takes a sleep-deprived responder from alert signature to verified mitigation in under 10 minutes with zero guesswork or undocumented tribal commands.

## Pre-Flight Inspection Gate

Gather ground-truth system metadata before writing or refreshing any runbook:

1. **Bind Exact Alert Signature & Ownership**: Verify the firing alert name, PromQL/monitor ID, `runbook_url` target path, primary/secondary escalation rotation, and customer-visible blast radius.
2. **Validate Every Command Against Live Tooling**: Confirm exact Kubernetes namespaces, cluster contexts, AWS/GCP account aliases, dashboard URLs, feature-flag keys, and read-only vs. mutating RBAC permissions available to on-call responders.
3. **Establish Safe Mitigation Priority Order**: Rank levers from fastest/lowest-risk reversible action first (rollback deploy, flip feature flag, shift traffic/shed load, scale read replicas) before destructive or stateful interventions (failover, kill connections).

## Deterministic Execution Protocol

Structure every runbook strictly along this decision path (consult [references/sev-triage-and-runbook-anatomy.md](references/sev-triage-and-runbook-anatomy.md) for the SEV1–SEV4 SLA table and Incident Command roles):

1. **Open with a Scannable Triage Header (< 15 Lines)**:
   - State Alert Name, Service Owner, Severity Band (`SEV1`–`SEV4`), Customer Impact Statement, Primary Dashboard Link, Last Verified Date (must be `<= 90` days old), and Escalation Contact.
2. **Classify Severity & Declare Incident Roles Immediately**:
   - Evaluate impact against the objective `SEV1`–`SEV4` matrix (error rate, revenue/checkout halt, data-loss risk, affected customer percentage).
   - For `SEV1`/`SEV2`, assign **Incident Commander (IC)**, **Operations Lead**, and **Communications Lead** within 5 minutes so debugging and stakeholder updates never collide.
3. **Map Observable Symptoms -> Exact Copy-Paste Diagnostic Commands**:
   - Provide parameterized, read-only diagnostic commands (`kubectl`, `psql`, `curl`, PromQL, log queries) grouped by hypothesis, paired with explicit **"If output shows X -> branch to Mitigation Y"** decision criteria.
   - Annotate every command with expected execution time and read-only safety status.
4. **Document Ordered Mitigation & Rollback Levers**:
   - Write each lever as a self-contained procedure: exact preconditions, reversible command (with `--dry-run` or bounded blast radius where applicable), **Wait/Observe window**, and explicit **"Abort / Undo"** command if symptoms worsen.
   - Prioritize **restoring customer service first** (rollback, circuit-break, degrade non-critical feature) over deep root-cause forensics during an active outage.
5. **Define Objective Recovery Verification Probes & Closeout Handoff**:
   - List quantitative exit checks that prove stabilization (e.g., 5xx ratio `< 0.1%` for `15m` continuously, P99 latency `< 300ms`, queue lag trending downward, zero pods in `CrashLoopBackOff`).
   - End with a handoff checklist: silence temporary overrides, record timeline timestamps, open follow-up remediation tickets, and link the postmortem trigger for `SEV1`/`SEV2`.

## Quantitative & Structural Guardrails

- **Time-to-First-Diagnostic <= 60s**: Every runbook puts the alert signature, dashboard link, and top 3 copy-paste diagnostic commands within the first 40 lines—never buried under architecture essays.
- **100% Alert-to-Runbook Parity**: Every paging alert (`SEV1`/`SEV2`) has a non-404 `runbook_url` pointing to a version-controlled Markdown file in Git (not an unreviewed private wiki).
- **Freshness TTL <= 90 Days**: Every runbook header records `last_verified_utc` and `verified_by`; game-day drills or automated CI link/freshness checks flag runbooks older than `90` days as stale.
- **Zero Unparameterized Placeholders**: Every CLI snippet uses explicit environment variable assignments at the top (`NAMESPACE="payments-prod"`) so responders never accidentally run copy-pasted `<INSERT_PROD_DB>` placeholders.
- **Mandatory Undo Path**: 100% of mutating mitigation steps include an explicit rollback/revert command and quantitative verification probe proving stability for `>= 10–15` consecutive minutes.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Writing vague tribal instructions ("check the database", "restart pods if things look weird", "ask Alice how the cache works") instead of exact diagnostic commands and numeric branch thresholds.
- **Strictly Forbidden**: Putting unguarded destructive commands (`DROP`, `TRUNCATE`, `kubectl delete pvc`, `redis-cli FLUSHALL`) as first-line mitigations without dual-operator confirmation and backup checkpoints.
- **Strictly Forbidden**: Leaving dead dashboard links, renamed Kubernetes namespaces, or deprecated CLI flags unverified beyond 90 days.
- **Strictly Forbidden**: Embedding prose architecture history or root-cause theory ahead of immediate triage and mitigation levers.
- **Strictly Forbidden**: Declaring an incident resolved on a single healthy curl check instead of sustained metric/SLO recovery over a defined observation window.

## Progressive References & Worked Example

- SEV1–SEV4 classification matrix, ICS role charter, alert-to-runbook contract & freshness rubric: [references/sev-triage-and-runbook-anatomy.md](references/sev-triage-and-runbook-anatomy.md)
- Complete executable SEV1 PostgreSQL connection-pool exhaustion runbook with diagnostics, levers & verification: [examples/sev1-db-pool-exhaustion-runbook.md](examples/sev1-db-pool-exhaustion-runbook.md)

### Reference: ops-incident-response-runbooks/sev-triage-and-runbook-anatomy.md

# Incident Severity Matrix, Command Structure & Runbook Anatomy

## 1. Objective SEV1–SEV4 Classification & SLA Matrix

| Severity | Customer & Business Impact Criteria | Ack SLA | Comms Cadence | Required Roles | Postmortem Mandatory? |
| --- | --- | --- | --- | --- | --- |
| **SEV1 (Critical)** | Complete core service outage, checkout/auth broken for `> 10%` users, active data corruption, or active security breach | `<= 5 min` | External status page + internal update every `15 min` | Incident Commander (IC), Ops Lead, Comms Lead, Scribe | Yes (within 48h) |
| **SEV2 (High)** | Major degradation (`5xx > 2%` or P99 latency `> 3x` SLO), single-region failover active, or key workflow degraded with no simple workaround | `<= 15 min` | Internal update every `30 min`; status page if user-visible | Incident Commander, Ops Lead | Yes (within 5 business days) |
| **SEV3 (Moderate)** | Non-critical feature degraded, async job backlog elevated (`< 2h` delay), or single redundant replica failing with healthy failover | `<= 4 hours` (business hours) | Ticket / Slack thread update at open & close | Assigned Engineer | Optional (if recurring `>= 2x/quarter`) |
| **SEV4 (Low)** | Minor cosmetic/internal tooling issue, single transient warning, or slow-burn SLO ticket with zero immediate customer impact | Next business day | Ticket comment | Service Owner | No |

## 2. Incident Command System (ICS) Role Boundaries

- **Incident Commander (IC)**: Owns severity declaration, delegates hypotheses, enforces timeboxed mitigation windows (`10 min` per hypothesis), decides rollback vs. fail-forward, and keeps the bridge quiet. **Does not run terminal commands** unless solo on-call.
- **Operations Lead (OL)**: Executes diagnostic queries, feature-flag toggles, rollbacks, and capacity scaling; narrates every mutating command before hitting Enter.
- **Communications Lead (CL)**: Publishes factual updates to status pages, support teams, and leadership using the **Status / Impact / Next Update ETA** template—never speculates on unproven root causes.

## 3. Canonical Runbook File Contract (Git-Tracked)

Store runbooks alongside service repos or a central `runbooks/<service>/<alert-slug>.md` repository with YAML frontmatter audited in CI:

```yaml
---
alert_name: CheckoutDbPoolExhausted
service: checkout-api
owner_team: payments-platform
default_severity: SEV1
last_verified_utc: 2026-12-15
verified_by: "@sre-oncall-lead"
review_cadence_days: 90
---
```

### Mandatory 6-Section Skeleton
1. **Quick Triage Header**: Blast radius, severity criteria, live dashboard URL, escalation Slack/PagerDuty handle.
2. **Immediate Context Variables**: Export block (`CLUSTER`, `NAMESPACE`, `DEPLOYMENT`, `DB_HOST`) copy-pasteable in one block.
3. **Diagnostic Decision Tree**: 3–5 read-only commands mapped to concrete numeric thresholds (`active_conns / max_conns > 0.90` -> Branch A; `idle_in_transaction > 20` -> Branch B; `recent deploy < 30m` -> Branch C).
4. **Ordered Mitigation Levers**: Numbered from safest/fastest reversible action (1. Rollback release, 2. Enable load shedding / circuit breaker, 3. Terminate stuck queries, 4. Scale pooler/replicas) — each with explicit **Precondition**, **Command**, and **Revert Command**.
5. **Objective Verification Probes**: Quantitative PromQL + CLI checks proving sustained stability (`>= 15m` green window).
6. **Escalation & Post-Mitigation Handoff**: When to page DBA/Network/Security secondary, temporary override cleanup checklist, and postmortem creation link.

## 4. External & Internal Status Communication Template

Post every status update during `SEV1`/`SEV2` using this strict 4-line cadence so executives and support staff never interrupt the Operations Lead:

- **Current Status**: `Investigating` | `Identified` | `Mitigating` | `Monitoring` | `Resolved` (timestamp in UTC).
- **Verified Customer Impact**: Exact affected endpoints/regions and observed error rate or latency delta (zero speculation).
- **Active Mitigation**: Concrete reversible lever currently executing (e.g., "Rolling back `checkout-api` from `rev 42` to `rev 41`").
- **Next Update ETA**: Fixed clock timestamp (`T+15m` for SEV1, `T+30m` for SEV2).

## 5. Safe Mitigation Ordering Hierarchy

| Priority | Lever Class | Typical Recovery Time | Risk Profile | Reversible? |
| --- | --- | --- | --- | --- |
| 1 | Rollback recent deployment or config commit | `30s – 120s` | Low | Instant re-deploy |
| 2 | Flip runtime feature flag / kill switch / load shed | `5s – 30s` | Low | Immediate toggle |
| 3 | Shift traffic away from degraded AZ/region | `60s – 180s` | Medium (verify spare capacity) | Restore DNS/LB weights |
| 4 | Scale replicas / widen pooler / clear bounded stuck locks | `60s – 300s` | Medium | Scale back post-soak |
| 5 | Stateful primary failover or manual DB write intervention | `3m – 15m` | High (requires IC + DBA sign-off) | Complex resync |

## 6. Automated Runbook Hygiene CI Checks

| Check | Enforcement Command / Rule | Failure Action |
| --- | --- | --- |
| Freshness TTL | Parse `last_verified_utc`; fail warning if `age_days > 90` | Open weekly game-day verification ticket |
| Alert URL Coverage | Parse Prometheus/Alertmanager YAML; assert every `severity: sev1\|sev2` rule has valid `annotations.runbook_url` matching a repo file | Block PR merge |
| Shell Safety Lint | Extract `bash` fences and run `shellcheck` + scan for unescaped placeholder tokens (`<YOUR_...>`) | Block PR merge |
| Quarterly Game-Day Drill | Execute read-only diagnostics + rollback lever in staging once per quarter and bump `last_verified_utc` | Audit log sign-off |

---

## Skill: ops-zero-downtime-deployments (10-devops-cloud)

# Zero-Downtime Progressive Deployments & Traffic Gates

Ship production releases continuously with zero dropped requests and instant automated blast-radius containment when error rates, tail latency, or saturation regress under real traffic.

## Pre-Flight Inspection Gate

Verify release compatibility and traffic-routing plumbing before starting a rollout design:

1. **Confirm N-1 Compatibility Across Mixed Versions**: During every rolling or canary deployment, version `N-1` (stable) and version `N` (canary/green) execute simultaneously against the same database, cache keys, message queues, and API clients. Audit all schema changes, Redis serialization formats, and protobuf/JSON payloads for dual-read/dual-write safety.
2. **Verify Traffic Split & Drain Mechanics**: Confirm whether traffic shifting happens at L7 (Ingress/Gateway API/Envoy/ALB weighted target groups) or L4 (`maxSurge`/`maxUnavailable` ReplicaSets), plus load balancer deregistration delay (`>= 30s`) and HTTP keep-alive timeouts (`upstream_keepalive > lb_idle_timeout`).
3. **Establish Automated Rollback Metrics**: Verify Prometheus/Datadog/CloudWatch queries for canary vs. baseline 5xx error ratio, P99 latency, and minimum traffic volume (`>= 20` RPS or synthetic probe guard) so automated analysis never promotes on empty data.

## Deterministic Execution Protocol

Execute releases using the strategy selected from [references/progressive-delivery-and-compat-matrix.md](references/progressive-delivery-and-compat-matrix.md):

1. **Enforce Expand-Migrate-Contract for All Shared State**:
   - **Release 1 (Expand)**: Add new nullable columns, versioned cache key prefixes (`v2:`), or tolerant deserializers while continuing to serve and write `N-1` contracts.
   - **Release 2 (Switch)**: Deploy code reading/writing the new format after backfilling data; verify both `N-1` and `N` pass mixed-version integration tests.
   - **Release 3 (Contract)**: Remove deprecated columns/fields only after `100%` of traffic has left `N-1` and rollback window (`>= 24h`) has elapsed.
2. **Tune Rolling Update Surge & Unavailability Budgets**:
   - For standard stateless Deployments, set `maxUnavailable: 0` and `maxSurge: 25%` (or `1`) so capacity never dips below `100%` during rollouts, paired with `minReadySeconds >= 15` to catch crash-on-traffic bugs before advancing the next pod.
3. **Implement Weighted Canary Traffic Shifting with Automated Analysis Gates**:
   - Ramp traffic monotonically in staged steps: `5% (5m) -> 20% (10m) -> 50% (10m) -> 100%`, running an automated `AnalysisTemplate` / metric gate continuously at every step.
   - Trigger **automatic abort & instant shift back to `100%` stable** if canary 5xx exceeds `baseline + 0.5%` (or absolute `> 1%`), canary P99 latency exceeds `1.5x` baseline, or `consecutiveErrorLimit` breaches—never wait for human Slack review to halt a broken canary.
4. **Use Blue-Green with Preview Validation for Stateful/High-Risk Cutovers**:
   - Provision full-capacity `green` stack behind an internal preview service/host, execute automated smoke & synthetic transaction suites against preview, flip production traffic atomically, and keep `blue` warm (`scaleDownDelaySeconds >= 300`) for sub-second rollback.
5. **Eliminate Keep-Alive & Connection-Drain 502 Races**:
   - Configure application HTTP `keepAliveTimeout` strictly **higher** than upstream LB idle timeout (e.g., ALB idle `60s` -> app `keepAliveTimeout: 65s`, `headersTimeout: 66s`) so the LB never reuses a half-closed socket.
   - Verify zero non-2xx responses under continuous synthetic load (`k6` / `hey` at `50 RPS`) throughout a full canary promotion and forced abort drill.

## Quantitative & Structural Guardrails

- **Capacity Preservation Floor**: Rolling updates maintain `>= 100%` desired healthy pods (`maxUnavailable: 0`, `maxSurge >= 1`) throughout rollout; zero cold-capacity drops.
- **Automated Gate Latency**: Canary metric analysis evaluates every `<= 60s` and aborts automatically within `<= 3m` of an error-rate or P99 breach.
- **Keep-Alive Ordering Invariant**: `app_keepalive_timeout_s >= lb_idle_timeout_s + 5` AND `lb_deregistration_delay_s >= max_inflight_request_s + 10`.
- **Zero-Drop Rollout Proof**: Synthetic load test during deployment (`>= 50 RPS` sustained across full rollout + rollback) measures `0` connection resets (`ECONNRESET`) and `0` unexpected `502`/`503`/`504` responses.
- **Warm Rollback Window**: Blue-green deployments preserve the previous `blue` ReplicaSet warm for `>= 300s` post-cutover to guarantee `< 5s` traffic revert.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Coupling destructive schema/contract removals (`DROP COLUMN`, removing required JSON fields, changing Redis serialization format in-place) in the same release as the application code switch.
- **Strictly Forbidden**: Running rolling updates with `maxUnavailable: 50%` or `Recreate` strategy on customer-facing stateless APIs (guarantees immediate outage or capacity collapse).
- **Strictly Forbidden**: Relying solely on manual dashboard eye-balling to advance or abort canary steps without automated metric rollback gates.
- **Strictly Forbidden**: Setting application HTTP `keepAliveTimeout` shorter than ALB/NGINX upstream idle timeout (triggers intermittent `502 Bad Gateway` storms during load spikes and drains).
- **Strictly Forbidden**: Scaling down `blue` immediately (`scaleDownDelaySeconds: 0`) on blue-green cutover, forcing slow cold-start image pulls during an emergency rollback.

## Progressive References & Worked Example

- Rollout strategy decision matrix, Expand-Migrate-Contract timeline, LB keep-alive timing & automated gate thresholds: [references/progressive-delivery-and-compat-matrix.md](references/progressive-delivery-and-compat-matrix.md)
- Complete Argo Rollouts weighted canary + Prometheus `AnalysisTemplate` + synthetic zero-drop verification: [examples/argo-rollouts-canary-bluegreen-migration.md](examples/argo-rollouts-canary-bluegreen-migration.md)

### Reference: ops-zero-downtime-deployments/progressive-delivery-and-compat-matrix.md

# Progressive Delivery Strategy, Compatibility & Connection-Drain Matrix

## 1. Deployment Strategy Decision Matrix

| Strategy | Traffic Control Granularity | Peak Extra Compute Cost | Rollback Speed | Best Operational Fit |
| --- | --- | --- | --- | --- |
| **Bounded Rolling** (`maxUnavailable: 0`, `maxSurge: 25%`) | Coarse (replica ratio only) | `+25%` during rollout | `30–90s` (re-roll ReplicaSet) | Low-risk stateless internal services with strong contract tests |
| **Weighted Canary** (Argo Rollouts / Flagger + Envoy/ALB/NGINX) | Exact L7 percentage (`5% -> 20% -> 50% -> 100%`) | `+1` to `+2` canary pods initially | `< 5s` (set canary weight `0%`) | High-traffic APIs, checkout/auth flows, risky algorithm/dependency upgrades |
| **Blue-Green** (Atomic Service Selector / Target Group Switch) | `0%` preview -> `100%` cutover | `+100%` during soak (`scaleDownDelaySeconds: 300`) | `< 5s` (flip active selector back to blue) | Protocol cutovers, major runtime upgrades, services requiring full-fleet smoke verification |
| **Shadow / Traffic Mirroring** | `100%` live + async mirrored copy (responses discarded) | `+100%` mirror fleet | Zero customer impact | Rewriting critical read/scoring engines before serving live responses |

## 2. Expand-Migrate-Contract Timeline (Zero-Downtime N-1 Compatibility)

```mermaid
flowchart LR
    R1["Release 1: Expand<br/>(Add nullable col / v2 key / dual-write)"] --> BF["Online Backfill<br/>(Throttled batched copy + parity check)"]
    BF --> R2["Release 2: Switch Reads<br/>(Canary 5% -> 100% reading v2, N-1 still valid)"]
    R2 --> SOAK["24h-72h Rollback Soak<br/>(Confirm 0 rollback need)"]
    SOAK --> R3["Release 3: Contract<br/>(Stop legacy writes, then drop legacy schema)"]
```

### Dual-Version Overlap Checklist (Mandatory Before Canary Starts)
- **Database**: Zero `ALTER TABLE ... RENAME/DROP COLUMN`, zero `NOT NULL` added without `NOT VALID` check constraint + online validation, zero destructive type narrowing.
- **HTTP / gRPC APIs**: New fields optional; removed/renamed fields deprecated with dual-serialization until all clients and `N-1` pods drain.
- **Redis / Memcached**: Version every key prefix (`v2:cart:{id}`) whenever serialized payload structure changes so `N-1` and `N` never deserialize each other's corrupted blobs.
- **Async Queues**: Consumers deployed **first** with tolerant parsers handling both `v1` and `v2` event envelopes before producers emit `v2`.

## 3. Load Balancer & App Connection-Drain Timing Rules

| Layer | Parameter | Recommended Production Value | Why Misalignment Causes `502`/`504` |
| --- | --- | --- | --- |
| AWS ALB / NLB | Idle Timeout | `60s` | Baseline reference for upstream keep-alive |
| AWS Target Group | Deregistration Delay | `45s` (`>= max_inflight + 10s`) | Keeps existing connections open while rejecting new requests |
| NGINX Ingress | `upstream-keepalive-timeout` | `60s` | Must stay strictly below app keep-alive timeout |
| Node.js / Go / Envoy App | `server.keepAliveTimeout` | `65s` (`lb_idle + 5s`) | Prevents app closing idle socket mid-flight as LB sends a request |
| Node.js App | `server.headersTimeout` | `66s` (`keepAliveTimeout + 1s`) | Avoids Node `headersTimeout <= keepAliveTimeout` race bug |
| Kubernetes Deployment | `minReadySeconds` | `15s`–`30s` | Forces controller to verify pod stability under traffic before continuing |

## 4. Automated Canary Analysis Gate Thresholds

| Metric Gate | PromQL Comparison Strategy | Failure Threshold | Consecutive Failures to Abort |
| --- | --- | --- | --- |
| **HTTP 5xx Error Ratio** | `canary_5xx_ratio` vs `stable_5xx_ratio` | `> 0.01` absolute OR `> stable + 0.005` | `2` intervals (`2m`) |
| **P99 Latency Regression** | `histogram_quantile(0.99, canary)` vs `stable` | `> 1.5 * stable_p99` AND `> 250ms` | `3` intervals (`3m`) |
| **Pod Restart / OOM Burst** | `increase(kube_pod_container_status_restarts_total{role="canary"}[5m])` | `> 0` restarts | `1` interval (`immediate`) |
| **Minimum Traffic Guard** | `sum(rate(http_requests_total{role="canary"}[2m]))` | `< 1 RPS` -> emit `Inconclusive` (do not auto-promote blind) | Pause for synthetic check / operator |

## 5. Failure-Mode Triage Table During Progressive Rollouts

| Observed Symptom During Rollout | Root Cause | Concrete Fix |
| --- | --- | --- |
| Intermittent `502 Bad Gateway` during traffic shift | App `keepAliveTimeout <= LB idle timeout` closing pooled sockets mid-request | Set `app.keepAliveTimeout = lb_idle + 5s`, `headersTimeout = keepAlive + 1s` |
| `503 Service Unavailable` spikes on pod termination | EndpointSlice / ALB target deregistration lags behind `SIGTERM` | Add `preStop: sleep 10`, set ALB `deregistration_delay >= 45s`, stop accepting only after preStop |
| Canary passes on 5% then fails catastrophically at 50% | Connection pool saturation or shared cache stampede not triggered at low RPS | Add saturation USE metric (`db_pool_wait_ms`, `redis_latency_p99`) to `AnalysisTemplate` |
| Instant rollback causes schema deserialization crashes | Release N mutated column/JSON/Redis format destructively without N-1 support | Enforce 3-step Expand-Migrate-Contract with versioned Redis keys (`v2:`) |

## 6. Pre-Cutover CLI Verification Sequence

```bash
# Validate Argo Rollouts & AnalysisTemplate CRDs before applying
kubectl apply --dry-run=server -f deploy/rollouts/

# Verify dry-run promotion behavior and rollback command readiness
kubectl argo rollouts lint -f deploy/rollouts/checkout-rollout.yaml
kubectl argo rollouts status checkout-api -n payments-prod --timeout 300s
```

---

## Skill: ops-linux-shell-safety (10-devops-cloud)

# Linux Shell Safety & Systemd Hardening

Author shell scripts and host daemons that fail loudly on undefined state, survive arbitrary filenames containing spaces or leading hyphens, clean up ephemeral files on any exit signal, and execute inside tight `systemd` privilege sandboxes.

## Pre-Flight Inspection Gate

Before modifying shell scripts, cron entries, or `systemd` unit files:

1. **Detect Target Shell & Coreutils Dialect**: Check the shebang (`#!/usr/bin/env bash` vs `#!/bin/sh`), host `/bin/sh` symlink (`dash`, `ash`, or `bash`), and GNU vs BSD/BusyBox flag availability (`mktemp`, `sed -i`, `stat`, `readlink -f`).
2. **Audit Execution Privilege & Environment**: Confirm the running UID/GID, ambient `PATH`, `umask`, writable mount points, and whether the script runs interactively, under `cron`, or via `systemd`.
3. **Check Installed Static Validators**: Verify availability of `shellcheck`, `shfmt`, `bash -n`, and `systemd-analyze` so verification commands match the target environment.

## Deterministic Execution Protocol

Execute these concrete hardening controls on every script and host unit (consult [references/bash-posix-systemd-hardening.md](references/bash-posix-systemd-hardening.md)):

1. **Lock Strict Mode & Clean Field Splitting**:
   - Start every Bash script with `set -Eeuo pipefail`, `shopt -s inherit_errexit` (Bash >= 4.4), and `IFS=$'\n\t'`.
   - For POSIX `#!/bin/sh` scripts, use `set -eu` and avoid Bashisms (`[[ ]]`, arrays, `pipefail`, process substitution `<(...)`).
2. **Quote Every Expansion & Guard Destructive Paths**:
   - Wrap all parameter and command expansions in double quotes (`"$var"`, `"${items[@]}"`, `"$(cmd)"`) unless deliberate word-splitting is explicitly documented.
   - Insert `--` end-of-options markers before variable paths (`rm -rf -- "${TARGET_DIR:?}/stage"`, `mv -f -- "$tmp" "$dest"`) so filenames starting with `-` cannot inject CLI flags.
   - Validate non-empty critical directory variables with `${VAR:?error message}` before any recursive deletion or permission change.
3. **Use `mktemp`, `umask 077`, and Signal Traps**:
   - Allocate scratch files and directories exclusively via `mktemp` / `mktemp -d` under `"${TMPDIR:-/tmp}"`; never hardcode predictable `/tmp/app.tmp` paths (prevents symlink clobber attacks).
   - Register a single idempotent `cleanup()` function via `trap cleanup EXIT INT TERM` that removes temporary paths and releases `flock` descriptors without masking the original exit status.
4. **Perform Atomic File Mutations & Safe Path Traversal**:
   - Stage config or artifact updates into a temp file on the **same filesystem** as the destination, set exact `chmod`/`chown`, flush if critical, and swap atomically with `mv -f -- "$staged" "$target"`.
   - Iterate files with `find ... -print0 | while IFS= read -r -d '' path; do ... done` (or glob arrays with `shopt -s nullglob`) instead of parsing `ls` output.
5. **Sandbox `systemd` Units & Pass Static Gates**:
   - Drop root privileges via `DynamicUser=yes` or a dedicated non-login `User=`, and enable `NoNewPrivileges=yes`, `PrivateTmp=yes`, `ProtectSystem=strict`, `ProtectHome=yes`, `CapabilityBoundingSet=`, `MemoryMax=`, and explicit `ReadWritePaths=`.
   - Gate merges on `bash -n <script>` (or `sh -n`), `shellcheck -S warning -x <script>`, and `systemd-analyze verify` + `systemd-analyze security <unit>`.

## Quantitative & Structural Guardrails

- **Zero ShellCheck Warnings**: `shellcheck -S warning -x <script>` must exit `0` with `0` error/warning diagnostics (any rare `# shellcheck disable=SCxxxx` directive must state a 1-line rationale immediately above it).
- **100% Trap & `mktemp` Coverage**: Every script that creates temporary artifacts uses `mktemp` and registers `trap cleanup EXIT`; zero static `/tmp/<name>` literals.
- **Explicit Exit Codes**: Scripts return `0` on success, `2` on CLI usage/argument errors, `1` on runtime failures, and propagate child failure codes cleanly (`set -o pipefail`).
- **Systemd Exposure Score <= 2.5**: Every non-privileged service unit audited by `systemd-analyze security <unit>` targets `EXPOSURE <= 2.5` (`SAFE` / low `OK`) with explicit `TimeoutStartSec` and `TimeoutStopSec`.
- **Single-Instance Concurrency Lock**: Cron/timer jobs wrap execution in `flock -n` (non-blocking lockfile) so overlapping schedules exit cleanly without corrupting shared state.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Executing `eval` on untrusted or interpolated input, or piping remote scripts directly into a shell (`curl -sSL ... | bash`).
- **Strictly Forbidden**: Running unquoted recursive removal (`rm -rf $DIR/*`) or omitting `${VAR:?}` checks that can collapse to `rm -rf /` when a variable is unset.
- **Strictly Forbidden**: Parsing `ls` output in a `for f in $(ls ...)` loop or using unquoted `$@` / `$*` instead of `"$@"`.
- **Strictly Forbidden**: Leaving `chmod 777` on scripts/directories, embedding plaintext passwords on process command lines (visible in `ps aux` / `/proc/<pid>/cmdline`), or suppressing errors with blind `|| true` around mutating commands.
- **Strictly Forbidden**: Shipping `systemd` services as `User=root` without `ProtectSystem=strict`, `NoNewPrivileges=yes`, and bounded `MemoryMax` / `RestartSec`.

## Progressive References & Worked Example

- Defensive Bash/POSIX idioms, ShellCheck rule matrix & systemd sandboxing directives: [references/bash-posix-systemd-hardening.md](references/bash-posix-systemd-hardening.md)
- Complete worked example (atomic backup script + hardened systemd service/timer + verification): [examples/atomic-backup-systemd-timer.md](examples/atomic-backup-systemd-timer.md)

### Reference: ops-linux-shell-safety/bash-posix-systemd-hardening.md

# Bash, POSIX Shell & Systemd Hardening Reference

## 1. Strict Header Matrix (Bash vs. POSIX `/bin/sh`)

| Runtime | Required Shebang | Strict Header | Notes |
| --- | --- | --- | --- |
| Bash >= 4.4 | `#!/usr/bin/env bash` | `set -Eeuo pipefail; shopt -s inherit_errexit; IFS=$'\n\t'` | `inherit_errexit` prevents command substitutions `$(...)` from silently ignoring `-e` |
| Bash 3.2–4.3 (macOS/legacy) | `#!/usr/bin/env bash` | `set -Eeuo pipefail; IFS=$'\n\t'` | Avoid associative arrays (`declare -A`) and `mapfile` if macOS Bash 3.2 compatibility is required |
| POSIX `/bin/sh` (`dash`, `ash`, Alpine) | `#!/bin/sh` | `set -eu; IFS=$(printf ' \t\n')` | Zero `[[ ]]`, zero `pipefail`, zero arrays, zero `local -a` |

### `set -e` Subtle Pitfalls & Safe Patterns
- **Assignment + command substitution**: `local out="$(failing_cmd)"` masks the exit code because `local` returns `0`! Always separate declaration and assignment:
  ```bash
  local out
  out="$(failing_cmd)"
  ```
- **Arithmetic increment**: `(( count++ ))` evaluates to `0` when `count=0`, which causes `set -e` to abort with exit status `1`. Always write `count=$((count + 1))` or `(( ++count ))`.
- **Conditional checks**: Never inspect `$?` manually under `set -e`. Use `if cmd; then ... else ... fi` directly.

## 2. Quoting, Globs & Safe Argument Handling

| Hazard | Broken Pattern | Hardened Replacement |
| --- | --- | --- |
| Empty dir deletion | `rm -rf $BUILD_DIR/out` | `rm -rf -- "${BUILD_DIR:?BUILD_DIR is unset}/out"` |
| Filename starting with `-` | `cp $src $dst` | `cp -- "$src" "$dst"` |
| Spaces/newlines in paths | `for f in $(find . -name '*.log')` | `find . -type f -name '*.log' -print0 \| while IFS= read -r -d '' f; do ... done` |
| Forwarding CLI args | `exec /usr/bin/app $*` | `exec /usr/bin/app "$@"` |
| Empty glob literal | `for f in *.json; do` (runs once with literal `*.json`) | `shopt -s nullglob` (Bash) or `[ -e "$f" ] \|\| continue` (POSIX) |
| Secret exposure in `ps` | `curl -u "user:$PASS" ...` | Pass via `--netrc-file <(printf ...)` or `--config` fd with `umask 077` |

## 3. Atomic Write & Overlap-Safe Locking Pattern

1. **Same-filesystem staging**: `mktemp` inside `"$(dirname -- "$dest")/.tmp.XXXXXX"` guarantees `rename(2)` (`mv -f --`) is atomic and never falls back to cross-device copy-then-delete (`EXDEV`).
2. **Permissions before rename**: Run `chmod 0640 -- "$staged"` before `mv`, never after, so readers never observe a world-readable window.
3. **Preserve original exit code in traps**:
   ```bash
   cleanup() {
     local exit_code=$?
     if [[ -n "${WORK_DIR:-}" && -d "$WORK_DIR" ]]; then
       rm -rf -- "$WORK_DIR"
     fi
     exit "$exit_code"
   }
   trap cleanup EXIT INT TERM
   ```
4. **Non-blocking cron/timer lock**:
   ```bash
   exec 9>"/run/lock/db-archive.lock"
   flock -n 9 || { printf 'Already running; exiting cleanly.\n' >&2; exit 0; }
   ```

## 4. High-Priority ShellCheck Rules Reference

| Rule | Meaning | Mandatory Fix |
| --- | --- | --- |
| `SC2086` | Unquoted variable expansion (globbing & word splitting) | Double-quote `"$var"` |
| `SC2155` | Declare and assign separately (`local x=$(...)` hides rc) | Split `local x; x="$(...)"` |
| `SC2012` | Parsing `ls` instead of globs or `find` | Use `find -print0` or glob + `nullglob` |
| `SC2034` | Unused variable (often a typo in variable name) | Fix typo or remove dead variable |
| `SC2115` | `rm -rf "${var}/"` when `$var` may be empty | Use `${var:?}` guard |
| `SC2164` | `cd` without failure guard (`cd dir` continues if missing) | `cd -- "$dir" \|\| exit 1` |
| `SC2064` | Double-quoted trap expands variables at define time | Use single quotes `trap 'cleanup' EXIT` |

## 5. Systemd Service Hardening Directive Checklist

| Directive | Recommended Value | Kernel Protection Enforced |
| --- | --- | --- |
| `User=` / `DynamicUser=` | Dedicated user or `DynamicUser=yes` | Eliminates root UID 0 inside service |
| `NoNewPrivileges=` | `yes` | Blocks SUID/SGID binaries and capability escalation (`PR_SET_NO_NEW_PRIVS`) |
| `ProtectSystem=` | `strict` | Mounts entire filesystem read-only except explicit `ReadWritePaths=` |
| `ProtectHome=` | `yes` | Makes `/home`, `/root`, `/run/user` inaccessible |
| `PrivateTmp=` | `yes` | Isolates `/tmp` and `/var/tmp` in a private mount namespace |
| `PrivateDevices=` | `yes` | Replaces `/dev` with minimal pseudo-devices (`/dev/null`, `/dev/urandom`) |
| `ProtectKernelTunables=` | `yes` | Blocks writes to `/proc/sys` and `/sys` |
| `ProtectKernelModules=` | `yes` | Blocks kernel module loading (`CAP_SYS_MODULE`) |
| `ProtectControlGroups=` | `yes` | Mounts `/sys/fs/cgroup` read-only |
| `CapabilityBoundingSet=` | Empty (or minimal e.g. `CAP_NET_BIND_SERVICE`) | Strips all unneeded Linux capabilities |
| `RestrictAddressFamilies=` | `AF_UNIX AF_INET AF_INET6` (or `none`) | Blocks raw packet sockets (`AF_PACKET`, `AF_NETLINK`) |
| `SystemCallFilter=` | `@system-service` + `~@privileged @resources` | Seccomp-BPF syscall allowlist |
| `MemoryMax=` / `CPUQuota=` | e.g., `512M` / `50%` | Cgroup v2 blast-radius cap against runaway loops |
| `UMask=` | `0077` | Ensures newly created files are owner-only (`0600`/`0700`) |

## 6. Verification Command Sequence

```bash
bash -n scripts/archive-state.sh
shellcheck -S warning -x scripts/archive-state.sh
shfmt -i 2 -ci -d scripts/archive-state.sh
systemd-analyze verify /etc/systemd/system/state-archive.service /etc/systemd/system/state-archive.timer
systemd-analyze security state-archive.service
```

---

## Skill: ops-networking-dns-tls-debug (10-devops-cloud)

# Network, DNS, TLS & Reverse-Proxy Forensics

Isolate connectivity, handshake, routing, and proxy failures methodically across L3/L4, DNS, TLS, and HTTP layers using reproducible command-line evidence before altering firewall rules, certificates, or proxy blocks.

## Pre-Flight Inspection Gate

Before proposing any network, DNS, or proxy configuration patch:

1. **Pin Exact Failure Coordinates**: Capture exact source host/namespace, destination FQDN + port, protocol (`TCP`/`UDP`, `IPv4`/`IPv6`), HTTP method, exact error string (`NXDOMAIN`, `SERVFAIL`, `ECONNREFUSED`, `ETIMEDOUT`, `ERR_CERT_AUTHORITY_INVALID`, `502`/`504`), and timestamp.
2. **Map Every Hop in the Traffic Path**: Identify client -> DNS resolver -> CDN/WAF -> L4/L7 load balancer -> reverse proxy (Nginx/Envoy/HAProxy/Caddy) -> upstream socket so probes target each boundary independently.
3. **Check Local Resolver & Socket Baseline**: Inspect `/etc/resolv.conf` (`nameserver`, `search`, `options ndots`), listening sockets (`ss -tulpn`), and interface MTUs (`ip -br link`) before running external queries.

## Deterministic Execution Protocol

Walk the stack bottom-up; stop and isolate at the first failing layer (consult [references/layered-dns-tcp-tls-diagnostics.md](references/layered-dns-tcp-tls-diagnostics.md)):

1. **Layer 1 — DNS Authoritative & Resolver Isolation**:
   - Compare local stub resolver output against public/authoritative delegation via `dig +trace <fqdn>` and `dig @<authoritative-ns> <fqdn> A AAAA +noall +answer +ttlunits`.
   - Detect stale negative caching (SOA `MINIMUM`), CNAME loops, missing glue records, DNSSEC `SERVFAIL` (`dig +cd`), and container `ndots:5` search-domain amplification.
2. **Layer 2 — L3 Routing, IPv4/IPv6 Dual-Stack & Path MTU**:
   - Split dual-stack ambiguity immediately by probing `-4` and `-6` independently (`curl -4` vs `curl -6`, `ip route get <ip>`, `ip -6 route get <ip6>`).
   - Confirm socket reachability and local listener bind address (`ss -tulpn` checking `127.0.0.1` vs `0.0.0.0` vs `[::]`) and TCP retransmit/state anomalies (`ss -tanpi`).
   - Test Path MTU blackholes across VPN/GRE/WireGuard/VXLAN overlays with DF-bit pings (`ping -M do -s 1472 -c 3 <host>`, binary-searching down to `1360`–`1420`) when small packets succeed (`SYN/ACK`) while TLS `ServerHello` or large HTTP payloads stall.
3. **Layer 3 — TLS Handshake, SNI, ALPN & Certificate Chain**:
   - Run `openssl s_client -connect <ip>:443 -servername <fqdn> -alpn h2,http/1.1 -showcerts -verify_return_error </dev/null`.
   - Verify exact chain order (leaf -> intermediate(s), never root required), SAN coverage (including apex vs wildcard), `NotBefore`/`NotAfter` validity, negotiated TLS version (`TLSv1.3`/`TLSv1.2`), SNI routing when multiple vhosts share an IP, and ALPN protocol agreement (`h2` vs `http/1.1`, especially for gRPC).
4. **Layer 4 — HTTP Timing Breakdown & Reverse-Proxy / CORS Tracing**:
   - Measure per-phase latency with `curl -svI --resolve <fqdn>:443:<ip>` and `-w` timing metrics (`time_namelookup`, `time_connect`, `time_appconnect`, `time_starttransfer`, `time_total`, `http_version`).
   - Bypass CDN/LB directly against the origin IP (`--resolve`) to bisect proxy vs upstream faults.
   - Audit forwarding and CORS invariants: `Host`, `X-Forwarded-Proto`, `X-Forwarded-For` (rightmost trusted proxy), `Connection`/`Upgrade` for WebSockets, `OPTIONS` preflight returning `204` without hitting auth middleware, and `Vary: Origin` whenever echoing dynamic `Access-Control-Allow-Origin`.

## Quantitative & Structural Guardrails

- **Latency Phase Attribution**: Every timeout or slow-response diagnosis reports all four `curl -w` splits (`namelookup`, `connect`, `appconnect`, `starttransfer`) in milliseconds so DNS, TCP, TLS, and backend app latency are never conflated.
- **Full Certificate Chain & >= 14-Day Expiry Margin**: TLS endpoints must pass `openssl s_client -verify_return_error` with exit code `0`, zero missing intermediates, and SAN exact-match on both IPv4 and IPv6 backends.
- **Deterministic PMTU Ceiling**: Any encapsulated overlay link (WireGuard, IPSec, VXLAN, Geneve) must document effective MTU (e.g., `1420` or `1380`) and TCP MSS clamping (`MTU - 40` IPv4 / `MTU - 60` IPv6).
- **Proxy Timeout Hierarchy**: Upstream timeout budgets follow strict nesting: `client_timeout > edge_lb_idle_timeout > proxy_read_timeout > app_handler_deadline` (with upstream `keepalive_timeout` strictly longer than LB idle timeout by >= `5 s` to avoid `502` race resets).
- **CORS Preflight Purity**: `OPTIONS` preflight requests must return `204` in `< 50 ms` with explicit `Access-Control-Allow-Methods`, `Access-Control-Allow-Headers`, `Access-Control-Max-Age`, and `Vary: Origin` (never wildcard `*` paired with `Access-Control-Allow-Credentials: true`).

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Disabling certificate verification (`curl -k`, `NODE_TLS_REJECT_UNAUTHORIZED=0`, `verify=False`, `proxy_ssl_verify off`) as a "fix" for broken chains or SNI mismatches.
- **Strictly Forbidden**: Guessing between DNS, firewall, TLS, and app faults by blindly restarting proxies or flipping security groups without first capturing `dig`, `ss`, `openssl s_client`, and `curl -w` evidence.
- **Strictly Forbidden**: Publishing an `AAAA` record pointing to an unrouted or firewall-blocked IPv6 listener (triggering 250 ms–30 s fallback delays or hard failures on IPv6-first clients).
- **Strictly Forbidden**: Trusting client-supplied `X-Forwarded-For` leftmost IPs for rate limiting or allowlisting instead of stripping/re-appending at the trusted edge proxy.
- **Strictly Forbidden**: Setting Nginx/Envoy upstream `keepalive_timeout` shorter than the fronting ALB/NLB idle timeout (causes intermittent `502 Bad Gateway` on reused sockets).

## Progressive References & Worked Example

- Layered CLI probe matrix, TLS/SNI/ALPN verification & proxy timeout formulas: [references/layered-dns-tcp-tls-diagnostics.md](references/layered-dns-tcp-tls-diagnostics.md)
- Complete worked example (diagnosing intermittent 502 + TLS stall + CORS preflight failure): [examples/sni-chain-mtu-reverse-proxy-triage.md](examples/sni-chain-mtu-reverse-proxy-triage.md)

### Reference: ops-networking-dns-tls-debug/layered-dns-tcp-tls-diagnostics.md

# Layered DNS, TCP, TLS & Reverse-Proxy Diagnostics Reference

## 1. Bottom-Up Isolation Matrix

| Layer | Symptom Signature | Primary Probe Command | What Passing Looks Like |
| --- | --- | --- | --- |
| **DNS** | `NXDOMAIN`, `SERVFAIL`, stale IP, 5 s resolution spikes | `dig +trace <fqdn>` and `dig @<ns> <fqdn> A AAAA +stats` | Authoritative `NOERROR`, consistent `A`/`AAAA` across NS, query time `< 50 ms` |
| **L3 / IPv6** | Works on `-4`, hangs on `-6`, `ENETUNREACH` | `ip -6 route get <ip6>` and `curl -6 -v --max-time 5 https://<fqdn>` | Valid default route + immediate TCP `SYN-ACK` on both address families |
| **L3 PMTU** | Small pings & `SYN-ACK` work; TLS `ServerHello` or POST stalls | `ping -M do -s 1472 -c 3 <ip>` (step down: `1452`, `1420`, `1380`) | `0%` packet loss at payload `MTU - 28` (IPv4) or `MTU - 48` (IPv6) |
| **L4 Socket** | `ECONNREFUSED`, `502`, ephemeral port exhaustion | `ss -tulpn \| grep :<port>` and `ss -s` | Process listening on expected interface (`0.0.0.0` / `[::]`), healthy `TIME-WAIT`/`ESTAB` counts |
| **L6 TLS** | `unable to verify first certificate`, wrong CN/SAN, ALPN fail | `openssl s_client -connect <ip>:443 -servername <fqdn> -alpn h2,http/1.1 -showcerts -verify_return_error </dev/null` | `Verify return code: 0 (ok)`, expected leaf SAN + intermediate chain + ALPN |
| **L7 Proxy** | `502`/`504`, redirect loops (`301` -> `https`), CORS blocked | `curl -svI --resolve <fqdn>:443:<ip> -w @curl-fmt.txt https://<fqdn>/healthz` | Single hop timing breakdown isolates edge vs origin; clean headers & status |

## 2. Standard `curl -w` Phase-Timing Format

```bash
curl -sS -o /dev/null --http2 \
  -w 'ip=%{remote_ip} http=%{http_version} code=%{http_code} dns=%{time_namelookup}s tcp=%{time_connect}s tls=%{time_appconnect}s ttfb=%{time_starttransfer}s total=%{time_total}s\n' \
  https://api.example.com/v1/status
```

### Phase Delta Interpretation
- `dns > 0.200 s` (especially exact `5.000 s` multiples): UDP DNS packet loss, broken secondary nameserver in `/etc/resolv.conf`, or Kubernetes `ndots:5` multiplying queries by 5x–10x (mitigate with trailing dot or `ndots:2`).
- `tcp - dns > 0.300 s`: Cross-region routing, SYN packet drop in security group/NACL, or Happy Eyeballs RFC 8305 waiting on a blackholed `AAAA` address.
- `tls - tcp` stalls until timeout: Path MTU blackhole dropping fragmented `Certificate` handshake packets (> 1400 bytes), or firewall inspecting/dropping TLS 1.3 ClientHello.
- `ttfb - tls` high while direct `--resolve` to origin is fast: Reverse-proxy connection pool starvation, TLS renegotiation, or upstream keepalive mismatch.

## 3. TLS Certificate Chain, SNI & ALPN Verification Checklist

1. **Fullchain Bundle Order (RFC 8446)**: Serve `leaf.pem` first, followed immediately by `intermediate.pem`. Never ship the leaf alone (browsers may AIA-fetch intermediates, masking failures that break `curl`, Go, Node.js, and Python clients).
2. **SNI Routing**: On shared IPs hosting multiple domains, omit `-servername` vs include `-servername <fqdn>` in `openssl s_client` to confirm whether a default fallback certificate is accidentally being served.
3. **Expiry & SAN Inspection**:
   ```bash
   openssl s_client -connect api.example.com:443 -servername api.example.com </dev/null 2>/dev/null \
     | openssl x509 -noout -subject -issuer -dates -ext subjectAltName
   ```
4. **ALPN Protocol Negotiation**:
   - gRPC requires `ALPN protocol: h2`. If an L7 proxy downgrades backend connections to HTTP/1.1, gRPC fails with `RST_STREAM` / `HTTP status 464` or `400`.
   - WebSockets over HTTP/1.1 require `proxy_http_version 1.1`, `Upgrade: $http_upgrade`, and `Connection: "upgrade"`.

## 4. Keepalive & Timeout Nesting Rules (Preventing Random `502`s)

When an upstream server closes an idle keepalive connection at the exact millisecond the load balancer dispatches a new request down that socket, the LB returns `502 Bad Gateway` (`upstream prematurely closed connection`).

| Tier | Idle Keepalive Timeout | Request Read Timeout | Rule |
| --- | --- | --- | --- |
| Edge LB (e.g., AWS ALB) | `60 s` | `60 s` | Baseline idle window |
| Reverse Proxy (Nginx/Envoy) | `65 s` (`keepalive_timeout 65s`) | `55 s` (`proxy_read_timeout 55s`) | Keepalive > Edge LB (`+5 s`); read < Edge LB |
| App Server (Node/Go/Gunicorn) | `75 s` (`server.keepAliveTimeout = 75000`, `headersTimeout = 76000`) | `50 s` handler deadline | Keepalive > Proxy (`+10 s`); handler < Proxy |

## 5. Reverse-Proxy & CORS Header Invariants

| Header | Required Proxy Behavior | Common Bug |
| --- | --- | --- |
| `Host` | Pass original `$host` (or explicit upstream SNI host) | Proxy forwards upstream internal IP, breaking virtual host routing |
| `X-Forwarded-Proto` | Set unconditionally at TLS terminator (`$scheme`) | App sees `http`, enters infinite `301 -> https` redirect loop |
| `X-Forwarded-For` | Append at trusted edge; strip spoofed headers at perimeter | Client injects `X-Forwarded-For: 127.0.0.1` to bypass IP allowlist |
| `Access-Control-Allow-Origin` | Reflect allowlisted origin dynamically + send `Vary: Origin` | CDN caches response for Origin A and serves it to Origin B |
| `OPTIONS` Preflight | Return `204` with `Access-Control-Allow-Methods/Headers` | Auth middleware intercepts `OPTIONS` and returns `401`, blocking browser fetch |

---

## Skill: ops-serverless-edge-workers (10-devops-cloud)

# Serverless & Edge Runtime Engineering

Design V8 isolate edge workers and ephemeral FaaS functions that boot within strict millisecond budgets, never exhaust relational connection limits under fan-out spikes, process at-least-once events idempotently, and isolate tenant/auth cache keys cleanly.

## Pre-Flight Inspection Gate

Before writing or refactoring serverless/edge handlers or runtime manifests:

1. **Identify Exact Execution Sandbox & Quotas**: Inspect `wrangler.toml`, `serverless.yml`, `template.yaml` (SAM), `vercel.json`, or `next.config.*` to lock down exact runtime (`workerd` V8 isolate, AWS Lambda Node/Python/Rust, Vercel Edge), CPU vs wall-clock timeout ceilings, memory allocation, and concurrent outbound connection caps.
2. **Audit Bundle Footprint & Compatibility APIs**: Check dependency tree size and Node.js built-in usage; confirm whether WinterCG/Web Standard APIs (`fetch`, `crypto.subtle`, `ReadableStream`) are required instead of Node `fs`/`net`/`dns`.
3. **Map Stateful Backends & Invocation Trigger Semantics**: Classify every trigger (HTTP request, SQS/Cloudflare Queue batch, EventBridge, cron) as synchronous or at-least-once asynchronous, and verify how relational DBs or caches are reached across edge POPs.

## Deterministic Execution Protocol

Apply these platform-aware serverless controls (consult [references/edge-lambda-runtime-budgets.md](references/edge-lambda-runtime-budgets.md)):

1. **Crush Cold Starts & Isolate Startup Cost**:
   - Tree-shake ESM bundles aggressively (`esbuild`/`wrangler` bundling), import modular SDK subpaths (`@aws-sdk/client-dynamodb`, never v2 monolithic SDK), and lazy-load heavy parsers only on code paths that need them.
   - On AWS Lambda, hoist immutable SDK clients, JWKS caches, and compiled schemas to module scope for warm-container reuse; on Cloudflare Workers, never persist request-bound streams, `AbortController`s, or DB sockets in global module scope across requests.
2. **Pool Relational Connections Through Managed Gateways**:
   - Route PostgreSQL/MySQL traffic through **Cloudflare Hyperdrive**, **AWS RDS Proxy**, **PgBouncer (transaction mode)**, or stateless HTTP/WebSocket drivers (Neon serverless, Turso/libSQL, DynamoDB).
   - Never let 1,000 concurrent Lambda/Worker invocations open direct TLS TCP handshakes straight to a primary Postgres instance (`max_connections` exhaustion).
3. **Enforce CPU, Wall-Time, Memory & Background Work Ceilings**:
   - Set explicit `AbortSignal.timeout()` budgets shorter than the function/worker timeout so handlers return controlled `504` responses rather than hard platform kills.
   - Offload fire-and-forget audit logs, cache population, and metrics inside `ctx.waitUntil(...)` on edge workers (and flush OTel spans before Lambda handler return).
   - Right-size Lambda memory to the CPU inflection point (`1769 MB` = 1 full vCPU) and set `reservedConcurrency` to protect downstream backends from runaway fan-out.
4. **Guarantee Idempotent At-Least-Once Event Processing**:
   - Assume every SQS, EventBridge, SNS, or Cloudflare Queue message can arrive twice or out of order; enforce idempotency keys in DynamoDB/Postgres (`INSERT ... ON CONFLICT DO NOTHING` or conditional `attribute_not_exists`).
   - Enable partial batch failure reporting (`ReportBatchItemFailures` on Lambda SQS; per-message `msg.ack()` / `msg.retry()` on Cloudflare Queues) backed by a Dead-Letter Queue (`maxReceiveCount: 3–5`).
5. **Construct Leak-Free Deterministic Edge Cache Keys**:
   - Normalize cache keys by lowercasing host/path, sorting allowlisted query parameters, and stripping marketing noise (`utm_*`, `fbclid`, `gclid`) to maximize cache hit ratio.
   - Bypass public edge caches whenever `Authorization`, session `Cookie`, or `Set-Cookie` headers are present, or namespace private caches strictly with a verified tenant/role hash plus explicit `Vary` headers.

## Quantitative & Structural Guardrails

- **Cold-Start & Bundle Budgets**: Edge worker compressed bundle `<= 1 MB` (target `< 250 KB`, V8 startup `< 10 ms`); Lambda deployment artifact `<= 10 MB` zipped with cold-start P95 `< 400 ms` on Node.js/Python (`< 80 ms` on Rust/Go).
- **Zero Direct Unpooled RDBMS Fan-Out**: Every relational DB connection from Lambda/Workers uses RDS Proxy, Hyperdrive, PgBouncer transaction pooling, or an HTTP SQL gateway with per-query timeout `<= 5 s`.
- **Concurrency & Timeout Margins**: Every downstream `fetch`/RPC call carries a timeout at least `20%` below the outer invocation ceiling (e.g., `<= 8 s` inside a `10 s` Lambda), and every queue consumer sets explicit DLQ redrive (`maxReceiveCount <= 5`).
- **Cache Isolation Integrity**: `0` responses containing `Set-Cookie`, `Authorization`-derived PII, or `Cache-Control: private` may be written into shared edge `caches.default` keys.
- **Bounded Outbound Fan-Out**: Edge workers cap concurrent upstream `fetch()` calls at `<= 5` per request (staying beneath the Cloudflare Workers 6-simultaneous-connection limit).

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Storing mutable per-user data, open TCP sockets, or request-scoped promises in top-level global variables inside Cloudflare Workers or Vercel Edge isolates.
- **Strictly Forbidden**: Opening a fresh direct PostgreSQL/MySQL TLS connection per Lambda/Worker invocation without Hyperdrive, RDS Proxy, or transaction-mode connection pooling.
- **Strictly Forbidden**: Caching API responses by raw `request.url` when authentication headers or cookies alter response bodies (causing cross-tenant edge cache poisoning).
- **Strictly Forbidden**: Failing an entire SQS/Queue batch on one poison message instead of returning `batchItemFailures` / calling per-message `ack()` and `retry()`.
- **Strictly Forbidden**: Blocking HTTP responses on slow analytics/webhook flushes instead of using `ctx.waitUntil()` (edge) or async queue handoff (Lambda).

## Progressive References & Worked Example

- Edge/Lambda cold-start, pooling, quota ceilings & cache-key engineering matrix: [references/edge-lambda-runtime-budgets.md](references/edge-lambda-runtime-budgets.md)
- Complete worked example (Cloudflare Worker + Hyperdrive pooling + normalized Cache API + idempotent Queue consumer): [examples/cloudflare-worker-hyperdrive-cache.md](examples/cloudflare-worker-hyperdrive-cache.md)

### Reference: ops-serverless-edge-workers/edge-lambda-runtime-budgets.md

# Serverless & Edge Runtime Budgets Reference

## 1. Platform Runtime Ceilings & Execution Model Comparison

| Constraint | Cloudflare Workers (Paid) | AWS Lambda (Node.js 22 / ARM64) | Vercel Edge Runtime |
| --- | --- | --- | --- |
| **Execution Unit** | V8 Isolate (shared process, 0–5 ms cold start) | Firecracker MicroVM (100–600 ms cold start) | V8 Isolate (WinterCG subset) |
| **CPU vs. Wall Ceiling** | Up to `30 s` CPU (`10 ms` Free), wall time bounded by client/subrequest | `1 s` – `900 s` wall-clock timeout (API GW max `29 s`) | `25 s` initial byte stream (`300 s` total stream) |
| **Memory Allocation** | Fixed `128 MB` per isolate | `128 MB` – `10,240 MB` (`1,769 MB` = 1 full vCPU) | `128 MB` per isolate |
| **Outbound Connections** | Max `6` simultaneous open TCP/HTTP subrequests per invocation | Bound by ENI / NAT ports; reuse HTTP keep-alive | Standard `fetch`, bounded by subrequest limits |
| **Global State Safety** | Read-only constants only; never share I/O handles across requests | Safe to hoist stateless SDK clients & connection pools across warm invocations | Read-only constants only; zero disk `/tmp` |
| **Background Post-Response** | `ctx.waitUntil(promise)` | Freeze occurs immediately on return; use SQS or Lambda Extensions | `waitUntil(promise)` (`@vercel/functions`) |
| **Bundle Limit** | `10 MB` compressed (`3 MB` Free); target `< 1 MB` | `50 MB` zip (`250 MB` unzipped) or `10 GB` container | `1 MB` – `4 MB` depending on plan |

## 2. Database Connection Pooling Strategy Matrix

| Database Backend | Cloudflare Workers | AWS Lambda | Critical Pitfall to Avoid |
| --- | --- | --- | --- |
| **PostgreSQL (RDS / Self-hosted)** | **Cloudflare Hyperdrive** (edge TLS termination + regional connection pool + query caching) | **AWS RDS Proxy** or **PgBouncer (transaction mode)** | Session-level `PREPARE` statements or `SET search_path` leak across transaction-pooled clients (`prepare: false`) |
| **Serverless Postgres (Neon / Supabase)** | `@neondatabase/serverless` over HTTP/WS or Hyperdrive | `@neondatabase/serverless` or Supavisor transaction pooler (`:6543`) | Opening WebSocket pool globally in Workers breaks across isolated requests |
| **MySQL / PlanetScale** | Hyperdrive or `@planetscale/database` (HTTP fetch) | RDS Proxy + `mysql2` pool (`connectionLimit: 1–2` per Lambda) | Setting `connectionLimit: 20` inside Lambda multiplies to `20,000` connections at 1,000 concurrency |
| **DynamoDB / Upstash Redis / D1** | Native HTTP/binding (`env.DB`, Upstash REST) | `@aws-sdk/client-dynamodb` with HTTP keep-alive enabled | Missing explicit `AbortSignal.timeout()` causes hung invocations |

## 3. Cold-Start Minimization Checklist

1. **AWS Lambda Architecture**: Default to `arm64` (Graviton2/3) — 20% lower per-GB-second cost and faster Node.js/Python/Rust execution than `x86_64`.
2. **Modular Tree-Shaking**: Bundle with `esbuild --bundle --minify --platform=node --target=node22 --format=esm` (`index.mjs`), excluding unused AWS SDK services and heavy dev-only type/validation suites.
3. **Provisioned Concurrency vs. Lazy Init**: Only enable Provisioned Concurrency for user-facing sync endpoints with strict P99 `< 150 ms` SLAs; fix bundle bloat first so cold starts stay `< 300 ms` natively.
4. **TCP/TLS Reuse in Lambda**: Set `AWS_NODEJS_CONNECTION_REUSE_ENABLED=1` (or AWS SDK v3 default keep-alive `NodeHttpHandler`) so warm invocations skip repeated TLS handshakes.

## 4. Idempotent Event Consumer Rules (At-Least-Once Delivery)

| Queue / Bus | Partial Batch Pattern | Deduplication Guard | DLQ Configuration |
| --- | --- | --- | --- |
| **AWS SQS -> Lambda** | Enable `FunctionResponseTypes: ["ReportBatchItemFailures"]`; return `{ batchItemFailures: [{ itemIdentifier }] }` | Conditional DynamoDB `PutItem` (`attribute_not_exists(eventId)`) with TTL `7 days` | `maxReceiveCount: 4`, `VisibilityTimeout >= 6 * LambdaTimeout` |
| **Cloudflare Queues** | Call `msg.ack()` per succeeded message and `msg.retry({ delaySeconds })` per transient failure | Postgres `INSERT INTO processed_events ... ON CONFLICT (event_id) DO NOTHING RETURNING event_id` | Configure `dead_letter_queue` + `max_retries = 4` in `wrangler.toml` |
| **EventBridge / Webhooks** | Acknowledge HTTP `200` only after durable enqueue or transactional dedupe insert | Store provider `event_id` unique constraint inside same DB transaction as state mutation | Replay archive enabled; alert when DLQ depth `> 0` |

## 5. Edge Cache Key Normalization Rules

1. **Allowlist Query Parameters**: Never hash arbitrary query strings (`?utm_source=...&fbclid=...` destroys hit ratio). Reconstruct canonical URL using only explicit allowlisted parameters sorted alphabetically.
2. **Mandatory Bypass Conditions**: Skip `caches.default.match()` and `caches.default.put()` whenever:
   - `request.method !== 'GET'` (and `'HEAD'`)
   - `request.headers.has('authorization')` or session `cookie` is present
   - Origin response contains `Set-Cookie`, `Cache-Control: no-store`, or `Cache-Control: private`
3. **Stale-While-Revalidate Pattern**: Emit `Cache-Control: public, max-age=30, s-maxage=120, stale-while-revalidate=600` alongside explicit `ETag` and `Vary: Accept-Encoding` so edge nodes serve stale hits in `< 5 ms` while refreshing asynchronously via `ctx.waitUntil()`.

## 6. Lambda Concurrency, Throttling & Memory Tuning Matrix

| Workload Profile | Memory Target | Concurrency Setting | Why |
| --- | --- | --- | --- |
| I/O-bound REST API proxy | `512 MB` – `1024 MB` | Reserved cap protecting downstream RDS (`<= 80%` pool capacity) | Prevents traffic burst from exhausting DB or NAT Gateway ports |
| CPU-bound JSON/crypto/image transform | `1769 MB` (`1 vCPU`) or `3538 MB` (`2 vCPU`) | Unreserved or burst-capped | Higher memory halves wall duration, often **lowering** total GB-second cost |
| Latency-critical synchronous checkout (`P99 < 150 ms`) | `1769 MB` (`arm64`) | Provisioned Concurrency sized to P90 baseline + Application Auto Scaling | Eliminates cold-start tail latency during flash-sale ramps |
| SQS batch worker (`batchSize=10`) | `512 MB` – `1024 MB` | `MaximumConcurrency` on Event Source Mapping (`2` – `1000`) | Caps downstream concurrency without wasting account-wide reserved pool |

## 7. Pre-Deploy Verification Command Sequence

```bash
# Cloudflare Workers: verify compressed upload stays < 1 MB and dry-run bindings
npx wrangler deploy --dry-run --outdir dist

# AWS Lambda: inspect zipped artifact size (< 10 MB) and ESM bundle integrity
npx esbuild src/handler.ts --bundle --minify --platform=node --target=node22 --format=esm --outfile=dist/index.mjs
ls -lh dist/index.mjs

# Verify AWS SQS partial-batch response mode & DLQ redrive policy
aws lambda list-event-source-mappings --function-name catalog-consumer \
  --query 'EventSourceMappings[].{UUID:UUID,RespTypes:FunctionResponseTypes,MaxConc:ScalingConfig.MaximumConcurrency}'
```

---

## Skill: ops-finops-cost-optimization (10-devops-cloud)

# Cloud FinOps & Infrastructure Cost Engineering

Reduce unit infrastructure spend (`$/1k requests`, `$/tenant`, `$/TB stored`) without degrading SLOs by grounding every change in 14–30 day utilization percentiles, data-transfer topology, storage access histograms, and automated spend guardrails.

## Pre-Flight Inspection Gate

Before recommending instance downgrades, commitment purchases, or lifecycle deletions:

1. **Pull 30-Day Billing & Usage Baseline**: Inspect Cost & Usage Reports (AWS CUR / FOCUS export, GCP BigQuery billing, Azure Cost Management) segmented by service, account/project, usage type (`NatGateway-Bytes`, `DataTransfer-Regional-Bytes`, `BoxUsage`), and cost-allocation tags.
2. **Capture Peak & P95/P99 Utilization Telemetry**: Read >= 14 days (prefer 30 days to cover month-end batch jobs) of CPU, memory, disk IOPS, network throughput, and DB connection counts before resizing any tier.
3. **Verify Contractual Commitments & DR Constraints**: Check active Savings Plans, Reserved Instances, Committed Use Discounts, compliance retention windows, and Multi-AZ HA requirements so optimizations do not strand existing commitments or violate RPO/RTO SLAs.

## Deterministic Execution Protocol

Work in priority order from highest risk-free ROI to architectural redesign (consult [references/cloud-finops-unit-economics-matrix.md](references/cloud-finops-unit-economics-matrix.md)):

1. **Enforce Mandatory Cost-Allocation Tagging Hygiene**:
   - Standardize five required keys (`env`, `service`, `owner`, `cost-center`, `managed-by`) via IaC `default_tags` and organization tag policies/SCPs, then activate them as billing allocation tags.
   - Attribute shared cluster/database costs proportionally using Kubernetes pod CPU/memory requests or tenant query volume rather than dumping spend into an unallocated bucket.
2. **Sweep Idle & Orphaned Resources**:
   - Identify and reclaim `available` (unattached) EBS/Persistent Disk volumes, unassociated Elastic IPs, obsolete snapshots beyond retention policy, zero-request load balancers, and non-production clusters running 24/7 (schedule 12x5 start/stop for ~64% non-prod savings).
3. **Eliminate Avoidable NAT Gateway & Cross-AZ Egress Charges**:
   - Attach **VPC Gateway Endpoints** (`$0/GB`) for S3 and DynamoDB so private-subnet object traffic bypasses NAT Gateways (`$0.045/GB` processing fee).
   - Enable topology-aware routing (Kubernetes `TrafficDistribution: PreferClose`, AZ-local read replicas) to cut cross-AZ east-west transfer (`$0.02/GB` round-trip) and place a CDN/Origin Shield in front of public object buckets (`$0.09/GB` direct egress).
4. **Apply Storage Lifecycle Tiering & Volume Modernization**:
   - Migrate legacy EBS `gp2` volumes to `gp3` (~20% flat per-GB savings with independent baseline `3,000 IOPS` and `125 MB/s` throughput).
   - Enforce S3/GCS lifecycle policies on every bucket: `AbortIncompleteMultipartUpload` at `7 days`, noncurrent version expiration (`30–90 days`), and transitions to Intelligent-Tiering or Standard-IA (`>= 128 KB`, `>= 30 days`) -> Glacier Instant/Deep Archive matching actual read frequency.
5. **Right-Size Compute/DB Tiers & Layer Commitments Safely**:
   - Downsize instances with 30-day `P95 CPU < 20%` and `P95 RAM < 40%`; migrate stateless x86 workloads and RDS instances to ARM64 Graviton (`m7g`/`c7g`/`db.r7g`) for ~18–22% direct price-performance gain.
   - Purchase 1-year Compute Savings Plans / CUDs **only after** right-sizing, targeting `70%–80%` of steady trough baseline so scaling down never creates unused commitment waste.
6. **Deploy Multi-Threshold Budgets & Anomaly Alerts**:
   - Configure forecasted + actual budget alerts at `50%`, `80%`, and `100%` of monthly ceiling alongside automated daily Cost Anomaly Detection (`> 20%` or `> $100` daily delta routed to SNS/Slack/PagerDuty).

## Quantitative & Structural Guardrails

- **Tagging Coverage >= 95%**: At least `95%` of monthly taggable cloud spend carries valid `env`, `service`, `owner`, and `cost-center` labels; untagged resources fail CI IaC policy checks.
- **Evidence-Backed Right-Sizing**: Every compute/RDS resize cites 14–30 day `P95` and `P99` CPU/memory/IOPS headroom (`>= 30%` post-resize peak safety buffer) and estimated monthly delta in USD.
- **Zero NAT-Routed S3/DynamoDB Traffic**: Every private VPC routing table accessing S3 or DynamoDB includes free VPC Gateway Endpoints; NAT processing charges represent `< 5%` of total network bill.
- **Mandatory Bucket Lifecycle Hygiene**: 100% of object buckets define `AbortIncompleteMultipartUpload <= 7 days` and explicit retention/transition rules for noncurrent versions and cold logs.
- **Commitment Utilization Ceiling**: Savings Plans / RIs cover `70%–80%` of post-rightsizing trough spend (never `> 90%`) and maintain `>= 95%` monthly utilization.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Purchasing 3-year All-Upfront Reserved Instances or Savings Plans before completing right-sizing and architecture stabilization.
- **Strictly Forbidden**: Resizing stateful production databases using 24-hour average CPU while ignoring month-end batch spikes, connection ceilings, or disk IOPS bursts.
- **Strictly Forbidden**: Transitioning millions of tiny objects (`< 128 KB`) to S3 Standard-IA or Glacier (per-object transition fees and 128 KB minimum billable size increase total spend).
- **Strictly Forbidden**: Routing high-volume S3/ECR/container-image pulls through paid NAT Gateways instead of VPC Gateway/Interface Endpoints or pull-through caches.
- **Strictly Forbidden**: Deleting unattached volumes or snapshots without first checking snapshot lineage, DR compliance retention tags, and taking a final safety snapshot.

## Progressive References & Worked Example

- Unit-economics formulas, storage tiering break-even math & right-sizing decision matrix: [references/cloud-finops-unit-economics-matrix.md](references/cloud-finops-unit-economics-matrix.md)
- Complete worked example (AWS SaaS $18.4k -> $10.9k/mo FinOps audit, Terraform fixes & verification): [examples/aws-egress-tiering-rightsizing-audit.md](examples/aws-egress-tiering-rightsizing-audit.md)

### Reference: ops-finops-cost-optimization/cloud-finops-unit-economics-matrix.md

# Cloud FinOps Unit-Economics & Optimization Decision Matrix

## 1. FinOps Prioritization Order (Risk-Adjusted ROI)

| Priority | Lever | Typical Monthly Savings | Risk Profile | Verification Signal |
| --- | --- | --- | --- | --- |
| **P1** | Idle sweeps (unattached EBS, orphaned EIPs, zombie LBs, stale snapshots) | `5%–15%` | Very Low | Zero attachment/request telemetry for `>= 14 days` |
| **P2** | Storage modernization (`gp2` -> `gp3`, abort multipart uploads, log retention caps) | `15%–40%` of storage bill | Very Low | Elastic Volume modification online; zero downtime |
| **P3** | VPC Gateway Endpoints (S3/DynamoDB) + NAT/cross-AZ traffic localization | `30%–85%` of data transfer bill | Low | `NatGateway-Bytes` & `DataTransfer-Regional-Bytes` drop in CUR |
| **P4** | Non-prod scheduling (`12h x 5d` vs `24h x 7d`) | `~64%` on dev/staging compute | Low | Staging clusters scale to `0` nightly & weekends |
| **P5** | Telemetry-backed right-sizing + ARM64 Graviton (`m7g`/`c7g`/`db.r7g`) | `20%–45%` of compute/DB bill | Medium | Load-tested ARM64 image + 30-day P99 headroom `>= 30%` |
| **P6** | 1-Year Compute Savings Plans / CUDs (`70%–80%` steady trough) | `25%–35%` on residual compute | Medium | Applied strictly **after** P1–P5 complete |

## 2. Object Storage Tiering Break-Even & Minimum Object Size Rules (AWS S3 Reference)

| Storage Class | Approx. `/GB-mo` | Min Billable Object Size | Min Storage Duration | Best Fit & Trap Warning |
| --- | --- | --- | --- | --- |
| **S3 Standard** | `$0.023` | None | None | Hot objects (`< 30 days`) or tiny files (`< 128 KB`) |
| **S3 Intelligent-Tiering** | `$0.023` -> `$0.0125` -> `$0.004` + `$0.0025/1k objs` | Objects `< 128 KB` stay in Frequent Access (no monitoring fee) | None | Unknown/unpredictable access patterns; zero retrieval fees |
| **S3 Standard-IA** | `$0.0125` | `128 KB` | `30 days` | Predictably cold backups/exports read `< 1x/mo`; **trap**: small objects billed at `128 KB` each |
| **Glacier Instant Retrieval** | `$0.004` | `128 KB` | `90 days` | Quarterly compliance archives needing millisecond reads |
| **Glacier Deep Archive** | `$0.00099` | `40 KB` metadata overhead | `180 days` | Multi-year regulatory retention (`12–48 h` restore SLA) |

### Critical Lifecycle Rules Every Bucket Needs
1. **Multipart Abort**: `AbortIncompleteMultipartUpload` after `7 days` (failed uploads silently accrue Standard storage forever and are invisible in normal object listings).
2. **Noncurrent Versions**: Versioned buckets must set `NoncurrentVersionExpiration` (e.g., `30–90 days`) and `NewerNoncurrentVersions` cap (e.g., keep `3` prior versions).
3. **Log Retention**: CloudWatch Logs / Cloud Logging defaults to *Never Expire* — set explicit retention (`14 days` non-prod, `30–90 days` prod hot logs, export long-term audit logs to compressed Parquet/S3 Glacier).

## 3. Data Transfer & Egress Cost Traps

| Traffic Path | Approximate Unit Cost | Remediation Lever |
| --- | --- | --- |
| Private subnet -> S3/DynamoDB via **NAT Gateway** | `$0.045/GB` + `$32/mo` per NAT | Add **VPC Gateway Endpoint** (`$0/GB`, `$0/hr`) |
| Private subnet -> ECR/SSM/Logs via NAT Gateway | `$0.045/GB` | Break-even for VPC Interface Endpoint (`~$7.20/mo/AZ` + `$0.01/GB`) is `> 206 GB/mo/AZ` |
| Cross-AZ pod/DB replication/cache traffic | `$0.01/GB` out + `$0.01/GB` in = `$0.02/GB` | K8s `trafficDistribution: PreferClose`, AZ-pinned Kafka consumers/Redis read replicas |
| Direct S3/EC2 egress to public internet | `$0.09/GB` | Front with CloudFront (free S3-to-CF origin transfer + lower edge tier pricing) |

## 4. Compute & Database Right-Sizing Thresholds (30-Day Telemetry Window)

| Metric Signal (30-Day Window) | Action | Safety Gate |
| --- | --- | --- |
| `P95 CPU < 20%` AND `P95 Memory < 40%` | Step down 1 size (`2xlarge` -> `xlarge`) | Post-change `P99` peak must remain `<= 70%` |
| `P95 CPU < 5%` AND `NetworkIn+Out < 5 MB/day` | Candidate for decommissioning or serverless/Lambda | Confirm with service `owner` tag + `7-day` stop test before terminate |
| `x86_64` stateless app / Postgres / Redis | Benchmark & migrate to Graviton (`c7g`/`m7g`/`db.r7g`) | Multi-arch container manifest (`linux/amd64,linux/arm64`) validated in staging |
| RDS Storage `io1`/`io2` with `< 3,000 P99 IOPS` | Migrate to `gp3` (`3,000` free baseline IOPS) | Check `ReadIOPS + WriteIOPS` P99 and latency SLO |

## 5. Mandatory Tagging Taxonomy & FOCUS Alignment

| Tag Key | Allowed Pattern / Example | Purpose |
| --- | --- | --- |
| `env` | `prod`, `staging`, `dev`, `sandbox` | Separates production COGS from R&D spend & enables auto-shutdown policies |
| `service` | `checkout-api`, `ingest-worker`, `search-index` | Maps cost to exact unit-economics denominator (`$/1k checkouts`) |
| `owner` | `team-payments` (group alias, never individual email) | Routes anomaly alerts & idle-sweep notifications durably |
| `cost-center` | `cc-4200-platform` | Finance ledger & showback/chargeback reconciliation |
| `managed-by` | `terraform`, `helm`, `cdk` | Flags manual ClickOps drift during weekly audits |

---

## Skill: ops-secrets-rotation-vault (10-devops-cloud)

# Secrets Lifecycle, Vault Dynamic Leases & Zero-Downtime Rotation

Eliminate long-lived static credentials and plaintext `.env` sprawl by enforcing dual-active key overlap windows, automated short-TTL dynamic database leases, KMS envelope encryption, and encrypted-at-rest GitOps workflows.

## Pre-Flight Inspection Gate

Before rotating credentials, migrating secrets stores, or provisioning Vault/KMS policies:

1. **Inventory Every Secret Class & Blast Radius**: Classify each secret as **Dynamic DB/Cloud Credential** (Vault DB engine / OIDC STS), **Symmetric/Asymmetric Signing Key** (JWT/HMAC/webhook key ring), **Third-Party API Token** (dual-slot rotation), or **Data-At-Rest Master Key** (KMS CMK + DEK).
2. **Measure Consumer Cache & Token TTLs**: Determine the maximum client cache lifetime (`refreshInterval`, in-memory JWKS cache, DB connection pool max-lifetime) and longest in-flight token expiry so overlap windows strictly exceed `2 * max(token_ttl, cache_ttl)`.
3. **Audit Current Secret Transport & Disk Footprint**: Check whether secrets are currently baked into container images, committed in `.env` files, passed in process argv, or synced via External Secrets Operator / Vault Agent tmpfs mounts.

## Deterministic Execution Protocol

Execute these zero-downtime secret lifecycle controls (consult [references/zero-downtime-rotation-envelope-crypto.md](references/zero-downtime-rotation-envelope-crypto.md)):

1. **Enforce Dual-Active Rotation Overlap (Never Single-Slot Cutover)**:
   - For signing keys (HMAC/JWT/webhooks), publish an ordered key ring keyed by `kid` (`vN` active signer, `[vN, vN-1]` accepted verifiers). Promote `vN` for verification first, switch signing to `vN` after all replicas observe it, wait `>= 2 * max_token_ttl`, and only then retire `vN-1`.
   - For database/service accounts in AWS Secrets Manager, implement the 4-stage idempotent rotation protocol (`createSecret` -> `setSecret` -> `testSecret` -> `finishSecret`) using alternating user slots or `AWSPENDING` / `AWSCURRENT` / `AWSPREVIOUS` staging labels.
2. **Replace Static DB Passwords with Short-TTL Vault Dynamic Leases**:
   - Configure the Vault `database` secrets engine with per-service roles (`default_ttl="1h"`, `max_ttl="24h"`) so every pod/worker instance receives a unique ephemeral SQL user auto-dropped by Vault when its lease expires.
   - Authenticate workloads via platform identity (Kubernetes ServiceAccount JWT, AWS IAM auth, GCP GCE/OIDC) rather than static Vault tokens; renew leases automatically via Vault Agent or External Secrets Operator and explicitly revoke on graceful shutdown.
3. **Apply KMS Envelope Encryption for Sensitive Application Records**:
   - Keep master Key Encryption Keys (KEKs) non-exportable inside AWS KMS / GCP KMS / Vault Transit with automatic annual CMK rotation enabled.
   - Request a unique 256-bit Data Encryption Key (DEK) per record/tenant batch (`GenerateDataKey`), encrypt locally with AES-256-GCM + unique 96-bit nonce + authenticated additional data (`AAD` binding `tenant_id` and `record_id`), store `{key_version, encrypted_dek, nonce, ciphertext, tag}`, and zeroize the plaintext DEK buffer immediately.
4. **Encrypt GitOps Secrets with SOPS & Inject via Memory-Only Volumes**:
   - Encrypt repository manifests with Mozilla SOPS backed by KMS or `age` keys using `.sops.yaml` `encrypted_regex: '^(data|stringData|password|token|secret)$'` so structural keys remain diffable while values stay encrypted.
   - Mount runtime secrets on `tmpfs` (`/run/secrets/`, mode `0400`, owned by non-root UID) or inject via runtime SDK—never write decrypted `.env` files to persistent disks, Docker layers, or CI build artifacts.

## Quantitative & Structural Guardrails

- **Zero Plaintext `.env` in Git or Images**: `0` unencrypted `.env`, `.pem`, or key files tracked in Git or copied into container layers; enforce `.gitignore` + pre-commit secret scanner + SOPS policy gate.
- **Overlap Window Mathematical Floor**: Every dual-key rotation enforces `overlap_duration >= 2 * max(token_ttl, secret_cache_ttl)` so zero legitimate requests fail with `401`/`403` during key rollout.
- **Dynamic Credential TTL Ceilings**: Dynamic DB leases set `default_ttl <= 4h` and `max_ttl <= 24h`; temporary cloud STS tokens via OIDC cap session duration at `<= 1h`; static third-party tokens rotate on a `<= 90-day` schedule.
- **Mandatory Key Version Metadata (`kid`)**: 100% of signed tokens and envelope-encrypted ciphertexts embed an explicit `kid` / `key_version` header so decryption and verification resolve deterministically in `O(1)` without brute-force trial loops.
- **Strict Audit & Redaction Hygiene**: Audit logs record `accessor_id`, `role`, `secret_path`, `lease_id`, and `event_type` with `0` plaintext secret values ever written to stdout, traces, or error messages.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Rotating a shared database password or HMAC signing key in-place without an active `current + previous` overlap window (causes immediate cluster-wide auth outages).
- **Strictly Forbidden**: Storing static Vault root tokens, long-lived cloud IAM user access keys, or unencrypted `.env` files inside Git repositories, CI variables with unmasked logs, or Docker image layers.
- **Strictly Forbidden**: Sharing one static database superuser credential across multiple microservices instead of issuing per-service least-privilege dynamic Vault roles.
- **Strictly Forbidden**: Reusing an AES-GCM nonce with the same DEK, omitting `AAD` context binding in envelope encryption, or caching plaintext DEKs indefinitely on disk.
- **Strictly Forbidden**: Skipping the `testSecret` verification step before promoting `AWSPENDING` to `AWSCURRENT` in automated rotation Lambdas.

## Progressive References & Worked Example

- Dual-active rotation state machine, Vault DB engine, KMS envelope crypto & SOPS rules: [references/zero-downtime-rotation-envelope-crypto.md](references/zero-downtime-rotation-envelope-crypto.md)
- Complete worked example (Vault dynamic Postgres role + dual-key HMAC verifier + SOPS config): [examples/vault-dynamic-db-dual-key-rotation.md](examples/vault-dynamic-db-dual-key-rotation.md)

### Reference: ops-secrets-rotation-vault/zero-downtime-rotation-envelope-crypto.md

# Zero-Downtime Rotation, Vault Dynamic Leases & Envelope Crypto Reference

## 1. Dual-Active Key Rotation State Machine

Never swap a signing or API key in one atomic step across distributed replicas. Follow this 4-phase overlap window where `T_overlap >= 2 * max(token_ttl, cache_refresh_interval)`:

| Phase | Signer Key | Accepted Verifier Keys | Exit Condition to Advance |
| --- | --- | --- | --- |
| **Phase 0 (Steady)** | `v1` | `[v1]` | Rotation schedule or incident trigger fires |
| **Phase 1 (Publish Verify)** | `v1` | `[v1, v2]` | `100%` of running replicas have pulled `v2` (`> 2 * cache_refresh_interval`) |
| **Phase 2 (Promote Signer)** | `v2` | `[v2, v1]` | All new tokens/signatures carry `kid="v2"`; wait `>= 2 * max_token_ttl` |
| **Phase 3 (Retire Old)** | `v2` | `[v2]` | Zero `v1` verification hits observed in metrics over trailing window; revoke `v1` |

### AWS Secrets Manager 4-Step Idempotent Rotation Contract
1. `createSecret`: Generate new candidate secret keyed by `ClientRequestToken` and attach staging label `AWSPENDING` (skip if `AWSPENDING` already exists for this token).
2. `setSecret`: Apply the `AWSPENDING` credential to the target database/service (using an alternating dual-user slot `svc_app_a` / `svc_app_b` so `AWSCURRENT` stays valid for live connections).
3. `testSecret`: Open a fresh connection to the target service using **only** `AWSPENDING` and run a real least-privilege read/write check.
4. `finishSecret`: Atomically move `AWSCURRENT` to the new version (AWS automatically moves prior `AWSCURRENT` to `AWSPREVIOUS`).

## 2. HashiCorp Vault Auth & Dynamic Database Engine Matrix

| Workload Runtime | Vault Auth Method | Secret Engine | Lease Renewal Mechanism |
| --- | --- | --- | --- |
| Kubernetes Pod | `auth/kubernetes` (projected short-lived SA JWT) | `database/creds/<role>` | Vault Agent Sidecar Injector (`tmpfs` `/vault/secrets`) or VSO (`VaultDynamicSecret`) |
| AWS EC2 / ECS / Lambda | `auth/aws` (IAM STS `GetCallerIdentity` signed request) | `database/creds/<role>` + `transit/` | Runtime SDK lease renewer at `75%` of `lease_duration` |
| GitHub Actions / CI | `auth/jwt` (OIDC `sub` claim locked to repo + env) | `aws/sts/<role>` (short-lived) | Single-job TTL `<= 15m`, zero static repo secrets |
| Bare-metal systemd host | `auth/approle` (wrapped `secret_id` delivered at boot, single-use) | `pki_int/issue/<role>` + `database/` | Vault Agent daemon templating to `0400` tmpfs + `SIGHUP` reload |

### Dynamic Database Connection Pool Synchronization Rule
When Vault issues a dynamic Postgres/MySQL user with `default_ttl = 1h`:
- Set application connection pool `maxConnLifetime <= 45m` (`75%` of lease TTL) so stale pooled connections close naturally before lease expiration.
- Configure Vault Agent / SDK to fetch fresh credentials upon reaching `2/3` of `max_ttl` (`16h` on a `24h` max) and trigger graceful pool recycle (new connections open with new dynamic user while old transactions drain).

## 3. KMS Envelope Encryption Wire Format & Rules

| Field | Size / Format | Security Requirement |
| --- | --- | --- |
| `kms_key_id` / `key_version` | ARN / integer version | Identifies exact KEK for deterministic `Decrypt(encrypted_dek)` |
| `encrypted_dek` | KMS ciphertext blob (Base64) | Generated via `kms:GenerateDataKey(KeySpec="AES_256")`; never store plaintext DEK |
| `nonce` | `12 bytes` (`96 bits`) CSPRNG | Strictly unique per `(DEK, message)` pair; rotate DEK well before `2^32` encryptions |
| `aad` (Context Binding) | Canonical JSON/UTF-8 (`tenant_id:record_id:field`) | Passed to both KMS `EncryptionContext` and AES-256-GCM AAD to prevent ciphertext transplant attacks |
| `ciphertext` + `auth_tag` | Variable + `16 bytes` (`128 bits`) | Verify auth tag before exposing any decrypted bytes; zeroize plaintext DEK buffer in `finally` |

## 4. SOPS GitOps Configuration Rules (`.sops.yaml`)

1. **Scope `encrypted_regex` Precisely**: Encrypt only sensitive leaf keys (`^(data|stringData|password|secret|token|dsn|webhook_secret)$`) so `git diff` still shows Kubernetes metadata, labels, and key additions cleanly.
2. **Enforce Separate KMS Keys per Environment**: Never share one KMS key or `age` identity between `dev` and `prod` paths (`path_regex: ^clusters/prod/.*\.enc\.yaml$`).
3. **Never Commit Decrypted Output**: Decrypt strictly in-memory inside ArgoCD/Flux KSOPS/Helm-Secrets controller or onto `tmpfs` (`chmod 0400`) during deploy; add `*.dec.yaml`, `.env`, and `.env.*` (except `.env.example`) to `.gitignore`.

## 5. Verification & Audit Checklist

```bash
# Confirm Vault audit device is enabled (never run production Vault without audit log)
vault audit list

# Verify SOPS file contains zero plaintext values under data/stringData
sops -d clusters/prod/db-secret.enc.yaml >/dev/null && grep -E "ENC\[AES256_GCM" clusters/prod/db-secret.enc.yaml

# Verify runtime secret mount is tmpfs with strict 0400 mode
findmnt -n -o FSTYPE,OPTIONS /run/secrets && stat -c '%a %U:%G %n' /run/secrets/*
```

