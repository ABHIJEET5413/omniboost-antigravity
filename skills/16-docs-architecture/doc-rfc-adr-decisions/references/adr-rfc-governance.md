# ADR & RFC Governance Playbook

## 1. Document Type Selection Matrix
| Attribute | Architecture Decision Record (ADR) | Request for Comments (RFC) |
| --- | --- | --- |
| Primary Audience | Current & future repo maintainers | Cross-functional teams & staff reviewers |
| Typical Lifecycle | Drafted alongside PR, frozen once Accepted | Async comment window (5–10 business days) |
| Scope | Single cohesive technical decision | Multi-service design, protocol, or org shift |
| Length Budget | 60–140 lines (single screen scannable) | 150–350 lines + benchmark appendix |
| Storage Path | `docs/adr/NNNN-kebab-title.md` | `docs/rfcs/NNNN-kebab-title.md` |
| Supersession | Never deleted; marked `Superseded by` | Outcome summarized into 1+ final ADRs |

## 2. Mandatory Status State Machine
1. `Proposed`: Under review; comments open; implementation MUST NOT merge to default branch unless behind a disabled feature flag.
2. `Accepted`: Approved by designated deciders; immutable rationale; implementation proceeds.
3. `Rejected`: Explicitly declined with recorded reasoning so teams do not re-propose the same dead end 12 months later.
4. `Deprecated`: Still present in legacy systems, but forbidden for newly created services or modules.
5. `Superseded`: Replaced by a newer numbered record; header MUST contain a clickable relative link to the successor file.

## 3. Quantitative Tradeoff Rubric
Score each candidate option on a strict 1–5 scale backed by concrete numbers:
- **Reversibility (Type 1 vs Type 2 Door)**:
  - `5`: Reversible via config flag in `< 15 min` with zero schema changes.
  - `3`: Reversible via dual-write migration over `1–2 sprints`.
  - `1`: One-way door requiring breaking client contract changes or full data backfill.
- **Operational Toil**: Measure expected on-call pages/quarter, stateful components added, and upgrade cadence.
- **Latency & Throughput Budget**: Cite measured or calculated p50/p99 latency overhead in milliseconds and peak RPS ceiling.
- **Total Cost of Ownership (12-Month)**: Combine cloud infrastructure spend (USD/month) + initial build weeks + recurring maintenance hours/month.

## 4. Pre-Approval Review Gate Checklist
- [ ] Sequential ID verified against `docs/adr/README.md` with zero duplicate numbers.
- [ ] Problem statement cites at least two verified internal metrics, logs, or incident postmortems.
- [ ] Status quo option is analyzed honestly, including what happens if growth reaches 3x current load.
- [ ] Security, PII, and multi-tenant isolation boundaries are explicitly addressed (or marked N/A with rationale).
- [ ] Rollback procedure is testable and specifies exact alert thresholds that trigger abort.
- [ ] Every negative consequence has either an accepted-risk sign-off or a linked mitigation ticket.
- [ ] Index file `docs/adr/README.md` is updated in the same commit as the new ADR/RFC.

## 5. Async RFC Review Cadence
- **Day 0**: Publish PR with RFC draft; tag DRI, domain reviewers, and affected downstream consumers.
- **Days 1–4**: Collect inline technical objections; resolve clarifications by updating the document and summarizing deltas in PR comments.
- **Day 5**: Hold a timeboxed 30-minute synchronous review ONLY for unresolved blocking disagreements.
- **Day 6**: Finalize status to `Accepted` or `Rejected`, freeze text, and create follow-up implementation milestones.
