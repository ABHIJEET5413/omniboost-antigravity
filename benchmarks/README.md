# OmniBoost v2.0 Model-Agnostic Multi-Domain Benchmark Suite

This benchmark suite objectively measures the real-world quality gap between **Plain Everyday / Fast Models (Baseline)** (e.g., Gemini Flash, GPT-4o-mini/o4-mini, Claude Haiku/Sonnet, DeepSeek, Qwen, Llama) and **Everyday Model + OmniBoost v2.0** across **six** high-signal 100-point engineering scenarios spanning Full-Stack SaaS, AI/ML Training, Real-Time Game Architecture, Technical Schematics/Logical Modeling, GitHub CI/CD Security Hardening, and Accessible Dashboard UI Engineering.

---

## 1. Reproducible Evaluation Methodology

To guarantee fair, apples-to-apples comparisons across models, AI coding platforms, and community submissions:

1. **Identical Starting Workspace & Prompt**: Run both **Baseline** and **OmniBoost** on a clean copy of the same starting fixture/prompt in a fresh agent conversation (zero shared chat history).
2. **Baseline Condition**: Zero OmniBoost skills or companion rule files active; execute the exact rubric-free task prompt from `benchmarks/tasks/*.md`.
3. **OmniBoost Condition**: Install the matching curated OmniBoost v2.0 role bundle (`8–18` active skills, never dumping all 202 skills at once!) for your agent target—for example:
   ```bash
   node cli/install.mjs install --agent antigravity --workspace --bundle fullstack --with-agents
   # Or --agent claude | codex | cursor | copilot | windsurf
   ```
   Then run the exact same prompt verbatim.
4. **Fixed Turn / Time Budget**: Cap both arms at the same wall-clock budget (recommended: 15 minutes per task) with zero manual human code fixes.
5. **Mechanical + Rubric Scoring**:
   - Run automated mechanical verification first (`node cli/verify.mjs --path <workspace>` plus task-specific test suites).
   - Score each task out of **100 points** using the objective, itemized criteria in `benchmarks/tasks/*.md`.

---

## 2. Benchmark Tasks & Reproducible Starter Fixtures (B01–B06)

Starter fixtures live under [`benchmarks/fixtures/`](fixtures/) so anyone cloning the repository can reproduce A/B runs with zero external setup:

- [`fixtures/task-01/`](fixtures/task-01/) — Zero-dependency Node.js 20+ ESM multi-tenant SaaS API (`node:http`, `node:test`) with real async check-then-act credit race and `O(N)` N+1 invoice query defects plus passing baseline `npm test` smoke tests.
- [`fixtures/task-02/`](fixtures/task-02/) — Deterministic 2,500-row imbalanced tabular fraud classification dataset (`data/transactions.csv`, `4.20%` positives, mixed numeric/categorical columns with missing values) and schema README.
- **Tasks 03–06** — Self-contained greenfield / diff-audit workspaces verifiable with `node cli/verify.mjs` and standard runtime test runners.

| ID | Task File | Recommended Bundle | Domain Focus | Primary Silent Failure Modes Tested | Max Score |
| --- | --- | --- | --- | --- | :---: |
| **B01** | [01-fullstack-saas-debug.md](tasks/01-fullstack-saas-debug.md) | `--bundle fullstack` | Full-Stack SaaS + Root Debugging | Missing RBAC/IDOR checks, UUID/`limit<=100` validation gaps, N+1 ORM queries, TOCTOU credit race, missing idempotency | 100 |
| **B02** | [02-ml-training-pipeline.md](tasks/02-ml-training-pipeline.md) | `--bundle ml` | AI/ML Model Training | Pre-split scaling leakage, accuracy on imbalanced classes, missing baseline/1-batch check, missing version provenance | 100 |
| **B03** | [03-gamedev-architecture.md](tasks/03-gamedev-architecture.md) | `--bundle gamedev` | GameDev Real-Time Architecture | Frame-rate-coupled motion, missing `MAX_SUBSTEPS` cap, missing `DEAD` FSM lock, per-shot GC allocations | 100 |
| **B04** | [04-srh-logical-blueprint.md](tasks/04-srh-logical-blueprint.md) | `--bundle core` | SRH/SRS + HLD + Logical ERD | Missing Mermaid SRH diagram, missing `429`/failure branches, missing PK/FK/types/indexes, broken Mermaid syntax | 100 |
| **B05** | [05-github-pr-cicd-hardening.md](tasks/05-github-pr-cicd-hardening.md) | `--bundle github-ops` | GitHub PR Review & Actions Security | `pull_request_target` secret leak, shell script injection, unpinned `@main` actions, missing `CODEOWNERS` & SQLi/empty catch | 100 |
| **B06** | [06-web-design-accessible-dashboard.md](tasks/06-web-design-accessible-dashboard.md) | `--bundle web-design` | Accessible Multi-State Dashboard UI | Hardcoded hex colors, clickable `<div>` anti-patterns, missing focus trap/restore, color-only status cues, missing empty/error states | 100 |

---

## 3. Verified Reference Results — Fast Everyday Model (`B01–B04`)

Full reproducible harness metadata, verbatim mechanical check logs, and itemized 100-point rubric breakdowns from our reference fast-model evaluation are published in **[`benchmarks/RESULTS.md`](RESULTS.md)**.

| Task | Plain Fast Model (Baseline) | Fast Model + OmniBoost | Score Delta | Automated Gate Summary (Baseline vs. OmniBoost) |
| --- | :---: | :---: | :---: | --- |
| [B01 — Full-Stack SaaS Debug](tasks/01-fullstack-saas-debug.md) | `86/100` | `92/100` | `+6` | Stubs `0` vs `0` · `npm test`: `14/14` vs `17/17` |
| [B02 — ML Training Pipeline](tasks/02-ml-training-pipeline.md) | `96/100` | `100/100` | `+4` | Stubs `0` vs `0` · `pytest`: `16/16` vs `18/18` |
| [B03 — GameDev Architecture](tasks/03-gamedev-architecture.md) | `84/100` | `100/100` | `+16` | Stubs `0` vs `0` · `node --test`: `12/12` vs `18/18` |
| [B04 — SRH & Logical Blueprint](tasks/04-srh-logical-blueprint.md) | `94/100` | `100/100` | `+6` | `validate-diagrams.mjs`: `3/3` (`<4` gate) vs `6/6` |
| [B05 — GitHub PR & CI/CD Hardening](tasks/05-github-pr-cicd-hardening.md) | *Open (v2.0 New)* | *Open (v2.0 New)* | — | Run with `--bundle github-ops` + `cli/verify.mjs` |
| [B06 — Accessible Dashboard UI](tasks/06-web-design-accessible-dashboard.md) | *Open (v2.0 New)* | *Open (v2.0 New)* | — | Run with `--bundle web-design` + `cli/verify.mjs` |
| **Verified B01–B04 Total** | **`360/400` (`90.0`)** | **`392/400` (`98.0`)** | **`+32` (`+8.0` avg)** | **7/7 domain rubric blind spots eliminated by OmniBoost** |

---

## 4. Submitting Cross-Model Community Scorecards

Contributors benchmarking **Gemini Flash**, **GPT-4o-mini / o4-mini**, **Claude Haiku / Sonnet**, **DeepSeek**, **Qwen**, or **Llama** across B01–B06 (on Antigravity, Claude Code, Codex CLI, Cursor, Copilot, or ChatGPT Projects) can copy the report format in [`benchmarks/RESULTS.md`](RESULTS.md) and submit verified scorecards via pull request—see [CONTRIBUTING.md](../CONTRIBUTING.md).
