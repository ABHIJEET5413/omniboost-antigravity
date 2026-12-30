# Worked Example: Immutable Lineage Gate, PSI/KS Covariate Monitor & Automated Canary Rollback

## Input Request

> Build a production Python MLOps gate module for our scoring service that (1) verifies an immutable 5-tuple model lineage manifest before MLflow `@challenger` registration, (2) computes reference-binned PSI and Benjamini-Hochberg adjusted KS covariate drift across top features without large-N false alarms, (3) evaluates canary telemetry against `@champion` SLO thresholds, and (4) returns an explicit `PROMOTE`, `HOLD`, or `ROLLBACK` decision JSON payload.

## Frontier-Grade Output

### 1. Lineage Verification, Drift Monitor & Canary Rollback Controller (`mlops_gate.py`)

```python
from __future__ import annotations

import hashlib
import json
import re
from dataclasses import asdict, dataclass
from typing import Mapping

import numpy as np
from scipy import stats


HEX40_RE = re.compile(r"^[0-9a-f]{40}$")
HEX64_RE = re.compile(r"^[0-9a-f]{64}$")
OCI_DIGEST_RE = re.compile(r"^.+@sha256:[0-9a-f]{64}$")


@dataclass(frozen=True)
class ModelLineageManifest:
    model_name: str
    version: int
    git_commit_sha: str
    git_dirty: bool
    dataset_sha256: str
    feature_schema_sha256: str
    preprocessor_sha256: str
    model_weights_sha256: str
    runtime_image_digest: str


@dataclass(frozen=True)
class CanaryMetrics:
    error_rate: float
    p99_latency_ms: float
    nan_prediction_rate: float
    sample_count: int


def validate_lineage_manifest(manifest: ModelLineageManifest) -> list[str]:
    errors: list[str] = []
    if manifest.git_dirty:
        errors.append("Repository working tree is dirty; commit changes before registration.")
    if not HEX40_RE.match(manifest.git_commit_sha):
        errors.append(f"Invalid git_commit_sha: {manifest.git_commit_sha}")
    for field_name in ("dataset_sha256", "feature_schema_sha256", "preprocessor_sha256", "model_weights_sha256"):
        val = getattr(manifest, field_name)
        if not HEX64_RE.match(val):
            errors.append(f"Invalid SHA-256 digest in {field_name}: {val}")
    if not OCI_DIGEST_RE.match(manifest.runtime_image_digest):
        errors.append(f"Container image must pin immutable @sha256 digest: {manifest.runtime_image_digest}")
    return errors


def fit_reference_bins(reference: np.ndarray, num_bins: int = 10) -> np.ndarray:
    quantiles = np.linspace(0.0, 1.0, num_bins + 1)
    edges = np.unique(np.quantile(reference, quantiles))
    edges[0] = -np.inf
    edges[-1] = np.inf
    return edges


def compute_psi(reference: np.ndarray, current: np.ndarray, bin_edges: np.ndarray, eps: float = 1e-6) -> float:
    ref_counts, _ = np.histogram(reference, bins=bin_edges)
    cur_counts, _ = np.histogram(current, bins=bin_edges)
    ref_pct = np.maximum(ref_counts / max(len(reference), 1), eps)
    cur_pct = np.maximum(cur_counts / max(len(current), 1), eps)
    psi_val = float(np.sum((cur_pct - ref_pct) * np.log(cur_pct / ref_pct)))
    return round(psi_val, 5)


def evaluate_covariate_drift(
    reference_features: Mapping[str, np.ndarray],
    current_features: Mapping[str, np.ndarray],
    min_samples: int = 500,
) -> dict:
    raw_pvals: list[float] = []
    names = sorted(reference_features.keys())
    per_feature: dict[str, dict] = {}

    for col in names:
        ref = np.asarray(reference_features[col], dtype=np.float64)
        cur = np.asarray(current_features[col], dtype=np.float64)
        ref_clean = ref[~np.isnan(ref)]
        cur_clean = cur[~np.isnan(cur)]
        bins = fit_reference_bins(ref_clean)
        psi_val = compute_psi(ref_clean, cur_clean, bins)
        ks_res = stats.ks_2samp(ref_clean, cur_clean)
        raw_pvals.append(float(ks_res.pvalue))
        per_feature[col] = {
            "psi": psi_val,
            "ks_stat": round(float(ks_res.statistic), 5),
            "ks_pvalue_raw": float(ks_res.pvalue),
            "null_rate_delta": round(float(np.isnan(cur).mean() - np.isnan(ref).mean()), 5),
            "n_current": int(len(cur)),
        }

    # Benjamini-Hochberg FDR adjustment across monitored features
    m = len(names)
    order = np.argsort(raw_pvals)
    adj_pvals = np.empty(m, dtype=np.float64)
    running_min = 1.0
    for rank_rev in range(m - 1, -1, -1):
        idx = order[rank_rev]
        bh_val = raw_pvals[idx] * m / (rank_rev + 1)
        running_min = min(running_min, bh_val)
        adj_pvals[idx] = min(1.0, running_min)

    critical_cols: list[str] = []
    warning_cols: list[str] = []
    for idx, col in enumerate(names):
        rec = per_feature[col]
        rec["ks_pvalue_bh"] = round(float(adj_pvals[idx]), 6)
        ks_critical = rec["n_current"] >= min_samples and rec["ks_stat"] >= 0.15 and rec["ks_pvalue_bh"] < 0.01
        if rec["psi"] >= 0.25 or ks_critical or abs(rec["null_rate_delta"]) >= 0.05:
            rec["severity"] = "CRITICAL"
            critical_cols.append(col)
        elif rec["psi"] >= 0.10 or abs(rec["null_rate_delta"]) >= 0.02:
            rec["severity"] = "WARNING"
            warning_cols.append(col)
        else:
            rec["severity"] = "OK"

    return {"critical_features": critical_cols, "warning_features": warning_cols, "details": per_feature}


def decide_canary_action(
    champion: CanaryMetrics,
    challenger: CanaryMetrics,
    score_psi: float,
    min_canary_samples: int = 2000,
) -> dict:
    breaches: list[str] = []
    if challenger.error_rate > champion.error_rate + 0.005:
        breaches.append(f"error_rate {challenger.error_rate:.4f} > baseline+0.5% ({champion.error_rate + 0.005:.4f})")
    if challenger.p99_latency_ms > champion.p99_latency_ms * 1.35:
        breaches.append(f"p99_latency {challenger.p99_latency_ms:.1f}ms > 1.35x baseline ({champion.p99_latency_ms * 1.35:.1f}ms)")
    if challenger.nan_prediction_rate > 0.0001:
        breaches.append(f"nan_prediction_rate {challenger.nan_prediction_rate:.5f} > 0.0001")
    if score_psi >= 0.30:
        breaches.append(f"prediction_score_psi {score_psi:.4f} >= 0.30")

    if breaches:
        action = "ROLLBACK"
    elif challenger.sample_count < min_canary_samples:
        action = "HOLD"
    else:
        action = "PROMOTE"
    return {"action": action, "score_psi": score_psi, "breaches": breaches}


if __name__ == "__main__":
    rng = np.random.default_rng(7)
    digest = lambda s: hashlib.sha256(s.encode()).hexdigest()
    manifest = ModelLineageManifest(
        model_name="fraud_scorer_gbdt",
        version=42,
        git_commit_sha="a" * 40,
        git_dirty=False,
        dataset_sha256=digest("train_2026_q1.parquet"),
        feature_schema_sha256=digest("feature_spec_v9.json"),
        preprocessor_sha256=digest("preproc_v9.joblib"),
        model_weights_sha256=digest("lgbm_v42.txt"),
        runtime_image_digest=f"ghcr.io/acme/fraud-svc@sha256:{digest('img_v42')}",
    )
    ref_x = {"amount_log1p": rng.normal(4.0, 0.8, 5000), "velocity_7d": rng.poisson(3.0, 5000).astype(float)}
    cur_x = {"amount_log1p": rng.normal(4.85, 1.1, 2500), "velocity_7d": rng.poisson(3.1, 2500).astype(float)}

    drift_report = evaluate_covariate_drift(ref_x, cur_x)
    decision = decide_canary_action(
        champion=CanaryMetrics(error_rate=0.0012, p99_latency_ms=28.0, nan_prediction_rate=0.0, sample_count=50000),
        challenger=CanaryMetrics(error_rate=0.0014, p99_latency_ms=41.5, nan_prediction_rate=0.0, sample_count=2500),
        score_psi=0.14,
    )
    print(json.dumps({
        "lineage_errors": validate_lineage_manifest(manifest),
        "drift_summary": {"critical": drift_report["critical_features"], "warning": drift_report["warning_features"]},
        "canary_decision": decision,
    }, indent=2))
```

### 2. Verification & Run Output

```text
$ python mlops_gate.py
{
  "lineage_errors": [],
  "drift_summary": {
    "critical": [
      "amount_log1p"
    ],
    "warning": []
  },
  "canary_decision": {
    "action": "ROLLBACK",
    "score_psi": 0.14,
    "breaches": [
      "p99_latency 41.5ms > 1.35x baseline (37.8ms)"
    ]
  }
}
```
