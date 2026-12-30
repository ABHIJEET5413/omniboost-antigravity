---
name: prod-meeting-to-spec-actions
category: 20-productivity-career
tags: [meeting-notes, action-items, decisions-log, transcript-distillation, follow-ups]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Distills messy meeting transcripts, voice memos, or Slack threads into structured Decisions Made, Single-Owner Action Items (with deadlines), Open Unresolved Blockers, and draft spec/ticket stubs without inventing unstated commitments. Use when turning raw discussion logs into crisp execution artifacts. Do not use when synthesizing multi-user customer research interviews (use pm-user-feedback-synthesis), writing full formal PRDs from scratch (use pm-prd-user-stories), running weighted multi-option tradeoff analysis (use prod-decision-tradeoff-matrix), or creating formal ADRs (use doc-rfc-adr-decisions).
---

# Meeting-to-Spec & Action Distillation Specialist

## Pre-Flight Inspection Gate
1. Read the complete raw input (meeting transcript, rough bullet notes, or multi-person Slack thread) and capture exact metadata: meeting title, date, attendees present, and speaker labels.
2. Distinguish strictly between **Explicitly Agreed Decisions** (`"Okay, let's go with Option B"`), **Tentative Proposals / Brainstorming** (`"Maybe we could try X?"`), and **Unresolved Disagreements** — NEVER promote a passing suggestion into a committed decision!
3. Identify missing accountability fields (actions with no named owner or no due date) and tag them visibly as `[OWNER_NEEDED]` or `[DUE_DATE_NEEDED]` rather than silently guessing names or dates.

## Deterministic Execution Protocol
1. **Write a 3-Line Executive TL;DR**: Summarize the meeting's primary outcome, biggest blocker, and next checkpoint date in strictly `<= 60` words so absent stakeholders get the full picture in 10 seconds.
2. **Extract the Immutable Decisions Ledger**: List every confirmed decision (`D-01..D-N`) with its 1-line rationale, key rejected alternative mentioned in the room, and deciding speaker(s).
3. **Compile the Single-Owner Action Matrix**: Convert every concrete commitment (`A-01..A-N`) into an imperative verb task starting with a verifiable deliverable (`"Publish OpenAPI diff PR"`, NOT `"Look into API"`), assigned to **strictly ONE owner**, an explicit due date (resolving relative dates like `"next Friday"` against the meeting date!), and exact dependency link if blocked.
4. **Isolate Open Questions, Parking Lot & Disagreements**: Separate unresolved debates (`Q-01..Q-N`) from decided items, noting who needs to weigh in and by when so lingering ambiguity does not masquerade as alignment.
5. **Generate Ready-to-Paste Downstream Artifacts**: When technical or product commitments emerged, emit compact copy-pasteable ticket stubs (Jira/Linear/GitHub Issue format) or follow-up Slack recap ready to post within 15 minutes of the call.

## Quantitative & Structural Guardrails
- `0` invented commitments, hallucinated attendees, or fabricated deadlines absent from the transcript; mark missing owners/dates explicitly as `[OWNER_NEEDED]` / `[DATE_NEEDED]`.
- Every action item MUST start with a concrete verifiable deliverable verb (`Draft`, `Merge`, `Benchmark`, `Email`, `Approve`, `Disable`) — forbid vague verbs (`Think about`, `Explore`, `Sync on`, `Follow up on`) unless paired with a concrete output artifact.
- Assign strictly `1` primary owner per action item (never `"Team"`, `"All"`, or `"Alice & Bob"` — pick the DRI and put collaborators in notes).
- Resolve relative dates (`"tomorrow"`, `"EOW"`, `"next Tuesday"`) into explicit ISO/calendar dates (`YYYY-MM-DD`) whenever the meeting date is known.
- Compress output ruthlessly: keep the recap to `<= 15%` of transcript length (`<= 120` lines for a 60-minute meeting) by cutting small talk, tangents, and chronological play-by-play narration.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Chronological Play-by-Play Bloat**: Summarizing `"First Sarah greeted everyone, then Dave talked about Postgres for 10 minutes, then Maya agreed..."` instead of grouping cleanly by Decisions, Actions, and Open Questions.
- **Hallucinated Consensus**: Turning one person's unanswered brainstorm (`"What if we rewrite it in Rust?"`) into `Decision D-03: Migrate backend to Rust`.
- **Ownerless Orphan Actions**: Writing `"Action: Fix staging webhook timeouts"` with no single DRI and no target date, guaranteeing nobody touches it before next week's sync.
- **Mixing Brainstorm Ideas Into Scope**: Folding parked `"nice-to-have later"` remarks into active sprint tickets without marking them `[PARKING LOT]`.
- **Leaving Vague Relative Timestamps**: Writing `"Due: Friday"` on a recap read 10 days later when nobody remembers which Friday was meant.

## Progressive References & Worked Example
- Transcript-to-artifact extraction rubric, status tags, and ticket-stub generator: [references/meeting-distillation-protocol.md](references/meeting-distillation-protocol.md)
- Complete worked example: [examples/sync-transcript-to-action-pack.md](examples/sync-transcript-to-action-pack.md)
