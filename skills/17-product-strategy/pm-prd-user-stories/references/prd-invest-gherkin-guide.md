# PRD Skeleton, INVEST Audit & Acceptance Criteria Reference

## 1. Compact High-Signal PRD Blueprint
| Section | Length Budget | Non-Negotiable Contents |
| --- | --- | --- |
| 1. Executive Summary & Goal | 8–12 lines | Target persona, quantified pain, primary metric + guardrail counter-metric |
| 2. Scope & Non-Goals | 12–20 lines | Explicit In-Scope deliverables vs. >= 4 concrete Out-of-Scope exclusions |
| 3. User Roles & Permissions | 8–15 lines | RBAC matrix showing who can create, edit, view, approve, and revoke |
| 4. User Stories & Gherkin AC | 50–120 lines | `US-01..US-N` with happy, error, boundary, and unauthorized scenarios |
| 5. Edge States & UX Contract | 15–25 lines | Empty, loading, partial failure, rate-limit, and undo/cancellation behavior |
| 6. Instrumentation & Rollout | 15–25 lines | Event names, properties, feature flag phases, kill-switch abort metric |
| 7. Open Decisions Table | 8–15 lines | Question, DRI, options considered, decision deadline, current status |

## 2. INVEST User Story Quality Rubric
Audit every story against all 6 criteria before sprint handoff:
- **Independent**: Can be built, QA-verified, and deployed behind a flag without waiting on three unrelated stories.
- **Negotiable**: States user value and behavioral constraints, leaving UI layout details and backend schema design to Design & Engineering.
- **Valuable**: Directly advances a named persona's workflow or reduces a measurable risk; never a pure internal refactor disguised as a user story.
- **Estimable**: Contains concrete volume limits, edge cases, and integrations so engineers can size it within 1–5 story points.
- **Small**: Fits comfortably inside a single 1–2 week sprint; split any story exceeding 8 points along workflow or persona boundaries.
- **Testable**: Every criterion translates 1-to-1 into an automated assertion or deterministic manual QA pass/fail step.

## 3. Mandatory Gherkin Edge-Case Matrix
Check every feature flow against these 8 frequently missed scenarios:
| Edge Scenario | Prompt Question for PM | Example Gherkin Assertion |
| --- | --- | --- |
| Duplicate action | What if user double-clicks or resubmits? | System returns idempotent result; zero duplicate records created |
| Expired token/link | What happens after TTL elapses? | Displays clear expired message + one-click resend button |
| Permission downgrade | What if admin revokes access mid-session? | Next write returns `403` and refreshes role banner without crash |
| Boundary lengths | Max chars, 0 items, 10,000 items? | Inline counter caps at 200 chars; list paginates cleanly at 50/page |
| Partial batch failure | 3 of 10 CSV rows invalid? | Valid rows commit or all roll back explicitly; downloadable error CSV |
| Timezone & locale | User in UTC+5:30 vs UTC-8? | Dates render in viewer locale with explicit timezone tooltip |
| Accessibility | Keyboard-only or screen reader user? | Focus traps cleanly inside modal; `Esc` closes and restores trigger focus |
| Billing/plan limit | Free tenant hits seat or quota ceiling? | Blocks creation gracefully with inline upgrade CTA, preserving form draft |

## 4. Metric Pairing Standard (Primary vs. Counter-Metric)
- Acquisition / Invite flow: Primary = `Invite acceptance rate within 7d` | Counter-metric = `Abuse/spam reports per 1k invites`.
- Search / Discovery flow: Primary = `Zero-result query rate reduction` | Counter-metric = `p95 search latency ms`.
- Checkout / Conversion flow: Primary = `Paid conversion %` | Counter-metric = `Chargeback & 14-day refund rate %`.
- Self-serve cancellation / settings: Primary = `Task completion without support ticket` | Counter-metric = `Accidental deletion recovery tickets`.
- Notification / digest feature: Primary = `7-day active return sessions` | Counter-metric = `Global notification opt-out rate`.

## 5. Pre-Kickoff PRD Readiness Checklist
- [ ] Zero invented baseline metrics; every unknown marked `[BASELINE_NEEDED]` with owner.
- [ ] Every story carries `>= 3` verifiable `Given/When/Then` clauses including failure and auth boundaries.
- [ ] Engineering, Design, and QA leads each reviewed Non-Goals and signed off on zero hidden dependencies.
- [ ] Analytics event schema names match existing workspace tracking conventions (`object_action` snake_case).
- [ ] Rollout plan specifies exact feature flag name, canary percentage, soak window, and rollback trigger.
