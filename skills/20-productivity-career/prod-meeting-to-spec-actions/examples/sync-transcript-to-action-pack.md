# Worked Example: Distilling a Messy 25-Minute Release Sync Transcript Into Decisions, Actions & Ticket Stubs

## Input Request
> "Distill this raw meeting snippet from `Tuesday 2026-06-16` (Attendees: Maya [PM], Devon [Backend], Lin [Frontend]):
> - Maya: Hey everyone, can you hear me? Cool. So for the Q3 billing export launch next Friday, are we doing PDF + CSV or just CSV?
> - Devon: CSV is basically done, PDF template engine keeps crashing on Japanese fonts and needs another week. If we cut PDF from v1 we ship cleanly.
> - Maya: Okay, let's lock CSV-only for launch and push PDF to v1.1. Also someone asked if we can add live Slack export alerts later?
> - Lin: Neat idea for Q4, definitely not now. Wait—on the CSV download button, do Viewers get access or only Admins?
> - Maya: Good catch—I'm actually not sure if Finance wants Viewers downloading full invoice history. Let me ask Raj in Finance and tell you by Thursday.
> - Devon: Sounds good. I'll open the CSV streaming endpoint PR by tomorrow EOD and run a 100k-row memory check so it doesn't OOM. Oh, and we need SRE to bump the gateway timeout from 30s to 60s before prod deploy, though nobody from SRE is here today.
> - Lin: Once Devon merges the OpenAPI schema I'll wire the download button and error toast by Monday. What about email delivery of big exports?
> - Maya: Let's park async email exports too unless CSV streaming takes over 20 seconds."

## Frontier-Grade Output (`docs/meetings/2026-06-16-q3-billing-export-sync.md`)

```markdown
# Meeting Recap: Q3 Billing Export Launch Sync
- **Date**: `2026-06-16` | **Attendees**: Maya (PM), Devon (Backend), Lin (Frontend) | **Missing Stakeholder**: SRE (needed for gateway timeout), Raj/Finance (RBAC rule)
- **TL;DR**: Locked CSV-only scope for the `2026-06-26` launch, deferring PDF export (blocked by Japanese font rendering) to v1.1. Backend CSV streaming PR lands `2026-06-17`; frontend wiring targets `2026-06-22`. Two open dependencies remain: Viewer RBAC sign-off from Finance (`2026-06-18`) and SRE confirmation on gateway timeout (`30s -> 60s`).

## 1. Confirmed Decisions
| ID | Decision | Rationale & Rejected Alternative | Deciders |
| --- | --- | --- | --- |
| `D-01` | Ship **CSV-only** billing export for `2026-06-26` launch; defer PDF to `v1.1` | PDF renderer crashes on CJK/Japanese fonts and adds `~1 week` delay; CSV streaming is nearly complete | Maya, Devon |

## 2. Single-Owner Action Items
| ID | DRI | Verifiable Deliverable | Due Date | Dependency |
| --- | --- | --- | --- | --- |
| `A-01` | Devon | Open CSV streaming endpoint PR + post `100k`-row memory benchmark proving no OOM | `2026-06-17` (EOD) | None |
| `A-02` | Maya | Confirm with Raj (Finance) whether `Viewer` role may export full invoice CSVs & post ruling in `#billing-export` | `2026-06-18` | None |
| `A-03` | `[OWNER_NEEDED — Devon or Maya]` | File SRE request ticket for prod API gateway timeout bump (`30s -> 60s`) & confirm SLA | `[DATE_NEEDED — before 2026-06-23]` | External SRE confirmation |
| `A-04` | Lin | Wire CSV download button, loading/error toasts, and RBAC visibility once OpenAPI schema merges | `2026-06-22` | `A-01`, `A-02` |

## 3. Open Questions & External Dependencies
| ID | Unresolved Question / Blocker | Blocks | DRI to Resolve | Target Date |
| --- | --- | --- | --- | --- |
| `Q-01` | Are `Viewer` users allowed to download full billing CSV history, or `Admin`-only? | `A-04` RBAC check | Maya (via Raj/Finance) | `2026-06-18` |
| `Q-02` | Can SRE raise gateway timeout (`30s -> 60s`) before `2026-06-26`, or must exports run async? | Prod launch cutover | `[OWNER_NEEDED]` + SRE | `2026-06-19` |

## 4. Parking Lot (Explicitly Out of Scope for `2026-06-26`)
- PDF export with CJK font support -> Deferred to `v1.1` (`D-01`).
- Async email delivery for large exports -> Revisit ONLY if `100k`-row streaming benchmark (`A-01`) exceeds `20s`.
- Live Slack export notifications -> Deferred to Q4 backlog.

## 5. Ready-to-Paste Issue Stub (`A-01`)
> **Title**: `feat(billing): stream invoice CSV export with 100k-row memory cap`
> **Owner**: `@devon` | **Target**: `2026-06-17`
> **Acceptance Criteria**: Streams rows with constant heap (`< 128 MB` on `100,000` seeded rows); enforces finalized RBAC policy from `Q-01`; publishes OpenAPI schema unblocking `@lin` (`A-04`).
```
