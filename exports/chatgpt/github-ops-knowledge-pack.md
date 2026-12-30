# OmniBoost v2.0.0 — Knowledge Pack (github-ops)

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

## Skill: gh-pr-reviewer (02-github-git-ops)

# GitHub Pull Request Reviewer (`gh-pr-reviewer`)

Deliver high-signal, diff-scoped PR reviews that catch correctness failures, state-invariant regressions, and security boundary leaks without nitpicking formatter noise or hijacking scope.

## Pre-Flight Inspection Gate

Before commenting on a single line of the diff:

1. **Read PR Metadata & CI Status First**: Inspect the PR description, linked issue acceptance criteria, target branch, file count, line churn (`+add/-del`), and CI check outcomes via `gh pr view <num> --json title,body,baseRefName,additions,deletions,statusCheckRollup`.
2. **Enforce Size & CI Gate**: If automated lint, typecheck, or unit tests are red for clear author-owned breaks, flag the failing check concisely before doing deep line-by-line review. If net non-generated diff exceeds 800 lines without justification, request a split before approving.
3. **Map Changed Trust Boundaries**: Classify modified files into risk tiers—auth/crypto/IAM, database migrations/queries, public API contracts, concurrency/locking, and UI/docs—so review effort concentrates on blast radius rather than alphabetical file order.

## Deterministic Execution Protocol

Execute the review in five sequential passes and consolidate all remarks into a single atomic GitHub review submission (`gh pr review` or batch review UI):

1. **Pass 1 — Contract & Invariant Verification**:
   - Check whether the diff satisfies the stated problem without silently mutating public API signatures, serialization wire formats, DB constraints, or idempotency semantics.
   - Verify callers and backward compatibility for rolling deployments (old code running alongside new schema or payload shape).
2. **Pass 2 — Failure Modes & Concurrency Inspection**:
   - Trace null/empty inputs, partial write rollbacks, retry storms, duplicate delivery handling, lock ordering, timeout bounds, and resource disposal (`finally`/RAII/`defer`).
   - Confirm newly added branches have deterministic unit or integration assertions covering both happy and failure paths.
3. **Pass 3 — Security & Data-Exposure Boundary Check**:
   - Audit every new ingress point for authentication, tenant/object-level authorization (IDOR/BOLA), parameterized queries, output encoding, SSRF/path-traversal normalization, and PII redaction in logs/metrics.
4. **Pass 4 — Severity Grading & Actionable Inline Drafting**:
   - Tag every comment with an explicit prefix from [references/review-severity-rubric.md](references/review-severity-rubric.md): `[P0 Blocker]`, `[P1 Major]`, `[P2 Follow-up]`, or `[Nit]`.
   - Attach a GitHub ```` ```suggestion ```` fenced patch whenever the fix spans <= 12 localized lines and is unambiguous; otherwise state the exact invariant broken, concrete trigger input, and concise fix direction.
5. **Pass 5 — Verdict Emission**:
   - Issue **Request Changes** if `P0 >= 1` or `P1 >= 1`.
   - Issue **Approve** (with non-blocking `[P2]`/`[Nit]` notes explicitly marked optional) when `P0 == 0` and `P1 == 0` and required CI checks pass.
   - Summarize verdict counts (`P0: x | P1: y | P2: z | Nit: w`) and top 1–3 themes in the top-level review body.

## Quantitative & Structural Guardrails

- **Diff-Scoped Relevance**: >= 90% of review comments must anchor directly to modified hunks or direct callers broken by those hunks; move unrelated legacy refactors to separate tracked issues.
- **Nit Budget Cap**: Emit at most 3 `[Nit]` comments per PR, and 0 style comments for rules enforceable by ESLint, Ruff, Prettier, `gofmt`, or `rustfmt`.
- **Single Atomic Submission**: Batch all inline comments into 1 submitted review payload instead of triggering N separate notification emails via individual comments.
- **Evidence Over Opinion**: Every `[P0]` and `[P1]` comment must cite exact `path:line`, a concrete failure input or race sequence, user/system impact, and a concrete remediation or ```` ```suggestion ```` block.
- **Verdict Consistency**: Never click Approve while leaving unresolved `[P0]` or `[P1]` blockers ("Approve with one critical security fix").

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Rubber-stamping ("LGTM") on diffs touching auth, migrations, concurrency, or billing without verifying boundary invariants and test assertions.
- **Strictly Forbidden**: Blocking merges over personal naming tastes, formatting preferences already handled by CI, or speculative micro-optimizations lacking measurement evidence.
- **Strictly Forbidden**: Leaving passive-aggressive, sarcastic, or person-directed criticism ("Why would you write this?") instead of neutral, code-focused technical claims.
- **Strictly Forbidden**: Demanding out-of-scope rewrites of untouched legacy modules as a condition for merging a focused bugfix PR.
- **Strictly Forbidden**: Suggesting untested code patches inside ```` ```suggestion ```` blocks that break compilation, drop error handling, or change line indentation inconsistently.

## Progressive References & Worked Example

- Severity definitions, decision matrix, and `gh` CLI batch review commands: [references/review-severity-rubric.md](references/review-severity-rubric.md)
- End-to-end PR review walkthrough with inline `suggestion` blocks and verdict summary: [examples/payment-webhook-pr-review.md](examples/payment-webhook-pr-review.md)

### Reference: gh-pr-reviewer/review-severity-rubric.md

# Pull Request Review Severity Rubric & Decision Reference

## 1. Severity Taxonomy & Merge-Blocking Rules

| Tag | Merge Impact | Qualifying Defect Classes | Required Comment Anatomy |
| --- | --- | --- | --- |
| `[P0 Blocker]` | Blocks merge unconditionally (`REQUEST_CHANGES`) | Auth/RBAC bypass, IDOR/BOLA, SQLi/SSRF/RCE, data loss or irreversible corruption, broken rolling-deploy migration, guaranteed crash/deadlock, secret leak | Exact `file:line`, concrete exploit/repro input, blast radius, explicit required fix |
| `[P1 Major]` | Blocks merge unless waived with tracking issue (`REQUEST_CHANGES`) | Unhandled error or silent failure path, missing idempotency key on retryable write, N+1 query in hot endpoint, leaked file/DB handle, race condition under concurrency, missing test for critical branch | Exact `file:line`, failure scenario, measurable impact, patch suggestion or design adjustment |
| `[P2 Follow-up]` | Non-blocking (`APPROVE` or `COMMENT`) | Suboptimal abstraction increasing maintenance cost, missing structured metric/log context, non-critical edge case in cold path, minor duplication across <= 2 call sites | Concrete improvement rationale; explicitly mark "Non-blocking — can track in follow-up" |
| `[Nit]` | Strictly optional (`APPROVE`) | Typo in comment/docstring, clearer local variable name, small readability simplification | One-sentence note + optional ```` ```suggestion ```` block; cap at <= 3 per PR |

## 2. Risk-Ordered File Triage Matrix

Review files in descending blast-radius order instead of GitHub's default alphabetical view:

| Review Order | File Category | Primary Invariants to Verify |
| --- | --- | --- |
| 1 | Schema migrations (`migrations/`, `prisma/`, `alembic/`) | Expand-and-contract safety, `CONCURRENTLY` index creation, lock duration (`lock_timeout`), backfill idempotency, safe rollback path |
| 2 | AuthN / AuthZ / Crypto / Webhooks | Signature verification with constant-time compare, replay window validation, tenant scoping on every query, zero secret logging |
| 3 | Core Domain Logic & State Machines | State transition legality, idempotent retries, transaction isolation boundaries, numeric precision (cents/Decimal vs float) |
| 4 | API Controllers / Serializers / Schemas | Backward compatibility for active clients, bounded pagination/payload sizes, strict schema validation, deterministic HTTP status codes |
| 5 | Concurrency / Queues / Workers | Bounded timeouts, graceful cancellation, dead-letter handling, lock acquisition ordering, memory/descriptor cleanup |
| 6 | Tests & Fixtures | Assertions verify observable behavior (not just mocks calling mocks), edge cases and negative auth cases covered, zero flaky wall-clock sleeps |
| 7 | Config, Lockfiles & Docs | Pinned versions, least-privilege flags, no accidental `.env` or debug flag leaks |

## 3. Verdict Selection Rules

| Condition | GitHub Verdict | Reviewer Action |
| --- | --- | --- |
| `P0 >= 1` OR `P1 >= 1` | `REQUEST_CHANGES` | Block merge; list exact blocking items at top of summary so author knows precise exit criteria |
| `P0 == 0` AND `P1 == 0` AND all CI green | `APPROVE` | Approve immediately; mark any `[P2]`/`[Nit]` items explicitly optional so merge is unblocked |
| Unclear architecture or partial draft PR | `COMMENT` | Ask targeted clarification questions with proposed default options; avoid blocking drafts prematurely |
| Non-generated diff > 800 LOC without split rationale | `COMMENT` / `REQUEST_CHANGES` | Request logical slicing into stacked PRs (referencing `gh-pr-author`) before deep line review |

## 4. Inline Patch Suggestion Hygiene

Use GitHub multi-line or single-line suggestion fences only when:
- Replacement preserves exact surrounding indentation and imports.
- Change spans `<= 12` lines and requires no cross-file signature updates.
- Syntax compiles cleanly as-is when the author clicks **Commit suggestion**.

Never embed suggestions that reference undefined helpers or leave broken braces.

## 5. Batch Review Submission via `gh` CLI

Inspect PR context and submit a single atomic review with inline comments via the GitHub REST API:

```bash
# 1. Inspect metadata, checks, and changed file stats
gh pr view 418 --json number,title,baseRefName,headRefName,additions,deletions,changedFiles,statusCheckRollup

# 2. Fetch unified diff locally for full-context search across callers
gh pr diff 418 > /tmp/pr-418.diff

# 3. Submit one atomic review with line-anchored comments
gh api repos/{owner}/{repo}/pulls/418/reviews \
  --method POST \
  --input review-payload.json
```

Minimal `review-payload.json` structure:

```json
{
  "commit_id": "9f4c2b8a1e7d6c3b5a0f9e8d7c6b5a4f3e2d1c0b",
  "event": "REQUEST_CHANGES",
  "body": "Summary: P0: 1 | P1: 1 | P2: 1 | Nit: 0. Blocking on signature verification timing leak and missing idempotency key.",
  "comments": [
    {
      "path": "src/webhooks/stripe.ts",
      "line": 42,
      "side": "RIGHT",
      "body": "[P0 Blocker] Use crypto.timingSafeEqual instead of === for HMAC signature validation."
    }
  ]
}
```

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

## Skill: gh-issue-triage (02-github-git-ops)

# GitHub Issue Triage & Backlog Grooming (`gh-issue-triage`)

Convert raw, noisy issue tracker reports into reproducible, accurately labeled, deduplicated engineering tickets—and scope self-contained tasks that first-time contributors can ship without guessing.

## Pre-Flight Inspection Gate

Before applying labels, assigning priority, or commenting on any incoming ticket:

1. **Screen for Security Disclosure Leakage**: Check whether the issue exposes an exploitable vulnerability, leaked credential, or auth bypass. If yes, immediately stop public debugging, hide sensitive comments via moderation controls, and escalate to private reporting (`gh-security-advisory-cve`).
2. **Audit Existing Label Taxonomy**: Inspect live repository labels (`gh label list --limit 100`) to reuse existing canonical prefixes (`type/`, `priority/`, `status/`, `area/`) instead of inventing ad-hoc duplicates.
3. **Search for Prior Art & Duplicates**: Query both open and recently closed issues (`gh issue list --state all --search "<error-symbol OR endpoint>"`) to catch regressions of previously fixed bugs or duplicate feature proposals.

## Deterministic Execution Protocol

Process every untriaged issue (`status/needs-triage` or unlabeled) through six deterministic stages:

1. **Stage 1 — Classify Ticket Intent**:
   - Route into exactly one primary type: `type/bug` (broken documented contract), `type/feature` (new capability), `type/docs`, `type/perf`, or redirect usage questions to GitHub Discussions (`status/question`).
2. **Stage 2 — Enforce Minimal Reproducible Example (MRE) Gate (Bugs Only)**:
   - Require four concrete elements: exact package/runtime version, minimal self-contained repro snippet or CLI command (`<= 40` lines), observed error/stack trace, and expected behavior.
   - If missing any element, apply `status/needs-repro`, post a concise checklist asking only for the missing inputs, and set a clear 14-day auto-close expectation if unanswered.
3. **Stage 3 — Deduplicate & Link Canonical Tracker**:
   - When an identical root cause already exists in `#N`, comment with `Duplicate of #N`, transfer any unique environment details (OS/runtime version) into `#N`, apply `status/duplicate`, and close as `not planned` (`gh issue close <id> --reason "not planned"`).
4. **Stage 4 — Score Severity & Priority Orthogonally**:
   - Evaluate impact vs urgency using [references/triage-priority-taxonomy.md](references/triage-priority-taxonomy.md): assign exactly one `priority/p0` through `priority/p3` label plus at least one owning `area/*` label.
   - Never inflate cosmetic UI glitches or single-user feature wishes to `priority/p0`.
5. **Stage 5 — Scope `good first issue` Candidates Rigorously**:
   - Apply `good first issue` ONLY when all 5 criteria pass: localized to `<= 3` files, requires zero breaking API/schema changes, has deterministic local tests, includes exact starter file pointers, and defines explicit acceptance criteria.
6. **Stage 6 — Finalize State Transition**:
   - Remove `status/needs-triage`, attach milestone or project board column when scheduled, and post one structured triage summary comment citing repro verification result and next owner action.

## Quantitative & Structural Guardrails

- **Single Orthogonal Value Per Dimension**: Every triaged issue must carry exactly 1 `type/*` label, 1 `status/*` label, `>= 1` `area/*` label, and (once confirmed) 1 `priority/p0..p3` label—zero conflicting dual priorities.
- **Repro Completeness Threshold**: Bugs lacking version + repro steps + expected vs actual output must never enter `status/confirmed` or sprint commitment; gate with `status/needs-repro`.
- **Contributor-Ready Scoping Floor**: Every `good first issue` comment must explicitly list: (a) target file path(s), (b) exact test command to run locally, (c) 2–4 falsifiable acceptance bullets, and (d) explicit out-of-scope boundaries.
- **SLA Routing Targets**: Tag `priority/p0` incidents immediately with maintainer `@mention` and incident escalation; triage standard queue items within 2 business days without letting untriaged backlog silently pile up.
- **Close Reason Accuracy**: Always distinguish GitHub close reasons—use `completed` for shipped fixes/features and `not planned` for duplicates, invalid repros, or declined proposals.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Slapping `good first issue` on ambiguous architectural epics, flaky concurrency bugs, security-sensitive auth paths, or tickets lacking starter pointers and tests.
- **Strictly Forbidden**: Leaving public PoC exploits for unpatched vulnerabilities sitting in an open issue thread instead of migrating to private security advisories.
- **Strictly Forbidden**: Closing an issue silently without a written reason or canonical duplicate link.
- **Strictly Forbidden**: Guessing root causes and committing to release dates during triage before reproducing the failure against the current default branch.
- **Strictly Forbidden**: Creating proliferation labels (`bug-urgent`, `high-prio`, `kind-of-broken`) outside the repository's structured prefix taxonomy.

## Progressive References & Worked Example

- Orthogonal label taxonomy, P0–P3 matrix, and `gh` CLI triage automation: [references/triage-priority-taxonomy.md](references/triage-priority-taxonomy.md)
- Complete walkthrough triaging a raw bug report + scoping a `good first issue`: [examples/bug-repro-and-good-first-issue.md](examples/bug-repro-and-good-first-issue.md)

### Reference: gh-issue-triage/triage-priority-taxonomy.md

# Issue Triage Priority Matrix & Orthogonal Label Taxonomy

## 1. Orthogonal Label Schema

Structure repository labels across four non-overlapping namespaces so automation, dashboards, and filters stay predictable:

| Namespace | Purpose | Canonical Label Set | Cardinality |
| --- | --- | --- | --- |
| `type/*` | Nature of the request | `type/bug`, `type/feature`, `type/docs`, `type/perf`, `type/chore` | Exactly 1 |
| `priority/*` | Scheduling urgency & blast radius | `priority/p0`, `priority/p1`, `priority/p2`, `priority/p3` | Exactly 1 (once confirmed) |
| `status/*` | Lifecycle gate | `status/needs-triage`, `status/needs-repro`, `status/confirmed`, `status/blocked`, `status/duplicate`, `status/wontfix` | Exactly 1 |
| `area/*` | Subsystem ownership | `area/cli`, `area/api`, `area/auth`, `area/storage`, `area/ui`, `area/ci` | 1 to 3 |
| Contributor hints | Onboarding discovery | `good first issue`, `help wanted` | Optional (strictly gated) |

## 2. Priority & Severity Grading Matrix

| Priority | Blast Radius & Symptoms | Workaround Availability | Triage Action & Target Response |
| --- | --- | --- | --- |
| `priority/p0` | Data corruption/loss, production outage, broken build on `main`, unmitigated crash affecting >= 25% users | None | Escalate immediately to on-call / CODEOWNERS; block release cut; hotfix path |
| `priority/p1` | Core workflow broken for a meaningful cohort, severe latency/memory regression (> 2x), broken upgrade path | Painful or manual workaround only | Reproduce on `main`; schedule in active milestone / next patch release |
| `priority/p2` | Edge-case defect, non-critical UI layout defect, helpful UX/DX enhancement with clear demand | Clean workaround exists | Mark `status/confirmed`; place in prioritized backlog or scope for contributors |
| `priority/p3` | Cosmetic typo, niche platform quirk, speculative polish or low-impact request | Trivial workaround or optional | Keep in icebox or mark `help wanted`; avoid distracting sprint focus |

## 3. Minimal Reproducible Example (MRE) Verification Gate

A bug report passes `status/needs-repro` -> `status/confirmed` only when all four artifacts are present and verified:

1. **Environment Fingerprint**: Exact library/CLI version (not "latest"), runtime version (`node -v`, `python --version`), and OS/arch.
2. **Isolated Reproducer**: Standalone script, failing unit test, or exact CLI command sequence (`<= 40` lines) free of private enterprise wrappers or unrelated plugins.
3. **Observed Failure**: Verbatim exit code, stack trace, HTTP response payload, or screenshot (never paraphrased as "it crashed").
4. **Expected Contract**: Exact documented behavior or assertion that should have succeeded instead.

## 4. `good first issue` Qualification Checklist

Before applying `good first issue`, verify all six conditions hold true:

- [ ] **Bounded File Footprint**: Solvable in `<= 3` source/test files with zero cross-service coordination.
- [ ] **Zero Breaking Risk**: Does not alter wire protocols, public database schemas, or authentication invariants.
- [ ] **Deterministic Verification**: Local test suite runs cleanly in `< 60s` with no paid cloud credentials required.
- [ ] **Starter Pointers Provided**: Comment names exact file paths and symbol names where the change belongs.
- [ ] **Falsifiable Acceptance Criteria**: Lists 2–4 concrete assertions defining "done".
- [ ] **No Unsettled Design Debate**: Maintainers already agree on the exact desired behavior and API shape.

## 5. `gh` CLI Triage Command Reference

```bash
# Search duplicates across open AND closed issues by exact error token
gh issue list --state all --limit 30 --search '"ERR_INVALID_CONFIG" in:title,body'

# Inspect an untriaged issue in structured JSON
gh issue view 842 --json number,title,author,labels,body,comments

# Transition a verified bug from needs-triage to confirmed P1
gh issue edit 842 \
  --remove-label "status/needs-triage" \
  --add-label "type/bug,priority/p1,status/confirmed,area/cli" \
  --milestone "v2.4.0"

# Close a duplicate with canonical reason "not planned"
gh issue comment 849 --body "Duplicate of #842 (same Windows CRLF parser crash). Tracking environment details there."
gh issue close 849 --reason "not planned"
gh issue edit 849 --remove-label "status/needs-triage" --add-label "status/duplicate"
```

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

## Skill: gh-release-changelog (02-github-git-ops)

# SemVer Release & Changelog Engineering (`gh-release-changelog`)

Ship verifiable, reproducible software releases where every version bump strictly obeys SemVer 2.0.0, every breaking delta ships with an executable upgrade path, and every binary asset carries a verified SHA-256 digest.

## Pre-Flight Inspection Gate

Before tagging any commit or publishing a GitHub Release:

1. **Audit Commit Range Since Last Tag**: Run `git describe --tags --abbrev=0` and `git log <last-tag>..HEAD --oneline` to inspect every merged commit, PR, and breaking-change footer (`BREAKING CHANGE:` or `!:`).
2. **Verify Release Commit Readiness**: Confirm `HEAD` sits on the protected release branch (`main` or `release/vX.Y`), `git status --porcelain` is empty, and all required CI checks on that exact SHA are green.
3. **Sync Version Manifests**: Locate every versioned manifest (`package.json`, `Cargo.toml`, `pyproject.toml`, lockfiles, CLI version constants) so tag, manifest version, and `CHANGELOG.md` heading match identically.

## Deterministic Execution Protocol

Execute six release stages in strict order:

1. **Stage 1 — Compute Exact SemVer 2.0.0 Bump**:
   - Classify the delta since `<last-tag>` using [references/semver-release-checksum-spec.md](references/semver-release-checksum-spec.md):
     - **MAJOR (`X.0.0`)**: Any removed/renamed public API, incompatible schema/config change, or raised minimum runtime version (for `>= 1.0.0`).
     - **MINOR (`x.Y.0`)**: Backward-compatible new features, flags, or deprecations.
     - **PATCH (`x.y.Z`)**: Backward-compatible bug fixes, security patches, or doc/perf fixes.
   - Use prerelease identifiers (`-alpha.1`, `-beta.1`, `-rc.1`) for release candidates and mark them `--prerelease` on GitHub.
2. **Stage 2 — Curate Keep-a-Changelog 1.1.0 Entry**:
   - Move curated items out of `## [Unreleased]` into `## [X.Y.Z] - YYYY-MM-DD` grouped strictly under canonical headings (`Added`, `Changed`, `Deprecated`, `Removed`, `Fixed`, `Security`).
   - Write user-facing impact sentences (never raw `git log` dumps like "fix lint" or "wip") and update the bottom `[Unreleased]` and `[X.Y.Z]` GitHub compare URLs.
3. **Stage 3 — Author Breaking-Change Migration Callouts (Mandatory for MAJOR)**:
   - Include a dedicated `### Breaking Changes & Migration Guide` section detailing exact removed/changed symbols, before/after code or CLI config diffs, and any automated migration command.
4. **Stage 4 — Create Signed Annotated Git Tag**:
   - Commit version bump + `CHANGELOG.md` (`chore(release): prepare vX.Y.Z`), then create a signed annotated tag (`git tag -s vX.Y.Z -m "Release vX.Y.Z"`, or `-a` only if signing keys are unavailable) and verify with `git show --stat vX.Y.Z`.
   - Never use lightweight `git tag vX.Y.Z` (lacks tagger identity, timestamp, and GPG/SSH signature).
5. **Stage 5 — Build Deterministic Assets & Generate `SHA256SUMS.txt`**:
   - Produce release archives/binaries cleanly from the tagged commit, generate `SHA256SUMS.txt` (`sha256sum dist/* > dist/SHA256SUMS.txt`), and self-verify with `sha256sum -c dist/SHA256SUMS.txt`.
6. **Stage 6 — Stage Draft GitHub Release, Verify, Then Publish**:
   - Create a `--draft` release first via `gh release create`, attach binaries + `SHA256SUMS.txt`, verify rendered notes and asset downloads, and promote via `gh release edit vX.Y.Z --draft=false` (with `--latest=false` for maintenance patches on older major branches).

## Quantitative & Structural Guardrails

- **Manifest-Tag Parity**: Tag name (`vX.Y.Z`), `CHANGELOG.md` top version heading (`[X.Y.Z]`), and all project manifest files must agree 100% before pushing the tag.
- **100% Asset Checksum Coverage**: Every binary, tarball, or wheel attached to a GitHub Release must appear in `SHA256SUMS.txt` and pass `sha256sum -c` with exit code `0`.
- **Zero Retagged Public Releases**: Once `vX.Y.Z` is pushed and published, never delete and force-move that tag to a different commit; cut `vX.Y.(Z+1)` instead so downstream checksums and package mirrors never break.
- **Mandatory Migration Diff on Major Cuts**: Every `MAJOR` bump (`X.0.0`) must include >= 1 concrete before/after migration example for each breaking item.
- **ISO-8601 Dating & Compare Links**: Every released changelog header uses strict `YYYY-MM-DD` format and links to `https://github.com/<org>/<repo>/compare/vPrev...vNext`.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Force-moving or re-creating an already published SemVer tag (`git push --force origin v1.4.0`), which corrupts Go module proxies, Nix/Homebrew hashes, and downstream lockfiles.
- **Strictly Forbidden**: Shipping breaking API or minimum-runtime changes inside a `PATCH` (`x.y.Z`) or `MINOR` (`x.Y.0`) release for `>= 1.0.0` packages.
- **Strictly Forbidden**: Dumping unedited commit subjects ("merge branch main", "fix typo", "oops") directly into user-facing release notes.
- **Strictly Forbidden**: Uploading unsigned release binaries without a `SHA256SUMS.txt` checksum file.
- **Strictly Forbidden**: Marking an old maintenance branch backport (e.g., `v1.9.4` when `v2.2.0` exists) as `--latest`, which silently downgrades consumers following `/releases/latest`.

## Progressive References & Worked Example

- SemVer 2.0.0 rules, Keep-a-Changelog format spec, checksum commands, and release checklist: [references/semver-release-checksum-spec.md](references/semver-release-checksum-spec.md)
- Complete v2.0.0 breaking release cut with changelog diff, signed tag, and SHA-256 verification: [examples/v2-breaking-release-cut.md](examples/v2-breaking-release-cut.md)

### Reference: gh-release-changelog/semver-release-checksum-spec.md

# SemVer 2.0.0, Keep-a-Changelog & Release Checksum Reference

## 1. SemVer 2.0.0 Increment Decision Table

| Change Category | Pre-1.0 (`0.y.z`) | Stable (`>= 1.0.0`) | Changelog Heading |
| --- | --- | --- | --- |
| Removed public function, CLI flag, or config key | Bump `MINOR` (`0.(y+1).0`) | Bump `MAJOR` (`(X+1).0.0`) | `Removed` + Breaking Migration Guide |
| Raised minimum runtime (e.g. Node 18 -> 20) | Bump `MINOR` | Bump `MAJOR` | `Changed` + Breaking Migration Guide |
| Changed default behavior or exit code contract | Bump `MINOR` | Bump `MAJOR` | `Changed` + Breaking Migration Guide |
| Added new backward-compatible API/flag/command | Bump `MINOR` or `PATCH` | Bump `MINOR` (`x.(Y+1).0`) | `Added` |
| Soft deprecation with warning (behavior preserved) | Bump `PATCH` | Bump `MINOR` | `Deprecated` |
| Bug fix, regression repair, internal refactor | Bump `PATCH` (`0.y.(z+1)`) | Bump `PATCH` (`x.y.(Z+1)`) | `Fixed` |
| Vulnerability patch (backward-compatible) | Bump `PATCH` | Bump `PATCH` | `Security` (link GHSA/CVE once public) |
| Release candidate before final cut | `0.y.z-rc.1` | `X.Y.Z-rc.1` | Separate prerelease tag (`--prerelease`) |

## 2. Keep-a-Changelog 1.1.0 Canonical Structure

Maintain sections in this exact order—omit empty headings rather than leaving blank bullets:

1. `Added` — newly introduced user-visible capabilities
2. `Changed` — modifications to existing behavior
3. `Deprecated` — features scheduled for removal in a future major release
4. `Removed` — features deleted in this release
5. `Fixed` — user-visible bug fixes
6. `Security` — vulnerability mitigations and dependency security updates

Mandatory footer compare references:

```markdown
[Unreleased]: https://github.com/org/repo/compare/v2.0.0...HEAD
[2.0.0]: https://github.com/org/repo/compare/v1.8.3...v2.0.0
[1.8.3]: https://github.com/org/repo/compare/v1.8.2...v1.8.3
```

## 3. Annotated Signed Tags vs Lightweight Tags

| Attribute | Lightweight (`git tag v2.0.0`) | Annotated (`git tag -a`) | Signed Annotated (`git tag -s`) |
| --- | --- | --- | --- |
| Stored as full Git object | No (ref pointer only) | Yes | Yes |
| Records tagger name, email, date | No | Yes | Yes |
| Cryptographic GPG/SSH verification | No | No | Yes (`git tag -v v2.0.0`) |
| Allowed for public releases | **Forbidden** | Fallback only | **Preferred Default** |

## 4. Checksum Manifest & Provenance Commands

Generate portable SHA-256 digests using relative basenames (no `dist/` directory prefix inside `SHA256SUMS.txt` so users can verify directly inside their download folder):

```bash
# Linux / GNU coreutils
(cd dist && sha256sum *.tar.gz *.zip > SHA256SUMS.txt && sha256sum -c SHA256SUMS.txt)

# macOS / BSD
(cd dist && shasum -a 256 *.tar.gz *.zip > SHA256SUMS.txt && shasum -a 256 -c SHA256SUMS.txt)

# Windows PowerShell
Get-ChildItem dist/*.zip, dist/*.tar.gz | ForEach-Object {
  $h = (Get-FileHash $_.FullName -Algorithm SHA256).Hash.ToLower()
  "$h  $($_.Name)"
} | Set-Content -Encoding utf8NoBOM dist/SHA256SUMS.txt
```

## 5. Pre-Publish GitHub Release Checklist

- [ ] `git status --porcelain` is clean on the exact release commit.
- [ ] All CI status checks on release `HEAD` are green (`gh run list --commit $(git rev-parse HEAD)`).
- [ ] `package.json` / `Cargo.toml` / `pyproject.toml` version matches `vX.Y.Z` without leading `v`.
- [ ] `CHANGELOG.md` has dated `[X.Y.Z] - YYYY-MM-DD`, zero raw commit dumps, updated compare links.
- [ ] Breaking changes (if `MAJOR`) have before/after upgrade snippets.
- [ ] Annotated signed tag pushed (`git push origin vX.Y.Z`) and verified (`git tag -v vX.Y.Z`).
- [ ] Release created as `--draft`, all binaries + `SHA256SUMS.txt` uploaded, and `--latest` flag verified (set `--latest=false` for older-major backports).
- [ ] Draft promoted (`gh release edit vX.Y.Z --draft=false`) and smoke-downloaded cleanly.

---

## Skill: gh-branch-protection-codeowners (02-github-git-ops)

# Branch Protection Rulesets & CODEOWNERS Governance (`gh-branch-protection-codeowners`)

Harden default and release branches against unreviewed pushes, broken merges, unsigned commits, and orphaned ownership using GitHub Repository Rulesets and mechanically verified `.github/CODEOWNERS` files.

## Pre-Flight Inspection Gate

Before modifying branch rulesets or `.github/CODEOWNERS`:

1. **Inspect Existing Protections & Rulesets**: Query active rules via `gh api repos/{owner}/{repo}/rulesets` and legacy branch protections via `gh api repos/{owner}/{repo}/branches/main/protection` so new rulesets never clash with or silently weaken existing gates.
2. **Inventory Exact CI Check Context Names**: Run `gh api repos/{owner}/{repo}/commits/main/check-runs --jq '.check_runs[].name'` to capture verbatim check-run names (mismatched names or conditional path-filtered jobs will permanently deadlock PR merges).
3. **Validate Team Slugs & Repo Write Permissions**: Confirm every `@org/team-slug` planned for `.github/CODEOWNERS` actually exists and holds explicit **Write** (or higher) repository permission—otherwise GitHub silently ignores that owner entry.

## Deterministic Execution Protocol

Configure branch integrity and ownership across six steps:

1. **Step 1 — Prefer Repository Rulesets Over Legacy Branch Protection**:
   - Target `~DEFAULT_BRANCH` and `refs/heads/release/*` using GitHub Repository Rulesets (`POST /repos/{owner}/{repo}/rulesets`), which support layered stacking, audit-first `evaluate` mode, tag protection (`refs/tags/v*`), and scoped `bypass_actors`.
   - Roll out brand-new strict rulesets in `enforcement: evaluate` for 48 hours on active teams, inspect Rule Insights, then flip to `enforcement: active`.
2. **Step 2 — Enforce Pull-Request Review & Code-Owner Approval**:
   - Enable `pull_request` rule with `required_approving_review_count >= 1` (`>= 2` for security/payments/infra repos), `dismiss_stale_reviews_on_push: true`, `require_code_owner_review: true`, `require_last_push_approval: true`, and `required_review_thread_resolution: true`.
3. **Step 3 — Bind Required Status Checks Safely (Avoid Matrix & Path-Filter Deadlocks)**:
   - Require a single aggregator check job (e.g., `ci-required-gate` using `if: always()`) instead of listing 12 conditional matrix/path-filtered jobs individually.
   - Enable `strict_required_status_checks_policy: true` (or GitHub Merge Queue for `> 15` merges/day) so every PR tests cleanly against current `main` before merging.
4. **Step 4 — Lock Merge Policy & History Linearity**:
   - Choose one explicit repository merge model using [references/rulesets-and-codeowners-spec.md](references/rulesets-and-codeowners-spec.md):
     - **Squash-only + `required_linear_history`** (best default for clean `main` history & easy single-commit reverts).
     - **Rebase-only + `required_linear_history`** (best for curated atomic stacked commits).
   - Disable force pushes (`non_fast_forward`) and branch deletion (`deletion`) unconditionally on default and release branches.
5. **Step 5 — Author & Mechanically Validate `.github/CODEOWNERS`**:
   - Order rules from broadest fallback (`* @org/core-maintainers`) at the top to narrowest high-risk paths (`/.github/workflows/ @org/security-eng`, `/db/migrations/ @org/data-eng`) at the bottom, respecting **last-matching-pattern wins** precedence.
   - Verify zero syntax or unknown-team errors via `gh api repos/{owner}/{repo}/codeowners/errors`.
6. **Step 6 — Enforce Cryptographic Commit Signatures (`required_signatures`)**:
   - Enable `required_signatures` on `~DEFAULT_BRANCH` and `refs/tags/v*` rulesets after confirming contributors have GPG or SSH commit signing configured (`git config gpg.format ssh` + GitHub signing key uploaded) and bots/CI use GitHub's signed API commits.

## Quantitative & Structural Guardrails

- **Zero CODEOWNERS Lint Errors**: `gh api repos/{owner}/{repo}/codeowners/errors` must return `{"errors": []}` (`0` syntax, invalid-team, or missing-permission defects).
- **Minimal Bypass Surface**: `bypass_actors` lists `<= 2` explicitly justified actors (e.g., Release Automation App or Repository Admin emergency role); never exempt broad developer teams.
- **No Unprotected Tag Rewrites**: Pair branch rulesets with a tag ruleset targeting `refs/tags/v*` blocking `deletion` and `update` (prevents supply-chain tag rewrites).
- **Stale Approval Dismissal**: `dismiss_stale_reviews_on_push: true` and `require_last_push_approval: true` prevent self-approving unreviewed late pushes.
- **Zero Path-Filter Check Deadlocks**: Every check listed under `required_status_checks` must run unconditionally on every PR (via an always-run aggregator job if underlying sub-jobs are path-filtered).

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Placing a catch-all `* @org/everyone` rule at the **bottom** of `.github/CODEOWNERS`, which silently overrides every narrower security/infra rule above it due to last-match precedence.
- **Strictly Forbidden**: Assigning individual personal usernames (`@alice`) instead of GitHub teams (`@org/backend-team`) as sole owners of critical paths—creating single-point-of-failure merge blocks whenever one person is offline.
- **Strictly Forbidden**: Adding conditional path-filtered workflow jobs directly to `required_status_checks`, leaving non-matching PRs stuck in `Expected — Waiting for status to be reported` forever.
- **Strictly Forbidden**: Enabling `required_signatures` organization-wide without verifying CI release bots and contributor SSH/GPG keys first (breaks automated release/merge commits immediately).
- **Strictly Forbidden**: Allowing admins or bots unrestricted force-push (`non_fast_forward` bypassed) on `main` or published `v*` release tags.

## Progressive References & Worked Example

- Rulesets JSON schema, merge strategy tradeoffs, CODEOWNERS precedence rules, and SSH signing setup: [references/rulesets-and-codeowners-spec.md](references/rulesets-and-codeowners-spec.md)
- Complete `.github/CODEOWNERS`, Rulesets API payloads (branch + tag), and `gh api` verification trace: [examples/ruleset-api-and-codeowners.md](examples/ruleset-api-and-codeowners.md)

### Reference: gh-branch-protection-codeowners/rulesets-and-codeowners-spec.md

# GitHub Repository Rulesets, Merge Policies & CODEOWNERS Reference

## 1. Repository Rulesets vs Legacy Branch Protection

| Capability | Legacy Branch Protection | Repository Rulesets (Recommended) |
| --- | --- | --- |
| Multiple layered policies | No (1 rule per pattern; conflicts confuse admins) | Yes (most restrictive union applies cleanly) |
| Tag protection (`refs/tags/v*`) | Separate Tag Protection (deprecated) | Unified Ruleset API (`target: "tag"`) |
| Safe dry-run rollout | No (immediate hard enforcement) | Yes (`enforcement: "evaluate"` logs violations first) |
| Granular bypass actors | Admins all-or-nothing (`enforce_admins`) | Specific Role ID, Team ID, or GitHub App Integration ID |
| Target aliases | Regex/fnmatch only | Supports `~DEFAULT_BRANCH` and `~ALL` natively |

## 2. Merge Strategy Decision Matrix

| Policy | Linear History? | Commit Attribution | Bisect & Revert Profile | Best Fit |
| --- | --- | --- | --- | --- |
| **Squash & Merge** (`allow_squash_merge: true`) | Yes | 1 commit per PR (requires clean PR title) | Single-commit `git revert` per PR; hides noisy WIP fixups | Most product/SaaS teams & open-source repos |
| **Rebase & Merge** (`allow_rebase_merge: true`) | Yes | Preserves each atomic commit verbatim | Fine-grained `git bisect`; breaks signatures unless commits re-signed via API | Disciplined stacked-commit / kernel-style repos |
| **Merge Commit** (`allow_merge_commit: true`) | No (DAG) | Preserves original commit SHAs & signatures intact | `git bisect --first-parent`; noisy graph on high-velocity repos | Strict GPG commit-signature verification without squash |
| **GitHub Merge Queue** | Configurable | Tests exact speculative merged state against `main` | Eliminates semantic merge breaks on `> 15` PRs/day | High-throughput monorepos & busy trunk branches |

> **Signature Caveat:** GitHub automatically signs Squash commits created via the Web UI/API with GitHub's web-flow key (`Verified`), whereas **Rebase & Merge** invalidates contributor commit signatures because commit timestamps/parent hashes change during rebase. Pair `required_signatures` with **Squash & Merge** or **Merge Commits**, NOT Rebase & Merge.

## 3. `.github/CODEOWNERS` Exact Precedence & Pattern Mechanics

GitHub evaluates `.github/CODEOWNERS` top-to-bottom and applies **ONLY the last matching pattern** (similar to `.gitignore`):

| Pattern | Matches | Does NOT Match |
| --- | --- | --- |
| `*` | Every file in the repository (place FIRST as fallback) | Nothing excluded |
| `/docs/` | All files recursively inside top-level `docs/` | `packages/a/docs/` |
| `docs/` | Any `docs/` directory at any depth | Files named `docs` |
| `/docs/*` | Direct child files in `/docs/` ONLY (non-recursive!) | `/docs/guides/intro.md` |
| `*.sql` | Any `.sql` file anywhere in the repository | `.sql.bak` |
| `/src/auth/**` | All files recursively under `/src/auth/` | `/tests/auth/` |

### Mandatory Team Permission Rules
- Every `@org/team` listed in `CODEOWNERS` MUST have explicit **Write**, **Maintain**, or **Admin** access directly on the repository (indirect org-member read access is silently ignored by GitHub).
- Place `.github/CODEOWNERS` itself under security/platform ownership (`/.github/CODEOWNERS @org/platform-admins`) so contributors cannot remove themselves from review gates.

## 4. SSH Commit Signing Setup (Modern Alternative to GPG)

```bash
# Configure Git (>= 2.34) to sign commits and tags with an existing Ed25519 SSH key
git config --global gpg.format ssh
git config --global user.signingkey ~/.ssh/id_ed25519.pub
git config --global commit.gpgsign true
git config --global tag.gpgsign true

# Verify locally (after registering key as a "Signing Key" in GitHub Settings -> SSH & GPG keys)
git log --show-signature -n 1
```

## 5. Audit & Validation Commands

```bash
# Validate CODEOWNERS syntax, path matching, and team permissions directly via GitHub API
gh api repos/{owner}/{repo}/codeowners/errors

# List all active repository rulesets
gh api repos/{owner}/{repo}/rulesets --jq '.[] | {id, name, target, enforcement}'

# Inspect exact required status check names emitted on HEAD
gh api repos/{owner}/{repo}/commits/$(git rev-parse HEAD)/check-runs --jq '.check_runs[].name'
```

---

## Skill: gh-dependency-update-triage (02-github-git-ops)

# GitHub Dependency Update Triage

Convert noisy automated dependency pull requests into bounded, risk-graded merge decisions without introducing silent ABI breaks, supply-chain regressions, or CI runner exhaustion.

## Pre-Flight Inspection Gate

Inspect the repository state before touching any dependency PR or bot config:

1. **Locate Bot & Manifest Files**: Read `.github/dependabot.yml`, `renovate.json` (or `.renovaterc.json`), package manifests (`package.json`, `Cargo.toml`, `pyproject.toml`, `go.mod`), and committed lockfiles.
2. **Verify Runtime & Engine Constraints**: Capture declared runtime floors (`engines.node`, `rust-version`, `requires-python`, Go toolchain directive) so incoming bumps that raise minimum runtime versions are caught immediately.
3. **Inspect Open Bot Queue**: List open bot PRs with `gh pr list --author "app/dependabot"` or `app/renovate` to spot duplicates, overlapping transitive upgrades, and superseded versions.
4. **Check Release Cooldown Age**: Verify the published timestamp of each candidate version on its registry (npm, PyPI, crates.io, Go proxy); treat releases under 72 hours old as elevated supply-chain risk unless patching an active exploit.

## Deterministic Execution Protocol

Execute triage in strict sequence using [dependency-triage-matrix.md](references/dependency-triage-matrix.md):

1. **Grade Blast Radius**:
   - Classify each PR as **Tier 1 (Patch / Dev-Tool Minor)**, **Tier 2 (Runtime Minor / Peer Shift)**, or **Tier 3 (Major / Pre-1.0 `0.x` Minor / Native Binding)**.
   - Treat every `0.x.y` minor bump (`0.14 -> 0.15`) as a **Tier 3 breaking upgrade** because SemVer 2.0.0 grants zero backwards-compatibility guarantee below `1.0.0`.
2. **Audit Upstream Changelog & Diff**:
   - Read release notes spanning **every intermediate version** between current and target (`v3.2.0 -> v4.1.0` includes `v4.0.0` migration notes).
   - Search for removed exports, ESM/CJS dual-package flips, changed default timeouts/encodings, TypeScript strictness breaks, and peer-dependency range shifts.
3. **Verify Lockfile Integrity & Scope**:
   - Inspect lockfile diffs for unexpected registry URL swaps, missing integrity hashes (`sha512-`), newly added `postinstall`/`install` lifecycle scripts, or transitive bloat (> 10 new indirect packages for a patch bump).
   - Confirm lockfile resolution cleanly reproduces with frozen install (`npm ci`, `pnpm install --frozen-lockfile`, `cargo build --locked`, `uv sync --frozen`).
4. **Consolidate & Configure Grouping**:
   - Group tightly coupled ecosystems (e.g., `@types/*`, ESLint plugins, OpenTelemetry SDKs, AWS SDK v3 clients) so CI runs once per cohesive group rather than spawning 15 conflicting PRs.
   - Cap concurrent open dependency PRs (`open-pull-requests-limit` / `prConcurrentLimit`) between `5` and `10`.
5. **Apply Auto-Merge Gates**:
   - Permit auto-merge **only** for Tier 1 bumps satisfying all four gates: release age >= `3 days`, green required status checks, zero lockfile integrity anomalies, and non-major SemVer delta.
   - Require explicit human review + migration test evidence for every Tier 2/3 upgrade.

## Quantitative & Structural Guardrails

- **Cooldown Floor**: Non-security upgrades must enforce a minimum release soak window of `72 hours` (`minimumReleaseAge: "3 days"` in Renovate or scheduled weekly cooldowns in Dependabot) to dodge newly published compromised tarballs.
- **PR Queue Cap**: Active bot PR concurrency must stay `<= 10` via grouping rules and schedule batching to prevent CI saturation and rebase thrash.
- **Zero Blind Major Auto-Merge**: Automated merge rules must explicitly exclude `major` updates and `0.x` minor updates (`matchUpdateTypes: ["patch", "digest"]` or audited dev-only minors).
- **Lifecycle Script Audit**: Any upgrade introducing a new `preinstall`, `install`, or `postinstall` hook in lockfile metadata triggers mandatory manual inspection before merge.
- **Frozen Install Reproducibility**: Every triaged dependency branch must pass frozen lockfile installation with exit code `0` and zero orphaned peer-dependency mismatches.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Enabling auto-merge on `major` or `0.x` dependency bumps without a human changelog audit and test verification.
- **Strictly Forbidden**: Merging a dependency PR solely because CI passed when no unit or integration tests exercise the upgraded library's call paths.
- **Strictly Forbidden**: Deleting and regenerating the entire lockfile from scratch to silence a single-package update conflict, silently shifting dozens of unrelated transitive versions.
- **Strictly Forbidden**: Leaving 30+ ungrouped Dependabot/Renovate PRs open simultaneously, burning CI minutes on cascading rebase loops.
- **Strictly Forbidden**: Ignoring `engines` or peer-dependency range bumps that break downstream consumers or production container runtime versions.

## Progressive References & Worked Example

- Blast-radius grading & bot config playbook: [references/dependency-triage-matrix.md](references/dependency-triage-matrix.md)
- Complete Renovate queue triage & config walkthrough: [examples/renovate-major-upgrade-audit.md](examples/renovate-major-upgrade-audit.md)

### Reference: gh-dependency-update-triage/dependency-triage-matrix.md

# Dependency Update Triage & Auto-Merge Playbook

## 1. SemVer Blast-Radius Grading Matrix

| Tier | Upgrade Class | Production Runtime Exposure | Minimum Soak Age | Required Verification Gate | Auto-Merge Allowed? |
| --- | --- | --- | --- | --- | --- |
| **Tier 1A** | Dev-only `patch` / `minor` (`@types/*`, linters, formatters) | None (build/CI only) | `3 days` | Frozen install + lint/typecheck + unit tests | Yes (after all gates) |
| **Tier 1B** | Runtime `patch` (`>= 1.0.0`, e.g., `4.18.2 -> 4.18.3`) | Direct or transitive | `3 days` | Frozen install + lockfile diff audit + full CI | Yes (if non-crypto/auth) |
| **Tier 2** | Runtime `minor` (`>= 1.0.0`, e.g., `2.4.0 -> 2.5.0`) | Direct production | `3 days` | Changelog scan + deprecation audit + integration tests | Human approval required |
| **Tier 3A** | Pre-1.0 `0.x` minor (`0.11.0 -> 0.12.0`) | Any | `5 days` | Full intermediate changelog + targeted contract tests | Never |
| **Tier 3B** | Any `major` (`v3 -> v4`), native addons, auth/crypto libs | Direct production | `7 days` | Migration guide checklist + staging smoke + rollback plan | Never |

## 2. Lockfile Diff Inspection Checklist

Before approving any automated bump, inspect the lockfile diff (`git diff origin/main -- pnpm-lock.yaml package-lock.json Cargo.lock poetry.lock go.sum`) for five concrete anomalies:

1. **Registry Host Drift**: Verify every `resolved` URL still points to the canonical registry (`https://registry.npmjs.org/`, `https://pypi.org/`, `https://crates.io/`) and not an unexpected tarball URL or git commit hash.
2. **Integrity Digest Presence**: Confirm every newly added entry retains a `sha512-` (npm/pnpm) or `sha256:` (Cargo/uv/Poetry) checksum; reject stripped hashes.
3. **Lifecycle Script Additions**: Diff `hasInstallScript` (npm/pnpm) or `build.rs` additions (Cargo). Run:
   ```bash
   git diff origin/main -- package-lock.json | grep -E '^\+.*"(hasInstallScript|postinstall|preinstall|install)"'
   ```
4. **Transitive Fan-Out Explosion**: Flag any patch bump that introduces `> 5` net-new transitive packages or duplicates an existing major version in the dependency tree (`npm ls <pkg>` / `pnpm why <pkg>`).
5. **Engine & Peer Range Shifts**: Compare `engines` and `peerDependencies` in the upgraded manifest against `.nvmrc`, `Dockerfile`, and `pyproject.toml`.

## 3. Ecosystem Frozen-Install & Tree Audit Commands

| Ecosystem | Frozen Install Command | Dependency Tree / Duplication Check | Lockfile Integrity Audit |
| --- | --- | --- | --- |
| **npm** | `npm ci --ignore-scripts` | `npm ls --all --depth=3` | `npm audit signatures` |
| **pnpm** | `pnpm install --frozen-lockfile --ignore-scripts` | `pnpm why <pkg>` | `pnpm audit --prod` |
| **Python (uv)** | `uv sync --frozen --no-dev` | `uv tree --package <pkg>` | `uv lock --check` |
| **Rust (Cargo)** | `cargo build --locked --offline` | `cargo tree -d` (duplicates) | `cargo deny check bans` |
| **Go** | `go mod download && go vet ./...` | `go mod graph \| grep <mod>` | `go mod verify` |

## 4. Grouping & Rate-Limit Rules

### Renovate Recommended Baseline Rules
- Enforce `minimumReleaseAge: "3 days"` globally (override to `"0 days"` strictly for explicit vulnerability alerts via `vulnerabilityAlerts`).
- Set `prConcurrentLimit: 8` and `prHourlyLimit: 2` so branch updates do not starve human PR CI queues.
- Group monorepo ecosystems by `matchPackagePrefixes` (e.g., `@opentelemetry/`, `@aws-sdk/`, `@tanstack/`, `@types/`).
- Pin GitHub Actions to full 40-character commit SHAs (`helpers:pinGitHubActionDigests`) while keeping `# v4.x.y` inline comments for human readability.

### Dependabot Recommended Baseline Rules
- Use `schedule.interval: "weekly"` with explicit `day` and `time` for non-security ecosystems; keep `open-pull-requests-limit: 8`.
- Define `groups` with `applies-to: version-updates` separating `dev-dependencies` (`minor`, `patch`) from `production-patches` (`patch` only).
- Explicitly declare `ignore` blocks with an expiration date comment for pinned major versions awaiting a scheduled migration sprint.

## 5. Changelog Breaking-Change Audit Heuristics

When reviewing a Tier 2 or Tier 3 PR, extract every item across intermediate releases matching:
- **Module Format Changes**: CJS-to-ESM-only shifts (`"type": "module"` without `require` export condition).
- **Default Behavior Shifts**: Altered HTTP timeouts, stricter input parsing, changed date/timezone serialization, or silent null coercion removals.
- **Type Signature Narrowing**: Generic parameter additions or stricter return types breaking downstream TypeScript callers.
- **Removed Feature Flags / Env Vars**: Renamed configuration keys that silently fall back to insecure defaults if unmigrated.

---

## Skill: gh-security-advisory-cve (02-github-git-ops)

# GitHub Security Advisory & CVE Forensics

Separate genuine exploitable vulnerability paths from scanner noise using deterministic call-graph reachability, multi-signal risk scoring (CVSS + EPSS + CISA KEV), and coordinated GitHub Security Advisory disclosure.

## Pre-Flight Inspection Gate

Collect exact evidence before modifying any manifest, lockfile, or advisory status:

1. **Pull Exact Advisory Metadata**: Fetch GHSA ID, CVE ID, CWE classification, affected version range, patched version, CVSS vector string, EPSS percentile, and CISA KEV listing status.
2. **Locate Dependency Coordinates**: Resolve whether the vulnerable package is a direct dependency, transitive dependency, or dev/test-only tool via `npm explain <pkg>`, `pnpm why <pkg>`, `cargo tree -i <crate>`, `uv tree --invert`, or `go mod why <mod>`.
3. **Check Deployment Exposure**: Inspect runtime topology (public ingress vs internal worker vs offline CLI vs CI-only) and verify whether the vulnerable component ships inside production container layers or release binaries.
4. **Confirm Disclosure Channel**: For maintainer-owned vulnerabilities, verify GitHub Private Vulnerability Reporting (PVR) is enabled so fix commits stay inside a temporary private fork until embargo lift.

## Deterministic Execution Protocol

Follow every stage in order referencing [ghsa-reachability-playbook.md](references/ghsa-reachability-playbook.md):

1. **Prove Call-Path Reachability (4-Level Ladder)**:
   - **L0 Package Scope**: Confirm whether the package is bundled into production artifacts (`devDependencies` / test runners only = non-production unless executed on untrusted PR inputs in CI).
   - **L1 Import Path**: Trace whether production code imports the affected module directly or through a parent library.
   - **L2 Vulnerable Symbol**: Search AST/source and upstream library code for calls to the exact vulnerable function, parser flag, or protocol handler named in the CVE description.
   - **L3 Attacker-Controlled Input**: Verify whether untrusted external bytes reach the vulnerable symbol without prior sanitization or schema validation.
2. **Compute Priority SLA (CVSS x EPSS x KEV x Reachability)**:
   - Escalate to **P0 (<= 24h)** for any reachable CVE listed in CISA KEV or having `EPSS >= 0.50` regardless of CVSS score.
   - Downgrade provably unreachable CVEs (`L0/L2` negative) and record a machine-readable OpenVEX justification rather than blindly forcing risky major overrides.
3. **Execute Coordinated Remediation**:
   - **Third-Party Dependency CVE**: Prefer upgrading the direct parent library first; use lockfile `overrides` / `pnpm.overrides` / Cargo `[patch]` only when no parent release exists, tagging every override with an issue link and removal trigger.
   - **Maintainer-Owned Vulnerability**: Create a draft GitHub Security Advisory (`gh api repos/{owner}/{repo}/security-advisories`), develop the patch and regression test in a temporary private fork, request a CVE ID from GitHub CNA, coordinate disclosure date, and publish simultaneously with the patched release.
4. **Verify Patched Resolution & Exploit Non-Reproducibility**:
   - Confirm lockfile resolution eliminates all vulnerable version ranges (`npm ls` / `cargo tree` / `osv-scanner` exits `0`).
   - Run a failing-before / passing-after security regression test demonstrating the exact CVE payload is neutralized.

## Quantitative & Structural Guardrails

- **Zero Raw-CVSS Panic**: Never assign P0/P1 solely from a base CVSS score without checking deployment reachability, EPSS probability, and CISA KEV presence.
- **Embargo Confidentiality**: Zero commits, PR titles, issue comments, or branch names on a public repository may mention an unpatched maintainer vulnerability prior to coordinated GHSA publication.
- **Transitive Override Hygiene**: Every `overrides` / `resolutions` pin must declare a narrow upper bound or exact patched semver and link a tracking issue so stale overrides never silently block future patches.
- **VEX Evidence Requirement**: Dismissing a Dependabot or GHSA alert as "not affected" requires documented `L0-L3` evidence (command output + symbol grep) mapped to an OpenVEX justification string.
- **Regression Proof**: Every patched maintainer vulnerability must ship a deterministic automated test asserting the exploit vector fails closed (HTTP `400`/`403` or parser rejection) with exit code `0`.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Opening a public GitHub Issue or public PR containing a working PoC exploit for an undisclosed maintainer vulnerability.
- **Strictly Forbidden**: Running `npm audit fix --force` blindly, which can jump multiple major versions and break production auth or serialization contracts.
- **Strictly Forbidden**: Dismissing a reachable transitive CVE as "indirect" without proving the vulnerable symbol is uninvoked by the parent library.
- **Strictly Forbidden**: Publishing a patched npm/PyPI/crate release while forgetting to update the GHSA `patched_versions` field and publish the advisory, leaving downstream scanners blind.
- **Strictly Forbidden**: Pinning an unmaintained vulnerable fork permanently without documenting compensating network/WAF controls and a migration deadline.

## Progressive References & Worked Example

- Reachability ladder, CVSS/EPSS/KEV SLA table & OpenVEX playbook: [references/ghsa-reachability-playbook.md](references/ghsa-reachability-playbook.md)
- End-to-end transitive CVE reachability proof & GHSA private advisory workflow: [examples/cve-reachability-and-ghsa-disclosure.md](examples/cve-reachability-and-ghsa-disclosure.md)

### Reference: gh-security-advisory-cve/ghsa-reachability-playbook.md

# GHSA Triage, Reachability Analysis & Private Disclosure Playbook

## 1. Multi-Signal Prioritization SLA Matrix

Combine **Reachability**, **CISA KEV** (Known Exploited Vulnerabilities), **EPSS** (Exploit Prediction Scoring System 30-day exploitation probability), and **CVSS v3.1/v4.0** rather than sorting by base CVSS alone:

| Priority | SLA Window | Qualification Criteria | Mandatory Action |
| --- | --- | --- | --- |
| **P0 — Emergency** | `<= 24 hours` | Reachable (`L2/L3`) AND (`CISA KEV = true` OR `EPSS >= 0.50` OR `CVSS >= 9.0` network-exposed) | Immediate hotfix patch, temporary WAF/mitigation rule, emergency release |
| **P1 — Urgent** | `<= 72 hours` | Reachable (`L2/L3`) AND (`CVSS 7.0–8.9` OR `EPSS 0.15–0.49`) | Priority PR with regression test; deploy in next scheduled release train |
| **P2 — Scheduled** | `<= 14 days` | Reachable (`L1/L2`) with `CVSS 4.0–6.9` and `EPSS < 0.15` | Upgrade parent dependency cleanly during normal sprint cadence |
| **P3 — Hygiene** | `<= 30 days` | Unreachable in prod (`L0/L2` negative) OR dev/CI-only tool with trusted inputs | Upgrade at next grouped dependency batch; attach VEX dismissal note |
| **VEX Not-Affected** | Documented | Vulnerable symbol compiled out, OS-inapplicable, or unreachable by static + runtime proof | Record OpenVEX justification + alert dismissal comment with audit date |

## 2. Four-Level Reachability Proof Commands

Execute these concrete checks to separate exploitable paths from dormant transitive packages:

| Level | Question Answered | Verification Commands |
| --- | --- | --- |
| **L0: Artifact Scope** | Does the package enter production builds? | `npm ls --omit=dev <pkg>` / `pnpm why --prod <pkg>` / `cargo tree -e normal -i <crate>` |
| **L1: Module Graph** | Which parent packages import it? | `npm explain <pkg>` / `uv tree --invert --package <pkg>` / `go mod why -m <mod>` |
| **L2: Symbol Invocation** | Is the vulnerable function actually invoked? | `rg -n "<vulnerableSymbol>" src/ node_modules/<parent>/` or `govulncheck ./...` |
| **L3: Input Taint** | Can untrusted user bytes reach the call? | Trace HTTP/queue/file entrypoint -> parser/validation middleware -> call site |

> **Go & Rust Bonus**: Use `govulncheck ./...` (symbol-level call-graph reachability built into Go) and `cargo audit` + `cargo-udeps` to establish mechanical L2 evidence before writing manual greps.

## 3. OpenVEX Justification Taxonomy

When dismissing an alert in GitHub Dependabot or publishing a downstream VEX document, use exact OpenVEX `impact_statement` justifications:

| OpenVEX Justification | Valid Use Condition | Invalid Misuse |
| --- | --- | --- |
| `component_not_present` | Dependency is strictly in `devDependencies` and excluded from shipped artifacts/containers | Package is bundled into client JS or Docker image |
| `vulnerable_code_not_present` | Vulnerable optional submodule or C feature flag is omitted at compile time | Default build compiles the vulnerable object file |
| `vulnerable_code_not_in_execute_path` | Parent library never invokes the affected API (verified via AST/symbol call graph) | Assuming unreachable without inspecting parent source |
| `inline_mitigations_already_exist` | Upstream schema validator or proxy rejects the exploit payload before reaching library | Relying on untested ad-hoc regexes |

## 4. Coordinated GitHub Private Vulnerability Reporting (PVR) Workflow

```mermaid
flowchart LR
    R["Researcher PVR Report"] --> T["Triage & Confirm Repro<br/>(<= 48h Ack)"]
    T --> D["Draft GHSA Advisory<br/>+ Private Fork"]
    D --> F["Implement Patch +<br/>Exploit Regression Test"]
    F --> C["Request CVE via<br/>GitHub CNA"]
    C --> P["Merge Private Fork &<br/>Cut Patched Release"]
    P --> Pub["Publish GHSA +<br/>Notify Downstream"]
```

1. **Acknowledge within 48 hours** inside the private advisory thread without leaking details to public issues.
2. **Spin up the Temporary Private Fork** from the GHSA draft page; push fix + failing-before/passing-after exploit test exclusively to the private fork.
3. **Request a CVE ID** directly via GitHub's CNA workflow on the draft advisory once severity (CVSS v3.1 vector), CWE, and affected version ranges are verified.
4. **Atomic Publish**: Merge the private fork PR, publish the patched package/tag to registries, verify package availability, and immediately publish the GHSA so Dependabot alerts trigger downstream upgrades.

## 5. Transitive Override Safety Patterns

- **npm (`package.json`)**: `"overrides": { "parent-pkg": { "vuln-pkg": "^2.4.1" } }` — scope to the specific parent rather than globally overriding incompatible majors.
- **pnpm (`package.json`)**: `"pnpm": { "overrides": { "parent-pkg>vuln-pkg": ">=2.4.1 <3.0.0" } }`.
- **Rust (`Cargo.toml`)**: Prefer `cargo update -p vuln-crate --precise 1.4.2` before introducing `[patch.crates-io]`.
- **Go (`go.mod`)**: Run `go get module/path@v1.4.2 && go mod tidy` rather than sticky `replace` directives (which do not propagate to downstream Go modules).

---

## Skill: git-conflict-resolver (02-github-git-ops)

# Deterministic Git Conflict Resolver

Synthesize conflicted merges, rebases, and cherry-picks by reconstructing the exact 3-way intent from the common ancestor (`base`), target branch, and incoming commit—never gambling with blind `--ours` or `--theirs` wipes.

## Pre-Flight Inspection Gate

Establish full 3-way visibility before editing a single conflicted hunk:

1. **Enable `zdiff3` Conflict Markers**: Verify `git config merge.conflictStyle` is set to `zdiff3` (or `diff3`). If unset, re-checkout conflicted paths with `git checkout --conflict=zdiff3 <file>` so the `|||||||` common-ancestor block is visible.
2. **Identify Operation Direction (`merge` vs `rebase`)**: Check `.git/MERGE_HEAD`, `.git/rebase-merge`, or `.git/CHERRY_PICK_HEAD`:
   - During **`git merge feature`** on `main`: `<<<<<<< HEAD` = `main` (`ours`), `>>>>>>> feature` = feature branch (`theirs`).
   - During **`git rebase main`** from `feature`: **`<<<<<<< HEAD` = `main` (`ours`)**, while `>>>>>>> <commit>` = your own replaying feature commit (`theirs`)! Never invert these labels.
3. **Inspect Unmerged Paths & Both Commit Intents**: Run `git status --short` and read commit messages + diffs on both sides (`git log --oneline --left-right MERGE_HEAD...HEAD` or `git show REBASE_HEAD`) before deciding how hunks combine.
4. **Separate Generated Files from Source Code**: Identify lockfiles (`pnpm-lock.yaml`, `package-lock.json`, `Cargo.lock`) and auto-generated schemas (`schema.graphql`, protobufs) that must be regenerated from reconciled manifests rather than hand-edited.

## Deterministic Execution Protocol

Resolve every conflicted file systematically using [diff3-resolution-playbook.md](references/diff3-resolution-playbook.md):

1. **Extract Both Branches' Independent Deltas**:
   - Compare `||||||| base` -> `<<<<<<< HEAD` to isolate **Delta A** (what target changed relative to base).
   - Compare `||||||| base` -> `>>>>>>> incoming` to isolate **Delta B** (what incoming changed relative to base).
   - State the non-negotiable behavioral invariant of **Delta A** and **Delta B** explicitly before writing the merged code.
2. **Synthesize Merged Logic Without Silent Drops**:
   - Apply both Delta A and Delta B when orthogonal (e.g., side A added auth tenant check while side B added structured telemetry).
   - When Delta A and Delta B intentionally alter the same contract (e.g., renamed parameter or altered return type), adapt the secondary branch's call sites across the entire file—not only inside the marker lines.
3. **Handle Structural & Generated Conflicts Safely**:
   - **Modify/Delete (`DU`/`UD`)**: Check `git log -n 2 --stat -- <file>` to confirm whether the deletion was a deliberate refactor/rename (`git mv`) before choosing `git rm` vs relocating the modification into the renamed file.
   - **Lockfiles**: Reconcile `package.json`/`Cargo.toml` first, accept one side's lockfile baseline (`git checkout --ours pnpm-lock.yaml`), then run the package manager (`pnpm install` / `cargo update --workspace`) to regenerate valid checksums.
4. **Run Post-Resolution Integrity & Semantic Verification**:
   - Scan for stray markers and whitespace corruption: `git diff --check` and `rg -n '^(<{7}|={7}|>{7}|\|{7})'`.
   - Execute full build/typecheck and targeted tests proving **BOTH** Delta A's invariant and Delta B's invariant hold simultaneously.
5. **Stage & Complete Operation**:
   - Stage verified files (`git add <files>`) and run `git merge --continue` / `git rebase --continue` / `git cherry-pick --continue`.

## Quantitative & Structural Guardrails

- **100% `zdiff3` Visibility**: Zero non-trivial source conflicts may be resolved using 2-way markers lacking the common ancestor (`|||||||`) block.
- **Zero Blind Side Wipes**: `git checkout --ours .` or `git checkout --theirs .` across source directories is banned; any single-side selection requires a file-specific justification proving the discarded delta was superseded.
- **Zero Residual Conflict Markers**: `git diff --check` must exit `0` and `rg '^(<{7}|={7}|>{7}|\|{7})'` must return `0` matches across all staged files before running `--continue`.
- **Dual-Invariant Test Coverage**: Post-resolution test execution must explicitly exercise at least one assertion covering **Delta A** and one assertion covering **Delta B**.
- **Single-Operation Recovery Readiness**: Before starting complex multi-commit rebases, capture the original tip hash (`git rev-parse HEAD`) so `git rebase --abort` or `git reset --hard <orig>` cleanly restores pre-conflict state if assumptions fail.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Running `git checkout --theirs` or `git checkout --ours` blindly on source files to "make the red markers disappear", silently reverting security fixes or features shipped on `main`.
- **Strictly Forbidden**: Assuming `HEAD` (`--ours`) always means "my feature branch"—during `git rebase`, `HEAD` is the upstream base branch and `--ours` wipes your own commit!
- **Strictly Forbidden**: Hand-editing `sha512` hashes or dependency graph blocks inside `package-lock.json` or `pnpm-lock.yaml` instead of regenerating via the package manager.
- **Strictly Forbidden**: Resolving conflict markers inside a function body without checking whether a renamed helper or altered signature broke callers elsewhere in the file.
- **Strictly Forbidden**: Committing merge resolutions without running typecheck/compiler and unit tests first.

## Progressive References & Worked Example

- `zdiff3` anatomy, merge-vs-rebase polarity & conflict taxonomy: [references/diff3-resolution-playbook.md](references/diff3-resolution-playbook.md)
- Complete 3-way TypeScript rebase conflict synthesis & dual-invariant test proof: [examples/three-way-rebase-conflict-resolution.md](examples/three-way-rebase-conflict-resolution.md)

### Reference: git-conflict-resolver/diff3-resolution-playbook.md

# Deterministic 3-Way (`zdiff3`) Conflict Resolution Playbook

## 1. Merge vs Rebase Polarity Trap (Read Before Every Resolution)

Misreading which side is `ours` vs `theirs` causes the highest rate of silent regressions during rebases and cherry-picks:

| Git Operation | Current `HEAD` (`<<<<<<<`, `--ours`, stage `:2:`) | Incoming (`>>>>>>>`, `--theirs`, stage `:3:`) | Common Ancestor (`|||||||`, stage `:1:`) |
| --- | --- | --- | --- |
| `git merge feature` (while on `main`) | `main` branch | `feature` branch | Merge-base of `main` & `feature` |
| `git merge main` (while on `feature`) | `feature` branch | `main` branch | Merge-base of `feature` & `main` |
| `git rebase main` (started from `feature`) | **`main` (upstream target!)** | **Your replaying `feature` commit!** | Parent of the replaying `feature` commit |
| `git cherry-pick <sha>` | Current checked-out branch | Picked commit `<sha>` | Parent `<sha>^` |

Enable `zdiff3` globally (Git >= 2.35) so every future conflict displays minimized common-ancestor context automatically:

```bash
git config --global merge.conflictStyle zdiff3
```

Inspect any three stages of a conflicted file directly without modifying the working tree:

```bash
git show :1:src/path/file.ts   # Common ancestor (base)
git show :2:src/path/file.ts   # HEAD / --ours
git show :3:src/path/file.ts   # Incoming / --theirs
```

## 2. Conflict Taxonomy & Deterministic Playbooks

| `git status -s` Code | Conflict Type | Deterministic Resolution Procedure |
| --- | --- | --- |
| `UU` | Both modified same lines | Re-checkout with `--conflict=zdiff3`, extract Delta A (`base -> HEAD`) and Delta B (`base -> incoming`), synthesize both invariants, run tests. |
| `AA` | Both added same filename | Compare `git show :2:<f>` vs `:3:<f>`. Merge contents if same concept (e.g., index export), or rename one file if unrelated modules collided. |
| `UD` / `DU` | Modify vs Delete | Run `git log -n 3 --summary -- <file>` to detect whether deletion was actually a rename/refactor (`R100`). Port the live branch's edits to the new path, then `git rm` the obsolete path. |
| `DD` | Both deleted | Confirm deletion intent (`git rm <file>`) after verifying zero remaining imports reference the deleted module. |
| Lockfile `UU` | `pnpm-lock.yaml`, `package-lock.json`, `Cargo.lock` | 1) Resolve `package.json`/`Cargo.toml` cleanly. 2) `git checkout --ours <lockfile>`. 3) Run `pnpm install` / `npm install --package-lock-only` / `cargo update --workspace`. 4) Verify frozen install passes. |
| DB Migration `AA` / timestamp collision | Duplicate sequence number | Never overwrite an already-deployed migration; re-number the unmerged branch's migration timestamp strictly after the latest `main` migration and re-run migration tests. |

## 3. Synthesizing Semantic Conflicts Outside Marker Lines

Git reports textual conflicts only when overlapping or adjacent lines differ. Always audit **semantic (silent) conflicts** in the same files:

1. **Duplicate Declarations**: Both branches added an identical import, helper, or route registration at different line numbers—the merge succeeds textually but fails compilation or double-registers middleware.
2. **Signature Drift**: Branch A added a required 3rd parameter (`tenantId: string`) to `chargeCustomer()`; Branch B added a new call site with 2 arguments in a different file. Always run full compiler/typecheck (`tsc --noEmit`, `cargo check`, `go test ./...`)—never test only the conflicted file.
3. **Behavioral Contradiction**: Branch A switched default auth behavior to fail-closed while Branch B added a bypass flag for tests. Explicitly reconcile against security specs before staging.

## 4. Mandatory Post-Resolution Verification Sequence

Run these four mechanical gates before every `git merge --continue` or `git rebase --continue`:

```bash
# Gate 1: Zero residual conflict markers or trailing whitespace artifacts
git diff --check
! grep -rnE '^(<{7}|={7}|>{7}|\|{7})' -- . ':!*.md'

# Gate 2: Inspect the combined resolution diff against BOTH parents
git diff --cc   # Combined diff (merge) or git diff HEAD (rebase)

# Gate 3: Full compilation / static typecheck across entire repo
# Gate 4: Unit + integration tests asserting BOTH Delta A and Delta B invariants
```

## 5. `git rerere` Safety Rules

- Enable `git config rerere.enabled true` when rebasing long-lived stacks to avoid re-solving identical hunks repeatedly.
- If a recorded resolution was wrong, immediately clear it with `git rerere forget <path>` so Git does not silently replay a buggy conflict resolution on future rebases.

---

## Skill: git-bisect-forensics (02-github-git-ops)

# Git Bisect Regression Forensics

Isolate the exact commit introducing a functional bug, memory jump, or latency regression across hundreds of revisions in `O(log2 N)` steps using an automated, side-effect-free `git bisect run` oracle.

## Pre-Flight Inspection Gate

Lock down the working tree and endpoint assumptions before calling `git bisect start`:

1. **Verify Clean Workspace & Full Commit Graph**: Run `git status --porcelain` (must be empty) and verify the repository is not a shallow clone (`git rev-parse --is-shallow-repository` must return `false`; if `true`, run `git fetch --unshallow`).
2. **Store Oracle Outside Tracked History**: Place the bisect test script outside Git's checkout tree (e.g., `/tmp/bisect-oracle.sh` or an ignored untracked scratch directory) so checking out older commits never deletes or alters the script mid-run.
3. **Verify Both Endpoints Empirically**: Execute the oracle script directly against `<bad-ref>` (must exit `1`) and `<good-ref>` (must exit `0`) **before** starting `git bisect run`. Never assume an older tag is good without running the oracle on it.
4. **Scope the Search Surface**: Check merge topology (`git log --oneline --first-parent <good>..<bad> | wc -l`) and determine whether `--first-parent` or `-- <pathspec>` safely collapses irrelevant commits.

## Deterministic Execution Protocol

Execute automated regression isolation using [bisect-oracle-engineering.md](references/bisect-oracle-engineering.md):

1. **Engineer a Strict Exit-Code Oracle Script**:
   - Map **exact** exit codes per `git-bisect(1)`:
     - `0` -> revision is **good** (invariant holds).
     - `1` (any `1..124`, `126..127`) -> revision is **bad** (regression reproduces).
     - `125` -> revision is **untestable** (compile error, missing dependency, syntax break, infra flake) -> instructs Git to skip cleanly.
     - `>= 128` (e.g., `128`) -> **abort bisect immediately** (broken environment or missing fixture).
   - Reset build artifacts and sync lockfile dependencies idempotently inside the oracle before executing the target test; enforce a per-commit execution timeout (`timeout 60s`).
2. **Handle Non-Functional Regressions Statistically**:
   - **Performance/Latency Regressions**: Run warmup passes + odd-numbered sample trials (e.g., 5 runs) and classify based on median runtime vs a clear gap threshold (e.g., `<= 25 ms` good, `>= 60 ms` bad, ambiguous band -> exit `125`).
   - **Intermittent Flakes**: Repeat the reproducer up to `K` trials (`K = 10`); exit `1` on first failure, exit `0` only if all `K` trials succeed.
3. **Launch Bounded Automated Binary Search**:
   - Start with `git bisect start [--first-parent] <bad-ref> <good-ref> [-- <paths>]`.
   - Use custom terms (`git bisect start --term-old=broken --term-new=fixed`) when hunting the commit that *resolved* an issue instead of breaking it.
   - Run `git bisect run /tmp/bisect-oracle.sh | tee /tmp/bisect.log`.
4. **Validate Culprit & Restore Workspace**:
   - Inspect the identified commit (`git show <culprit>`) and its immediate parent (`git show <culprit>^`), confirming the oracle flips cleanly from exit `0` on `<culprit>^` to exit `1` on `<culprit>`.
   - Record `git bisect log` for the incident ticket, then always run `git bisect reset` to return to the original branch.

## Quantitative & Structural Guardrails

- **Endpoint Proof Before Launch**: Zero `git bisect run` sessions start without verbatim exit code `1` on `<bad-ref>` and exit code `0` on `<good-ref>`.
- **Strict Exit-125 Build Separation**: Compile, typecheck, or dependency-install failures inside the oracle must exit `125`—never exit `1`—so broken intermediate commits never falsely blame an innocent change.
- **Per-Commit Timeout Ceiling**: Every oracle command must enforce a hard timeout (`<= 120s` per step) to prevent infinite loops or deadlocks on historical commits from hanging bisect indefinitely.
- **Logarithmic Step Bound**: A 512-commit range must resolve in `<= 10` evaluations (`ceil(log2 512) + 1`), shrinking further when `--first-parent` or path filters apply.
- **Clean Post-Bisect Reset**: Always execute `git bisect reset` after capturing `git bisect log` so the workspace never remains stuck in detached `HEAD` state.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Saving the bisect test script inside a Git-tracked path that gets overwritten or deleted when Git checks out older historical commits.
- **Strictly Forbidden**: Letting compilation or `npm ci` errors return exit code `1`, tricking `git bisect` into misclassifying an unrelated build break as the regression culprit.
- **Strictly Forbidden**: Running `git bisect` blindly across 300 commits by hand clicking and guessing instead of spending 2 minutes writing a deterministic exit-0/1/125 script.
- **Strictly Forbidden**: Bisecting a noisy performance metric with a single un-warmed measurement where CPU jitter flips good/bad classifications randomly.
- **Strictly Forbidden**: Forgetting to verify `<culprit>^` (parent) vs `<culprit>` directly after `git bisect` finishes, especially when multiple commits were skipped (`exit 125`).

## Progressive References & Worked Example

- Exit-code contract, flake/latency oracle patterns & `--first-parent` rules: [references/bisect-oracle-engineering.md](references/bisect-oracle-engineering.md)
- Complete 420-commit latency regression hunt with exit-125 build skipping: [examples/automated-bisect-regression-hunt.md](examples/automated-bisect-regression-hunt.md)

### Reference: git-bisect-forensics/bisect-oracle-engineering.md

# Git Bisect Oracle Engineering & Forensics Reference

## 1. Exact `git bisect run` Exit-Code Contract

Git interprets the child script's POSIX exit status strictly according to `git-bisect(1)`:

| Exit Code | Git Bisect Interpretation | Correct Oracle Usage |
| --- | --- | --- |
| **`0`** | **Good** (`--term-old`) | Target build succeeded AND regression invariant passed |
| **`1`–`124`, `126`–`127`** | **Bad** (`--term-new`) | Target build succeeded AND exact regression reproduced |
| **`125`** | **Skip (Untestable)** | Revision fails to compile, fails dependency install, lacks target module, or lands in inconclusive latency noise band |
| **`128`–`255`** (or killed by signal) | **Abort Immediately** | Missing external fixture, Docker daemon down, or fatal harness misconfiguration — stops search instead of corrupting state |

> **Subtle Bash Trap**: `set -e` causes any failing command (including `cargo build` or `tsc`) to exit `1` instead of `125`! Always wrap build/install steps explicitly: `npm run build || exit 125`.

## 2. Search-Space Pruning Techniques

| Flag / Mode | Command | When to Use | Complexity Impact |
| --- | --- | --- | --- |
| **Standard DAG Bisect** | `git bisect start HEAD v2.4.0` | Linear or rebase-merged history | `ceil(log2 N)` steps |
| **First-Parent Bisect** | `git bisect start --first-parent HEAD v2.4.0` | Merge-commit history where feature branch intermediates are unbuildable | Cuts steps to `ceil(log2 PRs)` and skips broken WIP commits |
| **Path-Scoped Bisect** | `git bisect start HEAD v2.4.0 -- packages/parser/` | Regression provably localized to specific subsystem files | Eliminates commits touching unrelated paths |
| **Reverse ("Fixed") Hunt** | `git bisect start --term-old=broken --term-new=fixed` | Finding which commit *accidentally fixed* a bug across branches | Same `O(log N)` without mental inversion |
| **Worktree Isolation** | `git worktree add ../bisect-wt HEAD` | Running bisect without disrupting your active editor branch or untracked files | Zero workspace contamination |

## 3. Oracle Patterns for Hard Regression Classes

### A. Unbuildable / Lockfile-Shifting Intermediate Commits
When lockfiles changed across the 6-month search window, re-install deterministically only when the lockfile hash differs from the previous run:
```bash
LOCK_HASH="$(sha256sum package-lock.json | awk '{print $1}')"
if [ "${LOCK_HASH}" != "$(cat /tmp/bisect.lockhash 2>/dev/null || true)" ]; then
  npm ci --ignore-scripts >/dev/null 2>&1 || exit 125
  printf '%s' "${LOCK_HASH}" > /tmp/bisect.lockhash
fi
```

### B. Performance / Latency Regressions (Noise-Immune Banding)
Never compare a single sample against a razor-thin threshold. Use:
1. `2` untimed warmup iterations to populate OS page cache / JIT tiering.
2. `5` measured runs; take the **median** (resistant to single GC pauses).
3. **Dead-zone banding**:
   - `median <= GOOD_MAX_MS` -> `exit 0`
   - `median >= BAD_MIN_MS` -> `exit 1`
   - `GOOD_MAX_MS < median < BAD_MIN_MS` -> `exit 125` (skip ambiguous commits rather than mis-routing binary search!)

### C. Intermittent / Flaky Failure Bisect
If a race condition fails ~30% of runs, running 1 trial yields a 70% false-good rate that corrupts binary search permanently. Run `K` trials where `(1 - p)^K < 0.01` (for `p = 0.30`, `K = 13` gives `< 1%` false-good probability):
```bash
for run in $(seq 1 13); do
  timeout 20s npm test -- --run test/race.test.ts >/dev/null 2>&1 || exit 1
done
exit 0
```

## 4. Handling "There are only 'skip'ped commits left to test"

If exit `125` skips land immediately adjacent to the regression, Git prints a narrow candidate set (e.g., 3 commits) instead of 1 exact commit:
1. Run `git bisect log` to record the exact candidate range.
2. Run `git log --stat <last-good>..<first-bad>` to inspect only those 2–4 candidate commits manually.
3. Cherry-pick or apply a temporary build-fix patch on a throwaway worktree if needed to distinguish the exact culprit commit.
4. Always conclude with `git bisect reset` and remove temporary scripts/caches in `/tmp`.

