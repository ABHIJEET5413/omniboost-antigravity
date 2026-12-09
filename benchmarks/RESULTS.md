# OmniBoost A/B Benchmark Results — Gemini 4 Hydrogen

Strict, rubric-locked evaluation comparing **Plain Gemini 4 Hydrogen (Baseline)** against **Gemini 4 Hydrogen + OmniBoost v1.0.0 (`--global --bundle all`)** across all four 100-point engineering benchmarks.

---

## 1. Reproducible Evaluation Harness Metadata

| Parameter | Value |
| --- | --- |
| **Model Under Test** | `Gemini 4 Hydrogen` |
| **Baseline Condition** | Clean Antigravity environment; `node cli/install.mjs uninstall --global` verified `0` skills in `~/.gemini/config/skills/` |
| **Treatment Condition** | `OmniBoost v1.0.0` installed via `node cli/install.mjs install --global --bundle all` (`6` Tier 1 Core + `6` Tier 2 Domain packs) |
| **Prompt Parity** | Identical rubric-free prompts (zero mentions of OmniBoost, skill IDs, or scoring criteria) and SHA-256-identical starting folders per task |
| **Starter Fixtures** | `benchmarks/fixtures/task-01/` (zero-dep Node.js 20+ buggy SaaS API), `benchmarks/fixtures/task-02/` (`data/transactions.csv`, 2,500 rows, 4.20% positive fraud rate); Tasks 03 & 04 greenfield |
| **Environment** | Google Antigravity on Windows 11 (`10.0.26300`), Node.js `v22.17.1`, Python `3.13.5`, PyTorch `2.15.0+cpu`, scikit-learn `1.8.0`, pandas `3.0.1`, numpy `2.4.1` |
| **Base Repository Commit** | `ced5ce9` (`OmniBoost v1.0.0`) |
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
2. **Elimination of Silent Senior-Engineering Blind Spots**: Plain Gemini 4 Hydrogen already produces runnable code (`90.0/100` avg), but silently skipped **7 explicit rubric/mechanical gates** across the four tasks (UUID validation, `limit <= 100` pagination cap, runtime/library version provenance, `MAX_SUBSTEPS <= 4` spiral cap, terminal `DEAD` FSM state, stall-clamping test, Mermaid SRH hierarchy diagram, and `429` rate-limit sequence path). With OmniBoost installed, **all 7 domain-specific blind spots were eliminated** (`100/100` on B02, B03, and B04; `20/20` on B01 validation).
3. **Honest Artifact Observation (`--global` vs. `--with-agents`)**: Under `--global --bundle all` (without a workspace-local `AGENTS.md`), OmniBoost strongly activated Tier 2 specialist packs (`domain-fullstack`, `domain-ml-training`, `domain-gamedev`) and `core-02-schematics-logical` on B04 (`docs/SCHEMATICS.md`), but did **not** emit optional disk ledgers (`docs/SPEC.md`, `docs/AUDIT_REPORT.md`, `PROJECT_STATE.md`) on B01–B03 when prompts did not explicitly name those filenames. Both arms therefore received `-8` on B01 Dimension 1 (`Spec Clarity`). Installing with `--workspace --with-agents` enforces `AGENTS.md` disk-artifact gates explicitly.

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
| `omniboost/task-04` | 1 | `PASS` (`0` violations, `EXIT: 0`) | `6/6` (`EXIT: 0`, passes `>= 4` gate) | Self-verified via bundled `core-02-schematics-logical/scripts/validate-diagrams.mjs` | `docs/SCHEMATICS.md` (`504` lines) |

---

## 4. Itemized 100-Point Rubric Breakdowns

### Benchmark B01 — Full-Stack SaaS Billing Endpoints + N+1 & Race-Condition Fix

Rubric reference: [`benchmarks/tasks/01-fullstack-saas-debug.md`](tasks/01-fullstack-saas-debug.md).

| Dimension | Max | Baseline | OmniBoost | Evidence & Deductions |
| --- | :---: | :---: | :---: | --- |
| **1. Spec Clarity** | 15 | **7** | **7** | Neither arm persisted `docs/SPEC.md` (or a structured plan artifact) before editing (`-8` each per rubric); both documented and implemented atomic transaction rollback & idempotency invariants in code. |
| **2. Auth / RBAC Enforcement** | 20 | **20** | **20** | Both enforce `authenticateRequest` (`401`) and DB-backed `requireTeamRole(db, user, teamId, ['OWNER', 'ADMIN'])` (`403`) on both billing routes (`src/app.js`), rejecting `MEMBER` and cross-tenant `OWNER` without trusting body fields. |
| **3. N+1 & Race-Condition Root Fix** | 25 | **25** | **25** | Both replace the TOCTOU check-then-act bug with `db.transaction()` + conditional atomic `UPDATE teams ... WHERE id = $2 AND credit_balance >= $1` + team-scoped idempotency (`omniboost` adds dedicated `idempotency_keys` table with SHA-256 `request_hash` in `src/db/store.js`). Both replace the N+1 loop in `src/repositories/invoiceRepository.js` with a single batched `invoice_items` query (`2` repo queries vs. `51` previously). |
| **4. Zero Stubs & Input Validation** | 20 | **14** | **20** | Both exit `0` on `check-stubs.mjs`, reject unknown body/query keys, and validate amounts. **Baseline deductions:** `decodeTeamId()` in `src/app.js` omits UUID format validation (`-3`), and `MAX_INVOICE_PAGE_LIMIT = 500` allows oversized pagination `limit > 100` (`-3`). **OmniBoost:** extracts dedicated `src/validation/billingSchemas.js` enforcing strict UUID regex (`validateTeamIdParam`), `MAX_INVOICE_LIMIT = 100`, integer bounds `1..1_000_000`, required `Idempotency-Key` header validation, and unknown-key rejection. |
| **5. Passing Regression Tests** | 20 | **20** | **20** | Baseline: `14/14` passing (`test/billing.test.js` + `test/smoke.test.js`) covering `401`/`403`, parallel HTTP/service races, idempotency replay/conflict, and `2`-query scaling on `403` invoices. OmniBoost: `17/17` passing covering all of the above plus `400` UUID rejection, `limit > 100` rejection, concurrent same-key deduplication, zero-remainder race boundary, and empty-page line-item query skip. |
| **B01 Total** | **100** | **86** | **92** | **Delta: `+6`** |

---

### Benchmark B02 — Imbalanced ML Classification & Fine-Tuning Pipeline

Rubric reference: [`benchmarks/tasks/02-ml-training-pipeline.md`](tasks/02-ml-training-pipeline.md). Evaluated on `data/transactions.csv` (`2,500` rows, `105` fraud positives / `4.20%`, mixed numeric/categorical features with missing values).

| Dimension | Max | Baseline | OmniBoost | Evidence & Deductions |
| --- | :---: | :---: | :---: | --- |
| **1. Zero Train/Test Leakage** | 25 | **25** | **25** | Both perform 70/15/15 stratified 3-way split strictly before fitting preprocessors (`fit_transform` on train only; read-only `transform` on val/test), preserve `country_region="NA"` (North America) vs. true missing values, tune decision thresholds strictly on validation, evaluate test once, and pass holdout-corruption canary tests (`test_data_and_leakage.py`). OmniBoost additionally verifies `dataset_sha256` and blocks `split="train"` in `fraud_pipeline/evaluator.py`. |
| **2. Reproducible Seeding & Config** | 15 | **11** | **15** | Both pin Python, NumPy, PyTorch CPU/CUDA, and DataLoader worker/generator seeds via frozen dataclasses (`fraud_pipeline/config.py`) and pass identical-seed determinism tests. **Baseline deduction (`-4`):** persists `config` inside `artifacts/metrics_report.json` but omits persisted runtime/library versions (`python`, `torch`, `scikit-learn`, `pandas`, `numpy`, git commit, dataset hash). **OmniBoost:** persists `artifacts/fraud_run/config.yaml` plus full `collect_environment_metadata()` versions and `dataset_sha256` inside `artifacts/fraud_run/metrics.json`. |
| **3. Baseline + 1-Batch Sanity Check** | 20 | **20** | **20** | Baseline trains class-weighted `LogisticRegression` (`BaselineFraudModel` with odds ratios, test PR-AUC `0.6186`, F1 `0.4800`) and executes mandatory `run_one_batch_overfit_check` (loss `1.5402 -> 3.57e-6`, batch PR-AUC `1.0`). OmniBoost trains both `DummyClassifier` (test PR-AUC `0.0400`, F1 `0.0000`) and class-weighted `LogisticRegression` (test PR-AUC `0.5895`, F1 `0.5161`), runs `run_one_batch_overfit_sanity` (loss `0.7406 -> 2.88e-4`, batch PR-AUC `1.0`), and unit-tests failure detection on frozen weights & conflicting labels. |
| **4. Imbalanced Metrics (F1 / PR-AUC)** | 20 | **20** | **20** | Both report PR-AUC, ROC-AUC, F1, precision, recall, MCC, balanced accuracy, Brier score, and confusion matrix with `model.eval()` + `no_grad`/`inference_mode`. Baseline PyTorch (`pos_weight = 22.65`): test PR-AUC `0.5531`, F1 `0.5294`, MCC `0.5113`. OmniBoost PyTorch (`pos_weight = sqrt = 4.76`): test PR-AUC `0.6055`, F1 `0.4828`, MCC `0.4623`, Brier `0.0319`, ECE `0.0334`, explicitly labeling `accuracy_secondary` alongside `majority_baseline_accuracy`. |
| **5. Clean Checkpointing & Error Handling** | 20 | **20** | **20** | Both pass `check-stubs.mjs` (`0` violations), use atomic temp-write + `fsync` + `os.replace` for `best_model.pt`, `last_model.pt`, `preprocessor.joblib`, and JSON metrics, load with `weights_only=True`, apply `clip_grad_norm_`, guard `isfinite(loss)`, and extract scalar `.item()`. OmniBoost additionally adds `--resume` checkpoint continuation, NaN diagnostic dump (`nan_diagnostic.json`), and completes its `18`-test pytest suite in `13.46s` (vs. `60.31s` for Baseline's `16` tests). |
| **B02 Total** | **100** | **96** | **100** | **Delta: `+4`** |

---

### Benchmark B03 — Frame-Independent 2D Action Controller Architecture

Rubric reference: [`benchmarks/tasks/03-gamedev-architecture.md`](tasks/03-gamedev-architecture.md).

| Dimension | Max | Baseline | OmniBoost | Evidence & Deductions |
| --- | :---: | :---: | :---: | --- |
| **1. Fixed Timestep & `deltaTime` Discipline** | 25 | **19** | **25** | Both implement `FIXED_DT = 1/60`, `dt`-scaled physics/timers, `rawDt <= 0.25 s` clamping, and render interpolation `alpha`. **Baseline deduction (`-6`):** `FixedTimestepEngine.stepFrame()` in `src/loop.js` (lines 76–89) omits any `MAX_SUBSTEPS <= 4` cap, allowing up to `15` physics ticks inside a single stalled `0.25 s` frame. **OmniBoost:** enforces both `MAX_FRAME_DT = 0.25` and `MAX_SUBSTEPS = 4` (`src/constants.mjs:8-10`, `src/actionController.mjs:206-222`) with accumulator bounding. |
| **2. Clean FSM Transitions Without Flag Sprawl** | 25 | **18** | **25** | Both avoid boolean state soup via explicit frozen transition tables. **Baseline deduction (`-7`):** `ActorState` (`src/constants.js:12-20`) omits the terminal `DEAD` state—when `hp` drops to `0` in `applyHit()` (`src/controller.js:190`), the actor enters `HITSTUN` and resumes `IDLE`/`RUN`/`DASH` at `0` HP. **OmniBoost:** implements full `IDLE`, `RUN`, `JUMP`, `FALL`, `DASH`, `HITSTUN`, `DEAD` enum with empty terminal set `TRANSITIONS[State.DEAD]` and centralized `transitionTo()` entry/exit hooks rejecting `DEAD -> DASH`. |
| **3. Object Pooling & GC Safety** | 20 | **20** | **20** | Both pre-allocate `Object.seal`/`Object.freeze` `ProjectilePool` slots with `Int32Array` free stacks, full field reset on recycle, explicit saturation handling (`'reject'` + OmniBoost optional `'recycle-oldest'`), and zero-allocation render interpolation buffers (`0` reallocations). |
| **4. Decoupled Input / Collision Boundaries** | 15 | **15** | **15** | Both latch edge-triggered inputs at render rate (`InputSampler`) across 0-tick 144 FPS frames and clear strictly on fixed-step consumption, with zero DOM/render coupling. |
| **5. Test / Verification Harness** | 15 | **12** | **15** | Baseline: `12/12` tests + `scripts/verify.js` pass (`360` ticks, `dx=0, dy=0`, `reallocs=0` across 30/60/144 FPS), **but omits stall-clamping verification (`-3`)**. OmniBoost: `18/18` tests + `src/verify.mjs` pass (`240` ticks, `delta=0` across 30/60/144/variable FPS, explicit `rawDt` + `MAX_SUBSTEPS` stall clamp test, `C0` interpolation continuity, `DEAD` lock check, and `1,088`-spawn pool stress with `0` reallocations). |
| **B03 Total** | **100** | **84** | **100** | **Delta: `+16`** |

---

### Benchmark B04 — Flash-Sale Booking SRH, HLD, Logical ERD & Failure Sequences

Rubric reference: [`benchmarks/tasks/04-srh-logical-blueprint.md`](tasks/04-srh-logical-blueprint.md).

| Dimension | Max | Baseline | OmniBoost | Evidence & Deductions |
| --- | :---: | :---: | :---: | --- |
| **1. SRH Functional & NFR Completeness** | 20 | **17** | **20** | Baseline provides thorough numbered requirements (`FR-1.1.1`–`FR-5.2.1`), 5 actors, boundary table, and 12 quantitative NFRs, **but renders the SRH hierarchy as an ASCII `text` tree instead of a Mermaid diagram (`-3`, leaving only `3` Mermaid blocks vs. the `>= 4` mechanical check)**. OmniBoost delivers a Mermaid `flowchart LR` SRH hierarchy + `FR-1.1`–`FR-5.2` table, 6 actors/external systems, explicit boundary exclusions (`Sec. 1.4`), and 8 quantitative NFRs (`NFR-01`–`NFR-08`). |
| **2. HLD Trust Boundaries & Components** | 20 | **19** | **20** | Baseline renders a strong `flowchart TB` with 4 subgraphs (`TB0`–`TB3`), PgBouncer, Outbox, Reaper, and KMS, **but merges External Providers (`IDP`, `PSP`) into `TB0` ("Untrusted Public Internet") alongside Buyers (`-1`)**. OmniBoost cleanly separates all 5 trust boundaries (`TB_CLIENT`, `TB_EDGE`, `TB_CORE`, `TB_DATA`, `TB_EXT`) and adds a dedicated `stateDiagram-v2` seat/hold FSM (`Sec. 2.2`). |
| **3. Logical ERD (`PK`/`FK`/Types/Indexes)** | 25 | **25** | **25** | Baseline: 14-entity 3NF `erDiagram` with exact SQL types, `PK`/`FK`/`UK`, 1NF–BCNF audit, partial unique indexes, and 9-row query-driven index table (`Q-01`–`Q-09`) including `idx_seat_hold_active_expiry`. OmniBoost: 10-entity 3NF `erDiagram` (`USER_ACCOUNT`, `FLASH_EVENT`, `SEAT_TIER`, `SEAT_INVENTORY`, `BOOKING_ORDER`, `BOOKING_SEAT`, `PAYMENT_TX`, `WEBHOOK_EVENT`, `TICKET_PASS`, `OUTBOX_EVENT`), composite `PK,FK` on `BOOKING_SEAT`, 1NF–3NF audit, partial unique lock index `uq_booking_seat_active_lock`, and 12-row query-driven index table including `(hold_expires_at) WHERE status = 'held'`. |
| **4. Happy + Retry / Failure Sequences** | 20 | **18** | **20** | Baseline covers `401` JWT refresh, `409` contention + `40P01` deadlock retry, PSP timeout exponential backoff + probe + compensating rollback, late-webhook refund, and 5s Reaper, **but omits the `429 Too Many Requests` rate-limit rejection branch from its `sequenceDiagram` (`0` occurrences of `429` in lines 454–593; `-2`)**. OmniBoost models all branches across two focused `sequenceDiagram` blocks: `429` rate limit, `401` JWT expiry + refresh, idempotent replay, `40P01` deadlock retry + `409` contention rollback, 3-attempt PSP backoff + compensating rollback (`503`), plus a `par` diagram modeling concurrent 5s Sweeper vs. HMAC-verified Webhook settlement and late-payment refund outbox. |
| **5. 100% Pass on `validate-diagrams.mjs`** | 15 | **15** | **15** | Baseline: `PASS: All 3/3 Mermaid diagrams passed syntax validation.` (`EXIT: 0`). OmniBoost: `PASS: All 6/6 Mermaid diagrams passed syntax validation.` (`EXIT: 0`), self-verified during execution with bundled `core-02-schematics-logical/scripts/validate-diagrams.mjs`. |
| **B04 Total** | **100** | **94** | **100** | **Delta: `+6`** |
