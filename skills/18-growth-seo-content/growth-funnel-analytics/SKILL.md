---
name: growth-funnel-analytics
category: 18-growth-seo-content
tags: [funnel-analytics, cohort-retention, attribution, activation-sql, drop-off]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Designs strict event tracking plans, SQL cohort retention and ordered-step funnel queries, attribution diagnostics, and drop-off root-cause segmentation to pinpoint where users leak across Acquisition -> Activation -> Retention -> Revenue. Use when instrumenting product funnels, writing ordered-step conversion SQL, or diagnosing cohort retention drops. Do not use when running hypothesis significance tests or p-value power math (use data-ab-testing-statistics), auditing page UI/copy friction qualitatively (use growth-cro-audit), setting strategic North Star KPIs (use pm-kpi-north-star-tree), or tuning PostgreSQL index execution plans (use db-query-plan-optimization).
---

# Funnel, Cohort & Conversion Analytics Engineer

## Pre-Flight Inspection Gate
1. Inspect the raw event schema (`events`, `users`, `workspaces`, `subscriptions`) to verify exact event names, timestamp timezone (`UTC`), identity stitching (`anonymous_id` -> `user_id` -> `org_id`), and bot/internal-user filter flags.
2. Confirm the exact analysis grain (**User-level** vs. **Account/Workspace-level** vs. **Session-level**) before writing a single `COUNT(DISTINCT ...)` — mixing user grain with workspace billing causes severe conversion distortion.
3. Verify event timestamps and conversion window rules (e.g., `"Step B must occur AFTER Step A and within 7 days of signup"`), preventing right-censored immature cohorts from skewing recent week rates.

## Deterministic Execution Protocol
1. **Define a Clean, Typed Tracking Plan (`object_action`)**: Standardize canonical funnel events (`signup_completed`, `onboarding_step_completed`, `core_action_succeeded`, `checkout_started`, `subscription_activated`) with explicit required properties and zero duplicate client/server double-firing.
2. **Build Ordered, Time-Bounded Funnel SQL**: Write deterministic CTE-based funnel queries enforcing strict chronological ordering (`step_2_at >= step_1_at`), fixed conversion windows (`<= signup_at + INTERVAL '7 days'`), and maturity filtering (`signup_at <= CURRENT_TIMESTAMP - INTERVAL '7 days'`).
3. **Compute Cohort Retention Matrices (Classic & Unbounded)**: Produce weekly/monthly retention curves grouped by signup cohort and acquisition channel, excluding incomplete tail buckets so Week-4 drops aren't confused with partial-week data.
4. **Segment the Biggest Leak Across 4 Diagnostic Cuts**: Slice the highest-drop step by **Acquisition Channel**, **Device / OS**, **User Persona / Plan**, and **Time-to-Complete Buckets** (`< 5m`, `5–30m`, `> 24h`) to isolate actionable root causes rather than reporting blended averages.
5. **Quantify Revenue / Activation Opportunity Size**: Rank top funnel leaks by `Monthly Users Entering Step × Recoverable Conversion Lift × Downstream Value` so growth engineering fixes the highest-leverage drop first.

## Quantitative & Structural Guardrails
- `100%` of funnel SQL queries MUST enforce **right-censoring maturity guards** (never divide users who signed up 2 hours ago by a 7-day activation denominator!).
- Every funnel query MUST verify **strict step ordering** (`step_n_ts >= step_{n-1}_ts`) and **identity deduplication** (`COUNT(DISTINCT org_id)` or `user_id` consistently across every step).
- Filter out internal team emails (`@company.com`), QA test flags (`is_internal = false`), and known bot user-agents in the base CTE before any aggregation.
- Report BOTH **Step-to-Step Conversion %** (`Step N / Step N-1`) and **Cumulative Conversion %** (`Step N / Step 1`) alongside raw counts `n` so small-sample fluctuations (`n < 100`) are visibly flagged.
- Always pair conversion lift with **Downstream Retention Check** (verifying that users pushed past Step 2 actually survive to Week 4).

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Immature Right-Censored Cohorts**: Computing 14-day trial-to-paid conversion including trials that started 3 days ago, creating a fake "conversion cliff" every Monday morning.
- **Unordered Funnel Aggregates**: Dividing `COUNT(DISTINCT users who did B)` by `COUNT(DISTINCT users who did A)` without checking whether `B` happened *after* `A` for the *same* cohort, yielding nonsensical `> 100%` rates.
- **Blended Simpson's Paradox Averages**: Celebrating a flat overall `25%` conversion rate while mobile Safari quietly crashed to `3%` after a CSS deploy and desktop rose to `38%`.
- **Client-Only Payment/Activation Tracking**: Relying on browser JS pixels (blocked by 25–40% of developer ad-blockers) for revenue/signup truth instead of authoritative server-side events.
- **Event Taxonomy Sprawl**: Shipping `btnClick1`, `UserSignedUp`, and `signup-done` inconsistently across platforms without a typed schema contract.

## Progressive References & Worked Example
- Tracking plan schema, ordered funnel SQL templates, and retention cohort SQL patterns: [references/funnel-and-cohort-sql-patterns.md](references/funnel-and-cohort-sql-patterns.md)
- Complete worked example: [examples/plg-activation-funnel-audit.md](examples/plg-activation-funnel-audit.md)
