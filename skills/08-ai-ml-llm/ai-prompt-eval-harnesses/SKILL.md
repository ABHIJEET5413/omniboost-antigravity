---
name: ai-prompt-eval-harnesses
category: 08-ai-ml-llm
tags: [llm-evals, golden-dataset, llm-as-judge, ci-gates, statistics]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Builds reproducible CI evaluation harnesses for prompts and LLM pipelines
  using versioned golden datasets, calibrated judges, confidence intervals, and
  non-regression gates. Use when curating stratified golden test suites covering
  happy, adversarial, edge, and abstention cases, calibrating pairwise or rubric
  LLM-as-judge graders against human labels via Cohen's kappa, computing Wilson
  or bootstrap confidence intervals, or gating pull requests on pass-rate
  deltas. Do not use when rewriting a single ambiguous user prompt interactively
  (use core-08-prompt-optimizer), executing supervised tabular cross-validation
  or leakage checks (use ml-anti-leakage-training), measuring document chunk
  Recall@k inside retrieval index tuning (use ai-rag-chunking-retrieval),
  generating synthetic training corpora (use ai-synthetic-dataset-curation), or
  monitoring live feature drift after deployment (use ml-mlops-registry-drift).
---

# Automated LLM Prompt & Pipeline Evaluation Harnesses

Replace subjective "vibe checks" with versioned golden datasets, deterministic assertions, human-calibrated LLM judges, statistical uncertainty bounds, and CI regression blockers.

## Pre-Flight Inspection Gate

Lock dataset lineage and grader validity before executing any prompt or model comparison:

1. **Inspect Golden Dataset Composition**: Confirm the dataset is version-pinned (Git LFS/DVC/JSONL SHA-256 hash), split into explicit strata (`happy_path`, `boundary_edge`, `adversarial_injection`, `abstention_negative`), and strictly isolated from few-shot prompt examples (`0` overlapping rows).
2. **Audit Grader Determinism**: Separate checks into **Tier-A deterministic assertions** (JSON Schema validity, exact regex/enum match, tool-call sequence, SQL/code execution) and **Tier-B model-graded rubrics** (tone, completeness, nuanced policy adherence). Never invoke an LLM judge when a deterministic validator suffices.
3. **Verify Statistical Sample Power**: Check whether stratum sample size $n$ can detect the target regression delta (e.g., at $n = 30$, a single flip changes pass rate by `3.3%`, making `1%` regression gates pure noise).

## Deterministic Execution Protocol

Follow these six steps in sequence (consult [references/judge-calibration-and-ci-eval-stats.md](references/judge-calibration-and-ci-eval-stats.md)):

1. **Version & Stratify the Golden Suite**:
   - Store test cases as immutable JSONL records (`case_id`, `stratum`, `input`, `reference_facts`, `forbidden_claims`, `expected_abstain`, `weight`) with a dataset manifest SHA-256 logged into every eval run artifact.
   - Maintain a balanced floor: `>= 50%` happy-path production traces, `>= 20%` edge/long-input cases, `>= 15%` adversarial/boundary cases, and `>= 15%` unanswerable abstention cases.
2. **Layer Deterministic Assertions First**:
   - Execute fast, zero-cost programmatic checks (schema parse, latency budget, citation tags, tool call arguments, unit test execution) before spending judge tokens; mark hard contract violations as immediate `FAIL` regardless of prose fluency.
3. **Calibrate LLM-as-Judge Against Human Annotations**:
   - Use **binary pass/fail criteria** or **anchored 1–3 / 1–5 rubrics** with explicit per-level examples rather than unanchored 1–10 scales.
   - For pairwise A/B comparisons, run **position-swapped dual passes** (`(A, B)` and `(B, A)`); treat inconsistent flips as `TIE` to eliminate position bias, and prefer a distinct model family as judge to avoid self-preference bias.
   - Measure agreement against `>= 50` human-labeled calibration cases and block judge deployment if **Cohen's kappa $\kappa < 0.75$** or **binary F1 $< 0.85$**.
4. **Control Stochasticity Across Trials**:
   - Run candidate inference at production temperature; when temperature `> 0`, execute $k \ge 3$ trials per item and compute **pass@1** (average single-try reliability) and **pass^k** (consistency across all $k$ tries).
5. **Compute Statistical Confidence Intervals & Paired Significance**:
   - Report `95%` **Wilson score intervals** for binary pass rates and **paired bootstrap / McNemar's test** ($p < 0.05$) comparing baseline commit vs. PR candidate on the identical case set—never ship on an unverified point-estimate bump.
6. **Enforce Tiered CI Regression Gates**:
   - Split suites into a **PR Fast Gate** (`60–150` high-signal cases, `< 4 min`, `< $1.50` per run) and a **Nightly Full Suite** (`500+` cases). Fail CI exit code `1` on any critical safety/abstention regression (`> 0` critical failures) or statistically significant drop beyond tolerance (`delta < -2.0%`).

## Quantitative & Structural Guardrails

- **Judge Calibration Floor**: Every LLM-as-judge rubric must publish human calibration scores with Cohen's $\kappa \ge 0.75$ and position-swap consistency `>= 90%` prior to gating CI.
- **Zero Train/Eval Contamination**: `0%` exact or `>= 0.90` cosine-duplicate overlap between system prompt few-shot examples and golden evaluation items.
- **Mandatory Stratum Breakdown**: Every eval report MUST display per-stratum pass rates + `95%` confidence intervals, p95 latency, and cost per 1,000 calls—never a single pooled average hiding safety collapse.
- **Paired Comparison Discipline**: Candidate vs. baseline runs MUST evaluate the exact same frozen dataset SHA-256 and judge prompt version.
- **Reproducible Artifact Ledger**: Persist `eval_report.json` with `git_sha`, `dataset_sha256`, `model_version`, `prompt_hash`, `judge_version`, and per-case failure traces.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Using an uncalibrated LLM judge (no human label audit or $\kappa$ measurement) to approve prompt rewrites or model migrations.
- **Strictly Forbidden**: Scoring outputs on an unanchored `1–10` Likert scale or running single-order pairwise comparisons without `(A, B)` / `(B, A)` position swapping.
- **Strictly Forbidden**: Including prompt few-shot examples inside the golden eval JSONL, artificially inflating pass rates via memorization.
- **Strictly Forbidden**: Merging a prompt change based on an aggregate average while the `abstention_negative` or `adversarial_injection` stratum regressed.
- **Strictly Forbidden**: Running CI gates on `n < 25` cases without confidence intervals or silently retrying failing test items until they pass.

## Progressive References & Worked Example

- Judge calibration math, Cohen's kappa, Wilson CI, McNemar's test, and CI budget tiers: [references/judge-calibration-and-ci-eval-stats.md](references/judge-calibration-and-ci-eval-stats.md)
- Complete runnable golden eval harness with deterministic + calibrated judge + McNemar CI gate: [examples/ci-golden-eval-harness.md](examples/ci-golden-eval-harness.md)
