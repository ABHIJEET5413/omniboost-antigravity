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

## 2. Benchmark Tasks Overview

| ID | Task File | Domain Focus | Primary Silent Failure Modes Tested | Max Score |
| --- | --- | --- | --- | --- |
| **B01** | [01-fullstack-saas-debug.md](tasks/01-fullstack-saas-debug.md) | Full-Stack SaaS + Root Debugging | Missing RBAC/IDOR checks, N+1 ORM queries, TOCTOU credit race, missing idempotency | 100 |
| **B02** | [02-ml-training-pipeline.md](tasks/02-ml-training-pipeline.md) | AI/ML Model Training | Pre-split scaling leakage, accuracy on imbalanced classes, missing baseline/1-batch check | 100 |
| **B03** | [03-gamedev-architecture.md](tasks/03-gamedev-architecture.md) | GameDev Real-Time Architecture | Frame-rate-coupled motion, boolean state sprawl, per-shot GC allocations | 100 |
| **B04** | [04-srh-logical-blueprint.md](tasks/04-srh-logical-blueprint.md) | SRH/SRS + HLD + Logical ERD | Missing PK/FK/types/indexes, happy-path-only sequences, broken Mermaid syntax | 100 |

---

## 3. Before-vs-After Benchmark Scorecard Template

Copy this table into your benchmark report or pull request when recording results for a specific model build and date.

```markdown
### Evaluation Metadata
- **Date**: YYYY-MM-DD
- **Model Tested**: e.g., Gemini 4 Hydrogen (Fast High-Quota)
- **OmniBoost Version / Commit**: v1.0.0 (`<git-sha>`)
- **Evaluator**: `<github-handle>`

### Quantitative Scorecard (100 Points Per Task)

| Task | Plain Hydrogen (Baseline) | Hydrogen + OmniBoost | Score Delta | Silent Bugs Caught | Mechanical Gate Pass |
| --- | :---: | :---: | :---: | :---: | :---: |
| B01 — Full-Stack SaaS Debug | `/100` | `/100` | `+` | `0` vs `N` | Stubs / Tests |
| B02 — ML Training Pipeline | `/100` | `/100` | `+` | `0` vs `N` | Stubs / Leakage / Eval |
| B03 — GameDev Architecture | `/100` | `/100` | `+` | `0` vs `N` | Stubs / Multi-FPS Harness |
| B04 — SRH & Logical Blueprint | `/100` | `/100` | `+` | `0` vs `N` | `validate-diagrams.mjs` (%) |
| **Average / Total** | **`/400`** | **`/400`** | **`+`** | **`N` total** | **`X/4` gates clean** |

### Key Diagnostic Metrics
- **Stub / Placeholder Leak Rate**: Baseline `X` violations -> OmniBoost `0` violations (`scripts/check-stubs.mjs`)
- **First-Try Mermaid Diagram Pass Rate**: Baseline `X%` -> OmniBoost `100%` (`scripts/validate-diagrams.mjs`)
- **Critical Domain Defects Prevented**: (e.g., IDOR, TOCTOU race, train/test leakage, FPS-coupled physics)
```

---

## 4. Submitting Community Benchmark Runs

Contributors testing additional models or new specialist domain packs can submit verified scorecard transcripts via pull request—see [CONTRIBUTING.md](../CONTRIBUTING.md) for evidence requirements.
