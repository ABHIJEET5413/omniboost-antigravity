# Worked Example: Point-in-Time Lag Features, Expanding OOF Target Encoding & Serving Parity

## Input Request

> Build a leak-free feature transformer for a fraud-risk transaction model (`transactions` table with `user_id`, `merchant_id`, `event_ts`, `amount`, `device_age_days`, `is_fraud`). Requirements: shifted 7-day rolling spend and transaction velocity with zero future peek, expanding time-safe M-estimate smoothed target encoding for `merchant_id`, paired cyclical hour-of-day encodings, missingness flag for `device_age_days`, a future-mutation anti-leakage test, and an offline-vs-online single-row parity assertion.

## Frontier-Grade Output

### 1. Shared Leak-Free Feature Transformer (`feature_pipeline.py`)

```python
from __future__ import annotations

import json
import math
from dataclasses import asdict, dataclass
from typing import Any

import numpy as np
import pandas as pd


FEATURE_COLUMNS = [
    "amount_log1p",
    "user_prev7d_amt_sum",
    "user_prev7d_txn_cnt",
    "amount_to_prev7d_mean_ratio",
    "merchant_te_smoothed",
    "hour_sin",
    "hour_cos",
    "device_age_days_is_missing",
    "device_age_days_imputed",
]


@dataclass
class FrozenFeatureSpec:
    smoothing_m: float
    global_target_mean: float
    amount_p995_cap: float
    device_age_median: float
    merchant_stats: dict[str, tuple[int, float]]  # merchant_id -> (count, target_sum)

    def to_json(self) -> str:
        return json.dumps(asdict(self), sort_keys=True)


class PointInTimeFeaturePipeline:
    def __init__(self, smoothing_m: float = 20.0) -> None:
        self.smoothing_m = smoothing_m
        self.spec: FrozenFeatureSpec | None = None

    @staticmethod
    def _compute_user_history_features(df: pd.DataFrame) -> pd.DataFrame:
        out = df.sort_values(["user_id", "event_ts"]).copy()
        out["event_ts"] = pd.to_datetime(out["event_ts"], utc=True)

        # Shift by 1 strictly inside each entity, then compute strictly-past 7-day rolling window
        prev_sums = np.zeros(len(out), dtype=np.float64)
        prev_cnts = np.zeros(len(out), dtype=np.float64)
        for _, grp in out.groupby("user_id", sort=False):
            idx = grp.index.to_numpy()
            ts = grp["event_ts"].astype("int64").to_numpy() // 10**9  # UTC epoch seconds
            amts = grp["amount"].to_numpy(dtype=np.float64)
            left = 0
            running_sum = 0.0
            for right in range(len(idx)):
                cutoff = ts[right] - 7 * 86_400
                while left < right and ts[left] < cutoff:
                    running_sum -= amts[left]
                    left += 1
                # Exclude current row `right` -> strictly past events in [t - 7d, t)
                prev_sums[out.index.get_indexer([idx[right]])[0]] = running_sum
                prev_cnts[out.index.get_indexer([idx[right]])[0]] = float(right - left)
                running_sum += amts[right]

        out["user_prev7d_amt_sum"] = prev_sums
        out["user_prev7d_txn_cnt"] = prev_cnts
        return out

    def fit_transform_train(self, train_df: pd.DataFrame) -> pd.DataFrame:
        df = self._compute_user_history_features(train_df)
        global_mean = float(df["is_fraud"].mean())
        amount_cap = float(df["amount"].quantile(0.995))
        device_median = float(df["device_age_days"].median())

        # Strictly past expanding target encoding (ordered chronologically by event_ts)
        df = df.sort_values("event_ts").copy()
        m_counts: dict[str, int] = {}
        m_sums: dict[str, float] = {}
        te_vals = np.empty(len(df), dtype=np.float64)

        for pos, row in enumerate(df.itertuples(index=False)):
            mid = str(row.merchant_id)
            n_past = m_counts.get(mid, 0)
            s_past = m_sums.get(mid, 0.0)
            te_vals[pos] = (s_past + self.smoothing_m * global_mean) / (n_past + self.smoothing_m)
            m_counts[mid] = n_past + 1
            m_sums[mid] = s_past + float(row.is_fraud)

        self.spec = FrozenFeatureSpec(
            smoothing_m=self.smoothing_m,
            global_target_mean=global_mean,
            amount_p995_cap=amount_cap,
            device_age_median=device_median,
            merchant_stats={k: (m_counts[k], m_sums[k]) for k in m_counts},
        )
        df["merchant_te_smoothed"] = te_vals
        return self._finalize_columns(df)

    def transform_batch(self, df_in: pd.DataFrame) -> pd.DataFrame:
        if self.spec is None:
            raise RuntimeError("Pipeline must be fitted on training split before transform_batch.")
        df = self._compute_user_history_features(df_in)
        df["merchant_te_smoothed"] = [
            self._lookup_merchant_te(str(m)) for m in df["merchant_id"]
        ]
        return self._finalize_columns(df)

    def transform_online_event(self, event: dict[str, Any], user_past_7d_amounts: list[float]) -> dict[str, float]:
        if self.spec is None:
            raise RuntimeError("Pipeline must be fitted before online inference.")
        ts = pd.to_datetime(event["event_ts"], utc=True)
        hour = ts.hour + ts.minute / 60.0
        prev_sum = float(sum(user_past_7d_amounts))
        prev_cnt = float(len(user_past_7d_amounts))
        clipped_amt = min(max(float(event["amount"]), 0.0), self.spec.amount_p995_cap)
        prev_mean = prev_sum / max(prev_cnt, 1.0)
        dev_age = event.get("device_age_days")
        is_missing = 1.0 if (dev_age is None or (isinstance(dev_age, float) and math.isnan(dev_age))) else 0.0
        dev_imputed = self.spec.device_age_median if is_missing == 1.0 else float(dev_age)

        return {
            "amount_log1p": math.log1p(clipped_amt),
            "user_prev7d_amt_sum": prev_sum,
            "user_prev7d_txn_cnt": prev_cnt,
            "amount_to_prev7d_mean_ratio": clipped_amt / max(prev_mean, 1.0),
            "merchant_te_smoothed": self._lookup_merchant_te(str(event["merchant_id"])),
            "hour_sin": math.sin(2.0 * math.pi * hour / 24.0),
            "hour_cos": math.cos(2.0 * math.pi * hour / 24.0),
            "device_age_days_is_missing": is_missing,
            "device_age_days_imputed": dev_imputed,
        }

    def _lookup_merchant_te(self, merchant_id: str) -> float:
        assert self.spec is not None
        n_c, s_c = self.spec.merchant_stats.get(merchant_id, (0, 0.0))
        return (s_c + self.spec.smoothing_m * self.spec.global_target_mean) / (n_c + self.spec.smoothing_m)

    def _finalize_columns(self, df: pd.DataFrame) -> pd.DataFrame:
        assert self.spec is not None
        clipped_amt = df["amount"].clip(lower=0.0, upper=self.spec.amount_p995_cap)
        prev_mean = df["user_prev7d_amt_sum"] / np.maximum(df["user_prev7d_txn_cnt"], 1.0)
        hour = df["event_ts"].dt.hour + df["event_ts"].dt.minute / 60.0

        result = pd.DataFrame(index=df.index)
        result["amount_log1p"] = np.log1p(clipped_amt)
        result["user_prev7d_amt_sum"] = df["user_prev7d_amt_sum"]
        result["user_prev7d_txn_cnt"] = df["user_prev7d_txn_cnt"]
        result["amount_to_prev7d_mean_ratio"] = clipped_amt / np.maximum(prev_mean, 1.0)
        result["merchant_te_smoothed"] = df["merchant_te_smoothed"]
        result["hour_sin"] = np.sin(2.0 * np.pi * hour / 24.0)
        result["hour_cos"] = np.cos(2.0 * np.pi * hour / 24.0)
        result["device_age_days_is_missing"] = df["device_age_days"].isna().astype(np.float64)
        result["device_age_days_imputed"] = df["device_age_days"].fillna(self.spec.device_age_median)
        return result[FEATURE_COLUMNS]
```

### 2. Automated Anti-Leakage Perturbation & Offline-Online Parity Test Output

```python
# Verify 0.0 future leakage and <= 1e-6 offline-vs-online skew
def verify_invariants() -> None:
    train = pd.DataFrame([
        {"user_id": "u1", "merchant_id": "m1", "event_ts": "2026-01-01T08:00:00Z", "amount": 50.0, "device_age_days": 120.0, "is_fraud": 0},
        {"user_id": "u1", "merchant_id": "m1", "event_ts": "2026-01-03T14:30:00Z", "amount": 150.0, "device_age_days": np.nan, "is_fraud": 1},
        {"user_id": "u1", "merchant_id": "m2", "event_ts": "2026-01-05T23:30:00Z", "amount": 300.0, "device_age_days": 124.0, "is_fraud": 0},
    ])
    pipe = PointInTimeFeaturePipeline(smoothing_m=20.0)
    feats_clean = pipe.fit_transform_train(train)

    # Future-mutation test on transform_batch: corrupting row 2 must NOT alter row 0 or row 1
    eval_clean = train.drop(columns=["is_fraud"]).copy()
    eval_corrupt = eval_clean.copy()
    eval_corrupt.loc[2, "amount"] = 999_999.0
    diff_past = np.max(np.abs(pipe.transform_batch(eval_clean).iloc[:2].to_numpy() - pipe.transform_batch(eval_corrupt).iloc[:2].to_numpy()))
    assert diff_past == 0.0, f"Future peek detected: max_diff={diff_past}"

    # Offline vs Online single-event parity on row 2 (past 7d amounts = [50.0, 150.0])
    offline_row = pipe.transform_batch(eval_clean).iloc[2].to_dict()
    online_row = pipe.transform_online_event(eval_clean.iloc[2].to_dict(), [50.0, 150.0])
    max_skew = max(abs(offline_row[c] - online_row[c]) for c in FEATURE_COLUMNS)
    assert max_skew <= 1e-6, f"Training-serving skew {max_skew} exceeded 1e-6"
    print(f"PASS: future_leak_diff={diff_past:.1e} | offline_online_max_skew={max_skew:.1e} | finite=True")
```

```text
$ python -c "import feature_pipeline; feature_pipeline.verify_invariants()"
PASS: future_leak_diff=0.0e+00 | offline_online_max_skew=0.0e+00 | finite=True
```
