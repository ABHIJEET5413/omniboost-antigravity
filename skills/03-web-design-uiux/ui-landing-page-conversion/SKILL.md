---
name: ui-landing-page-conversion
category: 03-web-design-uiux
tags: [conversion-ux, landing-page, above-the-fold, social-proof, pricing-table]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Architects high-converting SaaS and product marketing landing pages engineered for under-5-second
  above-the-fold comprehension, visual product proof, risk-reversal trust anchors, objection-crushing
  comparison grids, and low-friction conversion paths.
  Use when designing SaaS or product landing page UX blueprints, above-the-fold hero value
  propositions, dominant primary conversion CTAs, annotated product demos, social-proof strips,
  pricing tier comparison tables, objection-handling FAQs, or low-friction signup funnels.
  Do not use when structuring logged-in operational analytics dashboards (use ui-dashboard-info-arch),
  engineering mobile-first CSS Grid/Subgrid primitives (use ui-responsive-grid-layout), tuning modular
  type ramps and WOFF2 loading (use ui-typography-hierarchy), auditing multi-field form validation
  mechanics (use ui-forms-validation-ux), or running post-hoc heuristic visual critiques (use
  ui-visual-design-critique).
---

# UI Landing Page Conversion

## Pre-Flight Inspection Gate

Before wireframing sections or coding landing-page markup, lock down the commercial and UX facts:

1. **Extract Single Conversion Objective**: Identify the primary funnel action (e.g., self-serve trial signup, interactive sandbox launch, demo booking) and one secondary low-commitment path (e.g., live demo, docs). Reject pages chasing three competing goals simultaneously.
2. **Audit the 5-Second Above-the-Fold Test**: Inspect the current hero at `1440x900` and `390x844`. Confirm a cold visitor can answer three questions without scrolling: *What is this product?*, *Who gets measurable value?*, and *What happens the second I click the main button?*
3. **Inventory Real Proof Assets**: Gather verifiable artifacts — customer logos with usage context, latency/cost benchmarks, interactive UI screenshots or CLI snippets, security compliance badges (SOC 2 Type II, ISO 27001, GDPR), and attributed quotes with name + role + company.
4. **Identify Top 5 Buyer Objections**: List concrete purchase blockers (migration effort, lock-in, pricing predictability, security review, team onboarding time) so dedicated sections dismantle them before the bottom CTA.

## Deterministic Execution Protocol

Assemble the landing page in a deliberate persuasion cadence where every vertical band earns the scroll to the next:

1. **Band 1 — Above-the-Fold Hero (`<= 680px` desktop height target)**:
   - Top navigation keeps `<= 5` top-level links plus `1` sign-in link and `1` high-contrast CTA button; omit distracting search inputs or sprawling mega-menus.
   - Headline (`<= 10 words`): concrete outcome + audience, never abstract slogans.
   - Subheadline (`18–28 words`): mechanism explaining *how* the product delivers the promise.
   - Action cluster: `1` dominant solid primary CTA with specific verb + friction reducer (`Start Free — No Card Required`) paired with at most `1` ghost secondary CTA (`View Live Sandbox`), plus a micro trust line (`SOC 2 Type II · 2-minute setup`).
   - Immediate visual proof: crisp annotated product UI screenshot, live interactive widget, or syntax-highlighted workflow preview sitting partially or fully inside the initial fold — never generic abstract 3D blobs.
2. **Band 2 — Anchored Social Proof & Metric Strip**:
   - Place monochrome customer logos (`5–7` recognizable marks) paired with `3` verifiable quantitative outcomes (e.g., `42% faster p95 deploys`, `99.99% uptime SLA`, `14,000+ active teams`).
3. **Band 3 — Problem -> Mechanism -> Outcome Sections**:
   - Structure `3` focused alternating workflow bands pairing real product UI callouts with exact operational payoffs (avoid 12-tile icon grids full of thin 6-word blurbs).
4. **Band 4 — Pricing & Comparison Clarity**:
   - Present `3` tiers (Starter / Growth [visually highlighted anchor] / Enterprise) with an accessible Monthly/Annual billing toggle displaying exact `%` savings, transparent unit limits, and a compact competitor/capability matrix (`<= 8` high-signal rows).
5. **Band 5 — Objection-Handling FAQ & Final Risk-Reversed CTA**:
   - Render `5–7` accordion FAQ disclosures addressing migration, billing caps, security, and cancellation using native `<details>/<summary>`.
   - Close with a focused conversion card repeating the core outcome, primary CTA, and zero-risk guarantee.

## Quantitative & Structural Guardrails

| Conversion UX Metric | Mandatory Bound | Verification Signal |
| --- | --- | --- |
| Above-the-Fold Comprehension | Headline (`<= 10` words) + Subhead (`<= 28` words) + Primary CTA + Product Visual visible at `1440x900` | Viewport fold screenshot audit at `1440x900` and `390x844` |
| Header Navigation Links | `<= 5` primary nav links + `1` primary CTA button | DOM count on `header nav a` |
| CTA Visual Dominance | Exactly `1` filled high-contrast primary CTA per viewport band; secondary CTA uses ghost/text style | Visual hierarchy audit confirms zero duplicate solid CTAs competing side-by-side |
| Signup Entry Friction | Inline hero capture asks `<= 1` field (work email) OR single-click OAuth/SSO; zero 8-field forms above the fold | Form field count check inside hero section |
| Hero LCP Media Budget | Hero visual uses `fetchpriority="high"`, explicit `width`/`height`, zero `loading="lazy"`, total image weight `<= 180 KB` | Lighthouse LCP `<= 2.5s` and CLS `<= 0.05` |
| Pricing Tier Count | `3` standard tiers (`<= 4` max), `<= 6` bullet differentiators per tier before expandable matrix | DOM count on `.pricing-card li` |

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Vague Buzzword Hero Headlines**: Opening with *"Reimagine the Future of Modern Workflows"* forces visitors to guess what the product actually does and inflates bounce rate within 5 seconds.
- **Decorative Abstract Blobs Replacing Product Proof**: Filling the hero right column with generic floating gradients or stock handshakes hides the real interface and kills technical buyer trust.
- **Competing Multi-CTA Clusters**: Placing three solid brightly colored buttons (`Start Free`, `Book Demo`, `Watch Video`) side by side induces Hick's Law choice paralysis.
- **Unattributed Fake Testimonials**: Listing quotes from *"John D., CEO"* or fabricated metric claims destroys credibility with informed buyers; every proof block must support real attribution or verifiable benchmark footnotes.
- **Carousel Sliders for Core Value Props**: Auto-rotating hero carousels suffer `< 2%` slide-2 engagement and hide critical positioning text behind timers; stack static high-signal bands vertically.
- **Premature Pop-Up Modals on Initial Paint**: Firing a newsletter discount modal or chat overlay within `5 seconds` of page load obscures the value proposition and triggers immediate tab closure.

## Progressive References & Worked Example

- Read [references/conversion-architecture-wireframe-rubric.md](references/conversion-architecture-wireframe-rubric.md) for the section-by-section conversion wireframe blueprint, CTA microcopy matrix, above-the-fold scoring rubric, and objection-mapping table.
- Read [examples/devtool-saas-landing-page-blueprint.md](examples/devtool-saas-landing-page-blueprint.md) for a complete SaaS developer-tool landing page implementation (hero + interactive proof panel, pricing anchor with annual toggle, comparison grid, `<details>` FAQ, and conversion telemetry checks).
