---
name: growth-landing-copywriting
category: 18-growth-seo-content
tags: [copywriting, landing-page, value-proposition, conversion-copy, messaging]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Writes sharp, concrete landing-page copy (above-the-fold value propositions, proof blocks, objection-handling sections, and CTA microcopy) grounded in buyer pain and verifiable outcomes rather than empty AI hype. Use when drafting or rewriting homepage heroes, feature landing pages, or comparison pages. Do not use when designing visual grid layouts or CSS components (use ui-landing-page-conversion), diagnosing funnel drop-off and UX friction (use growth-cro-audit), setting brand voice guidelines globally (use growth-brand-voice-guide), or configuring HTML SEO meta tags (use growth-technical-seo-metadata).
---

# Conversion Landing Copywriter

## Pre-Flight Inspection Gate
1. Collect core messaging inputs before drafting: exact target reader (`persona + stack/role`), primary broken status quo, concrete product mechanism, verified proof points (numbers, quotes, benchmarks), and single primary CTA action.
2. Flag every unverified claim (customer count, latency savings, ROI percentage, testimonial) with `[VERIFY METRIC]` instead of fabricating fake statistics or social proof.
3. Determine visitor awareness stage (`Problem-Aware`, `Solution-Aware`, `Product-Aware`) so the hero opens at the exact level of specificity the reader brings from search or referral traffic.

## Deterministic Execution Protocol
1. **Pass the 5-Second Above-the-Fold Clarity Test**: Write a hero triplet — **Headline (`<= 10` words)** stating concrete outcome + mechanism, **Subheadline (`<= 28` words)** specifying who it is for and how it works, and **Primary CTA (`2–4` words)** naming the exact next action plus 1 friction-reducing microcopy line (`"Free CLI • No credit card"`).
2. **Agitate the Specific Current Pain (Without Melodrama)**: Describe the exact workflow failure the buyer experienced last week using their own vocabulary (`"14-minute CI lockouts"`, `"manual CSV reconciliation"`) rather than abstract corporate slogans.
3. **Pair Every Feature With an Observable Outcome**: Structure feature blocks strictly as `Specific Mechanism -> Concrete Result -> Proof Artifact` (terminal output, metric delta, or short workflow contrast).
4. **Pre-Empt the Top 4 Buyer Objections Inline**: Address security/privacy, integration effort, pricing transparency, and switching/lock-in directly before the bottom CTA rather than hiding answers in a buried FAQ.
5. **Run a Ruthless Cliché & Specificity Edit Pass**: Cut every banned buzzword (`"revolutionize"`, `"supercharge"`, `"seamlessly"`, `"unlock"`, `"game-changing"`, `"AI-powered platform"`), tighten passive voice into active verbs, and verify mobile viewport scannability.

## Quantitative & Structural Guardrails
- Hero `<h1>` MUST stay `<= 10` words (max `65` characters) and name either the **concrete job done** or the **measurable before->after delta** — NEVER an abstract tagline like `"The Future of Work"`.
- Hero subheadline MUST stay `<= 28` words (`<= 175` characters) and clearly identify the target persona and concrete delivery format (`CLI`, `GitHub Action`, `API`, `browser extension`).
- Every section body paragraph MUST stay `<= 3` lines (`<= 45` words) to preserve scannability on both desktop and mobile viewports.
- CTA button copy MUST use concrete first-step action verbs (`"Install CLI Free"`, `"Run 60-Second Audit"`, `"Start 14-Day Trial"`) paired with a low-friction sub-caption — NEVER vague `"Learn More"` or `"Submit"` on primary CTAs.
- `0` banned AI fluff clichés (`delve`, `supercharge`, `unleash`, `elevate`, `seamless`, `next-generation`, `cutting-edge`, `revolutionize`).

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Clever Mystery Headlines**: Writing cryptic wordplay (`"Build Without Boundaries"`) where a visitor leaves in 4 seconds still unsure what the software actually does.
- **Invented Social Proof**: Making up `"Trusted by 10,000+ teams"` or synthetic quotes from `"Sarah K., CTO at Acme"` when zero real quotes were supplied.
- **Feature-Soup Laundry Lists**: Listing 18 internal module names without explaining why a busy buyer should care or what pain disappears.
- **Single-Size-Fits-All Copy**: Trying to address Fortune 500 CISOs, indie students, and marketers in the same hero paragraph, resonating with none of them.
- **High-Friction Mystery CTAs**: Putting `"Book a Demo"` as the only button on a `$29/mo` developer tool with zero live screenshot, pricing cue, or self-serve preview.

## Progressive References & Worked Example
- Above-the-fold formulas, cliché purge table, and objection-handling wireframes: [references/landing-copy-formulas.md](references/landing-copy-formulas.md)
- Complete worked example: [examples/devtool-landing-page-copy.md](examples/devtool-landing-page-copy.md)
