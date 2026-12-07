# OmniBoost Copy-Paste Workflows

Use these five ready-to-run prompt workflows inside Google Antigravity after installing OmniBoost (`node cli/install.mjs install --workspace --bundle all`). Each prompt invokes the exact Tier 1 stage sequence and Tier 2 specialist pack(s) needed so fast high-quota models stay disciplined from first turn to final verified handoff.

---

## Workflow 1: Greenfield Full-Stack SaaS Application

**Active Skills**: `core-01-deep-architect` -> `core-02-schematics-logical` -> `core-03-spec-builder` -> `core-05-adversarial-qa` -> `core-06-state-keeper` + `domain-fullstack`

```text
Follow the OmniBoost multi-role pipeline defined in AGENTS.md:

1. Start in Architect mode (core-01-deep-architect) + domain-fullstack.
   Inspect my workspace manifests first, then write docs/SPEC.md for:
   <DESCRIBE YOUR APP, ROLES, CORE FLOWS, AND CONSTRAINTS HERE>
   Include explicit assumptions, non-goals, >= 2 architectural alternatives with tradeoffs,
   failure modes, and bounded milestones (<= 3 files per verification cycle).

2. Move to Schematic Modeler mode (core-02-schematics-logical).
   Write docs/SCHEMATICS.md with an SRH/SRS hierarchy, HLD trust-boundary flowchart,
   3NF Logical ERD (exact types, PK/FK/UK, query-driven indexes), and happy + failure
   sequence diagrams. Run `node scripts/validate-diagrams.mjs --path docs/SCHEMATICS.md`
   until exit code 0.

3. Execute milestones sequentially in Spec Builder mode (core-03-spec-builder) + domain-fullstack:
   enforce schema-first validation, strict auth/RBAC on every mutating route, zero N+1 queries,
   idempotent mutations, and 4-state accessible UI (loading/empty/error/data). Verify after
   every <= 3 files edited.

4. Finish in Adversarial Auditor mode (core-05-adversarial-qa) writing docs/AUDIT_REPORT.md
   (run `node scripts/check-stubs.mjs`, linter, typecheck, and full tests), then update
   PROJECT_STATE.md (< 120 lines) via core-06-state-keeper.
```

---

## Workflow 2: End-to-End ML Model Training & Evaluation Run

**Active Skills**: `core-01-deep-architect` -> `core-02-schematics-logical` -> `core-03-spec-builder` -> `core-05-adversarial-qa` -> `core-06-state-keeper` + `domain-ml-training`

```text
Execute an anti-leakage ML training build using OmniBoost:

1. Inspect my Python environment, GPU/CPU hardware, installed libraries, and dataset schema.
   Write docs/SPEC.md (core-01-deep-architect + domain-ml-training) specifying split strategy
   (stratified/group/chronological), target evaluation metrics (PR-AUC/F1/mAP/perplexity—never
   blind accuracy on imbalanced classes), VRAM budget, and baseline floor.

2. Write the end-to-end data & fit/transform isolation lineage diagram in docs/SCHEMATICS.md
   (core-02-schematics-logical) and verify with `node scripts/validate-diagrams.mjs`.

3. Implement the training & evaluation pipeline (core-03-spec-builder + domain-ml-training):
   - Global deterministic RNG seeds + persisted config
   - Strict train/val/test split BEFORE any scaling, encoding, imputation, or resampling
   - Simple interpretable baseline evaluated on the identical val split
   - Mandatory 1-batch overfit sanity check before full training
   - AMP mixed precision, gradient clipping (max_norm=1.0), NaN circuit breaker, atomic checkpoints

4. Audit for silent data leakage, tensor graph leaks, and stubs (core-05-adversarial-qa),
   record results in docs/AUDIT_REPORT.md, and checkpoint PROJECT_STATE.md (core-06-state-keeper).
```

---

## Workflow 3: Game Core Mechanics & Real-Time Simulation Build

**Active Skills**: `core-01-deep-architect` -> `core-02-schematics-logical` -> `core-03-spec-builder` -> `core-05-adversarial-qa` -> `core-06-state-keeper` + `domain-gamedev`

```text
Build this gameplay system using OmniBoost (domain-gamedev + Tier 1 core):

Target Engine / Language: <Unity C# / Godot GDScript / Unreal C++ / Roblox Luau / Three.js / ESM>
Gameplay Feature: <DESCRIBE CHARACTER CONTROLLER, COMBAT, PHYSICS, OR MULTIPLAYER MECHANIC>

1. Write docs/SPEC.md (core-01-deep-architect) locking target frame budget (60/120 FPS),
   fixed physics tick rate (dt = 1/60), server-authoritative vs client-cosmetic boundary,
   and pool capacities.

2. Write docs/SCHEMATICS.md (core-02-schematics-logical) with an explicit stateDiagram-v2
   FSM and fixed-timestep ECS / netcode tick flowchart. Validate with
   `node scripts/validate-diagrams.mjs`.

3. Implement in bounded <= 3 file cycles (core-03-spec-builder + domain-gamedev):
   - Separate input latching, fixed-timestep simulation (clamped accumulator), and render interpolation
   - Explicit FSM enum/transitions (zero boolean flag sprawl)
   - Fixed-capacity zero-allocation object pool for projectiles/VFX
   - Headless multi-FPS determinism test proving 30/60/144 FPS yield identical displacement

4. Run core-05-adversarial-qa + `node scripts/check-stubs.mjs`, write docs/AUDIT_REPORT.md,
   and update PROJECT_STATE.md via core-06-state-keeper.
```

---

## Workflow 4: Scientific Production Bug Investigation

**Active Skills**: `core-04-root-debugger` -> `core-05-adversarial-qa` + matching `domain-*` pack

```text
Activate Root Debugger mode (core-04-root-debugger) with strict scientific discipline.

Observed Symptom / Failing Command:
<PASTE ERROR MESSAGE, STACK TRACE, OR FAILING BEHAVIOR>

Rules you MUST enforce:
1. Do NOT edit production source files until you execute a failing command or minimal
   reproducer and observe the exact failure output.
2. State 2–3 ranked, falsifiable hypotheses citing exact file:line suspects.
3. Instrument and isolate until one single-sentence root cause is empirically proven.
4. Apply the minimal root-cause patch (<= 3 files) and remove all temporary debug logs.
5. Add a permanent automated regression test that fails without the patch and passes with it.
6. Run core-05-adversarial-qa (`node scripts/check-stubs.mjs` + full test suite) and report
   exact command exit codes.
```

---

## Workflow 5: Publication-Grade SRH / SRS + Logical Data Model Spec

**Active Skills**: `core-01-deep-architect` -> `core-02-schematics-logical` -> `core-06-state-keeper`

```text
Activate Architect (core-01-deep-architect) followed by Schematic Modeler
(core-02-schematics-logical) for:
<DESCRIBE SYSTEM, SCALE TARGETS, AND COMPLIANCE/LATENCY CONSTRAINTS>

Deliverables on disk:
1. docs/SPEC.md: scope, non-goals, assumptions, >= 2 architectural options with weighted
   tradeoff matrix, failure/rollback table, and atomic execution roadmap.
2. docs/SCHEMATICS.md:
   - Complete SRH/SRS hierarchy (numbered FR-xx, quantitative NFR-xx, actors, boundaries)
   - High-Level System Schematic (balanced Mermaid flowchart subgraphs for trust zones)
   - Normalized 3NF Logical Data Model (strict Mermaid erDiagram with SQL types, PK/FK/UK,
     cardinality, 3NF normalization audit, and query-driven index table)
   - Domain-specific flow diagrams (happy + failure/retry sequenceDiagram, ML lineage, or Game FSM)
3. Execute `node scripts/validate-diagrams.mjs --path docs/SCHEMATICS.md` and repair any
   syntax defect until exit code 0.
4. Summarize locked decisions into PROJECT_STATE.md (< 120 lines) via core-06-state-keeper.
```
