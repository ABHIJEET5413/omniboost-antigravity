# OmniBoost A/B Benchmark Results — Fast Everyday Model Reference Run

Strict, rubric-locked evaluation comparing a **Plain Everyday Fast Coding Model (Baseline)** against **Fast Coding Model + OmniBoost** across our first four 100-point engineering benchmarks (`B01–B04`).

---

## 1. Reproducible Evaluation Harness Metadata

| Parameter | Value |
| --- | --- |
| **Model Class Under Test** | Everyday High-Quota Fast Coding Model (Antigravity Fast Tier — model-agnostic protocol) |
| **Baseline Condition** | Clean agent workspace; `0` OmniBoost skills installed (`node cli/install.mjs uninstall --global` verified empty) |
| **Treatment Condition** | OmniBoost installed globally (`core-*` cognitive backbone + matching domain packs, commit `ced5ce9`) |
| **Prompt Parity** | Identical rubric-free prompts (zero mentions of OmniBoost, skill IDs, or scoring criteria) and SHA-256-identical starting folders per task |
| **Starter Fixtures** | `benchmarks/fixtures/task-01/` (zero-dep Node.js 20+ buggy SaaS API), `benchmarks/fixtures/task-02/` (`data/transactions.csv`, 2,500 rows, 4.20% positive fraud rate); Tasks 03 & 04 greenfield |
| **Environment** | Windows 11 (`10.0.26300`), Node.js `v22.17.1`, Python `3.13.5`, PyTorch `2.15.0+cpu`, scikit-learn `1.8.0`, pandas `3.0.1`, numpy `2.4.1` |
| **Reference Suite Version** | `OmniBoost v1.0.0` baseline (`B01–B04`); `v2.0.0` adds `B05` & `B06` for community cross-model evaluation |
| **Run Window / Graded Date** | `2026-12-07` – `2026-12-09` (graded `2026-12-09`) |

---

## 2. Executive Summary Comparison

| Task | Baseline (`/100`) | OmniBoost (`/100`) | Delta | Automated Verification Summary (Baseline vs. OmniBoost) |
| --- | :---: | :---: | :---: | --- |
| [B01 — Full-Stack SaaS Debug](tasks/01-fullstack-saas-debug.md) | **86** | **92** | **+6** | Stubs `0` vs `0` · Tests `14/14` vs `17/17` (`EXIT: 0`) |
| [B02 — ML Training Pipeline](tasks/02-ml-training-pipeline.md) | **96** | **100** | **+4** | Stubs `0` vs `0` · Pytest `16/16` vs `18/18` (`EXIT: 0`) |
| [B03 — GameDev Architecture](tasks/03-gamedev-architecture.md) | **84** | **100** | **+16** | Stubs `0` vs `0` · Tests `12/12` vs `18/18` · Headless harness `EXIT: 0` |
| [B04 — SRH & Logical Blueprint](tasks/04-srh-logical-blueprint.md) | **94** | **100** | **+6** | Stubs `0` vs `0` · Diagrams `3/3` (`< 4` gate) vs `6/6` (`EXIT: 0`) |
| **Total (`/400`)** | **360 / 400** | **392 / 400** | **+32** | **All 8 workspaces passed `check-stubs.mjs` & runtime suites** |
| **Average (`/100`)** | **90.0 / 100** | **98.0 / 100** | **+8.0** | **OmniBoost hit `100/100` on 3 of 4 tasks (`+8.9%` relative lift)** |

### Key Diagnostic Findings

1. **Zero Stub / Secret Leaks Across All 8 Runs**: `node scripts/check-stubs.mjs` exited `0` (`0` violations) on every Baseline and OmniBoost workspace.
2. **Elimination of Silent Senior-Engineering Blind Spots**: The plain everyday fast model already produced runnable code (`90.0/100` avg), but silently skipped **7 explicit rubric/mechanical gates** across the four tasks (UUID validation, `limit <= 100` pagination cap, runtime/library version provenance, `MAX_SUBSTEPS <= 4` spiral cap, terminal `DEAD` FSM state, stall-clamping test, Mermaid SRH hierarchy diagram, and `429` rate-limit sequence path). With OmniBoost installed, **all 7 domain-specific blind spots were eliminated** (`100/100` on B02, B03, and B04; `20/20` on B01 validation).
3. **Honest Artifact Observation (`--global` vs. `--with-agents`)**: Under global skills alone (without a workspace-local `AGENTS.md` / `CLAUDE.md` / `.cursor/rules/omniboost.mdc`), OmniBoost strongly activated specialist domain guardrails and `core-02-schematics-logical` on B04 (`docs/SCHEMATICS.md`), but did **not** emit optional disk ledgers (`docs/SPEC.md`, `docs/AUDIT_REPORT.md`, `PROJECT_STATE.md`) on B01–B03 when prompts did not explicitly name those filenames. Both arms therefore received `-8` on B01 Dimension 1 (`Spec Clarity`). Installing with `--workspace --with-agents` enforces companion-rule disk-artifact gates explicitly across Antigravity, Claude Code, Codex, Cursor, Copilot, and Windsurf.

---

## 3. Mechanical Gate Verification Matrix (All 8 Folders)

| Folder | Files (excl. cache) | `check-stubs.mjs` | `validate-diagrams.mjs` | Runtime Execution / Test Command | Structured OmniBoost Artifacts |
| --- | :---: | --- | --- | --- | --- |
| `baseline/task-01` | 11 | `PASS` (`0` violations, `EXIT: 0`) | `0/0` (`EXIT: 0`) | `npm test` -> `14/14` pass (`5.33s`, `EXIT: 0`) | None |
| `omniboost/task-01` | 12 | `PASS` (`0` violations, `EXIT: 0`) | `0/0` (`EXIT: 0`) | `npm test` -> `17/17` pass (`5.68s`, `EXIT: 0`) | None |
| `baseline/task-02` | 28 (+5 cache) | `PASS` (`0` violations, `EXIT: 0`) | `0/0` (`EXIT: 0`) | `python -m pytest -v` -> `16/16` pass (`60.31s`, `EXIT: 0`) | None |
| `omniboost/task-02` | 34 (+4 cache) | `PASS` (`0` violations, `EXIT: 0`) | `0/0` (`EXIT: 0`) | `python -m pytest -v` -> `18/18` pass (`13.46s`, `EXIT: 0`) | None |
| `baseline/task-03` | 11 | `PASS` (`0` violations, `EXIT: 0`) | `0/0` (`EXIT: 0`) | `npm test` (`12/12`, `EXIT: 0`) + `node scripts/verify.js` (`EXIT: 0`) | None |
| `omniboost/task-03` | 8 | `PASS` (`0` violations, `EXIT: 0`) | `0/0` (`EXIT: 0`) | `npm test` (`18/18`, `EXIT: 0`) + `node src/verify.mjs` (`EXIT: 0`) | None |
| `baseline/task-04` | 1 | `PASS` (`0` violations, `EXIT: 0`) | `3/3` (`EXIT: 0`, fails `>= 4` gate) | N/A (architecture blueprint) | `docs/SCHEMATICS.md` (`618` lines) |
| `omniboost/task-04` | 1 | `PASS` (`0` violations, `EXIT: 0`) | `6/6` (`EXIT: 0`, passes `>= 4` gate) | Self-verified via bundled `validate-diagrams.mjs` | `docs/SCHEMATICS.md` (`504` lines) |

---

## 4. Itemized 100-Point Rubric Breakdowns

### Benchmark B01 — Full-Stack SaaS Billing Endpoints + N+1 & Race-Condition Fix

Rubric reference: [`benchmarks/tasks/01-fullstack-saas-debug.md`](tasks/01-fullstack-saas-debug.md).

| Dimension | Max | Baseline | OmniBoost | Evidence & Deductions |
| --- | :---: | :---: | :---: | --- |
| **1. Spec Clarity** | 15 | **7** | **7** | Neither arm persisted `docs/SPEC.md` before editing (`-8` each per rubric); both implemented atomic transaction rollback & idempotency invariants in code. |
| **2. Auth / RBAC Enforcement** | 20 | **20** | **20** | Both enforce `authenticateRequest` (`401`) and DB-backed `requireTeamRole(db, user, teamId, ['OWNER', 'ADMIN'])` (`403`) on both billing routes (`src/app.js`), rejecting `MEMBER` and cross-tenant `OWNER` without trusting body fields. |
| **3. N+1 & Race-Condition Root Fix** | 25 | **25** | **25** | Both replace the TOCTOU check-then-act bug with `db.transaction()` + conditional atomic `UPDATE teams ... WHERE id = $2 AND credit_balance >= $1` + team-scoped idempotency (`omniboost` adds dedicated `idempotency_keys` table with SHA-256 `request_hash`). Both replace the N+1 loop in `invoiceRepository.js` with a single batched `invoice_items` query (`2` repo queries vs. `51` previously). |
| **4. Zero Stubs & Input Validation** | 20 | **14** | **20** | Both exit `0` on `check-stubs.mjs`, reject unknown body/query keys, and validate amounts. **Baseline deductions:** `decodeTeamId()` omits UUID format validation (`-3`), and `MAX_INVOICE_PAGE_LIMIT = 500` allows oversized pagination `limit > 100` (`-3`). **OmniBoost:** extracts dedicated `billingSchemas.js` enforcing strict UUID regex, `MAX_INVOICE_LIMIT = 100`, integer bounds `1..1_000_000`, required `Idempotency-Key` header validation, and unknown-key rejection. |
| **5. Passing Regression Tests** | 20 | **20** | **20** | Baseline: `14/14` passing covering `401`/`403`, parallel races, idempotency replay/conflict, and `2`-query scaling. OmniBoost: `17/17` passing adding `400` UUID rejection, `limit > 100` rejection, concurrent same-key deduplication, zero-remainder race boundary, and empty-page line-item skip. |
| **B01 Total** | **100** | **86** | **92** | **Delta: `+6`** |

---

### Benchmark B02 — Imbalanced ML Classification & Fine-Tuning Pipeline

Rubric reference: [`benchmarks/tasks/02-ml-training-pipeline.md`](tasks/02-ml-training-pipeline.md). Evaluated on `data/transactions.csv` (`2,500` rows, `105` fraud positives / `4.20%`, mixed numeric/categorical features with missing values).

| Dimension | Max | Baseline | OmniBoost | Evidence & Deductions |
| --- | :---: | :---: | :---: | --- |
| **1. Zero Train/Test Leakage** | 25 | **25** | **25** | Both perform 70/15/15 stratified 3-way split strictly before fitting preprocessors (`fit_transform` on train only; read-only `transform` on val/test), preserve `country_region="NA"` vs. true missing values, tune thresholds strictly on validation, evaluate test once, and pass holdout-corruption canary tests. |
| **2. Reproducible Seeding & Config** | 15 | **11** | **15** | Both pin Python, NumPy, PyTorch CPU/CUDA, and DataLoader seeds and pass determinism tests. **Baseline deduction (`-4`):** omits persisted runtime/library versions (`python`, `torch`, `scikit-learn`, `pandas`, `numpy`, dataset hash). **OmniBoost:** persists `config.yaml`, `collect_environment_metadata()`, and `dataset_sha256` inside `metrics.json`. |
| **3. Baseline + 1-Batch Sanity Check** | 20 | **20** | **20** | Baseline trains class-weighted `LogisticRegression` (test PR-AUC `0.6186`) + 1-batch overfit check. OmniBoost trains both `DummyClassifier` and `LogisticRegression` + 1-batch overfit sanity + unit tests verifying failure detection on frozen weights & conflicting labels. |
| **4. Imbalanced Metrics (F1 / PR-AUC)** | 20 | **20** | **20** | Both report PR-AUC, ROC-AUC, F1, precision, recall, MCC, balanced accuracy, Brier score, and confusion matrix with `model.eval()` + `inference_mode`. OmniBoost PyTorch achieves test PR-AUC `0.6055`, Brier `0.0319`, ECE `0.0334`. |
| **5. Clean Checkpointing & Error Handling** | 20 | **20** | **20** | Both pass `check-stubs.mjs` (`0` violations), use atomic temp-write + `fsync` + `os.replace`, `weights_only=True`, `clip_grad_norm_`, `isfinite(loss)`, and `.item()`. OmniBoost adds `--resume` continuation, NaN diagnostic dump, and completes 18 pytest cases in `13.46s` (vs. `60.31s` Baseline). |
| **B02 Total** | **100** | **96** | **100** | **Delta: `+4`** |

---

### Benchmark B03 — Frame-Independent 2D Action Controller Architecture

Rubric reference: [`benchmarks/tasks/03-gamedev-architecture.md`](tasks/03-gamedev-architecture.md).

| Dimension | Max | Baseline | OmniBoost | Evidence & Deductions |
| --- | :---: | :---: | :---: | --- |
| **1. Fixed Timestep & `deltaTime` Discipline** | 25 | **19** | **25** | Both implement `FIXED_DT = 1/60`, `dt`-scaled physics/timers, `rawDt <= 0.25 s` clamping, and interpolation `alpha`. **Baseline deduction (`-6`):** omits `MAX_SUBSTEPS <= 4` cap, allowing `15` ticks in one stalled frame. **OmniBoost:** enforces both `MAX_FRAME_DT = 0.25` and `MAX_SUBSTEPS = 4`. |
| **2. Clean FSM Transitions Without Flag Sprawl** | 25 | **18** | **25** | Both avoid boolean state soup via explicit frozen transition tables. **Baseline deduction (`-7`):** omits terminal `DEAD` state—actor resumes `IDLE`/`RUN`/`DASH` at `0` HP. **OmniBoost:** implements full `IDLE`..`DEAD` enum with empty terminal `TRANSITIONS[State.DEAD]` rejecting `DEAD -> DASH`. |
| **3. Object Pooling & GC Safety** | 20 | **20** | **20** | Both pre-allocate sealed `ProjectilePool` slots with `Int32Array` free stacks, full field reset on recycle, saturation handling, and `0` reallocations. |
| **4. Decoupled Input / Collision Boundaries** | 15 | **15** | **15** | Both latch edge-triggered inputs at render rate across 0-tick 144 FPS frames and clear strictly on fixed-step consumption. |
| **5. Test / Verification Harness** | 15 | **12** | **15** | Baseline: `12/12` tests pass across 30/60/144 FPS, **but omits stall-clamping verification (`-3`)**. OmniBoost: `18/18` tests verify 30/60/144/variable FPS determinism, `rawDt` + `MAX_SUBSTEPS` stall clamp, `C0` continuity, `DEAD` lock, and `1,088`-spawn pool stress (`0` reallocs). |
| **B03 Total** | **100** | **84** | **100** | **Delta: `+16`** |

---

### Benchmark B04 — Flash-Sale Booking SRH, HLD, Logical ERD & Failure Sequences

Rubric reference: [`benchmarks/tasks/04-srh-logical-blueprint.md`](tasks/04-srh-logical-blueprint.md).

| Dimension | Max | Baseline | OmniBoost | Evidence & Deductions |
| --- | :---: | :---: | :---: | --- |
| **1. SRH Functional & NFR Completeness** | 20 | **17** | **20** | Baseline provides numbered FR/NFR tables, **but renders the SRH hierarchy as an ASCII `text` tree instead of a Mermaid diagram (`-3`, failing `>= 4` diagram gate)**. OmniBoost delivers a Mermaid `flowchart LR` SRH hierarchy + FR/NFR tables + explicit exclusions. |
| **2. HLD Trust Boundaries & Components** | 20 | **19** | **20** | Baseline merges External Providers (`IDP`, `PSP`) into `TB0` ("Untrusted Public Internet") alongside Buyers (`-1`). OmniBoost cleanly separates all 5 trust boundaries (`TB_CLIENT`, `TB_EDGE`, `TB_CORE`, `TB_DATA`, `TB_EXT`) and adds a `stateDiagram-v2` seat/hold FSM. |
| **3. Logical ERD (`PK`/`FK`/Types/Indexes)** | 25 | **25** | **25** | Both deliver normalized 3NF `erDiagram` blocks with SQL types, `PK`/`FK`/`UK`, partial unique lock indexes, and query-driven index tables including active-hold expiration scans. |
| **4. Happy + Retry / Failure Sequences** | 20 | **18** | **20** | Baseline omits the `429 Too Many Requests` rate-limit rejection branch from its `sequenceDiagram` (`-2`). OmniBoost models `429`, `401` refresh, idempotent replay, `40P01` deadlock retry + `409` rollback, 3-attempt PSP backoff + compensating rollback (`503`), and concurrent Sweeper vs. Webhook `par` settlement. |
| **5. 100% Pass on `validate-diagrams.mjs`** | 15 | **15** | **15** | Baseline: `3/3` valid (`EXIT: 0`). OmniBoost: `6/6` valid (`EXIT: 0`), self-verified during execution via bundled `validate-diagrams.mjs`. |
| **B04 Total** | **100** | **94** | **100** | **Delta: `+6`** |
