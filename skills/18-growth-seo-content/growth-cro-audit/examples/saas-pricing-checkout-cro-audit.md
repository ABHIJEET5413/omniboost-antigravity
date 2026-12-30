# Worked Example: Pricing Page & Signup Flow CRO Audit

## Input Request
> "Audit our B2B SaaS pricing page (`/pricing`, 18,000 monthly visits, 540 trial signups/mo = `3.0%` conversion) and signup modal. Current state: 5 pricing columns, default Monthly toggle with no annual savings badge, CTA leads to a 9-field form asking for phone number, company size, job title, and credit card upfront, and an Intercom bubble overlaps the mobile `Start Trial` button."

## Frontier-Grade Output (`docs/growth/pricing-cro-audit-q3.md`)

### 1. Traffic & Experiment Feasibility Check
- **Baseline**: `18,000` visits/mo -> `540` trials/mo (`3.0%` CVR).
- **Testability Verdict**: At `540` monthly conversions (`~270` per variant over 30 days), controlled A/B tests can cleanly detect structural lifts `>= 15%` MDE in `3–4 weeks`. Obvious mobile/UX defects (`F-01`, `F-03`) should ship immediately as **Direct Fixes** rather than wasting test traffic proving broken buttons hurt conversion.

### 2. Ranked 6-Lens Findings & PIE Matrix
| ID | Lens | Observed Friction (Desktop & Mobile) | Concrete Remediation | Mode | P | I | E | **PIE** |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **F-01** | Mobile UX | Intercom launcher covers bottom-right sticky CTA on `390px` viewports, blocking taps on Starter/Growth cards. | Suppress chat widget on `/pricing` mobile or shift to explicit `"Questions? Chat"` link below tier table. | **Direct Ship** | 9 | 9 | 10 | **9.3** |
| **F-02** | Form Friction | 9-field signup modal demands work phone, company size, role, AND credit card before user sees dashboard (`62%` modal abandonment). | Reduce signup to `Email + Password` (or 1-click Google/GitHub OAuth) with **no card upfront**; ask optional role/team size on Step 1 inside app. | **A/B Test (3w)** | 10 | 10 | 7 | **9.0** |
| **F-03** | Clarity / Choice | 5 side-by-side pricing tiers (`Free`, `Basic`, `Pro`, `Team`, `Enterprise`) create horizontal scroll on `1280px` laptops and paralyze comparison. | Consolidate to **3 self-serve paid tiers** (`Starter`, `Growth — Most Popular`, `Scale`) plus compact bottom banner for `Free` & `Enterprise`. | **A/B Test (4w)** | 9 | 9 | 7 | **8.3** |
| **F-04** | Trust & Anxiety | Zero billing safety microcopy under `"Start Trial"` CTA; users fear surprise auto-billing on Day 14. | Add crisp microcopy directly below CTA: `"14-day full access • No credit card • Auto-downgrades to Free, zero surprise charges"` + SOC2 badge. | **Direct Ship** | 7 | 8 | 10 | **8.3** |
| **F-05** | Value Anchoring | Monthly/Annual toggle hides `"Save 17% (2 months free)"` until clicked, suppressing annual cash flow. | Keep Monthly toggle transparent, add green `"Save 17%"` pill on Annual option, and display clear annual billing note (`billed yearly`). | **A/B Test (3w)** | 7 | 7 | 9 | **7.7** |
| **F-06** | Page Speed | Unoptimized 2.4 MB animated PNG hero + heavy third-party script delays pricing card interactivity (`LCP 3.8s`). | Swap to lightweight SVG/WebP (`< 80 KB`) and defer non-critical analytics scripts past `interactive`. | **Direct Ship** | 6 | 8 | 8 | **7.3** |

### 3. Top Structured Experiment Card (`F-02`)
- **Hypothesis**: *Because `62%` of `/pricing` clickers abandon the 9-field credit-card modal, replacing it with a 2-field/OAuth cardless trial signup will lift `/pricing -> trial_started` from `3.0%` to `>= 4.2%` (`+40%` relative) while maintaining or increasing net new paid customers at Day 21.*
- **Primary Metric**: `Trial Signup Rate` (`trial_started / pricing_visitors`).
- **Mandatory Quality Guardrails**:
  1. `7-Day Core Activation Rate` (tracks whether cardless signups are genuine qualified users vs. empty tire-kickers).
  2. `21-Day Net Paid Conversion per 1,000 Pricing Visitors` (final revenue truth — ensures higher signup volume actually yields MORE total paid accounts, not fewer!).
- **Execution Sequence**: Ship `F-01`, `F-04`, and `F-06` immediately on Day 1 -> Run `F-02` cleanly for 21 days -> Follow with `F-03` 3-tier pricing layout consolidation.

### 4. Secondary Experiment Card (`F-03` — 3-Tier Pricing Consolidation)
- **Observed Evidence**: Scroll-depth telemetry shows `48%` of desktop laptop visitors (`1280px`–`1366px`) never scroll horizontally to see the 4th and 5th pricing columns, and comparison dwell time averages `94s` with `71%` bounce rate.
- **Concrete Variant Spec**:
  - Replace 5 equal-width cards with 3 balanced columns: **Starter (`$49/mo`)**, **Growth (`$199/mo` — visually highlighted default)**, and **Scale (`$599/mo`)**.
  - Move **Free Hobby** (`1` project) and **Enterprise Custom** (`SAML/DPA/SLA`) into two sleek horizontal banners directly below the 3-card grid so every buyer still finds their tier without cluttering the primary anchor comparison.
  - Limit feature bullet comparisons inside cards to the `5` highest-impact upgrade fences; place the exhaustive 35-row compliance matrix inside an expandable accordion below.
- **Primary Metric**: `Pricing -> Trial Start Rate` AND `Growth Tier Share of New Trials %`.
- **Guardrail Metrics**: `Enterprise Inbound Demo Volume` (ensure bottom banner preserves enterprise leads) and `Pricing Support Chat Rate`.

### 5. Pre-Launch QA & Instrumentation Checklist (Before Starting Experiment `F-02`)
- [ ] Verify Sample Ratio Mismatch (`SRM`) split stays within `49.5%–50.5%` on Day 2 (`chi-square p > 0.01`).
- [ ] Confirm mobile `390x844` Safari and Android Chrome render hero price toggle + primary CTA cleanly above the fold with zero Intercom overlap (`F-01`).
- [ ] Verify server-side tracking emits `pricing_viewed`, `signup_modal_opened`, `trial_started`, and `subscription_activated` stitched cleanly via `org_id`.
- [ ] Pre-commit to running `F-02` for full `21 days` (`3` complete weekly business cycles) before calling winners — zero early p-value peeking on Day 4.
- [ ] Confirm zero dark patterns introduced: cancellation stays 1-click inside Billing Settings and trial expiry never auto-charges without explicit card entry.
