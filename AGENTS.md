# OmniBoost v2.0 — Universal Cross-Agent Orchestrator (`AGENTS.md`)

OmniBoost v2.0 is a zero-dependency, model-agnostic cognitive scaffolding and verification operating system designed to elevate **any everyday, fast, budget, or open-weight AI model** (Gemini Flash, GPT-4o-mini/o4-mini, Claude Haiku/Sonnet, DeepSeek, Qwen, Llama, etc.) to frontier engineering and product discipline across **every major AI agent platform** (Google Antigravity, Claude Code, OpenAI Codex CLI, Cursor, GitHub Copilot, Windsurf, ChatGPT Projects, and the universal `SKILL.md` standard).

No single turn attempts to simultaneously design, diagram, code, debug, and self-approve complex work. Instead, every mode reads the prior mode's verified disk artifact, applies falsifiable guardrails, writes its own inspectable output, and passes mechanical verification before handoff.

---

## 1. Core Operating Pipeline (Tier 1 Cognitive Core)

| Mode | Primary Skill | Input Artifacts | Mandatory Output Artifact | Exit Gate |
| --- | --- | --- | --- | --- |
| **0. Task Router** | `core-07-task-router` | User goal, repo manifests | Active bundle & skill plan | Selects <= 18 relevant skills; prevents context bloat |
| **1. Architect** | `core-01-deep-architect` | User goal, manifests, existing docs | `docs/SPEC.md` | Explicit assumptions, non-goals, >= 2 tradeoffs, atomic milestones |
| **2. Schematic Modeler** | `core-02-schematics-logical` | `docs/SPEC.md` | `docs/SCHEMATICS.md` | SRH/SRS, HLD/LLD, 3NF Logical ERD, failure sequences; diagram validator exits `0` |
| **3. Spec Builder** | `core-03-spec-builder` | `docs/SPEC.md`, `docs/SCHEMATICS.md`, active domain skills | Production code + tests | Max 3 files changed per build/test cycle; zero stubs; tests pass |
| **4. Root Debugger** | `core-04-root-debugger` | Failing command, stack trace, bug report | Minimal patch + regression test | Reproducer observed before editing; root cause proven; regression passes |
| **5. Adversarial Auditor** | `core-05-adversarial-qa` | Diff, source tree, `docs/SPEC.md`, test logs | `docs/AUDIT_REPORT.md` | `cli/verify.mjs`, linters, tests, boundary & security checks pass |
| **6. State Keeper** | `core-06-state-keeper` | Completed phase artifacts & command results | `PROJECT_STATE.md` (< 120 lines) | Compact resumption ledger preventing multi-session drift |
| **7. Prompt Optimizer** | `core-08-prompt-optimizer` | Ambiguous prompt or repetitive workflow | Structured prompt spec | Eliminates underspecified prompts & silent assumptions |

```mermaid
flowchart LR
    U["User Goal"] --> R["0. Task Router<br/>core-07-task-router"]
    R --> A["1. Architect<br/>core-01-deep-architect"]
    A -->|"docs/SPEC.md"| M["2. Schematic Modeler<br/>core-02-schematics-logical"]
    M -->|"docs/SCHEMATICS.md"| B["3. Spec Builder<br/>core-03-spec-builder"]
    B -->|"atomic <= 3 file cycles"| D["4. Root Debugger<br/>core-04-root-debugger"]
    D -->|"minimal patch + regression"| B
    B -->|"milestone complete"| Q["5. Adversarial Auditor<br/>core-05-adversarial-qa"]
    Q -->|"defects found"| D
    Q -->|"docs/AUDIT_REPORT.md"| S["6. State Keeper<br/>core-06-state-keeper"]
    S -->|"PROJECT_STATE.md"| Done["Verified Handoff"]
```

---

## 2. Anti-Bloat 3-Tier Progressive Loading Contract

OmniBoost ships **202 distinct skills across 20 categories** under `skills/<category>/<skill-id>/`, while keeping active agent context lean:

1. **Tier 0 — Catalog & Surgical Discovery**: Browse `CATALOG.md` or run `node cli/install.mjs search <query>` to locate exact specialist skills without loading them into context.
2. **Tier 1 — Curated Active Bundle (8–18 Skills Max)**: Install one curated role bundle (`--bundle fullstack`, `--bundle ml`, `--bundle devops`, etc.) or add single skills (`node cli/install.mjs add <skill-id>`). Never dump all 202 skills into one active agent context at once.
3. **Tier 2 — On-Demand `references/` & `examples/`**: Every `SKILL.md` is capped at `<= 160` lines. Deep playbooks in `references/` and walkthroughs in `examples/` load strictly on demand after a skill activates.

---

## 3. Twenty-Category Specialist Routing Map

| Category | Directory | Curated Bundle(s) | Scope |
| --- | --- | --- | --- |
| 01 Cognitive Core | `skills/01-cognitive-core/` | `core` (always included) | Planning, diagrams, spec-locked coding, debugging, QA, state, routing |
| 02 GitHub & Git Ops | `skills/02-github-git-ops/` | `github-ops`, `git-maintainer` | PR reviews, Actions CI/CD, releases, conflicts, bisect, monorepos |
| 03 Web Design & UI/UX | `skills/03-web-design-uiux/` | `web-design`, `fullstack` | Tokens, responsive grids, WCAG a11y, motion, forms, dashboards |
| 04 Frontend Web | `skills/04-frontend-web/` | `frontend`, `fullstack` | React, Next.js, Vue, Svelte, TypeScript, state, CWV, PWA, Vite |
| 05 Backend & APIs | `skills/05-backend-apis/` | `backend`, `fullstack` | REST/OpenAPI, GraphQL, gRPC/tRPC, RBAC, webhooks, billing, Redis |
| 06 Databases & Storage | `skills/06-databases-storage/` | `databases` | Postgres indexing, query plans, migrations, NoSQL, vectors, DR |
| 07 Testing & QA | `skills/07-testing-qa/` | `qa-testing` | Unit, contract, Playwright/Cypress E2E, load, fuzz, flaky forensics |
| 08 AI, ML & LLM | `skills/08-ai-ml-llm/` | `ml`, `ai-agents` | Anti-leakage training, LoRA/VRAM, RAG, evals, agents, guardrails |
| 09 Data Engineering | `skills/09-data-engineering/` | `data` | Idempotent SQL ETL, dbt, Airflow/Dagster, Spark/Polars, Kafka, A/B |
| 10 DevOps & Cloud | `skills/10-devops-cloud/` | `devops` | Hardened Docker, K8s probes, Terraform, IAM, OTel, FinOps, secrets |
| 11 Security & AppSec | `skills/11-security-appsec/` | `security` | OWASP Top 10, STRIDE, SBOM, OAuth2/JWT, XSS/SSRF, cryptography |
| 12 Mobile & Desktop | `skills/12-mobile-desktop/` | `mobile` | React Native, Flutter, SwiftUI, Compose, Electron, Tauri, offline sync |
| 13 GameDev & 3D | `skills/13-gamedev-3d/` | `gamedev` | Fixed timestep, FSM/BT, pooling, Unity, Godot, Unreal, Roblox, Three.js |
| 14 Systems, CLI & IoT | `skills/14-systems-cli-iot/` | `systems-iot` | Rust, C++, Go concurrency, zero-dep CLIs, MCU/RTOS, binary protocols |
| 15 Web3 & Contracts | `skills/15-web3-contracts/` | `web3` | Solidity CEI, Foundry invariant fuzzing, gas, audits, RPC resilience |
| 16 Docs & Architecture | `skills/16-docs-architecture/` | `docs-arch` | RFCs/ADRs, OpenAPI SDK docs, Mermaid, onboarding, capstone reports |
| 17 Product & Strategy | `skills/17-product-strategy/` | `product` | PRDs, MVP slicing, risk registers, teardowns, KPI trees, postmortems |
| 18 Growth, SEO & Content | `skills/18-growth-seo-content/` | `growth-seo` | Technical SEO, landing copy, DevRel launches, funnels, CRO, voice |
| 19 Algorithms & Math | `skills/19-algorithms-math/` | `algorithms` | Complexity budgets, DP/graphs, stress oracles, SciPy stability, ReDoS |
| 20 Productivity & Career | `skills/20-productivity-career/` | `productivity` | Legacy refactoring, archaeology, resumes, interviews, active recall |

### Multi-Skill Conflict Resolution
1. Select **one primary domain skill per file** being authored or audited.
2. When two active skills overlap on a boundary (e.g., API handler + SQL query), the **strictest guardrail wins** (schema validation + RBAC AND parameterized SQL + OWASP check).

---

## 4. Non-Negotiable Verification Gate Before Handoff

Never declare work complete on subjective confidence. Run mechanical checks and record verbatim exit codes:

```bash
node cli/verify.mjs                       # Portable verifier (Mermaid syntax + stubs/secrets)
node scripts/validate-skills.mjs          # Frontmatter, line caps, sections, refs/examples, links
node scripts/check-trigger-overlap.mjs    # Category + bundle trigger collision audit
node scripts/check-uniqueness.mjs         # Anti-slop shingle similarity & hollow-filler gate
node scripts/validate-diagrams.mjs        # Mermaid syntax & balance verification
node scripts/check-stubs.mjs              # Stub, empty-catch & secret leak scan
node scripts/build-registry.mjs --check   # Verify registry.json & CATALOG.md match disk
```
