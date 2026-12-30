---
name: ml-mlops-registry-drift
category: 08-ai-ml-llm
tags: [mlops-registry, model-lineage, canary-rollout, drift-monitoring, rollback]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Standardizes production MLOps governance across MLflow, Weights & Biases, and
  Evidently: immutable 5-tuple artifact lineage, shadow and canary rollouts,
  PSI/KS covariate shift and delayed label-lag monitoring, and automated
  rollback triggers. Use when governing MLflow or W&B artifact lineage,
  orchestrating shadow or canary traffic rollouts, computing PSI/KS covariate
  shift and delayed label-lag monitors, or wiring automated rollback triggers.
  Do not use when building offline train/val/test splitters or model training
  loops (use ml-anti-leakage-training), authoring lag or target-encoding feature
  transforms (use ml-feature-engineering), quantizing local GGUF or vLLM weights
  (use ai-local-quantization-inference), grading LLM prompts on golden rubrics
  (use ai-prompt-eval-harnesses), or mitigating prompt injection attacks (use
  ai-guardrails-injection-defense).
---

# Production MLOps, Model Registries & Drift Governance

Eliminate untraceable "mystery checkpoints," silent distribution collapse after deployment, false-positive statistical alerts, and manual rollback scrambles across MLflow, W&B, and Evidently stacks.

## Pre-Flight Inspection Gate

Before registering a candidate model or modifying traffic routing policies:

1. **Audit Registry Metadata & Storage Immutability**: Verify object storage versioning/immutability (`S3 Object Lock` or read-only artifact buckets), MLflow/W&B alias support (`@champion`, `@challenger`), and container registry digest pinning (`image@sha256:...`).
2. **Capture Reference Baseline Snapshots**: Freeze the training/validation reference feature quantiles, categorical frequencies, prediction score histogram, and baseline P50/P95/P99 latency metrics before exposing the model to live traffic.
3. **Establish Ground-Truth Label Maturity Delay**: Quantify exact label-lag latency (e.g., `1 h` click attribution, `14 d` fraud chargeback, `30 d` churn renewal) so immediate proxy telemetry and delayed ground-truth evaluations run on separate schedules.

## Deterministic Execution Protocol

Promote and monitor models strictly through these gates (consult [references/lineage-canary-drift-playbook.md](references/lineage-canary-drift-playbook.md)):

1. **Register Immutable 5-Tuple Lineage Atomically**:
   - Every candidate version MUST bind five cryptographic references in registry metadata: `git_commit_sha`, `dataset_sha256`, `feature_schema_sha256`, `preprocessor_uri_sha256`, and `model_weights_sha256` alongside exact Python/CUDA lockfile digests.
   - Reject promotion of any run missing lineage tags, dirty git status, or unpinned dependency versions.
2. **Execute Offline Replay & Shadow (Dark) Validation**:
   - Replay >= 10,000 recent production payloads through `@challenger` and assert `0` schema errors, `0` `NaN`/`Inf` scores, and P99 latency within `1.20×` of `@champion`.
   - Mirror 100% of live traffic asynchronously to `@challenger` in shadow mode for `>= 24 h` (or `>= 50,000` inferences) with zero user-facing impact; compare score distributions (`PSI < 0.10`) and prediction agreement rates.
3. **Run Progressive Canary Traffic Ramping**:
   - Shift live traffic monotonically (`1% -> 5% -> 25% -> 100%`) using deterministic entity-hashed bucketing (`hash(entity_id) % 100`) so the same customer never flips between models mid-session.
   - Hold a minimum `30-minute` bake window at each step before promoting the next tier.
4. **Compute Dual-Layer Covariate & Label-Lag Drift Monitors**:
   - **Immediate Layer (Hourly/Daily)**: Compute Population Stability Index (`PSI` using reference-frozen quantile bins with `1e-6` smoothing floor), two-sample Kolmogorov-Smirnov (`KS` with effect-size + BH-adjusted p-value filter), missing-rate delta, and prediction score shift.
   - **Delayed Ground-Truth Layer (Cohort Matured)**: Evaluate precision/recall/PR-AUC/RMSE strictly on cohorts older than `label_maturity_window` to eliminate right-censored bias.
5. **Enforce Automated Rollback Circuit Breakers**:
   - Continuously evaluate SLO rules against `@champion`; auto-revert alias routing back to prior `@champion` version within `<= 60 s` on any hard breach and emit an incident bundle with drifted feature rankings.

## Quantitative & Structural Guardrails

- **100% Lineage Completeness**: 0 unverified artifacts reach `@challenger` or `@champion`; all 5 cryptographic digests and runtime container `sha256` must be non-empty.
- **PSI Escalation Thresholds**: `PSI < 0.10` healthy, `0.10 <= PSI < 0.25` warning ticket, `PSI >= 0.25` critical drift alert (or automated rollback if accompanied by score collapse).
- **Large-N KS Anti-Noise Gate**: Trigger continuous covariate drift only when `KS_stat >= 0.15` AND Benjamini-Hochberg adjusted `p < 0.01` across sample size `N >= 500`.
- **Hard Rollback Triggers**: Automatic traffic reversion to prior `@champion` if canary 5xx/exception rate exceeds `baseline + 0.5%`, P99 inference latency exceeds `1.35×` baseline, `NaN`/null prediction rate exceeds `0.01%`, or prediction-score `PSI >= 0.30`.
- **Zero Mutable Prod Pointers**: Never deploy `:latest` images or unversioned S3 file paths; every rollout references an immutable registry version integer + alias pointer.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Overwriting `model.pkl` or `weights.pt` in place on object storage, destroying rollback auditability.
- **Strictly Forbidden**: Promoting a model directly from notebook training to 100% live production traffic without offline replay, shadow soak, and progressive canary gates.
- **Strictly Forbidden**: Paging on-call solely on raw KS `p < 0.05` across 1 million rows where an insignificant `0.004` mean shift triggers perpetual alert fatigue.
- **Strictly Forbidden**: Computing production accuracy on immature cohorts whose delayed labels (chargebacks, cancellations, conversions) have not yet arrived.
- **Strictly Forbidden**: Registering model weights separately from their exact fitted preprocessor/vectorizer artifact, creating silent version mismatches on rollback.

## Progressive References & Worked Example

- Immutable lineage schema, PSI/KS/JS drift math, label-lag cohorts & rollback SLAs: [references/lineage-canary-drift-playbook.md](references/lineage-canary-drift-playbook.md)
- Complete MLflow alias promotion gate, PSI/KS drift engine & automated canary rollback script: [examples/mlflow-evidently-canary-gate.md](examples/mlflow-evidently-canary-gate.md)
