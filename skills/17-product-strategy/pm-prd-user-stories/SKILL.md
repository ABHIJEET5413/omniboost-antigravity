---
name: pm-prd-user-stories
category: 17-product-strategy
tags: [prd, user-stories, acceptance-criteria, product-spec, gherkin]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Authors crisp Product Requirements Documents (PRDs), INVEST-compliant user stories, and testable Given/When/Then acceptance criteria covering edge states, permissions, and success metrics. Use when translating product ideas into unambiguous feature requirements before engineering design begins. Do not use when cutting an oversized roadmap into an MVP release (use pm-mvp-scope-slicing), designing technical system architecture (use core-01-deep-architect), clustering raw customer interviews (use pm-user-feedback-synthesis), or structuring monetization tiers (use pm-pricing-packaging).
---

# Product Requirements & Acceptance Criteria Author

## Pre-Flight Inspection Gate
1. Collect available product evidence: target persona, current workflow friction, baseline funnel/adoption metrics, regulatory or billing constraints, and existing product surfaces affected.
2. Identify hard dependencies (auth roles, data residency, external vendor SLAs, mobile vs. web parity) and flag any missing metric explicitly as `[BASELINE_NEEDED]` instead of inventing numbers.
3. Verify whether the request is a greenfield product initiative or an iteration on an existing flow so backward-compatibility and migration UX are scoped upfront.

## Deterministic Execution Protocol
1. **Anchor Problem & Measurable Outcome**: Write a 4-sentence problem statement tying a specific user persona's frequency of pain to one primary leading metric, one lagging business metric, and one explicit counter-metric (guardrail).
2. **Draw Hard Scope Boundaries**: Separate **In-Scope (Release 1)** from **Explicit Non-Goals (Out of Scope)** so engineering, design, and QA never argue mid-sprint about implied extras.
3. **Author INVEST User Stories With Gherkin Criteria**: Decompose capabilities into independent, testable stories (`US-01..US-N`), each containing `Given / When / Then` clauses covering happy path, validation failure, empty state, and unauthorized access.
4. **Specify Telemetry & Rollout Gates**: Name exact analytics events, required properties, feature-flag rollout rings (`internal -> 5% -> 25% -> 100%`), and kill-switch rollback thresholds.
5. **Log Open Questions With Owners & Deadlines**: Collect unresolved legal, UX, or pricing decisions in a single decision table so zero silent assumptions leak into implementation.

## Quantitative & Structural Guardrails
- Every user story MUST include `>= 3` testable acceptance criteria covering at least: (a) primary success state, (b) invalid/boundary input or empty state, and (c) permission/role restriction.
- Every PRD MUST declare `>= 1` primary success metric with a numeric target and timeframe (e.g., `"Increase checkout completion from 64% to >= 71% within 30 days of GA"`) plus `>= 1` guardrail counter-metric (e.g., `"Support tickets per 1k users <= +5%"`).
- Non-Goals section MUST list `>= 4` concrete exclusions that stakeholders might otherwise assume are bundled.
- Keep PRD length scannable (`120–260` lines); forbid specifying low-level SQL table names, library choices, or code architecture inside product requirements (leave technical design to engineering).
- Flag every assumption lacking empirical backing with `[ASSUMPTION — VALIDATE BEFORE BUILD]`.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Solution-Disguised-as-Problem**: Opening with "We need a React modal with drag-and-drop" instead of describing the user job, current drop-off, and desired outcome.
- **Untestable Subjective Criteria**: Writing "UI should feel fast and intuitive" instead of measurable thresholds (`<= 3` clicks, p95 response `< 400 ms`, WCAG AA contrast).
- **Happy-Path-Only Stories**: Omitting permissions, concurrency conflicts, offline retries, empty states, and cancellation flows until QA files bugs at release freeze.
- **Vanity Metrics Without Guardrails**: Optimizing email opt-in rate without pairing an unsubscribe-rate or spam-complaint counter-metric.
- **Unowned Open Questions**: Scattering `TBD` and `???` across 8 sections with no DRI or target decision date.

## Progressive References & Worked Example
- PRD skeleton, INVEST audit rubric, and Gherkin edge-case checklist: [references/prd-invest-gherkin-guide.md](references/prd-invest-gherkin-guide.md)
- Complete worked example: [examples/team-role-invites-prd.md](examples/team-role-invites-prd.md)
