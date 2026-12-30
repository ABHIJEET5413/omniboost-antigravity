---
name: ml-feature-engineering
category: 08-ai-ml-llm
tags: [feature-engineering, time-series-lags, target-encoding, point-in-time, serving-skew]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces leak-free tabular and time-series feature engineering including
  shifted lag/rolling windows, point-in-time as-of joins, out-of-fold smoothed
  target encodings, paired cyclical transforms, missingness flags, and offline-
  online serving parity verification. Use when constructing shifted lag or
  rolling-window time-series variables, point-in-time joins, out-of-fold target
  encodings, cyclical sin/cos transforms, missingness flags, or offline-online
  feature parity checks. Do not use when designing train/val/test splitters or
  imbalanced classification training loops (use ml-anti-leakage-training),
  configuring model registries and production PSI/KS drift alerts (use
  ml-mlops-registry-drift), tuning PyTorch LoRA GPU VRAM (use
  ml-pytorch-hf-lora-vram), curating LLM synthetic datasets (use
  ai-synthetic-dataset-curation), or augmenting image tensors (use
  ml-computer-vision-pipelines).
---

# Leak-Free Tabular & Time-Series Feature Engineering

Eliminate future-peek temporal leakage, target-encoding overfitting, broken cyclical boundaries, lost missingness signals, and silent offline-vs-online training-serving skew.

## Pre-Flight Inspection Gate

Before authoring feature transforms, SQL window queries, or feature store definitions:

1. **Map Event-Time vs Availability-Time Semantics**: Distinguish `event_ts` (when the real-world event occurred) from `ingested_ts` (when the system actually knew about it) and `prediction_ts` (when inference runs); never join records whose `ingested_ts > prediction_ts`.
2. **Audit Cardinality, Null Mechanism & Entity Keys**: Profile every raw column for entity grouping key (`user_id`, `store_id`), unique category count, missingness percentage, zero-inflation, and extreme outliers (`p0.1`, `p99.9`).
3. **Inspect Online Serving Contract**: Identify which features come from request payloads, low-latency KV stores (Redis/Feast), or batch offline tables so every transformation can execute identically in both batch training and online serving.

## Deterministic Execution Protocol

Apply transformations strictly in this order (consult [references/tabular-timeseries-feature-spec.md](references/tabular-timeseries-feature-spec.md)):

1. **Enforce Shift-Before-Aggregate Temporal Causality**:
   - Group by entity ID, sort strictly ascending by `event_ts`, and apply `.shift(forecast_horizon)` (minimum `1`) **before** any `.rolling()`, `.ewm()`, or `.expanding()` aggregation.
   - For cross-table historical joins, use `merge_asof(..., direction="backward", allow_exact_matches=False)` keyed on `ingested_ts < prediction_ts` with explicit `tolerance` lookback windows.
2. **Compute Out-of-Fold Regularized Target Encodings**:
   - Never fit target statistics on the same rows being encoded. Compute M-estimate smoothed encodings `(n_c * mean_c + m * global_mean) / (n_c + m)` strictly out-of-fold (nested K-fold for i.i.d. tabular, expanding past-only temporal folds for time-series).
   - Map unseen categories and validation/inference rows strictly from frozen training-split lookup tables with fallback to `global_mean` (default smoothing weight `m = 10–30`).
3. **Preserve Missingness Signals & Safe Imputation**:
   - Emit explicit binary indicators (`<col>__is_missing`) for any column with `> 1%` nulls where missingness may be informative (MAR/MNAR), prior to median/constant imputation fitted solely on the training split.
4. **Construct Bounded Cyclical & Interaction Features**:
   - Always pair `sin(2 * pi * x / P)` AND `cos(2 * pi * x / P)` together for periodic domains (hour-of-day `P=24`, day-of-week `P=7`, day-of-year `P=365.25`) so distance wraps smoothly across midnight/year-end.
   - Guard all ratio/rate interactions with explicit denominators (`num / np.maximum(denom, eps)` or `np.where(denom > 0, num / denom, 0.0)`) and winsorize heavy-tailed continuous columns using train-fitted `[p0.5, p99.5]` clip bounds.
5. **Freeze Feature Spec & Assert Training-Serving Parity**:
   - Export a versioned `feature_spec.json` locking exact column names, ordering, dtypes, clip bounds, imputer medians, and category vocabularies.
   - Run an automated parity test feeding identical raw event histories through offline batch code and online single-row inference code, asserting `max_abs_diff <= 1e-6` and zero unexpected `NaN`/`Inf`.

## Quantitative & Structural Guardrails

- **Temporal Lookahead Invariant**: 0 rolling, expanding, or EWM statistics may include observation `t` when predicting target at `t` (`shift >= horizon >= 1` verified via perturbation test: mutating `y[t]` or `x[t+1]` must yield `0.0` change in `features[t]`).
- **Out-of-Fold Isolation**: Target-encoded training rows must have `0` self-label contribution; smoothing factor `m >= 10` for categories with `< 50` occurrences.
- **Cyclical Completeness**: Every periodic feature uses paired `(sin, cos)` projections; linear integer encoding alone is banned for linear/neural/distance models.
- **Numeric Hygiene**: `0` `Inf`/`-Inf` values post-transform; ratio denominators strictly floored (`>= 1e-6`).
- **Serving Parity Tolerance**: Offline batch vs online single-event feature vectors match within `max_abs_diff <= 1e-6` across 100% of golden shadow fixtures.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Computing `df.groupby("id")["y"].rolling(7).mean()` without prior `.shift(1)`, silently leaking the current period target into its own predictor.
- **Strictly Forbidden**: Using `bfill()` (backward fill) or centered rolling windows (`center=True`) on predictive time-series pipelines.
- **Strictly Forbidden**: Target-encoding high-cardinality IDs (`zip_code`, `merchant_id`) using in-sample means without out-of-fold splitting and Bayesian smoothing.
- **Strictly Forbidden**: Dropping missingness indicators before median-imputing MNAR columns (e.g., `credit_utilization`, `lab_test_value`) where absence carries strong predictive signal.
- **Strictly Forbidden**: Maintaining duplicated offline Spark/SQL and online Python/Java transform implementations without an automated row-by-row parity harness.

## Progressive References & Worked Example

- Temporal point-in-time joins, OOF smoothing formulas, cyclical math & parity checklists: [references/tabular-timeseries-feature-spec.md](references/tabular-timeseries-feature-spec.md)
- Complete leak-free entity lag pipeline, OOF target encoder & offline-online parity test: [examples/point-in-time-feature-pipeline.md](examples/point-in-time-feature-pipeline.md)
