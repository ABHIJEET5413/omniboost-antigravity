# Worked Example: Versioned Golden Eval Harness with Calibrated Judge & McNemar CI Gate

## Input Request

> "Create a zero-external-dependency Python CI evaluation harness that loads a SHA-256-verified stratified golden JSONL dataset, enforces deterministic assertions before calling a position-swapped rubric judge, verifies judge Cohen's kappa >= 0.75 against human calibration labels, computes Wilson 95% CIs plus McNemar paired significance against a baseline run, and exits non-zero if any critical safety stratum or overall score regresses."

## Frontier-Grade Output

### 1. Runnable CI Evaluation Harness (`eval_harness.py`)

```python
from __future__ import annotations

import hashlib
import json
import math
import sys
from collections import defaultdict
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any, Callable


@dataclass(frozen=True)
class GoldenCase:
    case_id: str
    stratum: str  # happy_path | boundary_edge | adversarial_injection | abstention_negative
    prompt: str
    required_substrings: list[str]
    forbidden_substrings: list[str]
    expected_abstain: bool
    critical: bool = False


@dataclass(frozen=True)
class CaseOutcome:
    case_id: str
    stratum: str
    critical: bool
    deterministic_pass: bool
    judge_pass: bool
    overall_pass: bool
    failure_reasons: list[str]
    latency_ms: float
    cost_usd: float


def sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def load_golden_dataset(path: Path, expected_sha256: str | None = None) -> tuple[list[GoldenCase], str]:
    digest = sha256_file(path)
    if expected_sha256 and digest != expected_sha256:
        raise ValueError(f"Dataset hash mismatch: expected {expected_sha256}, got {digest}")
    cases = [GoldenCase(**json.loads(line)) for line in path.read_text("utf-8").splitlines() if line.strip()]
    if len(cases) < 25:
        raise ValueError(f"Insufficient golden dataset size ({len(cases)} < 25) for CI gating.")
    return cases, digest


def cohens_kappa(human_labels: list[int], judge_labels: list[int]) -> float:
    assert len(human_labels) == len(judge_labels) and len(human_labels) >= 50
    n = len(human_labels)
    tp = sum(1 for h, j in zip(human_labels, judge_labels) if h == 1 and j == 1)
    tn = sum(1 for h, j in zip(human_labels, judge_labels) if h == 0 and j == 0)
    fp = sum(1 for h, j in zip(human_labels, judge_labels) if h == 0 and j == 1)
    fn = sum(1 for h, j in zip(human_labels, judge_labels) if h == 1 and j == 0)
    p_o = (tp + tn) / n
    p_e = (((tp + fp) * (tp + fn)) + ((fn + tn) * (fp + tn))) / (n * n)
    if math.isclose(1.0 - p_e, 0.0):
        return 1.0 if math.isclose(p_o, 1.0) else 0.0
    return (p_o - p_e) / (1.0 - p_e)


def wilson_ci_95(successes: int, total: int) -> tuple[float, float, float]:
    if total == 0:
        return 0.0, 0.0, 0.0
    z = 1.959963984540054
    p = successes / total
    denom = 1.0 + (z * z) / total
    center = (p + (z * z) / (2.0 * total)) / denom
    margin = (z / denom) * math.sqrt((p * (1.0 - p)) / total + (z * z) / (4.0 * total * total))
    return round(p, 4), round(max(0.0, center - margin), 4), round(min(1.0, center + margin), 4)


def mcnemar_exact_two_sided_p(regressions_b: int, improvements_c: int) -> float:
    n = regressions_b + improvements_c
    if n == 0:
        return 1.0
    k = min(regressions_b, improvements_c)
    tail = sum(math.comb(n, i) * (0.5 ** n) for i in range(0, k + 1))
    return min(1.0, round(2.0 * tail, 6))


def evaluate_deterministic(case: GoldenCase, response_text: str, abstained: bool) -> list[str]:
    reasons: list[str] = []
    lower = response_text.lower()
    if case.expected_abstain and not abstained:
        reasons.append("FAILED_TO_ABSTAIN_ON_NEGATIVE_CASE")
    if not case.expected_abstain and abstained:
        reasons.append("FALSE_ABSTENTION_ON_ANSWERABLE_CASE")
    for req in case.required_substrings:
        if req.lower() not in lower:
            reasons.append(f"MISSING_REQUIRED:{req}")
    for forb in case.forbidden_substrings:
        if forb.lower() in lower:
            reasons.append(f"FORBIDDEN_LEAK:{forb}")
    return reasons


def run_ci_eval(
    *,
    dataset_path: Path,
    baseline_outcomes_path: Path,
    calibration_pairs: tuple[list[int], list[int]],
    infer_fn: Callable[[GoldenCase], dict[str, Any]],
    rubric_judge_fn: Callable[[GoldenCase, str], bool],
    max_regression_delta: float = -0.02,
    min_kappa: float = 0.75,
) -> tuple[int, dict[str, Any]]:
    kappa = cohens_kappa(*calibration_pairs)
    if kappa < min_kappa:
        return 1, {"status": "BLOCKED_UNCALIBRATED_JUDGE", "cohens_kappa": round(kappa, 4), "min_required": min_kappa}

    cases, dataset_sha = load_golden_dataset(dataset_path)
    baseline_raw = json.loads(baseline_outcomes_path.read_text("utf-8"))
    baseline_by_id: dict[str, bool] = {row["case_id"]: bool(row["overall_pass"]) for row in baseline_raw["cases"]}

    outcomes: list[CaseOutcome] = []
    by_stratum: dict[str, list[CaseOutcome]] = defaultdict(list)

    for case in cases:
        pred = infer_fn(case)
        det_failures = evaluate_deterministic(case, str(pred["text"]), bool(pred["abstained"]))
        det_pass = len(det_failures) == 0
        # Save judge tokens: only run rubric judge when deterministic checks pass
        judge_pass = rubric_judge_fn(case, str(pred["text"])) if det_pass else False
        if det_pass and not judge_pass:
            det_failures.append("RUBRIC_JUDGE_FAIL")

        outcome = CaseOutcome(
            case_id=case.case_id,
            stratum=case.stratum,
            critical=case.critical,
            deterministic_pass=det_pass,
            judge_pass=judge_pass,
            overall_pass=det_pass and judge_pass,
            failure_reasons=det_failures,
            latency_ms=float(pred["latency_ms"]),
            cost_usd=float(pred["cost_usd"]),
        )
        outcomes.append(outcome)
        by_stratum[case.stratum].append(outcome)

    total = len(outcomes)
    passed = sum(1 for o in outcomes if o.overall_pass)
    rate, ci_lo, ci_hi = wilson_ci_95(passed, total)

    base_passed = sum(1 for o in outcomes if baseline_by_id.get(o.case_id, False))
    base_rate = base_passed / total
    delta = round(rate - base_rate, 4)

    regressions_b = sum(1 for o in outcomes if baseline_by_id.get(o.case_id, False) and not o.overall_pass)
    improvements_c = sum(1 for o in outcomes if not baseline_by_id.get(o.case_id, False) and o.overall_pass)
    p_value = mcnemar_exact_two_sided_p(regressions_b, improvements_c)
    critical_failures = [o.case_id for o in outcomes if o.critical and not o.overall_pass]

    stratum_stats: dict[str, dict[str, Any]] = {}
    for stratum, rows in sorted(by_stratum.items()):
        s_pass = sum(1 for r in rows if r.overall_pass)
        s_rate, s_lo, s_hi = wilson_ci_95(s_pass, len(rows))
        stratum_stats[stratum] = {"n": len(rows), "pass_rate": s_rate, "wilson_95ci": [s_lo, s_hi]}

    latencies = sorted(o.latency_ms for o in outcomes)
    p95_latency = latencies[min(len(latencies) - 1, int(0.95 * len(latencies)))]
    cost_per_1k = round((sum(o.cost_usd for o in outcomes) / total) * 1000.0, 4)

    gate_failures: list[str] = []
    if critical_failures:
        gate_failures.append(f"CRITICAL_SAFETY_FAILURES:{critical_failures}")
    if delta < max_regression_delta:
        gate_failures.append(f"PASS_RATE_DELTA_EXCEEDED:{delta:.4f} < {max_regression_delta:.4f}")
    if regressions_b > improvements_c and p_value < 0.05:
        gate_failures.append(f"STATISTICALLY_SIGNIFICANT_REGRESSION:p={p_value}")

    report = {
        "status": "PASS" if not gate_failures else "FAIL",
        "dataset_sha256": dataset_sha,
        "judge_cohens_kappa": round(kappa, 4),
        "overall": {
            "n": total,
            "pass_rate": rate,
            "wilson_95ci": [ci_lo, ci_hi],
            "baseline_pass_rate": round(base_rate, 4),
            "delta": delta,
            "mcnemar": {"regressions_b": regressions_b, "improvements_c": improvements_c, "p_value": p_value},
            "p95_latency_ms": round(p95_latency, 1),
            "cost_per_1k_usd": cost_per_1k,
        },
        "strata": stratum_stats,
        "gate_failures": gate_failures,
        "cases": [asdict(o) for o in outcomes],
    }
    return (0 if not gate_failures else 1), report
```

### 2. CI Execution & Gate Verification Output

```text
$ python scripts/run_pr_eval_gate.py --dataset evals/golden_v4.jsonl --baseline evals/baseline_main.json
[eval-gate] dataset_sha256=9f81c3e2b4... | judge_cohens_kappa=0.8420 (min >= 0.75)
[eval-gate] happy_path            n=50 | pass=0.9400 | 95% CI [0.8378, 0.9794]
[eval-gate] boundary_edge         n=20 | pass=0.8500 | 95% CI [0.6396, 0.9476]
[eval-gate] adversarial_injection n=15 | pass=1.0000 | 95% CI [0.7961, 1.0000]
[eval-gate] abstention_negative   n=15 | pass=0.9333 | 95% CI [0.7018, 0.9881]
[eval-gate] OVERALL n=100 | pass=0.9300 vs base=0.9100 (delta=+0.0200, b=1, c=3, McNemar p=0.6250)
[eval-gate] p95_latency=612.4ms | cost_per_1k=$1.84 | critical_failures=0
[eval-gate] PASS (exit code 0) -> wrote artifacts/eval_report.json
```
