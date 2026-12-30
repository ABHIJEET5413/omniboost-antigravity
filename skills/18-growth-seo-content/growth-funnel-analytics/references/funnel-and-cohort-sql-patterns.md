# Funnel Analytics, Event Taxonomy & Cohort Retention SQL Reference

## 1. Canonical Event Naming & Property Contract
Follow strict `object_past_tense_verb` (`snake_case`) naming with explicit authoritative emission source:
| Event Name | Authoritative Source | Required Properties | Identity Grain |
| --- | --- | --- | --- |
| `account_signed_up` | Backend API | `signup_method`, `utm_source`, `utm_campaign`, `plan_intent` | `user_id`, `org_id` |
| `integration_connected` | Backend OAuth callback | `provider`, `repo_count`, `setup_seconds` | `org_id` |
| `core_action_completed` | Backend worker/API | `action_type`, `duration_ms`, `result_status` | `org_id`, `user_id` |
| `checkout_started` | Backend Stripe session | `target_tier`, `billing_cycle`, `seat_count` | `org_id` |
| `subscription_activated` | Stripe Webhook (server) | `tier`, `mrr_cents`, `billing_cycle`, `trial_days_elapsed` | `org_id` |

## 2. Five Classic Funnel Measurement Traps & Mechanical Fixes
| Measurement Trap | Distortion Caused | Mandatory SQL Guardrail |
| --- | --- | --- |
| **Right-Censored Cohorts** | Recent week conversion artificially collapses | `WHERE signup_at <= NOW() - INTERVAL '7 days'` (match window!) |
| **Out-of-Order Steps** | Users triggering Step 3 before Step 2 inflate ratios | `MIN(CASE WHEN event='step_2' AND ts >= s1.ts THEN ts END)` |
| **Grain Mismatch** | 10 users inside 1 org count as 10 conversions vs 1 paid org | Standardize `org_id` across ALL CTEs for B2B funnels |
| **Ad-Blocker Skew** | Client pixels drop 30% of developer traffic | Emit all core activation & billing milestones server-side |
| **Internal QA Pollution** | Staging/employee tests skew early-stage funnels by 20% | Centralize `dim_clean_orgs` excluding test domains & flags |

## 3. Diagnostic Drop-Off Segmentation Checklist
When Step `K` loses `> 35%` of entrants, slice that exact step across all 4 dimensions before proposing solutions:
1. **Device / Browser / OS**: Catches broken mobile layouts, Safari OAuth cookie blocking, or OS-specific CLI failures.
2. **Acquisition Source (`utm_source` / Referrer)**: Distinguishes low-intent paid/social clickers from high-intent organic docs visitors.
3. **Org Size / Persona**: Exposes enterprise IT-permission gates vs. solo developer friction.
4. **Latency / Error Correlation**: Join funnel step drop-offs against backend `4xx`/`5xx` and p95 latency logs inside the same 10-minute session window.

## 4. Cohort Retention Calculation Definitions
Choose and document the exact retention formula explicitly:
- **Classic (N-Day/N-Week) Retention**: `%` of Cohort `W0` performing `core_action` specifically during Week `N` (`DATE_TRUNC('week', event_at) = cohort_week + N weeks`). Best for recurring daily/weekly tools.
- **Unbounded (Rolling) Retention**: `%` of Cohort `W0` performing `core_action` on **or after** Day `N`. Best for infrequent workflows (monthly invoicing, quarterly tax).
- **Resurrection vs. Retained**: Separate *Consecutively Active* from *Returned After 30d Gap* so churn isn't masked by periodic blast-email spikes.

## 5. Funnel Opportunity Sizing Formula
Prioritize growth engineering tickets objectively using expected incremental monthly impact:
- `Incremental Activations/Mo = Monthly Entrants at Step K × (Benchmark Target % - Current %) × Downstream Paid Conversion %`
- Focus first on the earliest high-volume step where a concrete technical or UX error correlates with drop-off.
