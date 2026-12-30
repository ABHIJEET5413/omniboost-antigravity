# OmniBoost v2.0 — The Universal Cross-Agent Skill OS

**A zero-dependency, model-agnostic, 202-skill cognitive scaffolding and mechanical verification platform that elevates any everyday, fast, budget, or open-weight AI model (Gemini Flash, GPT-4o-mini/o4-mini, Claude Haiku/Sonnet, DeepSeek, Qwen, Llama) to frontier engineering and product discipline across every major AI agent platform.**

[![Runtime: Node.js 20+ ESM](https://img.shields.io/badge/Runtime-Node.js%2020%2B%20ESM-339933)]()
[![Dependencies: Zero](https://img.shields.io/badge/External%20Dependencies-Zero-007ec6)]()
[![Catalog: 202 Skills / 20 Categories](https://img.shields.io/badge/Catalog-202%20Skills%20%7C%2020%20Categories-6f42c1)]()
[![Bundles: 25 Curated Role Stacks](https://img.shields.io/badge/Curated%20Bundles-25%20Role%20Stacks-d97706)]()
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

---

## Why OmniBoost v2.0?

Prompt rhetoric cannot alter a model's weights—and dumping 200+ bloated prompts into context ruins everyday models through attention dilution. **OmniBoost v2.0 solves both problems through four deterministic engineering mechanisms**:

1. **Mandatory Disk-Artifact Stage Pipeline**: Breaks complex work into inspectable stages (`docs/SPEC.md` -> `docs/SCHEMATICS.md` -> Atomic `<= 3`-file Code + Tests -> `docs/AUDIT_REPORT.md` -> `PROJECT_STATE.md < 120 lines`) so fast models never hallucinate architecture mid-file or lose state on turn 20.
2. **Anti-Bloat 3-Tier Progressive Loading**: Stores **202 specialist skills across 20 categories** in `skills/`, but installs **only 8–18 active skills** per role bundle (plus surgical `add <skill-id>`). Every `SKILL.md` is strictly `<= 160` lines, while deep `references/` checklists and `examples/` walkthroughs load strictly on demand.
3. **Zero Lock-In Cross-Agent Installer & Exporter**: One pure Node.js 20+ CLI (`cli/install.mjs`) deploys native skills and companion instructions across **Google Antigravity, Claude Code, OpenAI Codex CLI, Cursor, GitHub Copilot, Windsurf, ChatGPT Custom GPTs/Projects**, and the universal `SKILL.md` standard.
4. **Closed-Loop Mechanical Verification**: Six zero-dependency verification scripts plus a portable `cli/verify.mjs` enforce frontmatter contracts, trigger separation (`0` collisions), anti-slop shingle uniqueness (`<= 45%`), valid Mermaid syntax, and zero stubs/leaked secrets.

---

## Cross-Agent Compatibility Matrix

| Agent / Platform | `--agent` Flag | Workspace Skills Path | Global Skills Path | Companion Instructions Generated |
| --- | --- | --- | --- | --- |
| **Google Antigravity** | `antigravity` *(default)* | `.agents/skills/` | `~/.gemini/config/skills/` | `AGENTS.md` (opt-in via `--with-agents`) |
| **Claude Code** | `claude` | `.claude/skills/` | `~/.claude/skills/` | `CLAUDE.md` |
| **OpenAI Codex CLI** | `codex` | `.codex/skills/` | `~/.codex/skills/` | `AGENTS.md` |
| **Cursor** | `cursor` | `.cursor/skills/` | `~/.cursor/skills/` | `.cursor/rules/omniboost.mdc` |
| **GitHub Copilot** | `copilot` | `.github/skills/` | `~/.copilot/skills/` | `.github/copilot-instructions.md` |
| **Windsurf** | `windsurf` | `.windsurf/skills/` | `~/.codeium/windsurf/skills/` | `.windsurfrules` |
| **ChatGPT Custom GPT / Projects** | `chatgpt` *(export)* | `exports/chatgpt/<bundle>-instructions.md` (`<= 7,500` chars) + `*-knowledge-pack.md` | N/A (copy-paste + file upload) | Pre-built packs in [`exports/chatgpt/`](exports/chatgpt/) |
| **Universal Agent Skills** | `universal` | `.agents/skills/` | `~/.agents/skills/` | `AGENTS.md` |

---

## 3-Tier Anti-Bloat Cognitive Architecture

```mermaid
flowchart TB
    subgraph LIB["Tier 0: Full 202-Skill Library (skills/ — Zero Idle Context Cost)"]
        CAT["20 Specialist Categories<br/>202 Distinct Skills + CATALOG.md"]
        CLI["cli/install.mjs<br/>search | add | install --bundle | export"]
    end

    subgraph ACTIVE["Tier 1: Curated Role Bundle (8-18 Active Skills, <= 160 Lines Each)"]
        CORE["Cognitive Core (6-8 Skills)<br/>Architect -> Schematics -> Builder -> Debugger -> QA -> State"]
        SPEC["Active Role Specialists (2-12 Skills)<br/>e.g. fullstack | ml | devops | github-ops | indie-saas"]
    end

    subgraph LAZY["Tier 2: On-Demand Deep Playbooks (Zero Idle Tokens)"]
        REF["references/*.md<br/>Decision Tables, Failure Catalogs & Checklists"]
        EX["examples/*.md<br/>Input -> Frontier-Grade Output Walkthroughs"]
    end

    subgraph GATES["Zero-Dependency Mechanical Verification Gates"]
        V1["cli/verify.mjs (Portable Mermaid + Stub/Secret Gate)"]
        V2["scripts/validate-skills.mjs & check-trigger-overlap.mjs"]
        V3["scripts/check-uniqueness.mjs (Anti-Slop Gate)"]
        V4["scripts/build-registry.mjs --check"]
    end

    CAT --> CLI
    CLI --> ACTIVE
    CORE --> LAZY
    SPEC --> LAZY
    ACTIVE --> GATES
```

Read the complete engineering rationale in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and orchestrator contracts in [AGENTS.md](AGENTS.md) and [CLAUDE.md](CLAUDE.md).

---

## 30-Second Quick Start

### Option 1 — CLI Install for Any Coding Agent (`Node.js 20+`, Zero `npm install`)

```bash
# 1. Browse all 25 curated bundles or search across 202 skills without loading them
node cli/install.mjs list --bundles
node cli/install.mjs search postgres

# 2. Install a focused role bundle (8-18 skills) for your agent platform
node cli/install.mjs install --agent antigravity --workspace --bundle fullstack --with-agents
node cli/install.mjs install --agent claude      --workspace --bundle ml
node cli/install.mjs install --agent cursor      --workspace --bundle web-design
node cli/install.mjs install --agent codex       --workspace --bundle devops
node cli/install.mjs install --agent copilot     --workspace --bundle github-ops

# 3. Add a single surgical specialist skill anytime
node cli/install.mjs add sys-rust-ownership-safety --agent claude --workspace

# 4. Audit installed OmniBoost skills (ignores your unrelated custom skills!) or cleanly uninstall
node cli/install.mjs doctor --agent antigravity --workspace
node cli/install.mjs uninstall --agent antigravity --workspace

# 5. Run the portable verifier inside ANY target repository
node cli/verify.mjs --path /path/to/your-project
```

**Manifest-Scoped Safety Guarantee**: `cli/install.mjs` tracks SHA-256 content hashes in `.omniboost-manifest.json`. Upgrades never silently overwrite locally edited files without `--force`, `doctor` audits strictly OmniBoost-managed skills without failing on your custom skills, and `uninstall` removes only OmniBoost-managed directories.

### Option 2 — Zero-CLI Setup for ChatGPT Projects, Custom GPTs & Claude Projects

No terminal required! Open any pre-built starter bundle in [`exports/chatgpt/`](exports/chatgpt/) (`core`, `fullstack`, `ml`, `devops`, `github-ops`, `indie-saas`, `student-capstone`, `productivity`)—or generate any of the 25 bundles on demand:

```bash
node cli/install.mjs export --agent chatgpt --bundle indie-saas --out exports/chatgpt
```

1. Copy-paste `exports/chatgpt/<bundle>-instructions.md` (strictly `<= 7,500` characters) into **Custom GPT Instructions** or **ChatGPT / Claude Project Instructions**.
2. Upload `exports/chatgpt/<bundle>-knowledge-pack.md` into **Project Knowledge / Files**.
3. Start prompting with copy-paste workflows from [docs/WORKFLOWS.md](docs/WORKFLOWS.md).

### Option 3 — One-Command Skill Registry Install

```bash
npx skills add ABHIJEET5413/omniboost-antigravity
```

---

## Live Proof: Everyday Fast Model + OmniBoost in Action

Unedited architecture output generated by an everyday high-quota fast coding model with OmniBoost active:

- **Output:** `608` lines generated (`132` lines in `docs/SPEC.md` + `476` lines in `docs/SCHEMATICS.md`) for a multi-tenant URL Shortener with rate limiting.
- **Architecture Rigor:** `FR-01`–`FR-07`, quantitative `NFR-01`–`NFR-06` targets, Option A vs. Option B tradeoff matrix, 6-category STRIDE threat table, and atomic `M1`–`M8` milestones.
- **Schematics & Logical Model:** SRH functional hierarchy, 5 trust-boundary HLD subgraphs (`TB_CLIENT`, `TB_EDGE`, `TB_CORE`, `TB_DATA`, `TB_EXT`), 11-entity 3NF Logical ERD with `PK`/`FK`/`UK` constraints and query-driven index table, plus failure-path sequence diagrams (`401/403`, `429`, `422`, `409`, `410`, `503`).
- **Mechanical Gate:** Standalone diagram verifier passed **5/5 Mermaid diagrams (`EXIT:0`)** on the first run.

![Rendered High-Level System Schematic and 11-Entity 3NF Logical ERD generated with OmniBoost](docs/assets/hld-erd-preview.png)
*Rendered 5-trust-boundary High-Level Schematic and 11-entity 3NF Logical ERD generated under `core-02-schematics-logical`.*

![Standalone Mermaid diagram verifier passing 5/5 diagrams with EXIT:0](docs/assets/validator-pass.png)
*Closed-loop verification: standalone diagram validator passing 5/5 Mermaid diagrams with `EXIT:0` on the first run.*

---

## Complete 20-Category / 202-Skill Catalog Overview

Explore every skill, trigger description, tag, and curated bundle in **[`CATALOG.md`](CATALOG.md)** (auto-generated from disk alongside [`registry.json`](registry.json)). Never load all 202 skills into one context—pick a **Curated Bundle** (`8–18` active skills) below:

| # | Category | Skills | Recommended Bundle(s) | Core Specialist Coverage |
| :---: | --- | :---: | --- | --- |
| 01 | **Cognitive Core** | 8 | `core` | Architect, Schematics/ERD, Spec Builder, Root Debugger, Adversarial QA, State Keeper, Task Router, Prompt Optimizer |
| 02 | **GitHub & Git Operations** | 14 | `github-ops`, `git-maintainer` | PR reviews/authoring, Actions CI/CD, releases, issue triage, CODEOWNERS, CVEs, monorepos, merge conflicts, bisect |
| 03 | **Web Design & UI/UX** | 14 | `web-design`, `fullstack` | Design tokens, responsive grids, WCAG 2.2 a11y, motion, conversion pages, dashboards, typography, theming, forms, skeletons |
| 04 | **Frontend Web Engineering** | 14 | `frontend`, `fullstack` | React, Next.js App Router, Vue/Nuxt, SvelteKit, strict TS, state, server caching, Core Web Vitals, PWA, WS/SSE, Vite |
| 05 | **Backend & APIs** | 14 | `backend`, `fullstack` | OpenAPI REST, GraphQL, tRPC/gRPC, RBAC/ABAC, webhooks, queues, rate limits, uploads, billing ledgers, multi-tenancy, Redis |
| 06 | **Databases & Storage** | 10 | `databases` | Postgres indexing, `EXPLAIN` plans, zero-downtime migrations, NoSQL, hybrid vectors, event sourcing, ORM N+1, locking, DR |
| 07 | **Testing & Quality Assurance** | 10 | `qa-testing` | Unit doubles, contract tests, Playwright/Cypress E2E, load/stress, property/mutation, flaky forensics, visual regression, chaos |
| 08 | **AI, ML & LLM Engineering** | 14 | `ml`, `ai-agents` | Anti-leakage training, PyTorch/HF/LoRA VRAM, RAG retrieval, structured outputs, evals, agents, routing, CV, audio, guardrails |
| 09 | **Data Engineering & Analytics** | 10 | `data` | Idempotent SQL ETL, dbt tests, Airflow/Dagster, Spark/Polars, data contracts, Kafka streaming, BI metrics, A/B stats, scraping |
| 10 | **DevOps & Cloud Infrastructure** | 12 | `devops` | Hardened Docker, K8s probes, Terraform IaC, IAM, OpenTelemetry, runbooks, zero-downtime deploys, Linux safety, DNS/TLS, FinOps |
| 11 | **Security & AppSec** | 10 | `security` | OWASP Top 10, STRIDE threat modeling, SBOM, OAuth2/JWT, XSS/SSRF defense, API fuzzing, secret remediation, crypto, GDPR |
| 12 | **Mobile & Desktop Clients** | 10 | `mobile` | React Native/Expo, Flutter, SwiftUI, Jetpack Compose, Electron IPC, Tauri Rust, offline sync, battery/memory, store releases |
| 13 | **GameDev & Real-Time 3D** | 10 | `gamedev` | Fixed-timestep physics, FSM/BT, zero-GC pooling, Unity C#, Godot GDScript, Unreal C++, Roblox Luau, Three.js/GLSL, netcode |
| 14 | **Systems, CLI & Embedded IoT** | 8 | `systems-iot` | Rust ownership, modern C++, Go concurrency, zero-dep CLIs, MCU/RTOS firmware, binary parsing, flamegraphs, portability |
| 15 | **Web3 & Smart Contracts** | 6 | `web3` | Solidity CEI safety, Foundry invariant fuzzing, gas packing, audits, wallet/RPC resilience, reorg-safe subgraphs |
| 16 | **Docs & Technical Architecture** | 8 | `docs-arch` | RFCs/ADRs, OpenAPI SDK docs, Mermaid C4 diagrams, codebase onboarding, migration guides, Diataxis tutorials, capstones, pitches |
| 17 | **Product & Strategy** | 8 | `product`, `indie-saas` | PRDs/Gherkin stories, MVP slicing, sprint risk registers, teardowns, feedback synthesis, North Star KPI trees, pricing, postmortems |
| 18 | **Growth, SEO & Content** | 8 | `growth-seo` | Technical SEO/JSON-LD, landing copy, DevRel launches, lifecycle email, social repurposing, funnel SQL, CRO audits, brand voice |
| 19 | **Algorithms & Applied Math** | 6 | `algorithms` | Complexity budgets, DP/graph modeling, brute-force stress oracles, SciPy stability, ReDoS regex safety, SQL window analytics |
| 20 | **Productivity & Career Craft** | 8 | `productivity`, `student-capstone` | Legacy refactoring, codebase archaeology, ATS resumes/GitHub, tech interviews, API automation, meeting specs, matrices, active recall |

*Cross-cutting role stacks also include **`indie-saas`** (18 skills) and **`student-capstone`** (16 skills) — see [`CATALOG.md`](CATALOG.md).*

---

## Model-Agnostic Benchmark Suite (`B01–B06`)

OmniBoost ships six standardized 100-point engineering benchmarks and starter fixtures in [benchmarks/README.md](benchmarks/README.md) measuring **Plain Everyday Model (Baseline)** vs. **Everyday Model + OmniBoost**:

| Benchmark | Scenario | Recommended Bundle | Baseline (Ref Run) | + OmniBoost | Delta |
| --- | --- | --- | :---: | :---: | :---: |
| [B01](benchmarks/tasks/01-fullstack-saas-debug.md) | Multi-file SaaS billing + N+1 & race fix | `fullstack` | `86/100` | `92/100` | `+6` |
| [B02](benchmarks/tasks/02-ml-training-pipeline.md) | Imbalanced ML training & eval pipeline | `ml` | `96/100` | `100/100` | `+4` |
| [B03](benchmarks/tasks/03-gamedev-architecture.md) | Frame-independent 2D action controller | `gamedev` | `84/100` | `100/100` | `+16` |
| [B04](benchmarks/tasks/04-srh-logical-blueprint.md) | Flash-sale SRH, HLD, ERD & sequences | `core` | `94/100` | `100/100` | `+6` |
| [B05](benchmarks/tasks/05-github-pr-cicd-hardening.md) | GitHub PR security review & Actions CI/CD hardening | `github-ops` | *v2.0 New* | *v2.0 New* | — |
| [B06](benchmarks/tasks/06-web-design-accessible-dashboard.md) | WCAG 2.2 AA multi-state SaaS analytics dashboard | `web-design` | *v2.0 New* | *v2.0 New* | — |
| **Verified B01–B04** | **400-Point Reference Rubric (`90.0` -> `98.0` avg)** | **7/7 silent blind spots eliminated** | **`360/400`** | **`392/400`** | **`+32`** |

Inspect full itemized scorecards and mechanical verification logs in [benchmarks/RESULTS.md](benchmarks/RESULTS.md).

---

## Automated Verification Engine

Run all six repository gates + the portable verifier anytime with zero dependencies:

```bash
node cli/verify.mjs                       # Portable verifier (Mermaid syntax + stubs/secrets)
node scripts/validate-skills.mjs          # Validates all 202 skills (frontmatter, <=160 lines, refs/examples, links)
node scripts/check-trigger-overlap.mjs    # Trigger similarity & mutual-exclusion audit across 20 categories & 25 bundles
node scripts/check-uniqueness.mjs         # Anti-slop gate (shingle overlap <= 45%, zero hollow filler)
node scripts/validate-diagrams.mjs        # Mermaid syntax & block-balance verification across all Markdown files
node scripts/check-stubs.mjs              # Recursive scan for placeholders, empty catches & hardcoded secrets
node scripts/build-registry.mjs --check   # Confirms registry.json & CATALOG.md match disk verbatim
```

---

## Copy-Paste Workflows & Contributing

- **Cross-Agent Workflows**: [docs/WORKFLOWS.md](docs/WORKFLOWS.md) (Antigravity, Claude Code, Cursor, ChatGPT Projects + 5 engineering pipelines).
- **Full Searchable Catalog**: [CATALOG.md](CATALOG.md) & machine-readable [registry.json](registry.json).
- **Authoring New Skills**: Follow [docs/CREATING-DOMAIN-PACKS.md](docs/CREATING-DOMAIN-PACKS.md) and [CONTRIBUTING.md](CONTRIBUTING.md).
