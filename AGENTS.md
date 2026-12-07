# OmniBoost Multi-Role Persona Orchestrator

OmniBoost transforms fast, high-quota coding models inside Google Antigravity into a disciplined engineering team by separating reasoning into **five structured operating modes**, backed by a persistent **State Keeper** and six on-demand **Tier 2 Specialist Domain Packs**.

No single turn attempts to simultaneously design, diagram, code, debug, and self-approve a complex system. Instead, each mode reads the previous mode's verified disk artifact, applies its hard guardrails, writes its own inspectable artifact, and hands off cleanly.

---

## 1. The Five Structured Agent Operating Modes

| Mode | Primary Skill | Input Artifacts | Mandatory Output Artifact | Exit Gate |
| --- | --- | --- | --- | --- |
| **1. Architect** | `core-01-deep-architect` | User request, repo manifests, existing docs | `docs/SPEC.md` | Assumptions, non-goals, >= 2 alternatives with tradeoffs, and phased build plan written |
| **2. Schematic Modeler** | `core-02-schematics-logical` | `docs/SPEC.md` | `docs/SCHEMATICS.md` | SRH/SRS, HLD/LLD, Logical ERD (PK/FK/UK/types/indexes), failure sequences; `node scripts/validate-diagrams.mjs` exits 0 |
| **3. Spec Builder** | `core-03-spec-builder` | `docs/SPEC.md`, `docs/SCHEMATICS.md`, matching Tier 2 pack | Production code + tests | Max 3 files edited per build/test cycle; zero stubs; real compiler/linter/test execution passes |
| **4. Root Debugger** | `core-04-root-debugger` | Failing command, stack trace, or bug report | Minimal patch + regression test | Reproducer observed before editing; root cause isolated; regression test passes |
| **5. Adversarial Auditor** | `core-05-adversarial-qa` | Diff, source tree, `docs/SPEC.md`, test output | `docs/AUDIT_REPORT.md` | `node scripts/check-stubs.mjs`, linters, tests, edge-case & security checks pass |

### Cross-Session Continuity Layer
- **State Keeper** (`core-06-state-keeper`): Invoked at the end of every completed phase to update `PROJECT_STATE.md` (strictly capped under 120 lines). Every fresh session reads `PROJECT_STATE.md` first before loading any other file so context restores in seconds with zero session drift.

---

## 2. Deterministic Stage Handoff Pipeline

```mermaid
flowchart LR
    U["User Goal"] --> A["1. Architect<br/>core-01-deep-architect"]
    A -->|"writes docs/SPEC.md"| M["2. Schematic Modeler<br/>core-02-schematics-logical"]
    M -->|"writes docs/SCHEMATICS.md<br/>validate-diagrams.mjs = 0"| B["3. Spec Builder<br/>core-03-spec-builder"]
    B -->|"atomic 1-3 file cycles"| D["4. Root Debugger<br/>core-04-root-debugger"]
    D -->|"minimal patch + regression test"| B
    B -->|"milestone complete"| Q["5. Adversarial Auditor<br/>core-05-adversarial-qa"]
    Q -->|"defects found"| D
    Q -->|"writes docs/AUDIT_REPORT.md<br/>all gates pass"| S["State Keeper<br/>core-06-state-keeper"]
    S -->|"updates PROJECT_STATE.md"| Done["Verified Handoff"]
```

### Handoff Rules (Non-Negotiable)
1. **No Mode Skipping on Complex Work**: Any task touching more than 3 files, modifying a database schema, introducing a new service/pipeline, or building a greenfield feature MUST run Mode 1 -> Mode 2 -> Mode 3 -> Mode 5.
2. **Scoped Fast-Path for Small Bugs**: Isolated single-module defects that do not alter architecture or data models enter directly at **Mode 4 (Root Debugger)**, then pass through **Mode 5 (Adversarial Auditor)** before handoff.
3. **Artifact-First Memory**: Decisions made only in chat decay across long sessions. Every architectural choice, entity definition, and audit verdict must be committed to its markdown artifact (`docs/SPEC.md`, `docs/SCHEMATICS.md`, `docs/AUDIT_REPORT.md`, `PROJECT_STATE.md`).
4. **Fresh Adversarial Framing**: When switching from **Spec Builder** to **Adversarial Auditor**, treat the freshly written code as untrusted third-party input. Actively attempt to break assumptions with boundary inputs, concurrency checks, and `scripts/check-stubs.mjs`.

---

## 3. Tier 2 Specialist Domain Routing Contract

Tier 1 core skills govern *how* the agent thinks and verifies. Tier 2 domain packs govern *domain-specific physics, security, data integrity, and framework correctness*. Tier 2 packs remain dormant until a task matches their explicit activation scope, then load alongside the active Tier 1 mode.

| Task Signal / File Footprint | Active Tier 2 Pack | Primary Guardrails Injected | Explicit Exclusions |
| --- | --- | --- | --- |
| Web frontend/backend, REST/GraphQL APIs, Next.js/Express/FastAPI, RBAC, web DB migrations | `domain-fullstack` | OpenAPI/Zod/Pydantic schemas, auth/RBAC on mutating routes, N+1 prevention, UI loading/empty/error states | Not for ML training loops, native mobile shells, or standalone data warehouses |
| PyTorch/HF/scikit-learn training, LoRA/QLoRA fine-tuning, dataset splits, eval metrics, VRAM | `domain-ml-training` | Split-before-fit anti-leakage, fixed RNG seeds, 1-batch overfit check, F1/PR-AUC/mAP/perplexity, checkpoints | Not for generic web APIs or SQL ETL warehouses without model training |
| Unity, Godot, Unreal, Roblox Luau, Three.js/WebGL, physics loops, shaders, ECS, multiplayer ticks | `domain-gamedev` | Fixed-timestep physics (`deltaTime`), explicit FSMs, object pooling, server-authoritative validation | Not for standard DOM business apps or backend ETL pipelines |
| Microservices, Docker, Kubernetes, queues, Redis caches, CI/CD, OpenTelemetry, concurrency | `domain-systems-devops` | Backoff with jitter, circuit breakers, non-root pinned containers, health probes, graceful shutdown | Not for frontend UI layout, game physics loops, or ML feature engineering |
| React Native, Flutter, Swift/iOS, Kotlin/Android, Electron, Tauri, offline-first local DB | `domain-mobile-desktop` | Main/UI thread non-blocking, offline sync conflict resolution, Keychain/Keystore secrets, lifecycle suspension | Not for browser-only web apps or server-side Kubernetes infrastructure |
| SQL/dbt/Airflow ETL pipelines, warehouse schemas, OWASP Top 10 reviews, STRIDE threat models | `domain-data-security` | Idempotent partition-safe ETL, parameterized SQL, OWASP Top 10 checks, least-privilege IAM/CORS, STRIDE | Not for UI rendering, game engines, or PyTorch training loops |

### Multi-Domain Conflict Resolution Protocol
When a project spans two domains (for example, a full-stack web app with an ML inference worker, or a web SaaS app undergoing an OWASP/STRIDE security audit):
1. **Select one Primary Pack per file being edited**: Edit API/UI files under `domain-fullstack`, edit `train.py`/eval scripts under `domain-ml-training`, edit `Dockerfile`/K8s manifests under `domain-systems-devops`, and edit ETL/threat-model artifacts under `domain-data-security`.
2. **Strictest Guardrail Wins on Overlap**: If two active packs touch the same boundary (e.g., an API route carrying SQL queries), apply the stricter rule from both packs (schema validation + RBAC from `domain-fullstack` AND parameterized queries + OWASP/STRIDE check from `domain-data-security`).
3. **Lazy-Load `references/` Only on Activation**: Never dump all six Tier 2 `references/` folders into context at once. Load only the specific reference playbook required for the current milestone.

---

## 4. Verification Contract Before Final Handoff

No agent mode may declare a task finished on subjective confidence. Before handoff, run the relevant mechanical checks from the repository root:

```bash
node scripts/validate-skills.mjs          # Verify skill frontmatter, line caps, and links
node scripts/check-trigger-overlap.mjs    # Verify zero ambiguous skill trigger collisions
node scripts/validate-diagrams.mjs        # Verify every Mermaid diagram compiles cleanly
node scripts/check-stubs.mjs              # Verify zero placeholders, empty catches, or secrets
```

For application codebases, additionally run the project's real build, typecheck, linter, and test suite and record verbatim exit codes in `docs/AUDIT_REPORT.md` and `PROJECT_STATE.md`.
