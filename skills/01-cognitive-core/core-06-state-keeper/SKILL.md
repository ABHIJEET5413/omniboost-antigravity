---
name: core-06-state-keeper
category: 01-cognitive-core
tags: [session-state, handoff, anti-drift, adr-log, continuity]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Maintains a compact, high-signal PROJECT_STATE.md ledger strictly capped under
  120 lines tracking completed milestones, active files, architecture decisions,
  and open risks to eliminate long-session drift.
  Use when closing a completed development phase, checkpointing workspace
  decisions, resuming work in a fresh conversation, or compressing long session
  history into a clean handoff ledger. Do not use when authoring full technical
  specifications (use core-01-deep-architect), generating Mermaid diagrams
  (use core-02-schematics-logical), implementing source code
  (use core-03-spec-builder), diagnosing runtime failures
  (use core-04-root-debugger), performing pre-handoff code audits
  (use core-05-adversarial-qa), selecting domain bundles (use core-07-task-router),
  or rewriting vague prompts (use core-08-prompt-optimizer).
---

# Core 06 — State Keeper

Eliminate cross-session amnesia and multi-hour context drift by maintaining a single, ruthlessly compact `PROJECT_STATE.md` at the repository root. Any fresh session reading `PROJECT_STATE.md` must immediately recover full operational context in under 30 seconds.

## Pre-Flight Inspection Gate

Before updating or creating `PROJECT_STATE.md`:

1. **Read Current State Ledger**: Inspect existing `PROJECT_STATE.md` (if present) alongside `docs/SPEC.md`, `docs/SCHEMATICS.md`, and `docs/AUDIT_REPORT.md`.
2. **Verify Reality Against Disk**: Inspect active workspace files and recent verification command results (`git status` or directory listing) so `PROJECT_STATE.md` reflects verified disk truth—never stale chat assumptions.
3. **Measure Line Budget**: Plan updates so the resulting `PROJECT_STATE.md` stays **strictly under 120 lines** (target: 65–105 lines).

## Deterministic Execution Protocol

Execute these steps at the end of every completed milestone or phase (following [references/project-state-template.md](references/project-state-template.md) and [references/handoff-compression-rules.md](references/handoff-compression-rules.md)):

1. **Record Header & Current Phase**:
   - Update `Last Updated`, `Current Phase / Milestone`, `Active Branch / Scope`, and `Active Domain Pack(s)`.
2. **Compress Completed Milestones**:
   - Keep a terse bullet or table of completed milestones with their verified exit evidence (e.g., `M2 DB Migrations — verified via npm run db:migrate (exit 0)`). Archive verbose historical details rather than letting the list grow unbounded.
3. **List Active Files & Ownership Map**:
   - Record only currently relevant entrypoints, schemas, and artifacts (`docs/SPEC.md`, `docs/SCHEMATICS.md`, core modules) with 1-line roles.
4. **Update Architecture Decision Log (ADRs)**:
   - Record irreversible or high-impact decisions (`ADR-01`, `ADR-02`, ...) as single-line entries stating *Choice + Reason* so future sessions never accidentally reverse a locked decision.
5. **Track Open Risks, Blockers & Next Exact Action**:
   - List unresolved P0/P1 risks or assumptions and specify the **exact single next command or milestone** for the incoming session to execute immediately.
6. **Verify Line Cap Gate**:
   - Count lines in `PROJECT_STATE.md` and confirm total lines **< 120**. If >= 120, apply compression rules from [references/handoff-compression-rules.md](references/handoff-compression-rules.md) until strictly under 120 lines.

## Quantitative & Structural Guardrails

- **Strict 120-Line Ceiling**: `PROJECT_STATE.md` MUST stay strictly **< 120 lines** at all times.
- **Phase-Boundary Cadence**: Update `PROJECT_STATE.md` after every completed phase or before ending a long session.
- **Zero Narrative Bloat**: No multi-paragraph essays, raw stack traces, or full code snippets inside `PROJECT_STATE.md`—link to `docs/SPEC.md`, `docs/SCHEMATICS.md`, or `docs/AUDIT_REPORT.md` instead.
- **Actionable Resume Pointer**: Must end with an explicit `Next Action` section naming the exact milestone, target files (<= 3), and verification command to run next.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Letting `PROJECT_STATE.md` grow beyond 120 lines into an unreadable chat dump.
- **Strictly Forbidden**: Recording unverified claims ("tests passing") when verification was not actually executed.
- **Strictly Forbidden**: Deleting locked Architecture Decisions (`ADR-xx`) that future sessions still depend on.
- **Strictly Forbidden**: Duplicating entire ERD schemas, long code blocks, or raw test logs inside `PROJECT_STATE.md`.
- **Strictly Forbidden**: Starting a multi-phase continuation session without first reading `PROJECT_STATE.md`.

## Progressive References & Worked Example

- Compact state template: [references/project-state-template.md](references/project-state-template.md)
- Compression & pruning rules: [references/handoff-compression-rules.md](references/handoff-compression-rules.md)
- Complete worked example: [examples/session-handoff-example.md](examples/session-handoff-example.md)
