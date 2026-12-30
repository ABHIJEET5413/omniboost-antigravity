---
name: pm-mvp-scope-slicing
category: 17-product-strategy
tags: [mvp, scope-slicing, prioritization, rice, roadmap]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Cuts bloated product ideas into disciplined vertical MVP slices using MoSCoW, RICE/ICE scoring, assumption-risk prioritization, and explicit Now/Next/Later release gates. Use when trimming scope to hit a tight deadline, sequencing a v0 launch, or resolving stakeholder feature overload. Do not use when authoring full Gherkin user stories for an approved feature (use pm-prd-user-stories), cataloging engineering delivery risks (use pm-sprint-risk-register), analyzing rival products (use pm-competitive-teardown), or defining KPI hierarchies (use pm-kpi-north-star-tree).
---

# MVP Scope Slicing & Release Sequencing Strategist

## Pre-Flight Inspection Gate
1. Confirm hard constraints upfront: available engineering headcount, fixed calendar deadline (e.g., `4 weeks`, `48-hour hackathon`, `Q3 pilot`), budget ceiling, and the single riskiest business hypothesis the MVP must prove or falsify.
2. Inventory the full unfiltered backlog of stakeholder requests so every cut item is explicitly parked rather than silently forgotten.
3. Identify non-negotiable launch floors (auth/tenant isolation, data backup, legal/privacy baseline) that CANNOT be cut even in a thin v0.

## Deterministic Execution Protocol
1. **Define the Single Core Value Loop**: Distill the product to ONE end-to-end vertical slice (`Trigger -> Core Action -> Observable User Reward`) that delivers standalone utility without secondary modules.
2. **Score Every Candidate Feature Deterministically**: Rank backlog items with transparent **RICE** (`Reach × Impact × Confidence / Effort`) or **Assumption-Risk vs. Build-Effort** scoring so cuts rest on math rather than loudest-voice politics.
3. **Partition Into Now / Next / Later With Hard Cut Lines**: Allocate `<= 60%` of raw calendar capacity to **Now (MVP Must-Have)**, leaving `25%` for integration/QA hardening and `15%` for unknowns; move everything else explicitly to **Next (v1.1)** or **Cut / Park**.
4. **Replace Heavy Engineering With Manual/Concierge Substitutes Where Safe**: For back-office admin panels, custom billing flows, or complex ML automation in v0, prescribe low-code, CLI, or manual ops workarounds that defer 3+ weeks of code until demand is proven.
5. **Attach Concrete Promotion Gates**: Specify the exact real-world usage signal required before unlocking **Next (v1.1)** items so the team validates v0 before building v1.1.

## Quantitative & Structural Guardrails
- MVP **Now** slice MUST contain strictly `<= 5` core capabilities and deliver one complete, shippable vertical user journey from start to finish (never a half-built horizontal layer like "auth + database + empty dashboard").
- Total estimated engineering effort for **Now** MUST stay `<= 70%` of nominal team-days available before deadline to absorb QA, deployment, and unexpected bugs.
- `100%` of deferred items MUST appear in an explicit **Cut / Deferred Ledger** with a 1-line rationale and the exact adoption threshold that triggers reconsidering them.
- Never sacrifice security boundaries (authentication, tenant isolation, parameterized queries, secrets hygiene) in the name of MVP speed; cut *feature breadth*, never *data safety*.
- Every MVP plan MUST state a falsifiable **Kill / Pivot Criterion** (e.g., `"If < 15% of 30 pilot users complete Core Action twice in 14 days, stop v1.1 and interview drop-offs"`).

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Horizontal-Layer "MVP"**: Spending 3 weeks building a custom RBAC admin portal, dark mode, and notification preferences while the core user workflow does not yet work end-to-end.
- **Wishful 100%-Utilization Schedules**: Stuffing 20 engineer-days of features into a 20-day calendar with zero buffer for testing, bug fixes, or rollout.
- **Silent Scope Dropping**: Quietly omitting a stakeholder's pet feature instead of logging it transparently in `Next` or `Cut` with objective scoring.
- **Premature Scale Architecture**: Building multi-region Kafka microservices for 25 beta users instead of a modular monolith that ships in 10 days.
- **Security Corner-Cutting**: Shipping plaintext passwords, disabled auth checks, or shared cross-tenant tables as "temporary MVP shortcuts".

## Progressive References & Worked Example
- Vertical slicing rules, RICE scoring calibration, and concierge substitution catalog: [references/mvp-slicing-and-rice-matrix.md](references/mvp-slicing-and-rice-matrix.md)
- Complete worked example: [examples/saas-invoice-mvp-slice.md](examples/saas-invoice-mvp-slice.md)
