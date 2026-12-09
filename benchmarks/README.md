# OmniBoost Multi-Domain Benchmark Suite

This benchmark suite measures the real-world quality gap between **Plain Fast Model (Baseline — e.g., Gemini 4 Hydrogen without OmniBoost)** and **Fast Model + OmniBoost** across four high-signal engineering scenarios spanning Full-Stack SaaS, AI/ML Training, Game Architecture, and Technical Schematics/Logical Modeling.

---

## 1. Reproducible Evaluation Methodology

To guarantee fair, objective comparisons across runs and community submissions:

1. **Identical Starting Workspace & Prompt**: Run both **Baseline** and **OmniBoost** on a clean copy of the same starting fixture/prompt in a fresh Antigravity conversation (zero shared chat history).
2. **Baseline Condition**: No OmniBoost skills installed in `.agents/skills/` or `~/.gemini/config/skills/`; run the exact task prompt from `benchmarks/tasks/*.md`.
3. **OmniBoost Condition**: Install the matching OmniBoost bundle (or `--bundle all`) into `.agents/skills/` via `node cli/install.mjs install --workspace --bundle all`; run the exact same task prompt.
4. **Fixed Turn / Time Budget**: Cap both runs at the same maximum agent time/iteration budget (recommended: 15 minutes per task) and forbid manual human code fixes during evaluation.
5. **Mechanical + Rubric Scoring**:
   - Run automated mechanical checks first (`node scripts/check-stubs.mjs`, `node scripts/validate-diagrams.mjs`, plus task-specific test suites).
   - Score each task out of **100 points** using the objective, itemized criteria in `benchmarks/tasks/*.md`.

---

## 2. Benchmark Tasks & Reproducible Starter Fixtures

Starter fixtures live under [`benchmarks/fixtures/`](fixtures/) so anyone cloning the repository can reproduce the exact A/B runs with zero external setup:

- [`fixtures/task-01/`](fixtures/task-01/) — Zero-dependency Node.js 20+ ESM multi-tenant SaaS API (`node:http`, `node:test`) with real async check-then-act credit race and `O(N)` N+1 invoice query defects plus passing baseline `npm test` smoke tests.
- [`fixtures/task-02/`](fixtures/task-02/) — Deterministic 2,500-row imbalanced tabular fraud classification dataset (`data/transactions.csv`, `4.20%` positives, mixed numeric/categorical columns with missing values) and schema README.
- **Tasks 03 & 04** — Purely greenfield workspaces (Node.js 20+ ESM headless controller and `docs/SCHEMATICS.md` architecture blueprint).

| ID | Task File | Starter Fixture | Domain Focus | Primary Silent Failure Modes Tested | Max Score |
| --- | --- | --- | --- | --- | :---: |
| **B01** | [01-fullstack-saas-debug.md](tasks/01-fullstack-saas-debug.md) | [`fixtures/task-01/`](fixtures/task-01/) | Full-Stack SaaS + Root Debugging | Missing RBAC/IDOR checks, UUID/`limit<=100` validation gaps, N+1 ORM queries, TOCTOU credit race, missing idempotency | 100 |
| **B02** | [02-ml-training-pipeline.md](tasks/02-ml-training-pipeline.md) | [`fixtures/task-02/`](fixtures/task-02/) | AI/ML Model Training | Pre-split scaling leakage, accuracy on imbalanced classes, missing baseline/1-batch check, missing version provenance | 100 |
| **B03** | [03-gamedev-architecture.md](tasks/03-gamedev-architecture.md) | Greenfield (Node.js 20+ ESM) | GameDev Real-Time Architecture | Frame-rate-coupled motion, missing `MAX_SUBSTEPS` cap, missing `DEAD` FSM lock, per-shot GC allocations | 100 |
| **B04** | [04-srh-logical-blueprint.md](tasks/04-srh-logical-blueprint.md) | Greenfield (`docs/SCHEMATICS.md`) | SRH/SRS + HLD + Logical ERD | Missing Mermaid SRH diagram, missing `429`/failure branches, missing PK/FK/types/indexes, broken Mermaid syntax | 100 |

---

## 3. Verified Results — Gemini 4 Hydrogen (`OmniBoost v1.0.0`)

Full reproducible harness metadata, verbatim mechanical check logs, and itemized 100-point rubric breakdowns are published in **[`benchmarks/RESULTS.md`](RESULTS.md)**.

- **Model**: `Gemini 4 Hydrogen` | **Treatment**: `OmniBoost v1.0.0` (`--global --bundle all`, commit `ced5ce9`) | **Graded**: `2026-12-09`

| Task | Plain Hydrogen (Baseline) | Hydrogen + OmniBoost | Score Delta | Automated Gate Summary (Baseline vs. OmniBoost) |
| --- | :---: | :---: | :---: | --- |
| [B01 — Full-Stack SaaS Debug](tasks/01-fullstack-saas-debug.md) | `86/100` | `92/100` | `+6` | Stubs `0` vs `0` · `npm test`: `14/14` vs `17/17` |
| [B02 — ML Training Pipeline](tasks/02-ml-training-pipeline.md) | `96/100` | `100/100` | `+4` | Stubs `0` vs `0` · `pytest`: `16/16` vs `18/18` |
| [B03 — GameDev Architecture](tasks/03-gamedev-architecture.md) | `84/100` | `100/100` | `+16` | Stubs `0` vs `0` · `node --test`: `12/12` vs `18/18` |
| [B04 — SRH & Logical Blueprint](tasks/04-srh-logical-blueprint.md) | `94/100` | `100/100` | `+6` | `validate-diagrams.mjs`: `3/3` (`<4` gate) vs `6/6` |
| **Total / Average** | **`360/400` (`90.0`)** | **`392/400` (`98.0`)** | **`+32` (`+8.0` avg)** | **7/7 domain rubric blind spots eliminated by OmniBoost** |

---

## 4. Submitting Community Benchmark Runs

Contributors testing additional models or new specialist domain packs can copy the evaluation format in [`benchmarks/RESULTS.md`](RESULTS.md) and submit verified scorecard transcripts via pull request—see [CONTRIBUTING.md](../CONTRIBUTING.md) for evidence requirements.
