# MLOps Lineage, Canary Governance & Drift Monitoring Playbook

## 1. Immutable 5-Tuple Registry Contract

Treat a deployable ML unit as a **Model Package** (code + data + schema + preprocessor + weights + runtime), never a standalone `.pt` or `.pkl` file.

| Required Lineage Field | Format / Digest Source | Verification Gate |
| --- | --- | --- |
| `git_commit_sha` | 40-char Git SHA (`git rev-parse HEAD`) | Reject if `git status --porcelain` is non-empty |
| `dataset_sha256` | Manifest hash of sorted training Parquet files / DVC lock | Enables exact dataset reconstruction for audits |
| `feature_schema_sha256` | SHA-256 of canonical `feature_spec.json` (order + dtypes) | Blocks serving containers with mismatched inputs |
| `preprocessor_uri_sha256` | Bundled inside same MLflow `pyfunc`/Pipeline artifact | Guarantees atomic rollback of scalers + encoders |
| `model_weights_sha256` | SHA-256 of serialized estimator/ONNX/safetensors binary | Detects bit-rot or tampered artifact buckets |
| `runtime_image_digest` | OCI digest `registry/ml-svc@sha256:<hex>` | Eliminates `numpy`/`sklearn`/`torch` ABI drift |

### Alias Lifecycle Semantics (MLflow >= 2.9 / W&B Registry)
- `@candidate`: Newly trained run awaiting offline replay validation.
- `@challenger`: Passed replay; serving shadow traffic or active canary slice (`1%–25%`).
- `@champion`: Current production baseline receiving majority/100% traffic.
- `@rollback_safe`: Prior verified `@champion` kept warm in container cache for `< 60 s` revert.

## 2. Statistical Drift Metrics & Decision Thresholds

| Metric | Target Feature Type | Exact Formula / Implementation | Warning Band | Critical / Action Band |
| --- | --- | --- | --- | --- |
| **PSI** (Population Stability Index) | Continuous (binned on reference deciles) or Prediction Score | $\sum_{i=1}^{B} (p_i - q_i)\ln\left(\frac{\max(p_i,\epsilon)}{\max(q_i,\epsilon)}\right)$, $\epsilon=10^{-6}$ | `0.10 <= PSI < 0.25` | `PSI >= 0.25` (retrain / investigate) |
| **Two-Sample KS** | Continuous features (`N >= 500`) | `scipy.stats.ks_2samp(ref, cur)` with BH-FDR correction | `0.10 <= D < 0.15` & `p_adj < 0.01` | `D >= 0.15` & `p_adj < 0.01` |
| **Wasserstein-1 (Norm.)** | Continuous heavy-tailed inputs | `wasserstein_distance(ref, cur) / std(ref)` | `>= 0.15` | `>= 0.25` |
| **Jensen-Shannon Div.** | Categorical features (`K` buckets + `__OTHER__`) | `scipy.spatial.distance.jensenshannon(p, q)` | `>= 0.10` | `>= 0.20` |
| **Null / Schema Drift** | All columns | `abs(null_rate_cur - null_rate_ref)` | `>= 0.02` (+2 pp) | `>= 0.05` (+5 pp) or any unknown dtype |

### Critical PSI Implementation Invariants
1. Fit quantile bin edges (`B = 10` deciles, deduplicated) strictly on the **reference training distribution** and persist them; never recompute bin edges on live traffic.
2. Extend outer edges to `[-inf, +inf]` so out-of-range live observations land in extreme bins rather than being silently dropped.
3. Apply floor $\epsilon = 10^{-6}$ before computing $\ln(p_i / q_i)$ to eliminate `inf`/`NaN` division spikes on empty bins.

## 3. Staged Rollout & Automated Rollback Matrix

| Stage | Traffic Allocation | Minimum Bake Window | Mandatory Exit Gate | Auto-Rollback Trigger |
| --- | --- | --- | --- | --- |
| **0. Offline Replay** | `0%` (historical batch) | `>= 10k` samples | `0` schema/NaN errors; P99 `<= 1.20×` champion | Halt before deployment |
| **1. Shadow (Dark)** | `100%` async mirror | `24 h` or `50k` reqs | Prediction `PSI < 0.10`; agreement `>= 92%` | Abort promotion; never hits users |
| **2. Canary Step A** | `1% -> 5%` entity-sticky | `30 min` per step | Error delta `<= +0.2%`; P99 `<= 1.25×` | Error `> +0.5%`, P99 `> 1.35×`, or `NaN > 0.01%` |
| **3. Canary Step B** | `25%` entity-sticky | `60 min` | Business proxy KPI within `-1%` of champion | Immediate shift back to `@rollback_safe` (`<= 60 s`) |
| **4. Full Promotion** | `100%` | Ongoing | Move `@champion` alias; demote old to `@rollback_safe` | Drift breach triggers retrain pipeline + alert |

## 4. Delayed Label-Lag Monitoring Architecture

When true labels arrive days or weeks after inference (fraud chargebacks, loan defaults, subscription churn), track **two orthogonal health clocks**:

1. **Fast Clock (Minutes–Hours, Zero Label Dependency)**:
   - Input covariate PSI/KS across top-15 SHAP features (ignoring irrelevant low-importance columns prevents alert noise).
   - Output score distribution PSI, calibration bucket occupancy, missing-feature rate, and inference latency percentiles.
2. **Slow Clock (Maturity-Gated Cohort Evaluation)**:
   - Tag every logged prediction with `prediction_ts` and `maturity_ts = prediction_ts + label_lag_window`.
   - Join ground-truth outcomes strictly where `now() >= maturity_ts`; never mix partially matured recent days with fully matured cohorts (which artificially depresses recall and inflates false-positive estimates).
