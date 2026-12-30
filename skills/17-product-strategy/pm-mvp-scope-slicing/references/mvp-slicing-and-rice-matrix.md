# Vertical MVP Slicing & RICE Prioritization Matrix

## 1. Horizontal vs. Vertical Slicing Comparison
| Dimension | Horizontal Slice (Anti-Pattern) | Vertical Slice (Required Standard) |
| --- | --- | --- |
| Build Order | Full DB schema -> Full API -> Full UI -> Integration | 1 thin end-to-end flow (UI -> API -> DB -> Test) per milestone |
| Demo Readiness at Week 2 | Zero working user journeys; mockups & curl only | Real user can complete the primary job end-to-end |
| Risk Discovery | Integration & UX flaws discovered 2 days before launch | Highest-risk assumption tested with users in Week 1 |
| Deadline Slip Impact | Everything misses launch simultaneously | Core slice ships on time; secondary slices slip cleanly |

## 2. Calibrated RICE Scoring Scale
Compute `RICE = (Reach * Impact * Confidence) / Effort` using standardized anchors so scores stay comparable:
- **Reach**: Number of target users/accounts impacted per quarter (`integer`).
- **Impact**: `3.0` (Massive — enables core job), `2.0` (High), `1.0` (Medium), `0.5` (Low), `0.25` (Minimal).
- **Confidence**: `1.0` (Validated by live data/LOIs), `0.8` (Strong user interviews), `0.5` (Unvalidated internal hunch).
- **Effort**: Total cross-functional **person-weeks** (engineering + design + QA combined; minimum `0.25`).

## 3. Safe Concierge & Buy-vs-Build Substitutions for v0
| Feature Often Overbuilt in v0 | Fast v0 Substitute | Weeks Saved | When to Graduate to Custom Build |
| --- | --- | --- | --- |
| Custom auth & password reset | Managed auth (Clerk/Auth0/Supabase Auth) | 2–3 wks | Only if enterprise SSO pricing exceeds custom TCO |
| Full admin CRUD back-office | Seeded SQL/CLI scripts + read-only Retool/DB view | 2 wks | Once ops team exceeds 5 manual adjustments/day |
| Multi-tier automated billing UI | Stripe Payment Links / Checkout + webhook sync | 2–3 wks | Once > 50 paying orgs request self-serve proration |
| Real-time collaborative editing | Optimistic save + explicit conflict warning banner | 4–6 wks | When telemetry proves > 5% concurrent edit collisions |
| Custom PDF/report designer | Fixed clean HTML-to-PDF template with logo slot | 2 wks | When > 30% of paying accounts request layout changes |
| Native iOS + Android + Web | Responsive mobile-first PWA or single primary OS | 6–10 wks | After validating weekly retention on primary platform |

## 4. Non-Negotiable MVP Floor (Never Cut These)
Even in a 1-week beta, NEVER strip these four engineering invariants:
1. **Authentication & Tenant Isolation**: Every query scoped to verified `tenant_id` / `user_id` from session token.
2. **Automated Daily Backups**: Verified restore path so early adopters never lose entered work.
3. **Structured Error Telemetry**: Capturing 5xx traces and client crashes from Day 1.
4. **Core Flow Smoke Test**: At least one automated test covering the primary user journey end-to-end.

## 5. Release Gate & Promotion Criteria Template
- **Alpha -> Private Beta**: Core value loop passes E2E test; 0 P0 security flaws; 3 internal dogfood runs completed cleanly.
- **Private Beta (v0) -> Public v1.1**: `>= 20` active pilot users; `>= 35%` Week-2 retention on Core Action; qualitative top-3 friction list ranked.
- **Pivot / Kill Gate**: If `<= 10%` of invited pilot users finish Core Action even after 1 onboarding fix cycle, pause new feature coding and run 10 structured drop-off interviews.
