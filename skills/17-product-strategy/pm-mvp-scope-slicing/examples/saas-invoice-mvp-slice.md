# Worked Example: Cutting a 14-Feature Freelancer Invoicing App Into a 3-Week MVP

## Input Request
> "A 2-engineer team has 3 weeks (30 total engineer-days) to launch a beta invoicing SaaS for freelance developers. Stakeholders requested 14 features: auth, client directory, invoice builder, PDF export, Stripe payment link, multi-currency FX, recurring subscriptions, time tracker, expense OCR scanner, custom PDF theme editor, team roles, automated tax filing, Slack bot, and native mobile app. Slice this into a disciplined MVP."

## Frontier-Grade Output

### 1. Capacity Budget & Core Hypothesis
- **Gross Capacity**: `30 engineer-days` (2 devs × 15 workdays).
- **Safe Feature Build Budget (`<= 70%`)**: **21 engineer-days** (reserving `6 days` for integration/QA/deploy and `3 days` contingency).
- **Single Core Value Loop**: Freelancer signs in -> creates a 1-page itemized invoice -> sends hosted payment link -> client pays via Stripe -> invoice auto-marks `Paid`.
- **Kill / Pivot Criterion**: Ship to `25` freelance beta users; if `< 8` send at least 1 real client invoice within 14 days, halt v1.1 features and interview non-senders.

### 2. RICE Prioritization & Cut Line
| Feature Candidate | Reach (Beta Q1) | Impact | Conf. | Effort (wks) | RICE Score | Decision |
| --- | --- | --- | --- | --- | --- | --- |
| Auth + Workspace Isolation (Managed Auth) | 100 | 3.0 | 1.0 | 0.4 | 750 | **NOW (MVP)** |
| Itemized Invoice Builder + Client Snapshot | 100 | 3.0 | 1.0 | 1.2 | 250 | **NOW (MVP)** |
| Stripe Checkout Payment Link + Webhook Sync | 100 | 3.0 | 1.0 | 1.0 | 300 | **NOW (MVP)** |
| Fixed Clean PDF Download + Email Send | 90 | 2.0 | 0.9 | 0.8 | 202 | **NOW (MVP)** |
| Single-Currency Dashboard (`Draft/Sent/Paid`) | 100 | 2.0 | 0.9 | 0.6 | 300 | **NOW (MVP)** |
| Recurring Monthly Retainer Invoices | 45 | 2.0 | 0.8 | 1.5 | 48 | **NEXT (v1.1)** |
| Multi-Currency FX Selection | 35 | 1.5 | 0.7 | 1.5 | 24.5 | **NEXT (v1.1)** |
| Built-In Time Tracker -> Invoice Import | 50 | 1.0 | 0.6 | 2.5 | 12 | **NEXT (v1.1)** |
| Custom PDF Theme / Drag-Drop Editor | 40 | 0.5 | 0.5 | 2.0 | 5.0 | **CUT / PARK** |
| Expense Receipt OCR Scanner | 30 | 0.5 | 0.5 | 3.0 | 2.5 | **CUT / PARK** |
| Team RBAC & Multi-Seat Permissions | 10 | 0.5 | 0.5 | 2.0 | 1.25 | **CUT / PARK** |
| Automated Tax Filing Integration | 20 | 1.0 | 0.4 | 5.0 | 1.6 | **CUT / PARK** |
| Slack Notification Bot | 15 | 0.25 | 0.5 | 1.0 | 1.88 | **CUT / PARK** |
| Native iOS/Android Mobile App | 25 | 0.5 | 0.5 | 8.0 | 0.78 | **CUT / PARK** |

### 3. Committed 3-Week Vertical Delivery Plan (`20 / 21` Build Days)
- **Week 1 (7 build days)**: Managed auth + Postgres tenant-isolated schema + Create/Edit Draft Invoice UI & API + unit tests.
- **Week 2 (7 build days)**: Stripe Checkout session creation + verified idempotent webhook updating invoice status to `Paid` + single fixed HTML-to-PDF renderer.
- **Week 3 (6 build days + 6 QA/Hardening + 3 buffer)**: Transactional email delivery + `Draft/Sent/Paid` filter list + E2E Playwright payment smoke test + production deploy & daily DB backup verification.

### 4. Explicit Deferred Ledger & Promotion Triggers
- **Concierge Substitutes Applied**: Used managed auth instead of custom JWT flows (saved 5 days), Stripe Hosted Checkout instead of embedded card elements (saved 4 days), and one crisp branded PDF template instead of a drag-drop editor (saved 10 days).
- **Unlock Trigger for `NEXT (v1.1)`**: Unlock Recurring Invoices ONLY after `>= 15` beta users collect at least one paid Stripe invoice and `>= 40%` explicitly request monthly auto-send in follow-up feedback.

### 5. Week-by-Week Verification Checkpoints (Go / No-Go)
- **End of Week 1 Demo Gate**: Live authenticated user creates a draft invoice with 3 line items, reloads browser, and sees persisted database totals (`0` console errors, tenant isolation unit tests green).
- **End of Week 2 Demo Gate**: Clicking `Generate Payment Link` opens Stripe Checkout test mode; completing test card triggers verified webhook HMAC handler and flips DB status `Sent -> Paid` within `3 seconds`.
- **End of Week 3 Launch Gate**: Playwright E2E smoke test passes cleanly against staging, automated daily PostgreSQL backup restore verified in `< 5 minutes`, and first 5 friendly freelancers onboarded without hand-holding.
- **Post-Launch Day-14 Review**: Export cohort telemetry (`signups -> drafts -> links sent -> paid invoices`) and review against the `8 / 25` kill/pivot threshold before pulling any `v1.1` ticket into Sprint 4.
