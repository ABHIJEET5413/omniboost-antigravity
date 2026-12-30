---
name: pm-user-feedback-synthesis
category: 17-product-strategy
tags: [user-research, feedback-synthesis, jtbd, interview-coding, voice-of-customer]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Synthesizes raw customer interviews, support tickets, NPS verbatims, and churn notes into evidence-weighted pain themes, Jobs-To-Be-Done (JTBD) clusters, and prioritized opportunity trees without fabricating quotes. Use when distilling qualitative research transcripts or ticket backlogs into product insights. Do not use when running SQL funnel conversion queries (use growth-funnel-analytics), comparing competitor offerings (use pm-competitive-teardown), drafting full Gherkin feature PRDs (use pm-prd-user-stories), or analyzing statistical A/B experiments (use data-ab-testing-statistics).
---

# User Feedback & Qualitative Research Synthesizer

## Pre-Flight Inspection Gate
1. Inspect the exact raw corpus supplied (interview transcripts, Zendesk/Intercom export, GitHub discussions, churn surveys) and record total sample size `N`, date range, and segment mix (plan tier, persona, tenure).
2. Identify sampling bias upfront (e.g., `"80% of tickets came from free-tier users"`, `"Only churned accounts interviewed"`) so leadership does not over-generalize skewed feedback.
3. Separate **observed past behavior** ("I exported to Excel 3 times this week") from **hypothetical future wishes** ("I would totally pay for an AI assistant") before tagging themes.

## Deterministic Execution Protocol
1. **Perform Atomic Evidence Coding**: Tag each discrete user utterance with `(Source ID, Segment, Severity 1–3, Behavior vs. Opinion, Root Pain)` rather than collapsing transcripts into vague impressions.
2. **Cluster by Underlying Job-To-Be-Done (Not Requested UI Widgets)**: Group raw quotes around the underlying workflow obstacle (`"Cannot prove compliance to auditors"`) instead of literal feature requests (`"Add a purple export button"`).
3. **Quantify Theme Frequency, Segment Weight & Revenue/Retention Impact**: Report exact unique-respondent counts (`k / N`, never inflated by one vocal user repeating a complaint 6 times), segment breakdown, and severity weight.
4. **Distinguish High-Confidence Themes From Outliers**: Place findings with `>= 3` independent respondents into **Validated Themes**, isolate single-account requests into **Signals to Monitor**, and explicitly surface **Contradictory Evidence** where segments disagree.
5. **Convert Top Themes Into Opportunity Solution Trees**: Link each validated pain theme to `2–3` candidate solution hypotheses and one cheap validation test (`prototype`, `fake-door`, `concierge`) before committing engineering sprints.

## Quantitative & Structural Guardrails
- `100%` of quoted user verbatims MUST come word-for-word from the provided source text with a traceable citation ID (`[INT-04]`, `[TKT-819]`); NEVER paraphrase and put quotation marks around invented text.
- Always count **unique respondents/accounts (`k / N`)**, NOT raw mention counts, preventing a single loud customer from masquerading as a universal trend.
- Explicitly disclose sample size `N`, collection window, and `>= 2` concrete sampling biases at the top of every synthesis brief.
- Separate **Observed Behavior / Paid Workaround** (high signal) from **Speculative Feature Wish** (low signal) in the evidence table.
- Cap top-level synthesis at `<= 6` actionable themes ranked by `Unique Accounts × Severity` so teams focus rather than drowning in 25 tiny buckets.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Fabricated Verbatim Quotes**: Writing synthetic `"Users said: 'I love how easy this would be'"` quotes that do not exist in the raw notes.
- **Double-Counting Vocal Outliers**: Treating 7 tickets filed by the same frustrated customer as "7 independent customers demanding feature X".
- **Feature-Request Echo Chamber**: Translating `"Give me a faster horse"` verbatim into roadmap tickets without diagnosing the underlying workflow bottleneck.
- **Hiding Disconfirming Evidence**: Ignoring 4 interviewees who said the current workflow is fine just to make a pitch for a pre-decided feature look stronger.
- **Confusing Qualitative Signal With Statistical Significance**: Claiming `"60% of the market wants X"` from `N = 5` interviews instead of reporting `"3 of 5 interviewed SMB admins reported X"`.

## Progressive References & Worked Example
- JTBD coding rubric, evidence-strength ladder, and opportunity tree format: [references/qualitative-synthesis-protocol.md](references/qualitative-synthesis-protocol.md)
- Complete worked example: [examples/onboarding-interviews-synthesis.md](examples/onboarding-interviews-synthesis.md)
