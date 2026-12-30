---
name: growth-brand-voice-guide
category: 18-growth-seo-content
tags: [brand-voice, tone-matrix, style-guide, messaging-pillars, editorial]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Establishes concrete brand voice and tone guidelines, vocabulary allow/deny lists, "We Are X, Not Y" calibration anchors, situational tone shifts, and before/after rewrite examples so human writers and AI agents produce consistent copy across docs, UI, email, and social. Use when creating a brand style guide, unifying inconsistent product messaging, or auditing copy against voice rules. Do not use when drafting a single landing page without a brand charter (use growth-landing-copywriting), repurposing blog posts to social threads (use growth-social-content-repurpose), building visual color/type tokens (use ui-design-system-tokens), or writing API specs (use doc-openapi-sdk-reference).
---

# Brand Voice & Editorial Style Guide Architect

## Pre-Flight Inspection Gate
1. Inspect existing product surfaces (website hero, CLI/UI error messages, docs intro, release notes, support replies) to diagnose actual voice inconsistencies rather than writing abstract corporate adjectives in a vacuum.
2. Confirm primary audience profile (e.g., skeptical senior engineers vs. busy SMB ops managers vs. university students) and brand archetype boundaries (peer craftsperson, pragmatic guide, witty challenger, authoritative institution).
3. Collect product-specific canonical terminology (capitalization of feature names, exact product pronouns, banned competitor buzzwords, legal/compliance phrasing constraints).

## Deterministic Execution Protocol
1. **Define 3–4 Balanced "This, Not That" Voice Pillars**: Pair every positive voice attribute with its dangerous over-correction boundary (e.g., `"Direct, not brusque"`, `"Technical, not jargon-bloated"`, `"Witty, not try-hard"`) so writers know exactly where the guardrail sits.
2. **Build a Situational Tone Modulation Matrix**: Distinguish immutable **Voice** (consistent personality) from adaptive **Tone** (emotional calibration) across 6 concrete contexts: *Marketing Hero*, *Technical Docs*, *UI Error Message*, *Incident Status Update*, *Onboarding Email*, and *Social Post*.
3. **Publish Concrete Vocabulary Rules (Use / Avoid Dictionary)**: Specify exact capitalization, punctuation conventions (Oxford comma, em-dash, sentence-case headings), banned AI/corporate buzzwords, and canonical product glossary terms.
4. **Supply Side-by-Side Before/After Rewrite Proofs**: Demonstrate the voice guide in action across at least `5` real copy surfaces (hero, CLI/UI error, empty state, release note, incident apology) showing `Off-Brand -> On-Brand` transformations with 1-line explanations.
5. **Distill a Compact AI/Editor Prompt Card (`<= 25` Lines)**: Provide a copy-paste editorial rubric that any human editor or AI coding/writing agent can run as a final lint pass over draft copy.

## Quantitative & Structural Guardrails
- Cap core Voice Pillars strictly at `3–4` attributes; `>= 6` competing adjectives ("bold, playful, authoritative, empathetic, minimalist, luxurious") contradict each other and are impossible to apply.
- Every Voice Pillar MUST include BOTH a `"We Are..."` definition AND a `"We Are NOT..."` over-correction boundary plus a concrete 1-sentence example.
- Situational Tone Matrix MUST cover `>= 5` distinct surfaces — explicitly including **Error States** and **Outage/Apology** (where forced humor is strictly prohibited!).
- Vocabulary deny-list MUST contain `>= 10` concrete banned clichés paired with preferred plain-English replacements.
- Style guide MUST stay scannable (`<= 180` lines) so engineers, PMs, and writers actually consult it during PR and content reviews.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Generic Adjective Soup**: Writing `"Our brand is innovative, trustworthy, customer-centric, and passionate"` — meaningless platitudes that fit every company on earth and guide zero word choices.
- **Tone-Deaf Humor in Failure States**: Encouraging quirky jokes (`"Oopsie! Our hamsters stopped running!"`) inside checkout failures, data-loss warnings, or production outage banners.
- **Rulebook Without Rewrites**: Defining abstract principles without concrete `Before -> After` examples showing exactly how sentences change.
- **Unenforced Formatting Drift**: Leaving capitalization (`API Key` vs `API key`), heading case, number formatting (`5 min` vs `five minutes`), and exclamation-mark limits unspecified.
- **Confusing Voice With Tone**: Treating voice as swinging wildly between stiff legal jargon in docs and hyperactive emoji hype on social media.

## Progressive References & Worked Example
- Voice-vs-tone calibration grid, formatting mechanics, and editorial lint rubric: [references/brand-voice-and-tone-system.md](references/brand-voice-and-tone-system.md)
- Complete worked example: [examples/devtools-brand-voice-charter.md](examples/devtools-brand-voice-charter.md)
