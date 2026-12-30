---
name: growth-cro-audit
category: 18-growth-seo-content
tags: [cro, conversion-rate, ux-friction, experimentation, landing-audit]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Audits high-intent web pages (homepages, pricing tables, signup/checkout flows) for conversion friction, trust gaps, cognitive load, and mobile drop-offs, outputting ICE/PIE-prioritized A/B test hypotheses. Use when diagnosing low page conversion rates or building a structured conversion optimization roadmap. Do not use when rewriting copy from scratch without an audit (use growth-landing-copywriting), computing statistical A/B sample sizes or p-values (use data-ab-testing-statistics), writing funnel SQL queries (use growth-funnel-analytics), or auditing visual aesthetics/design tokens (use ui-visual-design-critique).
---

# Conversion Rate Optimization (CRO) Auditor

## Pre-Flight Inspection Gate
1. Inspect the exact live page/flow artifact (HTML/JSX, screenshots on desktop `1440px` AND mobile `390px`, form fields, checkout steps) alongside baseline traffic volume and current conversion rate if available.
2. Verify monthly conversion volume **before** recommending A/B splits: if a page gets `< 300` conversions/month, an A/B test will be underpowered for months — recommend high-confidence UX friction fixes + qualitative session review instead of tiny button-color tests.
3. Identify the single **Primary Conversion Goal** (`trial_started`, `checkout_completed`, `cli_copied`) and secondary micro-conversions (`pricing_viewed`, `form_focused`) so recommendations align with revenue rather than idle clicks.

## Deterministic Execution Protocol
1. **Run the 6-Lens Heuristic Conversion Audit**: Inspect the page systematically across **Value Clarity (5-Second Test)**, **Visual Hierarchy & CTA Prominence**, **Form & Checkout Friction**, **Trust & Anxiety Reducers**, **Mobile Viewport Ergonomics**, and **Page Speed / Rendering Jank**.
2. **Audit Every Form Field & Step With a "Justify or Delete" Tax**: Count total required fields, forced account creations, surprise shipping/tax reveals, and error-recovery traps; flag every non-essential field costing measurable completion %.
3. **Convert Findings Into Falsifiable Experiment Hypotheses**: Format every recommendation strictly as: `"Because [observed evidence/friction], changing [exact element] for [target segment] will increase [primary metric] while guarding [counter-metric], measured over [duration]."`
4. **Score and Sequence by PIE (`Potential × Importance × Ease`)**: Rank `6–10` concrete fixes separating **Ship-Now No-Brainers** (broken mobile CTA, missing validation messages, slow hero asset) from **Controlled A/B Hypotheses** (pricing anchor, trial vs. demo CTA, social proof placement).
5. **Enforce Ethical Dark-Pattern Red Lines**: Reject deceptive countdown timers, pre-checked upsells, hidden cancel buttons, or fake scarcity badges — every lift MUST preserve 30-day retention and zero chargeback spikes.

## Quantitative & Structural Guardrails
- Always inspect BOTH **Desktop (`>= 1280px`)** and **Mobile (`375–390px`)** viewports; flag any primary CTA pushed below the fold on mobile or obscured by sticky cookie/chat widgets.
- Every finding MUST cite an exact page section/selector, severity (`Critical / High / Medium`), observed friction mechanism, and concrete before->after change.
- Cap initial signup/lead forms at `<= 4` required fields unless strict KYC/compliance mandates more; defer company size/role enrichment to progressive post-signup onboarding.
- Never recommend A/B testing minor copy/color tweaks on pages with `< 300` monthly conversions; reserve controlled splits for high-impact structural hypotheses (`>= 10–15%` MDE) or ship obvious defect fixes directly.
- Pair every conversion hypothesis with `>= 1` downstream quality guardrail (`activation %`, `refund %`, `30-day churn`).

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Button-Color Cargo Culting**: Recommending `"Test changing the CTA button from blue to green"` while ignoring a 12-field signup form, missing pricing clarity, and a 5-second LCP stall.
- **Dark-Pattern Conversion Hacks**: Suggesting fake `"Only 2 seats left!"` banners, reset-on-refresh countdown timers, or hidden auto-renew clauses that spike refunds and destroy brand trust.
- **Desktop-Only Blindness**: Auditing only wide desktop screenshots when 55% of paid/social visitors bounce on broken mobile pricing tables.
- **Unprioritized 40-Bullet Laundry Lists**: Dumping 40 subjective nitpicks with zero severity ranking, effort estimate, or primary-metric hypothesis.
- **Optimizing Local Clicks Over Real Revenue**: Making a button misleadingly vague (`"Continue Free"`) to lift clicks by `+20%` while trial activation and paid conversion drop `-15%`.

## Progressive References & Worked Example
- 6-lens CRO heuristic matrix, PIE scoring rubric, and traffic-tier testability guide: [references/cro-heuristic-and-pie-rubric.md](references/cro-heuristic-and-pie-rubric.md)
- Complete worked example: [examples/saas-pricing-checkout-cro-audit.md](examples/saas-pricing-checkout-cro-audit.md)
