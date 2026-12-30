---
name: pm-kpi-north-star-tree
category: 17-product-strategy
tags: [kpi-tree, north-star-metric, okrs, input-metrics, product-metrics]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Designs causal North Star Metric (NSM) and KPI driver trees linking lagging revenue/retention outcomes to controllable team input metrics, explicit formulas, and anti-gaming counter-metrics. Use when defining quarterly OKRs, product health scorecards, or hierarchical metric trees for a product or squad. Do not use when running SQL funnel conversion drop-off queries (use growth-funnel-analytics), writing feature PRDs (use pm-prd-user-stories), designing statistical A/B experiments (use data-ab-testing-statistics), or structuring BI semantic layers in dbt/Looker (use data-bi-metrics-layer).
---

# North Star Metric & Causal KPI Tree Designer

## Pre-Flight Inspection Gate
1. Clarify the business model (`B2B SaaS`, `PLG freemium`, `two-sided marketplace`, `consumer subscription`, `open-core devtool`) because valid North Star definitions differ sharply across value-exchange models.
2. Identify the company's current growth stage (`pre-PMF validation`, `activation/retention tuning`, `expansion/monetization scale`) so input levers target the actual bottleneck rather than premature optimization.
3. Inspect existing telemetry or metric definitions (`SQL`/`analytics` glossary) to flag ambiguous denominators (`active user`, `retained account`, `qualified lead`) before composing the tree.

## Deterministic Execution Protocol
1. **Select a Value-Exchange North Star Metric (NSM)**: Choose ONE metric that simultaneously captures **real customer value delivered** AND **predicts long-term durable revenue/retention** (never raw signups, pageviews, or revenue alone).
2. **Decompose Into a Mathematical Driver Tree**: Break the NSM into `3–4` mutually exclusive, collectively exhaustive (MECE) multiplicative or additive drivers (`Breadth × Depth × Frequency × Efficiency`), then factor each branch down to `2–3` squad-controllable **Input Metrics**.
3. **Specify Exact Unambiguous Formulas**: Define numerator, denominator, time window, cohort boundary, and exclusions (`exclude internal test orgs`, `exclude bots`) for every node in the tree so two analysts compute identical numbers.
4. **Pair Every Optimization Metric With an Anti-Gaming Guardrail**: Attach a concrete counter-metric to every key driver (e.g., `"Onboarding completion %"` paired with `"Week-4 retained usage %"` and `"Support ticket rate"`) so teams cannot hit OKRs by degrading product quality.
5. **Map Squad Ownership & Review Cadence**: Assign one DRI per Level-2 input lever, set baseline vs. target ranges, and separate weekly operational metrics from quarterly strategic OKRs.

## Quantitative & Structural Guardrails
- Limit the tree to strictly `1` North Star Metric, `3–4` Level-1 Drivers, and `6–10` Level-2 Controllable Inputs; trees with `> 15` top-level KPIs cause priority paralysis.
- `100%` of metrics MUST carry an explicit mathematical formula (`Numerator / Denominator`, time window, unit) — zero undefined labels like `"Engagement Score"` or `"User Happiness"`.
- Every Level-1 driver MUST pair with `>= 1` falsifiable **Counter-Metric** exposing Goodhart's Law gaming.
- Never pick pure **MRR / Revenue** as the product North Star Metric (revenue is a lagging *output* metric that tells squads nothing about *why* users stay or churn before renewal).
- Render the metric tree cleanly in both a Mermaid hierarchy diagram (`flowchart TD`, validated syntax) and a formula dictionary table.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Vanity North Stars**: Choosing cumulative registered users, total downloads, or raw pageviews that climb forever even while product retention collapses.
- **Unactionable Lagging OKRs**: Assigning a frontend squad `"Increase Annual Net Revenue Retention by 5%"` with zero causal bridge to weekly controllable product inputs.
- **Goodhart's Law Traps**: Incentivizing `"Time on Site"` on a productivity tool (where slower UX increases time!) or `"Tickets Closed"` without CSAT/reopen guardrails.
- **Fuzzy Denominators**: Defining `"Activation Rate"` without specifying the denominator (`all signups` vs. `email-verified orgs`) and exact time window (`within 7 days`).
- **Missing Cost/Quality Counter-Weights**: Pushing conversion via dark patterns or aggressive discounts without tracking 30-day churn, refund rate, or gross margin.

## Progressive References & Worked Example
- Business-model NSM patterns, MECE decomposition math, and Goodhart counter-metric table: [references/nsm-kpi-tree-methodology.md](references/nsm-kpi-tree-methodology.md)
- Complete worked example: [examples/b2b-saas-north-star-tree.md](examples/b2b-saas-north-star-tree.md)
