# Meeting-to-Spec & Action Distillation Protocol

## 1. Signal Classification Filter (Separate 4 Utterance Types)
Every statement in a transcript belongs in strictly ONE bucket (or gets discarded as noise):
| Bucket | Transcript Linguistic Cue | Target Output Section |
| --- | --- | --- |
| **Confirmed Decision** | `"Agreed"`, `"Let's lock Option B"`, `"So we're shipping X without Y"` | **Decisions Made (`D-NN`)** |
| **Committed Action** | `"I'll send the PR by Thursday"`, `"Can you check X before EOD?"` + verbal yes | **Action Items (`A-NN`)** |
| **Open / Unresolved** | `"We need Legal to confirm"`, `"Not sure yet, let's check prod numbers"` | **Open Questions & Risks (`Q-NN`)** |
| **Parked Idea / Tangent** | `"Eventually we could also..."`, `"Cool idea for Q4"` | **Parking Lot (Out of Scope Now)** |
| **Noise (Discard)** | Greetings, audio checks, repeated status recitals, anecdotes | **Omit Completely** |

## 2. Weak -> Verifiable Action Item Transformation Table
| Vague Transcript Line | Weak Action (Forbidden) | Crisp Deliverable Action (Required) |
| --- | --- | --- |
| "Let's look into why search is slow." | "Team: Look into search slowness" | "DRI: Priya — Capture `EXPLAIN ANALYZE` for top 5 slow queries & post in `#perf` by `2026-06-18`" |
| "We should probably talk to Legal soon." | "Follow up with Legal" | "DRI: `[OWNER_NEEDED]` — Send draft DPA clauses to Legal requesting sign-off by `[DATE_NEEDED]`" |
| "Alex and Sam will fix onboarding." | "Alex & Sam: Fix onboarding" | "DRI: Alex (w/ Sam reviewing) — Open PR removing mandatory Slack step from onboarding wizard by `2026-06-19`" |
| "Maybe add dark mode?" (no confirmation) | "Add dark mode" *(Hallucinated!)* | Move to **Parking Lot**: "Dark mode mentioned by Sam; deferred — not prioritized for Q3." |

## 3. Canonical 5-Section Meeting Recap Layout (`<= 120` Lines)
1. **Header & 3-Line TL;DR**: Date, Attendees, Absentees needing visibility, 3-sentence outcome summary.
2. **Decisions Made (`D-01..D-N`)**: Table with `ID | Decision | Rationale & Rejected Option | Deciders`.
3. **Action Items (`A-01..A-N`)**: Table with `ID | Single DRI | Verifiable Deliverable | Due Date (ISO) | Dependency`.
4. **Open Questions & Escalations (`Q-01..Q-N`)**: Table with `ID | Unresolved Question | Blocking What? | DRI to Resolve | Target Date`.
5. **Parking Lot + Draft Ticket / Slack Snippet**: 3–5 parked bullets + ready-to-paste issue stubs or async channel update.

## 4. Handling Ambiguity & Contradictions Honestly
- **Interrupted / Reversed Decisions**: If attendees agreed on X at Minute 12 and reversed it to Y at Minute 42, record ONLY Y as the active decision (noting `"Reversed earlier X due to Z"` in rationale).
- **Silent Non-Commitment**: If someone asked `"Could DevOps spin up a cluster?"` and nobody from DevOps was in the room, NEVER assign DevOps an action item — log it under **Open Questions / External Requests** (`"Needs DevOps confirmation"`).
- **Ambiguous Pronouns / Garbled ASR**: When automated speech-to-text mangles a technical term or metric (`"forty or fourteen"`), quote the uncertainty transparently as `[TRANSCRIPT UNCLEAR: 40 vs 14 — CONFIRM]` instead of guessing.

## 5. Post-Meeting Distribution & Follow-Through Checklist
- [ ] Recap posted in the team channel or doc within `30 minutes` while context is fresh (delayed recaps lose alignment value).
- [ ] Every missing attendee explicitly tagged in the header (`FYI / Input Needed: @sre-lead on Q-02`) rather than spamming `@channel`.
- [ ] All relative dates (`"next Friday"`, `"tomorrow"`) converted into unambiguous `YYYY-MM-DD` dates.
- [ ] Every `[OWNER_NEEDED]` and `[DATE_NEEDED]` gap highlighted boldly at the top of the channel post so stakeholders claim ownership immediately.
- [ ] Every confirmed `D-NN` decision that changes product/technical architecture linked directly into the repo's `docs/adr/` or PRD tracker.
