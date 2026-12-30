---
name: pm-sprint-risk-register
category: 17-product-strategy
tags: [risk-register, sprint-planning, dependencies, critical-path, mitigation]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Builds actionable sprint/project risk registers, critical-path dependency maps, and contingency playbooks scored by probability, impact, owner, and early-warning triggers. Use when planning multi-sprint releases, surfacing cross-team blockers, or auditing delivery readiness before launch commitments. Do not use when cutting product features into an MVP (use pm-mvp-scope-slicing), modeling security threats with STRIDE (use sec-stride-threat-modeling), writing incident postmortems after an outage (use pm-blameless-postmortem), or drafting feature PRDs (use pm-prd-user-stories).
---

# Sprint Risk Register & Dependency Strategist

## Pre-Flight Inspection Gate
1. Collect milestone dates, team capacity (accounting for PTO, on-call rotation, and review bandwidth), external vendor/API approvals, and cross-team dependencies.
2. Inspect prior sprint velocity variance or recent slip causes to calibrate realistic contingency buffers instead of optimistic best-case schedules.
3. Confirm whether launch has a hard immovable external date (conference keynote, regulatory compliance deadline, contract SLA) vs. flexible quality-gated release.

## Deterministic Execution Protocol
1. **Enumerate Risks Across 5 Failure Domains**: Proactively scan **Technical Unknowns**, **External/Vendor Dependencies**, **People/Bandwidth**, **Data/Migration Complexity**, and **Go-To-Market/Compliance** rather than listing only coding bugs.
2. **Score With Probability × Impact & Exposure Tier**: Rate every risk `1–5` on Probability (`P`) and Impact (`I`), compute Exposure (`P × I`), and sort descending so `Critical (>= 15)` and `High (10–14)` items dominate leadership attention.
3. **Separate Prevention From Contingency (Plan B)**: For every risk scored `>= 10`, define BOTH a proactive **Mitigation Action** (reduces `P` now) AND a dated **Fallback Contingency** (caps `I` if the risk fires anyway).
4. **Map Critical-Path Dependencies & Lead Times**: List every upstream handoff (`Owner -> Consumer`, required date, SLA lead time) and identify single-threaded bottlenecks with zero schedule float.
5. **Attach Early-Warning Tripwires**: Assign a concrete observable date or metric trigger (`"If sandbox API approval is still pending by Day 4, activate mock-adapter fallback"`) and a single named owner (never a team alias).

## Quantitative & Structural Guardrails
- Every risk row MUST specify 7 mandatory fields: `ID`, `Risk Statement (If X -> Then Y)`, `P (1–5)`, `I (1–5)`, `Exposure`, `Named Owner`, and `Mitigation + Dated Trigger`.
- Any risk with Exposure `>= 15` (Critical) MUST have an active timeboxed spike (`<= 2 days`) scheduled in **Sprint 1** before downstream dependent work starts.
- Never assign ownership to vague groups (`"Engineering"`, `"Legal"`, `"Team"`); assign a concrete role/DRI (`"Backend Lead"`, `"Security Reviewer"`).
- Account explicitly for non-project drag (`15–25%` for on-call, PR reviews, bug triage, PTO) when validating sprint commitments.
- Re-audit the register weekly during delivery; retire closed risks explicitly rather than letting stale yellow rows rot.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Theater Risk Tables**: Listing vague risks like `"Might miss deadline"` with useless mitigations like `"Work harder and communicate closely"`.
- **Unowned Blockers**: Writing `"Waiting on vendor"` without an escalation contact, SLA date, or decoupled fallback stub.
- **Hidden Critical Path**: Failing to notice that three parallel teams all block on a single DBA or App Store review window in the final 48 hours.
- **Zero-Buffer Commitments**: Promising stakeholders a launch date computed by summing raw dev-only hours with zero integration, security review, or holiday slack.
- **Missing Tripwire Dates**: Defining a Plan B without specifying the exact calendar date when the team must switch to Plan B while there is still time to execute it.

## Progressive References & Worked Example
- P×I scoring rubric, 5-domain risk taxonomy, and critical-path checklist: [references/risk-register-and-dependency-playbook.md](references/risk-register-and-dependency-playbook.md)
- Complete worked example: [examples/q3-billing-migration-risk-register.md](examples/q3-billing-migration-risk-register.md)
