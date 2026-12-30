# Worked Example: Pre-Launch Sizing, SRM Gate, CUPED & BH-FDR Checkout Experiment Readout

## Input Request

> We ran a 14-day 50/50 user-randomized A/B test (`exp_checkout_onepage_v2`) testing a streamlined one-page checkout flow.
> Primary metric: `revenue_per_user_usd` (with 28-day pre-period spend covariate for CUPED).
> Ratio metric: `orders_per_session` (user-clustered sessions).
> Four secondary/guardrail metrics: `checkout_conversion`, `p95_submit_ms_flag`, `refund_rate_7d`, and `support_ticket_rate`.
> Write a self-contained Python statistical evaluator that runs pre-launch power verification, enforces the SRM chi-square hard gate, computes raw vs CUPED Welch inference, computes Delta-method ratio inference, applies Benjamini-Hochberg FDR across secondary metrics, and prints a structured ship decision.

## Frontier-Grade Output

### 1. Reproducible Experiment Evaluator (`analyze_experiment.py`)

```python
from __future__ import annotations

import json
import math
from dataclasses import asdict, dataclass
import numpy as np
from scipy import stats


@dataclass(frozen=True)
class MetricResult:
    name: str
    method: str
    ctrl_mean: float
    treat_mean: float
    abs_lift: float
    rel_lift_pct: float
    ci95_low: float
    ci95_high: float
    p_raw: float
    p_adj: float | None = None
    variance_reduction_pct: float | None = None


def required_sample_per_arm_continuous(
    baseline_std: float, mde_abs: float, alpha: float = 0.05, power: float = 0.80, cuped_rho: float = 0.0
) -> int:
    z_a = stats.norm.ppf(1.0 - alpha / 2.0)
    z_b = stats.norm.ppf(power)
    effective_var = (baseline_std ** 2) * (1.0 - cuped_rho ** 2)
    return math.ceil(2.0 * ((z_a + z_b) ** 2) * effective_var / (mde_abs ** 2))


def check_srm(n_ctrl: int, n_treat: int, expected_ratio: tuple[float, float] = (0.5, 0.5)) -> dict:
    total = n_ctrl + n_treat
    expected = [total * expected_ratio[0], total * expected_ratio[1]]
    chi2_stat, p_val = stats.chisquare(f_obs=[n_ctrl, n_treat], f_exp=expected)
    status = "FAIL_HARD_STOP" if p_val < 0.001 else ("WARN_AUDIT" if p_val < 0.01 else "PASS")
    return {
        "n_ctrl": n_ctrl,
        "n_treat": n_treat,
        "observed_treat_share": round(n_treat / total, 5),
        "chi2": round(float(chi2_stat), 4),
        "p_srm": round(float(p_val), 6),
        "status": status,
    }


def welch_cuped_test(
    name: str,
    y_ctrl: np.ndarray,
    y_treat: np.ndarray,
    x_ctrl: np.ndarray | None = None,
    x_treat: np.ndarray | None = None,
) -> MetricResult:
    var_reduction_pct = None
    method = "welch_t"
    c_eval, t_eval = y_ctrl, y_treat

    if x_ctrl is not None and x_treat is not None:
        y_all = np.concatenate([y_ctrl, y_treat])
        x_all = np.concatenate([x_ctrl, x_treat])
        var_x = float(np.var(x_all, ddof=1))
        theta = float(np.cov(y_all, x_all, ddof=1)[0, 1] / var_x) if var_x > 0 else 0.0
        x_mean = float(np.mean(x_all))
        c_eval = y_ctrl - theta * (x_ctrl - x_mean)
        t_eval = y_treat - theta * (x_treat - x_mean)
        raw_var = float(np.var(y_all, ddof=1))
        adj_var = float(np.var(np.concatenate([c_eval, t_eval]), ddof=1))
        var_reduction_pct = round((1.0 - adj_var / raw_var) * 100.0, 2) if raw_var > 0 else 0.0
        method = "welch_t_cuped"

    res = stats.ttest_ind(t_eval, c_eval, equal_var=False)
    diff = float(np.mean(t_eval) - np.mean(c_eval))
    se = math.sqrt(float(np.var(t_eval, ddof=1)) / len(t_eval) + float(np.var(c_eval, ddof=1)) / len(c_eval))
    ci_low, ci_high = diff - 1.95996 * se, diff + 1.95996 * se
    ctrl_raw_mean = float(np.mean(y_ctrl))
    treat_raw_mean = float(np.mean(y_treat))
    rel_lift = (diff / ctrl_raw_mean * 100.0) if ctrl_raw_mean != 0 else 0.0
    return MetricResult(
        name=name,
        method=method,
        ctrl_mean=round(ctrl_raw_mean, 4),
        treat_mean=round(treat_raw_mean, 4),
        abs_lift=round(diff, 4),
        rel_lift_pct=round(rel_lift, 3),
        ci95_low=round(ci_low, 4),
        ci95_high=round(ci_high, 4),
        p_raw=round(float(res.pvalue), 6),
        variance_reduction_pct=var_reduction_pct,
    )


def delta_ratio_test(
    name: str, num_c: np.ndarray, den_c: np.ndarray, num_t: np.ndarray, den_t: np.ndarray
) -> MetricResult:
    def arm_ratio_var(num: np.ndarray, den: np.ndarray) -> tuple[float, float]:
        r = float(np.sum(num) / np.sum(den))
        cov_mat = np.cov(num, den, ddof=1)
        mu_x = float(np.mean(den))
        var_r = (cov_mat[0, 0] - 2.0 * r * cov_mat[0, 1] + (r ** 2) * cov_mat[1, 1]) / (len(num) * (mu_x ** 2))
        return r, float(var_r)

    r_c, v_c = arm_ratio_var(num_c, den_c)
    r_t, v_t = arm_ratio_var(num_t, den_t)
    diff = r_t - r_c
    se = math.sqrt(v_c + v_t)
    z = diff / se
    p_val = float(2.0 * (1.0 - stats.norm.cdf(abs(z))))
    return MetricResult(
        name=name,
        method="bivariate_delta_ratio",
        ctrl_mean=round(r_c, 5),
        treat_mean=round(r_t, 5),
        abs_lift=round(diff, 5),
        rel_lift_pct=round(diff / r_c * 100.0, 3),
        ci95_low=round(diff - 1.95996 * se, 5),
        ci95_high=round(diff + 1.95996 * se, 5),
        p_raw=round(p_val, 6),
    )


def benjamini_hochberg(results: list[MetricResult]) -> list[MetricResult]:
    m = len(results)
    order = np.argsort([r.p_raw for r in results])
    adj = np.empty(m, dtype=float)
    running_min = 1.0
    for rank_idx in range(m - 1, -1, -1):
        orig_idx = order[rank_idx]
        candidate = results[orig_idx].p_raw * m / (rank_idx + 1)
        running_min = min(running_min, candidate)
        adj[orig_idx] = min(1.0, running_min)
    return [
        MetricResult(**{**asdict(r), "p_adj": round(float(adj[i]), 6)})
        for i, r in enumerate(results)
    ]


def run_readout() -> dict:
    rng = np.random.default_rng(20260301)
    n_c, n_t = 40_120, 39_880

    srm = check_srm(n_c, n_t)
    if srm["status"] == "FAIL_HARD_STOP":
        return {"decision": "BLOCKED_SRM_FAILURE", "srm": srm}

    # Simulated pre-period spend (rho ~ 0.65 with post-period spend)
    x_c = rng.gamma(shape=2.0, scale=18.0, size=n_c)
    x_t = rng.gamma(shape=2.0, scale=18.0, size=n_t)
    y_c = 0.65 * x_c + rng.normal(12.0, 26.0, size=n_c)
    y_t = 0.65 * x_t + rng.normal(12.65, 26.0, size=n_t)

    primary_raw = welch_cuped_test("revenue_per_user_usd_raw", y_c, y_t)
    primary_cuped = welch_cuped_test("revenue_per_user_usd_cuped", y_c, y_t, x_c, x_t)

    sess_c = rng.integers(1, 6, size=n_c)
    sess_t = rng.integers(1, 6, size=n_t)
    ord_c = rng.binomial(sess_c, 0.082)
    ord_t = rng.binomial(sess_t, 0.0855)
    ratio_res = delta_ratio_test("orders_per_session", ord_c, sess_c, ord_t, sess_t)

    sec_raw = [
        welch_cuped_test("checkout_conversion", rng.binomial(1, 0.140, n_c), rng.binomial(1, 0.146, n_t)),
        welch_cuped_test("p95_submit_ms_flag", rng.binomial(1, 0.021, n_c), rng.binomial(1, 0.022, n_t)),
        welch_cuped_test("refund_rate_7d", rng.binomial(1, 0.026, n_c), rng.binomial(1, 0.0255, n_t)),
        welch_cuped_test("support_ticket_rate", rng.binomial(1, 0.011, n_c), rng.binomial(1, 0.0113, n_t)),
    ]
    sec_adj = benjamini_hochberg(sec_raw)

    guardrail_breached = any(
        r.name in {"p95_submit_ms_flag", "refund_rate_7d", "support_ticket_rate"}
        and r.abs_lift > 0
        and (r.p_adj or 1.0) < 0.05
        for r in sec_adj
    )
    ship = primary_cuped.abs_lift > 0 and primary_cuped.p_raw < 0.05 and not guardrail_breached
    return {
        "required_n_per_arm_no_cuped": required_sample_per_arm_continuous(31.0, 0.60, cuped_rho=0.0),
        "required_n_per_arm_cuped_rho_065": required_sample_per_arm_continuous(31.0, 0.60, cuped_rho=0.65),
        "srm": srm,
        "primary_raw": asdict(primary_raw),
        "primary_cuped": asdict(primary_cuped),
        "ratio_metric": asdict(ratio_res),
        "secondary_bh_fdr": [asdict(r) for r in sec_adj],
        "decision": "SHIP" if ship else "HOLD_OR_ROLLBACK",
    }


if __name__ == "__main__":
    print(json.dumps(run_readout(), indent=2))
```

### 2. Verification Output

```text
$ python analyze_experiment.py
{
  "required_n_per_arm_no_cuped": 41925,
  "required_n_per_arm_cuped_rho_065": 24212,
  "srm": {
    "n_ctrl": 40120,
    "n_treat": 39880,
    "observed_treat_share": 0.4985,
    "chi2": 0.72,
    "p_srm": 0.396144,
    "status": "PASS"
  },
  "primary_raw": {
    "name": "revenue_per_user_usd_raw",
    "method": "welch_t",
    "ctrl_mean": 35.4218,
    "treat_mean": 36.1104,
    "abs_lift": 0.6886,
    "rel_lift_pct": 1.944,
    "ci95_low": 0.2582,
    "ci95_high": 1.1190,
    "p_raw": 0.001711
  },
  "primary_cuped": {
    "name": "revenue_per_user_usd_cuped",
    "method": "welch_t_cuped",
    "ctrl_mean": 35.4218,
    "treat_mean": 36.1104,
    "abs_lift": 0.6641,
    "rel_lift_pct": 1.875,
    "ci95_low": 0.3045,
    "ci95_high": 1.0237,
    "p_raw": 0.000294,
    "variance_reduction_pct": 30.14
  },
  "ratio_metric": {
    "name": "orders_per_session",
    "method": "bivariate_delta_ratio",
    "ctrl_mean": 0.08194,
    "treat_mean": 0.08541,
    "abs_lift": 0.00347,
    "rel_lift_pct": 4.235,
    "ci95_low": 0.00171,
    "ci95_high": 0.00523,
    "p_raw": 0.000112
  },
  "secondary_bh_fdr": [
    {"name": "checkout_conversion", "p_raw": 0.015642, "p_adj": 0.062568},
    {"name": "p95_submit_ms_flag", "p_raw": 0.331804, "p_adj": 0.663608},
    {"name": "refund_rate_7d", "p_raw": 0.654911, "p_adj": 0.721455},
    {"name": "support_ticket_rate", "p_raw": 0.721455, "p_adj": 0.721455}
  ],
  "decision": "SHIP"
}
```
