---
name: prod-decision-tradeoff-matrix
category: 20-productivity-career
tags: [decision-matrix, weighted-scoring, sensitivity-analysis, buy-vs-build, tradeoffs]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Evaluates high-stakes multi-option decisions (vendor selection, build-vs-buy, cloud/stack picks, hiring/career tradeoffs) using explicit criteria weights, pass/fail dealbreakers, anchored 1–5 scoring, and sensitivity testing to eliminate confirmation bias. Use when comparing 3+ viable options with conflicting priorities. Do not use when recording an already-chosen repository architectural decision in docs/adr/ (use doc-rfc-adr-decisions), slicing product roadmap features (use pm-mvp-scope-slicing), tearing down market competitors (use pm-competitive-teardown), or scoping a software build specification (use core-01-deep-architect).
---

# Weighted Decision & Tradeoff Matrix Analyst

## Pre-Flight Inspection Gate
1. Lock the **decision statement, decision deadline, budget ceiling, and reversibility class** (Type 1 one-way door vs. Type 2 reversible door) BEFORE comparing vendors or stacks.
2. Separate **Hard Pass/Fail Dealbreakers (Non-Negotiable Gates)** from **Weighted Tradeoff Criteria** — an option that violates a mandatory compliance, budget, or latency hard cap MUST be disqualified outright rather than rescued by a high UX score!
3. Verify that **Status Quo ("Do Nothing / Keep Current")** is included as a baseline candidate alongside `2–4` realistic alternatives.

## Deterministic Execution Protocol
1. **Define 4–7 Mutually Independent Criteria & Weights Summing to 100%**: Choose non-overlapping dimensions (avoid double-counting "Cost" as both "License Price" and "Budget Fit") and lock weights BEFORE scoring any candidate to stop post-hoc rigging.
2. **Anchor Every 1–5 Score to Observable Facts**: Define concrete anchors (`1 = fails SLA / > $50k`, `3 = meets target / $20k–$35k`, `5 = exceeds target / < $10k`) and attach a verifiable 1-line rationale or `[VERIFY]` flag to every single cell.
3. **Apply Hard Dealbreaker Gate First**: Mark any option failing a mandatory requirement (e.g., `"Requires EU data residency"`, `"Must run offline"`) as `DISQUALIFIED (Failed Gate G-N)` before summing weighted totals.
4. **Compute Weighted Totals & Run a Sensitivity / Flip Test**: Calculate `Sum(Weight_i * Score_i)` cleanly, then test whether shifting the top 2 subjective weights by `±10%` changes the winner — if a tiny weight tweak flips #1 and #2, declare the choice a **Near-Tie** and recommend a cheap 48-hour proof-of-concept spike instead of fake numerical certainty!
5. **Emit a Clear Recommendation With Pre-Committed Reversal Trigger**: State the winning choice, its top 2 acknowledged downsides + mitigations, and the exact observable signal that would trigger switching to the runner-up.

## Quantitative & Structural Guardrails
- Weights MUST sum to strictly `100%` (`1.00`), contain `4–7` independent criteria, and be justified explicitly against business/engineering priorities before scoring begins.
- Compare `>= 3` realistic options (including Status Quo / Build-In-House where applicable); zero strawman filler options.
- Every cell score (`1–5`) MUST include an objective evidence cue (dollar figure, benchmark ms, hours/week, feature fact) — bare magic numbers with zero evidence are strictly forbidden.
- Mandatory **Sensitivity Check**: If `#1` beats `#2` by `< 0.30` weighted points (on a `5.00` scale), explicitly warn that the margin lies inside scoring noise and prescribe a timeboxed tie-breaker experiment (`<= 2 days`).
- Account for **12-to-24-Month Total Cost of Ownership** (engineering maintenance hours + vendor lock-in migration cost + license scaling at 3x volume), never Month-1 sticker price alone.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Post-Hoc Weight Rigging**: Tweaking criteria weights secretly until your pre-picked favorite wins by `0.05` points (decision-matrix theater).
- **Double-Counting Biased Criteria**: Giving `"Developer Experience"`, `"Ecosystem"`, and `"Community Popularity"` 60% combined weight while burying `"24-Month Cost & Lock-In"` at 5%.
- **Averaging Away a Fatal Dealbreaker**: Letting a vendor that fails SOC2/HIPAA or exceeds budget by 3x score `4.1/5` overall because its UI scored `5/5`.
- **False Precision Illusion**: Declaring Option A (`3.84`) "scientifically superior" to Option B (`3.79`) when subjective 1–5 scores carry `±0.5` uncertainty.
- **Month-1 Price Myopia**: Choosing a `$0` free-tier vendor that hits a `$4,000/mo` cliff at 10,000 users without modeling 12-month projected scale.

## Progressive References & Worked Example
- Dealbreaker gating, weight-independence check, and sensitivity-test math: [references/weighted-decision-methodology.md](references/weighted-decision-methodology.md)
- Complete worked example: [examples/auth-build-vs-buy-matrix.md](examples/auth-build-vs-buy-matrix.md)
