# Weighted Decision Matrix & Sensitivity Analysis Methodology

## 1. Two-Stage Evaluation Architecture
Never dump dealbreakers into a weighted average; run two strictly separate stages:
- **Stage 1 — Binary Dealbreaker Gates (`PASS` / `FAIL`)**: Hard compliance, security, runtime, budget ceiling, or data-residency requirements. Failing ANY gate disqualifies the candidate immediately (note what would be needed to re-qualify).
- **Stage 2 — Weighted Tradeoff Matrix (`1.00–5.00` Scale)**: Compares ONLY surviving candidates across `4–7` independent criteria whose weights sum strictly to `100%`.

## 2. Criterion Independence & Anti-Double-Counting Audit
| Redundant Pair (Avoid Splitting) | Clean Consolidated Criterion |
| --- | --- |
| `License Price` + `Infra Spend` + `Maintenance Hours` | **24-Month TCO (Cash + Eng Hours at 3x Scale)** |
| `Easy Setup` + `Good Docs` + `SDK Quality` | **Time-to-Production & Integration Ergonomics** |
| `Export Formats` + `Open Source` + `Migration Pain` | **Reversibility & Low Lock-In** |
| `Uptime SLA` + `Latency` + `Scaling Headroom` | **Production Reliability & Performance Headroom** |

## 3. Standardized 1–5 Anchor Calibration Scale
Anchor every criterion explicitly before viewing vendor marketing pages:
- **`5` (Exceptional)**: Measurably exceeds target requirement with zero workarounds or scaling cliffs.
- **`4` (Strong)**: Cleanly meets requirement; minor non-blocking quirks easily handled.
- **`3` (Acceptable Baseline)**: Meets minimum bar with moderate operational toil or manageable tradeoff.
- **`2` (Weak)**: Significant workaround, hidden pricing cliff, or maintenance burden required.
- **`1` (Severe Friction)**: Barely passes dealbreaker gate; high likelihood of regret within 12 months.

## 4. Mandatory Sensitivity & Tie-Breaker Rules
Compute `Score(Option) = Sum(Weight_i * AnchorScore_i)` rounded to 2 decimals, then apply:
1. **Clear Winner (`Delta >= 0.50`)**: Proceed directly if no high-uncertainty `[VERIFY]` cells can flip the lead.
2. **Moderate Lead (`0.30 <= Delta < 0.50`)**: Perturb the two highest weights by `±10%` (rebalancing others proportionally). If winner remains unchanged across perturbations, proceed; otherwise spike the decisive criterion.
3. **Statistical Tie (`Delta < 0.30`)**: Do NOT pretend `3.92 > 3.81` is objective proof! Design a **48-hour hands-on spike** testing the single criterion with the highest uncertainty (`auth migration`, `p99 latency`, `real pricing quote`) and decide from live evidence.

## 5. Pre-Decision Bias & Quality Audit Checklist
- [ ] Hard dealbreakers separated cleanly from weighted preferences.
- [ ] Criteria weights sum to strictly `100%` and zero criteria double-count the same underlying trait.
- [ ] Status Quo / Build-In-House included as an honest baseline option.
- [ ] Every numeric score accompanied by a concrete factual anchor (cost at 3x scale, build weeks, verified spec).
- [ ] Sensitivity perturbation run explicitly, plus top 2 accepted risks and a concrete reversal trigger documented.
