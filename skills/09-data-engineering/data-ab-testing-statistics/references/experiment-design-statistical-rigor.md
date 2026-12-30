# Experiment Design & Statistical Inference Reference

Mathematical formulas, decision tables, and diagnostic protocols for unbiased online controlled experiments.

## 1. Pre-Launch Power & Sample Size Formulas

For a two-arm experiment with allocation fractions `r` (treatment) and `1 - r` (control), two-sided significance level `alpha`, power `1 - beta`, and critical normal quantiles `z_a = Phi^-1(1 - alpha / 2)` and `z_b = Phi^-1(1 - beta)`:

- **Continuous Metric (Absolute MDE `delta`, historical variance `sigma^2`)**:
  `N_total = ((z_a + z_b)^2 * sigma^2) / (r * (1 - r) * delta^2)`
  For balanced `50/50` (`r = 0.5`): `n_per_arm = 2 * ((z_a + z_b)^2 * sigma^2) / delta^2`.
- **Binary Proportion Metric (Baseline rate `p0`, target rate `p1 = p0 + delta`, pooled `p_bar = (p0 + p1) / 2`)**:
  `n_per_arm = (z_a * sqrt(2 * p_bar * (1 - p_bar)) + z_b * sqrt(p0*(1-p0) + p1*(1-p1)))^2 / delta^2`.
- **With CUPED Pre-Experiment Covariate (`corr(Y, X) = rho`)**:
  `n_cuped = n_raw * (1 - rho^2)`. Example: `rho = 0.60` reduces required sample size by `36%`.

## 2. Metric Type -> Estimator Selection Matrix

| Metric Structure | Example | Randomization Unit | Valid Statistical Test | Invalid Shortcut to Reject |
| --- | --- | --- | --- | --- |
| **User-level binary** | Converted (`0/1`) per user | `user_id` | Two-proportion z-test or Welch t-test on `{0,1}` | Chi-square without CI reporting |
| **User-level continuous** | Revenue per assigned user | `user_id` | Welch's t-test (`equal_var=False`) + optional CUPED | Student's t-test assuming equal variance |
| **Skewed heavy-tail continuous** | Spend with 0.1% whale orders | `user_id` | Winsorized/capped metric (pre-registered cap, e.g. p99.5) + Welch t-test, or BCa bootstrap | Uncapped mean on small `n` (< 1000) |
| **Ratio of sums (clustered)** | `SUM(clicks) / SUM(sessions)` | `user_id` | Bivariate Delta Method on per-user `(num_i, den_i)` pairs | Binomial z-test treating sessions as i.i.d. |
| **Network / marketplace** | Driver utilization, buyer-seller liquidity | `geo_region` / `time_slice` | Cluster-randomized t-test or switchback randomization inference | User-level randomization (SUTVA violation) |

### Bivariate Delta Method Variance for Ratio Metric `R = mean(Y) / mean(X)`
Given per-randomization-unit totals `(Y_i, X_i)` for `i = 1..n` in an arm:
`Var(R_hat) = (1 / (n * mean(X)^2)) * (Var(Y) - 2 * R_hat * Cov(Y, X) + R_hat^2 * Var(X))`
Compare arms via `SE_diff = sqrt(Var(R_treat) + Var(R_ctrl))` and `z = (R_treat - R_ctrl) / SE_diff`.

## 3. Sample Ratio Mismatch (SRM) Chi-Square Gate & Root-Cause Matrix

Compute Pearson's statistic across `K` arms with observed counts `O_k` and expected counts `E_k = N_total * w_k`:
`chi2 = SUM_k ((O_k - E_k)^2 / E_k)`, evaluated against `df = K - 1`.

| SRM p-value Band | Action | Common Root Causes to Audit |
| --- | --- | --- |
| `p >= 0.01` | Pass — proceed to inference | Normal sampling variation |
| `0.001 <= p < 0.01` | Amber — inspect segment splits before shipping | Late ramp change mixing 10/90 and 50/50 days; browser-specific tracking delay |
| `p < 0.001` | **HARD STOP — Do Not Ship or Report Lift** | Asymmetric client redirect latency, bot/crawler filter firing unevenly, sticky cookie loss, post-exposure trigger filtering, variant crash dropping telemetry events |

## 4. Fixed-Horizon vs Sequential Testing Decision Table

| Regime | When to Choose | Type I Guarantee | Tradeoff |
| --- | --- | --- | --- |
| **Fixed Horizon** | Planned launch with fixed sample `N`, no early decision pressure | `<= alpha` only if tested once at `N` | Maximum power at `N`; zero peeking allowed |
| **Group Sequential (O'Brien-Fleming)** | Scheduled interim checks (e.g., 25%, 50%, 75%, 100% of `N`) | Exact FWER `<= alpha` across planned looks | Very conservative early boundaries (`z ~ 4.0` at 25%), nearly fixed-horizon power at 100% |
| **Always-Valid Sequential (mSPRT / Confidence Sequences)** | Continuous real-time monitoring, automatic guardrail kill-switches | `P(exists t: p_t <= alpha) <= alpha` for any stopping time | ~15–25% larger average sample size than fixed horizon |

## 5. CUPED Implementation Rules

1. Select pre-experiment covariate `X_i` strictly from window `[t_launch - W, t_launch)` where `W` is typically 14–28 days (matching the primary metric's historical definition when available).
2. For new users with no pre-period history, impute `X_i = 0` (or pre-period population mean) identically in both arms and include a binary `has_pre_period` indicator only if using OLS regression adjustment (`Lin's estimator`).
3. Compute pooled `theta = Cov_pooled(Y, X) / Var_pooled(X)` (or `0.0` if `Var_pooled(X) == 0`).
4. Transform `Y_cuped_i = Y_i - theta * (X_i - mean_pooled(X))`. Verify `mean(Y_cuped_treat) - mean(Y_cuped_ctrl)` remains unbiased and confirm variance reduction factor `1 - Var(Y_cuped) / Var(Y) ~ rho^2`.

## 6. Multiple-Testing Correction Comparison

| Method | Error Rate Controlled | Adjustment Formula (`m` tests sorted `p_(1) <= ... <= p_(m)`) | Use Case |
| --- | --- | --- | --- |
| **Bonferroni** | FWER (`P(>= 1 false positive) <= alpha`) | `p_adj_i = min(1, m * p_i)` | Small `m` (2–4) co-primary shipping gates or multi-arm variants |
| **Holm-Bonferroni** | FWER (uniformly more powerful than Bonferroni) | Step-down: `p_adj_(k) = max_{j<=k} min(1, (m - j + 1) * p_(j))` | Default choice for strict FWER across `m` primary/guardrail tests |
| **Benjamini-Hochberg (BH)** | FDR (`E[false discoveries / rejected] <= q`) | Step-up: `p_adj_(k) = min_{j>=k} min(1, (m / j) * p_(j))` | Secondary and exploratory metric suites (`m >= 4`) |
