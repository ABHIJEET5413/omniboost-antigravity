# Worked Example: Ordered 7-Day PLG Activation Funnel & Channel Segmentation SQL

## Input Request
> "Write production PostgreSQL SQL to compute an ordered, maturity-safe 7-day B2B workspace activation funnel (`account_signed_up` -> `github_app_installed` -> `first_pr_scanned` -> `subscription_activated` within 14d), segmented by acquisition source, plus a Week-0..Week-4 cohort retention query."

## Frontier-Grade Output (`analytics/plg_activation_funnel.sql`)

```sql
-- 1. Ordered, Right-Censoring-Safe B2B Workspace Funnel (14-Day Mature Cohorts)
WITH clean_orgs AS (
  SELECT
    o.org_id,
    o.created_at AS signup_at,
    COALESCE(NULLIF(o.first_touch_utm_source, ''), 'direct_organic') AS channel
  FROM analytics.dim_organizations o
  WHERE o.is_internal = FALSE
    AND o.is_test_account = FALSE
    -- Maturity guard: exclude orgs that have not had a full 14-day window yet
    AND o.created_at >= CURRENT_TIMESTAMP - INTERVAL '74 days'
    AND o.created_at <= CURRENT_TIMESTAMP - INTERVAL '14 days'
),
step_1_install AS (
  SELECT
    c.org_id,
    c.channel,
    c.signup_at,
    MIN(e.occurred_at) AS installed_at
  FROM clean_orgs c
  LEFT JOIN analytics.fct_product_events e
    ON e.org_id = c.org_id
   AND e.event_name = 'github_app_installed'
   AND e.occurred_at >= c.signup_at
   AND e.occurred_at <= c.signup_at + INTERVAL '7 days'
  GROUP BY c.org_id, c.channel, c.signup_at
),
step_2_scan AS (
  SELECT
    s1.*,
    MIN(e.occurred_at) AS first_scan_at
  FROM step_1_install s1
  LEFT JOIN analytics.fct_product_events e
    ON e.org_id = s1.org_id
   AND e.event_name = 'pr_scan_completed'
   AND s1.installed_at IS NOT NULL
   AND e.occurred_at >= s1.installed_at
   AND e.occurred_at <= s1.signup_at + INTERVAL '7 days'
  GROUP BY s1.org_id, s1.channel, s1.signup_at, s1.installed_at
),
step_3_paid AS (
  SELECT
    s2.*,
    MIN(e.occurred_at) AS paid_at
  FROM step_2_scan s2
  LEFT JOIN analytics.fct_product_events e
    ON e.org_id = s2.org_id
   AND e.event_name = 'subscription_activated'
   AND s2.first_scan_at IS NOT NULL
   AND e.occurred_at >= s2.first_scan_at
   AND e.occurred_at <= s2.signup_at + INTERVAL '14 days'
  GROUP BY s2.org_id, s2.channel, s2.signup_at, s2.installed_at, s2.first_scan_at
)
SELECT
  channel,
  COUNT(DISTINCT org_id) AS orgs_signed_up,
  COUNT(DISTINCT CASE WHEN installed_at IS NOT NULL THEN org_id END) AS orgs_installed_7d,
  ROUND(100.0 * COUNT(DISTINCT CASE WHEN installed_at IS NOT NULL THEN org_id END) / NULLIF(COUNT(DISTINCT org_id), 0), 1) AS pct_signup_to_install,
  COUNT(DISTINCT CASE WHEN first_scan_at IS NOT NULL THEN org_id END) AS orgs_scanned_7d,
  ROUND(100.0 * COUNT(DISTINCT CASE WHEN first_scan_at IS NOT NULL THEN org_id END) / NULLIF(COUNT(DISTINCT CASE WHEN installed_at IS NOT NULL THEN org_id END), 0), 1) AS pct_install_to_scan,
  COUNT(DISTINCT CASE WHEN paid_at IS NOT NULL THEN org_id END) AS orgs_paid_14d,
  ROUND(100.0 * COUNT(DISTINCT CASE WHEN paid_at IS NOT NULL THEN org_id END) / NULLIF(COUNT(DISTINCT org_id), 0), 2) AS pct_cumulative_paid
FROM step_3_paid
GROUP BY channel
HAVING COUNT(DISTINCT org_id) >= 30
ORDER BY orgs_signed_up DESC;
```

### Diagnostic Interpretation & Next Actions
1. **Why `HAVING COUNT >= 30`?**: Prevents noisy channels with `2/3` (`66.7%`) conversions from distorting priority rankings.
2. **Checking Hidden Error Leakage**: Join `step_1_install` orgs where `first_scan_at IS NULL` against `analytics.fct_webhook_errors` to quantify what `%` of non-scanners hit GitHub App permission denials (`403`) versus simply having zero open pull requests during Week 1.
3. **Weekly Cohort Retention Companion Check**: Group activated orgs by `DATE_TRUNC('week', first_scan_at)` and compute active ratio at `week_offset IN (0, 1, 2, 4, 8)`, strictly filtering `cohort_week <= DATE_TRUNC('week', CURRENT_DATE) - (week_offset * INTERVAL '1 week')` so immature cohorts never dip artificially.
