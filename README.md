# OmniBoost for Google Antigravity

**A zero-dependency, 2-tier cognitive scaffolding and mechanical verification skill suite that elevates fast, high-quota coding models (e.g., Gemini 4 Hydrogen) to frontier-grade engineering discipline across every technical domain.**

[![Runtime: Node.js 20+ ESM](https://img.shields.io/badge/Runtime-Node.js%2020%2B%20ESM-339933)]()
[![Dependencies: Zero](https://img.shields.io/badge/External%20Dependencies-Zero-007ec6)]()
[![Skills: 6 Core + 6 Domain](https://img.shields.io/badge/Skills-6%20Core%20%2B%206%20Domain-6f42c1)]()
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

---

## Why OmniBoost?

Prompt instructions cannot alter a model's weights—so OmniBoost replaces bloated monolithic prompts with **four deterministic engineering mechanisms**:

1. **Mandatory Stage Decomposition**: Forces complex work through inspectable disk artifacts (`docs/SPEC.md` -> `docs/SCHEMATICS.md` -> Atomic Code + Tests -> `docs/AUDIT_REPORT.md` -> `PROJECT_STATE.md`).
2. **2-Tier Progressive Context Loading**: Six lean universal core skills (`<= 160` lines each) enforce reasoning discipline everywhere, while six specialist domain packs stay dormant until triggered and lazy-load deep playbooks from `references/`.
3. **Numeric & Structural Guardrails**: Replaces vague advice with falsifiable rules (max `3` files modified per build/test cycle, `< 120` lines in `PROJECT_STATE.md`, zero stubs, split-before-fit ML boundaries, fixed-timestep `deltaTime` physics, `PK`/`FK`/`UK` ERDs).
4. **Closed-Loop Mechanical Verification**: Pure Node.js 20+ ESM verification scripts validate skill integrity, trigger separation, stub/secret hygiene, and Mermaid diagram syntax before any task is declared complete.

---

## 2-Tier Cognitive Engine Architecture

```mermaid
flowchart TB
    subgraph ROUTER["Google Antigravity Skill Discovery (.agents/skills/ or ~/.gemini/config/skills/)"]
        T1["Tier 1: Universal Cognitive Core (6 Always-Active Skills, <= 160 Lines Each)"]
        T2["Tier 2: Specialist Domain Packs (6 On-Demand Packs, Lazy-Loaded references/)"]
    end

    subgraph PIPELINE["5-Mode Persona Pipeline + State Keeper (AGENTS.md)"]
        M1["1. Architect<br/>core-01-deep-architect<br/>-> docs/SPEC.md"] --> M2["2. Schematic Modeler<br/>core-02-schematics-logical<br/>-> docs/SCHEMATICS.md"]
        M2 --> M3["3. Spec Builder<br/>core-03-spec-builder<br/>-> Atomic <= 3 File Cycles"]
        M3 --> M4["4. Root Debugger<br/>core-04-root-debugger<br/>-> Repro + Minimal Patch"]
        M4 --> M5["5. Adversarial Auditor<br/>core-05-adversarial-qa<br/>-> docs/AUDIT_REPORT.md"]
        M5 --> M6["State Keeper<br/>core-06-state-keeper<br/>-> PROJECT_STATE.md (< 120 Lines)"]
    end

    subgraph GATES["Zero-Dependency Mechanical Verification Gates (scripts/)"]
        G1["validate-skills.mjs"]
        G2["check-trigger-overlap.mjs"]
        G3["validate-diagrams.mjs"]
        G4["check-stubs.mjs"]
    end

    T1 --> PIPELINE
    T2 -->|"Domain Invariants Injected"| M3
    T2 -->|"Domain Audit Rules"| M5
    PIPELINE --> GATES
```

Read the full engineering rationale in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and persona handoff rules in [AGENTS.md](AGENTS.md).

---

## 30-Second Quick Install (Zero Dependencies)

Requires **Node.js 20+**—zero `npm install` required.

```bash
# 1. Inspect all 12 skills, line counts, and bundle memberships
node cli/install.mjs list

# 2. Install into your current Antigravity workspace (.agents/skills/)
node cli/install.mjs install --workspace --bundle all

# Install into workspace AND copy AGENTS.md orchestrator if not already present
node cli/install.mjs install --workspace --bundle all --with-agents

# Or install globally across every Antigravity workspace (~/.gemini/config/skills/)
node cli/install.mjs install --global --bundle all

# Or install a focused domain bundle (automatically includes all 6 core-* skills)
node cli/install.mjs install --workspace --bundle fullstack

# Legacy path compatibility (~/.gemini/antigravity/skills/)
node cli/install.mjs install --compat-antigravity --bundle all

# Preview file operations without writing (--dry-run), audit (doctor), or safely uninstall
node cli/install.mjs install --workspace --bundle ml --dry-run
node cli/install.mjs doctor --workspace
node cli/install.mjs uninstall --workspace
```

**Safe Overwrite Guarantee**: `cli/install.mjs` tracks SHA-256 hashes in `.omniboost-manifest.json`. It never silently overwrites locally customized skill files without `--force`, and `uninstall` removes only OmniBoost-managed directories without touching your custom skills.

---

## Skill & Bundle Matrix

Every domain bundle automatically installs all **6 Tier 1 Core Skills** alongside its specialist Tier 2 pack.

| Bundle Flag | Installed Skills | Primary Engineering Coverage |
| --- | --- | --- |
| `--bundle core` | `core-01-deep-architect`, `core-02-schematics-logical`, `core-03-spec-builder`, `core-04-root-debugger`, `core-05-adversarial-qa`, `core-06-state-keeper` | Architecture specs, validated SRH/HLD/ERD schematics, atomic 1–3 file coding, 5-step scientific debugging, adversarial QA, cross-session state |
| `--bundle fullstack` | 6 Core + `domain-fullstack` | OpenAPI/Zod/Pydantic contracts, strict auth/RBAC, N+1 prevention, transactional migrations, idempotent mutations, 4-state accessible UI |
| `--bundle ml` | 6 Core + `domain-ml-training` | Split-before-fit anti-leakage, fixed RNG seeds, baseline-first + 1-batch overfit check, PyTorch/HF/LoRA VRAM budgets, PR-AUC/F1/mAP/perplexity |
| `--bundle gamedev` | 6 Core + `domain-gamedev` | Fixed-timestep physics (`deltaTime`), explicit FSMs, zero-GC object pooling, Unity C#, Godot GDScript, Unreal C++, Roblox Luau security, Three.js |
| `--bundle devops` | 6 Core + `domain-systems-devops` | Stateless horizontal scaling, backoff with jitter, circuit breakers, multi-stage non-root pinned Dockerfiles, `/healthz` vs `/readyz`, graceful shutdown |
| `--bundle mobile` | 6 Core + `domain-mobile-desktop` | UI thread protection, offline-first outbox & 409 conflict handling, Keychain/Keystore secrets, React Native, Flutter, Swift, Kotlin, Electron, Tauri |
| `--bundle data` | 6 Core + `domain-data-security` | Idempotent partition-safe SQL/ETL pipelines, data quality assertions, parameterized SQL, OWASP Top 10, least-privilege IAM/CORS, STRIDE threat models |
| `--bundle all` | All 6 Core + All 6 Domain Packs (12 Skills) | Complete multi-domain engineering coverage |

---

## Automated Verification Engine

Run all four deterministic verification scripts anytime from the repository root:

```bash
node scripts/validate-skills.mjs          # Frontmatter, folder-name match, Use/Do-not-use, <= 160 lines, refs/examples, links
node scripts/check-trigger-overlap.mjs    # Keyword/bigram similarity & mutual-exclusion audit across all 12 skills
node scripts/validate-diagrams.mjs        # Syntax & balance verification for every Mermaid diagram in Markdown files
node scripts/check-stubs.mjs              # Recursive scan for placeholders, ellipsis omissions, empty catches & leaked secrets
```

---

## Reproducible Before-vs-After Benchmark Suite

OmniBoost ships four standardized 100-point engineering benchmarks in [benchmarks/README.md](benchmarks/README.md) to measure **Plain Fast Model (Baseline)** vs. **Fast Model + OmniBoost** objectively:

| Benchmark | Scenario | Rubric Focus | Baseline | + OmniBoost | Delta |
| --- | --- | --- | :---: | :---: | :---: |
| [B01](benchmarks/tasks/01-fullstack-saas-debug.md) | Multi-file SaaS billing + N+1 & race fix | Spec (15), RBAC (20), N+1/Race (25), Validation (20), Tests (20) | `__/100` | `__/100` | `+__` |
| [B02](benchmarks/tasks/02-ml-training-pipeline.md) | Imbalanced ML training & eval pipeline | Anti-Leakage (25), Seeds (15), Sanity (20), Metrics (20), Checkpoints (20) | `__/100` | `__/100` | `+__` |
| [B03](benchmarks/tasks/03-gamedev-architecture.md) | Frame-independent 2D action controller | Fixed-Step (25), FSM (25), Pool/GC (20), Boundaries (15), Harness (15) | `__/100` | `__/100` | `+__` |
| [B04](benchmarks/tasks/04-srh-logical-blueprint.md) | Flash-sale SRH, HLD, ERD & sequences | SRH/NFR (20), HLD (20), ERD/Idx (25), Failure Seq (20), Validator (15) | `__/100` | `__/100` | `+__` |

Copy the complete scorecard template from [benchmarks/README.md](benchmarks/README.md) to record your model evaluations.

---

## Repository Structure

```text
omniboost-antigravity/
├── README.md                              # Landing page, architecture diagram, bundles & benchmarks
├── CONTRIBUTING.md                        # PR workflow for domain packs, examples & benchmarks
├── LICENSE                                # MIT License
├── AGENTS.md                              # 5-mode persona orchestrator & Tier 2 routing contract
├── cli/
│   └── install.mjs                        # Zero-dependency Node.js 20+ ESM installer, doctor & uninstaller
├── .agents/
│   └── skills/
│       ├── core-01-deep-architect/        # Problem decomposition, tradeoffs & docs/SPEC.md
│       ├── core-02-schematics-logical/    # Validated SRH/SRS, HLD/LLD, Logical ERD, ML & Game diagrams
│       ├── core-03-spec-builder/          # Atomic <= 3-file, zero-stub, spec-locked implementation
│       ├── core-04-root-debugger/         # Scientific 5-step debugging loop + regression test
│       ├── core-05-adversarial-qa/        # Independent security/edge-case/stub audit -> docs/AUDIT_REPORT.md
│       ├── core-06-state-keeper/          # Compact PROJECT_STATE.md (< 120 lines) anti-drift ledger
│       ├── domain-fullstack/              # Web APIs, OpenAPI/Zod, RBAC, N+1, migrations, 4-state UI
│       ├── domain-ml-training/            # Split-before-fit, seeding, 1-batch sanity, VRAM, PR-AUC/F1
│       ├── domain-gamedev/                # Fixed timestep, FSMs, object pooling, Unity/Godot/Unreal/Roblox/Three.js
│       ├── domain-systems-devops/         # Backoff+jitter, circuit breakers, Docker/K8s, probes, graceful shutdown
│       ├── domain-mobile-desktop/         # UI thread safety, offline sync, Keychain/Keystore, RN/Flutter/Swift/Kotlin/Tauri
│       └── domain-data-security/          # Idempotent SQL/ETL, DQ assertions, OWASP Top 10, IAM/CORS, STRIDE
├── scripts/
│   ├── validate-skills.mjs                # Enforces frontmatter, triggers, <= 160 line cap, refs/examples & links
│   ├── check-trigger-overlap.mjs          # Detects overlapping or ambiguous skill triggers across all 12 skills
│   ├── check-stubs.mjs                    # Scans codebases for placeholders, empty catches & leaked secrets
│   └── validate-diagrams.mjs              # Validates every Mermaid diagram block across all Markdown files
├── benchmarks/
│   ├── README.md                          # Reproducible Baseline vs. OmniBoost scoring methodology & template
│   └── tasks/
│       ├── 01-fullstack-saas-debug.md     # Full-stack SaaS RBAC + N+1 + race condition task & 100-pt rubric
│       ├── 02-ml-training-pipeline.md     # Imbalanced ML training pipeline task & 100-pt rubric
│       ├── 03-gamedev-architecture.md     # Frame-independent 2D action controller task & 100-pt rubric
│       └── 04-srh-logical-blueprint.md    # Flash-sale SRH/HLD/ERD/sequence blueprint task & 100-pt rubric
└── docs/
    ├── ARCHITECTURE.md                    # Why 2-tier cognitive scaffolding beats monolithic prompts
    ├── WORKFLOWS.md                       # 5 copy-paste prompt workflows for real engineering tasks
    └── CREATING-DOMAIN-PACKS.md           # 5-minute guide to contributing new specialist domain packs
```

---

## Copy-Paste Workflows & Contributing New Domain Packs

- **Start immediately with proven prompts**: [docs/WORKFLOWS.md](docs/WORKFLOWS.md) (Greenfield Full-Stack, ML Training, Game Mechanics, Bug Investigation, SRH + Logical ERD).
- **Contribute a specialist pack in 5 minutes** (Embedded/IoT, Cloud/Terraform, Web3/Smart Contracts, Competitive Programming): read [docs/CREATING-DOMAIN-PACKS.md](docs/CREATING-DOMAIN-PACKS.md) and [CONTRIBUTING.md](CONTRIBUTING.md).
