---
name: doc-rfc-adr-decisions
category: 16-docs-architecture
tags: [rfc, adr, architecture-decision, tradeoff-record, governance]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Authors immutable Architecture Decision Records (ADRs) and Request-for-Comments (RFCs) with explicit context, rejected alternatives, cost/risk tradeoffs, and supersession chains. Use when formalizing cross-team technical proposals, recording irreversible architectural choices, or maintaining an ADR ledger under docs/adr/. Do not use when scoping a full project build specification (use core-01-deep-architect), rendering standalone Mermaid architecture blueprints (use doc-mermaid-system-diagrams), authoring REST/SDK endpoint docs (use doc-openapi-sdk-reference), writing release upgrade notes (use doc-migration-changelog-guides), or crafting executive pitch slides (use doc-pitch-slide-narratives).
---

# RFC & ADR Architecture Decision Author

## Pre-Flight Inspection Gate
1. Scan `docs/adr/`, `docs/rfcs/`, or `architecture/` to read the highest existing sequential ID (e.g., `ADR-0014`) and status taxonomy (`Proposed`, `Accepted`, `Deprecated`, `Superseded`).
2. Inspect the current codebase manifests, infrastructure configs, and incident tickets referenced by the proposal so claims cite verified line paths and metrics.
3. Confirm decision authority: identify the DRI (Directly Responsible Individual), required approvers, and review deadline before drafting.

## Deterministic Execution Protocol
1. **Assign Immutable Metadata Header**: Allocate the next zero-padded identifier (`ADR-NNNN` or `RFC-NNNN`), UTC date, `Status`, `Deciders`, and bidirectional `Supersedes` / `Superseded-by` links.
2. **Frame the Problem Without Premature Solutions**: Quantify the operational or engineering constraint driving the decision (latency ceiling, cost overrun, team coupling, compliance obligation) using measurable baselines.
3. **Evaluate At Least 3 Distinct Options**: Document the status quo ("Do Nothing"), the recommended design, and at least one viable alternative with concrete latency, migration effort, and failure-blast-radius comparisons.
4. **Declare Explicit Reversal & Rollback Triggers**: Specify the exact measurable conditions (error rate threshold, p99 degradation, cost cap) that force revisiting or reverting the decision.
5. **Attach Concrete Consequences & Ownership**: Separate positive gains, negative operational taxes, and dated follow-up tasks with named owners so accepted decisions translate into scheduled engineering work.

## Quantitative & Structural Guardrails
- Never modify the historical rationale of an `Accepted` ADR; record reversals only by publishing a newer ADR that sets `Supersedes: ADR-NNNN` and flipping the older record's status line to `Superseded by ADR-MMMM`.
- Every RFC/ADR MUST compare `>= 3` options (including maintaining status quo) across `>= 4` quantitative criteria (engineering weeks, runtime overhead, operational toil, reversibility).
- Decision drivers MUST be capped at `<= 5` prioritized bullets so reviewers can spot conflicting goals immediately.
- Open questions inside a `Proposed` RFC MUST each carry an owner and target resolution date; zero unresolved blockers may remain when transitioning status to `Accepted`.
- Target length: `60–140` lines for an ADR and `150–350` lines for a multi-team RFC; move raw benchmark dumps into linked appendices.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Disguised Advocacy Memo**: Listing two absurd strawman options alongside one fleshed-out favorite instead of steelmanning realistic alternatives.
- **Silent History Rewriting**: Editing an old accepted ADR's recommendation in place, destroying institutional memory of why legacy systems exist.
- **Vague Cost Claims**: Writing "negligible latency impact" or "easy to maintain" without p95 millisecond budgets, engineer-week estimates, or on-call burden counts.
- **Orphaned Decisions**: Marking an RFC `Accepted` without updating the index table (`docs/adr/README.md`) or linking implementation tracking issues.
- **Missing Non-Goals**: Failing to state what the proposal deliberately leaves out, inviting scope creep during async review comments.

## Progressive References & Worked Example
- ADR/RFC schema, status lifecycle, and review checklist: [references/adr-rfc-governance.md](references/adr-rfc-governance.md)
- Complete worked example: [examples/adr-event-bus-migration.md](examples/adr-event-bus-migration.md)
