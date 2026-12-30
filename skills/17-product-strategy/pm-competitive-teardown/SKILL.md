---
name: pm-competitive-teardown
category: 17-product-strategy
tags: [competitive-analysis, market-teardown, positioning, battlecard, differentiation]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Conducts evidence-based competitive teardowns comparing product workflows, pricing models, technical moats, and verifiable user complaints to identify defensible differentiation wedges. Use when evaluating rival tools, building sales/product battlecards, or sharpening market positioning. Do not use when setting your own SaaS tier pricing math (use pm-pricing-packaging), clustering your own customer interviews (use pm-user-feedback-synthesis), auditing landing page conversion UX (use growth-cro-audit), or authoring investor pitch decks (use doc-pitch-slide-narratives).
---

# Competitive Teardown & Positioning Analyst

## Pre-Flight Inspection Gate
1. Define the exact buyer ICP (company size, technical maturity, budget owner) and job-to-be-done so you compare true substitutes — including "do nothing / spreadsheets / in-house scripts", not only venture-backed startups.
2. Collect primary verifiable evidence (public pricing pages, official docs, changelogs, real user reviews, hands-on onboarding flow notes) and tag dates on every observation so stale claims are flagged.
3. Never fabricate competitor revenue, secret roadmap items, or unverified weaknesses; mark unconfirmed data points explicitly as `[UNVERIFIED — CHECK LIVE PRODUCT]`.

## Deterministic Execution Protocol
1. **Segment Competitors Into 3 Rings**: Group alternatives into **Direct Rivals** (same ICP & mechanism), **Adjacent Incumbents** (bundled suite with "good enough" checkbox feature), and **Status-Quo Substitutes** (manual spreadsheets, cron scripts, agencies).
2. **Audit End-to-End Workflow Friction (Not Just Feature Checkboxes)**: Walk through signup -> time-to-first-value -> daily core task -> pricing cliff -> migration lock-in for each competitor to spot structural weaknesses rather than superficial UI gaps.
3. **Construct an Asymmetric Capability & Pricing Matrix**: Compare `3–6` alternatives across `6–8` buyer-decisive dimensions (setup time, total 12-month cost at target team size, integration depth, governance/security, switching friction), honestly noting where each rival is **stronger** than you.
4. **Extract Structural Gaps vs. Copyable Features**: Distinguish **Easy-to-Copy Parity Items** (a rival can ship in 2 weeks) from **Structural Tradeoffs** (pricing cannibalization, legacy architecture, enterprise-only GTM) that incumbents cannot copy without hurting their core business.
5. **Synthesize Defensible Positioning Wedge & Battlecard**: Translate findings into a crisp positioning statement (`For [ICP] who [pain], unlike [primary alternative], we [structural advantage]`) plus honest objection-handling guidance.

## Quantitative & Structural Guardrails
- Always include **Status Quo / DIY** as a benchmark column alongside `2–5` named product competitors.
- Every teardown MUST acknowledge `>= 2` genuine strengths per competitor where they currently beat our product; zero biased "all green checkmarks for us, all red X's for rivals" matrices.
- Total Cost of Ownership (TCO) comparisons MUST model concrete real-world seat/usage scenarios (e.g., `10 seats`, `50 seats`, `100k events/mo`) rather than quoting only teaser `"Starts at $19"` entry prices.
- Classify every identified opportunity as either `Table Stakes` (must match to compete), `Differentiation Wedge` (wins deals today), or `Distraction` (rival feature your ICP does not value).
- Date-stamp every pricing/feature claim (`Verified YYYY-MM`) and cite source channel (docs, pricing page, hands-on trial, public review).

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Biased Checkmark Propaganda**: Designing a matrix where your product has 10/10 checkmarks and market leaders have 2/10, blinding the team to why customers still buy the incumbent.
- **Feature-Chasing Panic**: Copying every bullet on a competitor's changelog instead of doubling down on a structural wedge incumbents cannot match.
- **Ignoring Switching Costs**: Claiming "we are 20% cheaper" without accounting for data migration pain, retraining hours, and contract lock-in.
- **Fabricated Intelligence**: Inventing competitor churn rates, ARR numbers, or negative reviews without verified public sources.
- **Missing Status-Quo Competitor**: Losing 60% of deals to "Excel + Slack" while only analyzing two venture-funded startups.

## Progressive References & Worked Example
- 3-ring competitor taxonomy, structural-moat test, and battlecard template: [references/competitive-teardown-framework.md](references/competitive-teardown-framework.md)
- Complete worked example: [examples/ci-migration-linter-teardown.md](examples/ci-migration-linter-teardown.md)
