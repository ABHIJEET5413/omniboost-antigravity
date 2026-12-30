---
name: data-ab-testing-statistics
category: 09-data-engineering
tags: [ab-testing, experimentation, cuped, srm, statistics]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces mathematically rigorous A/B experiment design, power sizing, Sample Ratio Mismatch gating, peeking-safe inference, CUPED variance reduction, and multiple-testing correction.
  Use when computing pre-launch power and minimum detectable effect sample sizes, diagnosing Sample Ratio Mismatch via chi-square tests, selecting fixed-horizon versus sequential alpha-spending designs, applying CUPED pre-period covariate adjustment, or adjusting multi-metric p-values with Bonferroni or Benjamini-Hochberg.
  Do not use when building semantic BI KPI layers in MetricFlow, LookML, or DAX (use data-bi-metrics-layer), modeling dbt staging/mart warehouse tables (use data-dbt-modeling-tests), authoring schema data quality contracts (use data-quality-contracts), building polite HTTP web scrapers (use data-web-scraping-resilience), or engineering Kafka event streaming pipelines (use data-streaming-kafka-events).
---

# Rigorous A/B Experiment Design & Statistical Analysis

Ensure every online controlled experiment produces unbiased, well-powered causal decisions free of allocation bias, optional-stopping Type I inflation, and spurious multi-metric false discoveries.

## Pre-Flight Inspection Gate

Before sizing an experiment or evaluating observed variant metrics:

1. **Lock Randomization Unit vs Analysis Unit**: Confirm whether assignment occurs at `user_id`, `account_id`, `session_id`, or `geo_market`. Whenever analysis granularity is finer than randomization granularity (e.g., clicks per session for user-randomized tests), flag cluster correlation and require Delta-method or cluster-robust standard errors.
2. **Pre-Register Primary, Guardrail & Secondary Metrics**: Require exactly **1 primary decision metric** (OEC), a bounded set of guardrail metrics (latency, crash rate, refund rate), and explicitly separated exploratory metrics before viewing post-launch splits.
3. **Establish Pre-Experiment Baseline & Covariates**: Measure historical baseline mean, variance, and pre-period covariate correlation (`rho` over 14–28 pre-launch days) to determine whether CUPED adjustment is viable.
4. **Verify Triggering & Exposure Hygiene**: Confirm users enter the analysis cohort solely upon reaching the triggering decision point (avoiding dilution from unexposed traffic) and check that assignment occurs strictly prior to any variant-dependent behavior.

## Deterministic Execution Protocol

Execute these gates strictly in order (consult [references/experiment-design-statistical-rigor.md](references/experiment-design-statistical-rigor.md)):

1. **Pre-Launch Power & MDE Sizing**:
   - Compute required per-arm sample size `n` for two-sided `alpha = 0.05` (or tighter) and `power = 1 - beta >= 0.80` at the smallest business-relevant Minimum Detectable Effect (`MDE`).
   - Translate `n` into minimum wall-clock runtime spanning at least 1–2 full weekly cycles (`>= 7` or `>= 14` days) so weekday/weekend periodicity and novelty decay are represented.
2. **Mandatory Sample Ratio Mismatch (SRM) Gate**:
   - Before computing any treatment lift or p-value, run Pearson's chi-square goodness-of-fit test comparing observed arm counts `(n_control, n_treatment)` against intended allocation weights `(w_control, w_treatment)`.
   - If `p_srm < 0.001`, **HALT analysis immediately** and invalidate all lift estimates until assignment/logging bias (bot filtering asymmetry, client redirect drops, caching leakage, ramp-change mixing) is fixed.
3. **Guard Against Peeking Inflation**:
   - For **fixed-horizon tests**, evaluate the primary hypothesis exactly once after reaching the pre-registered sample size and duration.
   - If stakeholders require continuous daily monitoring with early stopping, mandate an **always-valid sequential method** (mSPRT / mixture sequential probability ratio test or O'Brien-Fleming group-sequential alpha-spending boundaries) pre-specified before launch.
4. **Apply CUPED Variance Reduction & Ratio-Metric Estimators**:
   - For continuous or user-level metrics with pre-period covariate `X`, compute `Y_cuped = Y - theta * (X - mean(X))` where `theta = Cov(Y, X) / Var(X)` is estimated on pooled data (never per-arm separately) to avoid treatment-correlated bias while reducing variance by factor `(1 - rho^2)`.
   - For ratio metrics (`SUM(num) / SUM(den)` across randomized units), compute variance via the bivariate **Delta Method** instead of treating individual events as independent observations.
5. **Apply Multiple-Testing Corrections & Report Effect Uncertainty**:
   - Across `m` simultaneous secondary hypotheses or multi-variant arms (`K > 2`), adjust p-values using **Holm-Bonferroni** (strict Family-Wise Error Rate control) or **Benjamini-Hochberg** (False Discovery Rate control at `q <= 0.05` or `0.10`).
   - Report absolute lift, relative lift (%), 95% confidence interval, raw and adjusted p-values, sample counts, and SRM status together—never bare p-values.

## Quantitative & Structural Guardrails

- **SRM Hard-Stop Threshold**: `p_srm < 0.001` blocks shipping or interpreting treatment effects 100% of the time; `0.001 <= p_srm < 0.01` requires written telemetry verification before proceeding.
- **Minimum Statistical Power**: Pre-launch designs require `power >= 0.80` (`beta <= 0.20`) at two-sided `alpha <= 0.05` and duration spanning `>= 1` complete 7-day cycle (minimum `>= 14` days when novelty effects are expected).
- **CUPED Pool Integrity**: `theta` MUST be calculated from pooled `(control + treatment)` pre-period covariate `X` strictly recorded prior to `first_exposure_ts`; covariate leakage from post-exposure data is 0% tolerated.
- **Multiple-Hypothesis Discipline**: Every readout with `m >= 2` tested metrics or `K >= 3` arms MUST publish adjusted p-values (`p_adj`) alongside raw p-values (`p_raw`).
- **Two-Sided Welch Default**: Continuous metric comparisons MUST use Welch's unequal-variance t-test (`equal_var=False`) or bootstrap/Delta-method SE rather than Student's equal-variance assumption.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Peeking daily at a fixed-horizon `p < 0.05` dashboard and stopping the moment p-value crosses `0.05` (inflates actual false-positive rate above 25% over 20 checks).
- **Strictly Forbidden**: Publishing a ship recommendation when Sample Ratio Mismatch fails (`p_srm < 0.001`), rationalizing that "a 50.8% vs 49.2% split is close enough."
- **Strictly Forbidden**: Running naive binomial z-tests on pageview-level or session-level CTR when randomization occurs at `user_id`, severely underestimating standard errors due to intra-user correlation.
- **Strictly Forbidden**: Cherry-picking one post-hoc significant segment (`iOS Safari users in Germany`) out of 25 sliced cohorts without multiple-testing correction or a confirmatory re-run.
- **Strictly Forbidden**: Fitting CUPED `theta` separately inside control and treatment or using a post-assignment variable as covariate `X`, corrupting unbiasedness.

## Progressive References & Worked Example

- Formulas for power/MDE, SRM diagnostics, sequential boundaries, CUPED & multiple testing: [references/experiment-design-statistical-rigor.md](references/experiment-design-statistical-rigor.md)
- End-to-end Python analysis (power, SRM gate, Delta-method ratio, CUPED & BH-FDR): [examples/checkout-cuped-srm-experiment-analysis.md](examples/checkout-cuped-srm-experiment-analysis.md)
