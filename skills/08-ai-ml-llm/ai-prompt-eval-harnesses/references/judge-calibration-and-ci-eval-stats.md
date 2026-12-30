# Judge Calibration, Statistical Gates & CI Evaluation Architecture

## 1. Grader Hierarchy Selection Matrix

Always select the cheapest, lowest-variance grader capable of verifying the target behavior:

| Grader Tier | Mechanism | Variance | Cost / 1k Cases | Best Fit |
| --- | --- | --- | --- | --- |
| Tier 0: Exact / Structural | JSON Schema, regex, enum set, AST parse, tool arg diff | `0.00` | `$0.00` | Format contracts, routing labels, extraction keys |
| Tier 1: Execution Oracle | `pytest`, SQLite query diff, HTTP mock contract check | `0.00` | `$0.01` | Code generation, NL-to-SQL, API tool chains |
| Tier 2: Semantic Factuality | Atomic claim decomposition + entailment check | Low | `$0.40–$1.50` | RAG summaries, policy compliance, citation grounding |
| Tier 3: Anchored Rubric Judge | Binary checklist (`pass`/`fail` per criterion) | Moderate | `$0.50–$2.00` | Tone, completeness, refusal quality, helpfulness |
| Tier 4: Pairwise Dual-Pass Judge | Swapped `(A, B)` + `(B, A)` blinded preference | Moderate | `$1.00–$4.00` | Ranking prompt variants when absolute rubric saturates |

## 2. LLM-as-Judge Calibration Protocol (Cohen's Kappa)

Before enabling an LLM judge in CI, label a stratified sample of $N \ge 50$ outputs by domain experts (`human_label in {0, 1}`) and compute agreement:

$$\kappa = \frac{p_o - p_e}{1 - p_e}$$

Where $p_o = \frac{TP + TN}{N}$ is observed agreement and $p_e = \frac{(TP + FP)(TP + FN) + (FN + TN)(FP + TN)}{N^2}$ is chance agreement.

| Metric | Production Gate Minimum | Failure Remediation |
| --- | --- | --- |
| Cohen's Kappa ($\kappa$) | `>= 0.75` (`>= 0.80` for safety) | Split compound rubric into atomic binary questions; add 2 boundary counter-examples |
| False Positive Rate (FPR) | `<= 0.10` | Tighten rubric wording; move hard constraints to Tier 0 deterministic assertions |
| Position-Swap Consistency | `>= 0.90` | Enforce judge `temperature = 0.0`, chain-of-thought critique *before* verdict, declare flips `TIE` |
| Length Bias Correlation | `\|r\| <= 0.15` | Strip filler verbosity instructions; penalize unsupported claims explicitly in rubric |

## 3. Sample Size & Statistical Uncertainty Formulas

### Wilson Score 95% Confidence Interval (Binary Pass Rate)
Never use the naive Wald interval $\hat{p} \pm 1.96\sqrt{\hat{p}(1-\hat{p})/n}$ (it collapses at $\hat{p} = 0.98$ or small $n$). Use Wilson score ($z = 1.96$):

$$\text{Center} = \frac{\hat{p} + \frac{z^2}{2n}}{1 + \frac{z^2}{n}}, \qquad \text{HalfWidth} = \frac{z}{1 + \frac{z^2}{n}} \sqrt{\frac{\hat{p}(1-\hat{p})}{n} + \frac{z^2}{4n^2}}$$

### Paired Comparison: Exact / Continuity-Corrected McNemar Test
When evaluating Baseline vs. Candidate on the **same $N$ golden cases**, let:
- $b$ = count where Baseline **PASSED** and Candidate **FAILED** (regressions)
- $c$ = count where Baseline **FAILED** and Candidate **PASSED** (improvements)

$$\chi^2 = \frac{(|b - c| - 1)^2}{b + c} \quad (\text{significant at } \alpha = 0.05 \text{ when } \chi^2 > 3.841 \text{ and } b + c \ge 10)$$
For $b + c < 25$, use the exact two-sided binomial tail on $\min(b, c)$ out of $b + c$ with $p = 0.5$.

### Minimum Cases Needed to Detect a Pass-Rate Regression ($\alpha = 0.05$, Power `80%`)

| Baseline Pass Rate | Minimum Detectable Delta (`-5%`) | Minimum Detectable Delta (`-3%`) | Minimum Detectable Delta (`-2%`) |
| --- | --- | --- | --- |
| `80%` | `n >= 230` (paired) | `n >= 620` (paired) | `n >= 1,380` (paired) |
| `90%` | `n >= 145` (paired) | `n >= 390` (paired) | `n >= 860` (paired) |
| `95%` | `n >= 85` (paired) | `n >= 225` (paired) | `n >= 490` (paired) |

## 4. CI Eval Execution Tiers & Gate Policy

| Pipeline Trigger | Suite Scope | Budget Ceiling | Blocking Conditions (Exit Code `1`) |
| --- | --- | --- | --- |
| Pull Request (`pr-eval`) | `100` stratified cases (`50` happy, `20` edge, `15` adversarial, `15` abstention) | `<= 4 min`, `<= $1.50` | Any `critical_safety` failure; schema validity `< 99%`; paired regression `delta < -3%` or `p < 0.05` downward |
| Release Candidate (`rc-eval`) | `400` cases + `k=3` trials on `temperature > 0` paths | `<= 15 min`, `<= $10.00` | Any stratum below SLA floor; `pass^3 < 0.85`; p95 latency regression `> +15%`; cost/1k `> +20%` |
| Nightly Drift (`nightly-eval`) | Full golden corpus (`1,000+`) + fresh anonymized prod sample | `<= 45 min`, `<= $35.00` | Silent upstream provider drift (`delta < -2%` vs. 7-day rolling baseline) -> alert Slack/PagerDuty |

## 5. Multi-Trial Reliability (`pass@1` vs. `pass^k`)

- **`pass@1`**: Expected probability a single user call succeeds.
- **`pass^k`**: Probability ALL $k$ repeated trials succeed on the same prompt (`(c/n)^k` empirical estimator). Essential for customer-facing automation where even a `10%` stochastic flake breaks user trust (`0.90^3 = 0.729`).
