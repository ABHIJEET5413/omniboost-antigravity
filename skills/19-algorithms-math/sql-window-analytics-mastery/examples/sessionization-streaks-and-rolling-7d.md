# Worked Example: Sessionization, Consecutive Streaks & Sparse-Safe 7-Day Rolling Revenue in PostgreSQL

## Input Request
> "Given `events(event_id, user_id, occurred_at)` and `orders(order_id, paid_at, amount_cents)` in PostgreSQL 16, write clean, tie-deterministic analytical SQL computing: (1) 30-minute inactivity sessions, (2) each user's longest consecutive active-day streak, and (3) a true 7-day rolling revenue average that properly handles days with zero orders."

## Frontier-Grade Output (`analytics/window_patterns_pg16.sql`)

```sql
-- ============================================================================
-- 1. 30-Minute Inactivity Sessionization (Deterministic Tie-Breaking)
-- ============================================================================
WITH ordered_events AS (
  SELECT
    event_id,
    user_id,
    occurred_at,
    LAG(occurred_at) OVER (
      PARTITION BY user_id
      ORDER BY occurred_at ASC, event_id ASC
    ) AS prev_occurred_at
  FROM events
),
session_flags AS (
  SELECT
    event_id,
    user_id,
    occurred_at,
    CASE
      WHEN prev_occurred_at IS NULL
        OR occurred_at - prev_occurred_at > INTERVAL '30 minutes'
      THEN 1
      ELSE 0
    END AS is_new_session
  FROM ordered_events
),
sessionized AS (
  SELECT
    event_id,
    user_id,
    occurred_at,
    SUM(is_new_session) OVER (
      PARTITION BY user_id
      ORDER BY occurred_at ASC, event_id ASC
      ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
    ) AS user_session_seq
  FROM session_flags
)
SELECT
  user_id,
  user_session_seq,
  MIN(occurred_at) AS session_start_at,
  MAX(occurred_at) AS session_end_at,
  COUNT(*) AS events_in_session,
  EXTRACT(EPOCH FROM (MAX(occurred_at) - MIN(occurred_at)))::INTEGER AS duration_seconds
FROM sessionized
GROUP BY user_id, user_session_seq;

-- ============================================================================
-- 2. Longest Consecutive Active-Day Streak per User (Gaps & Islands)
-- ============================================================================
WITH distinct_user_days AS (
  -- Mandatory dedup: multiple events on the same day must collapse to 1 row first
  SELECT DISTINCT
    user_id,
    (occurred_at AT TIME ZONE 'UTC')::DATE AS active_day
  FROM events
),
island_keys AS (
  SELECT
    user_id,
    active_day,
    active_day - (
      ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY active_day ASC) * INTERVAL '1 day'
    ) AS streak_island_key
  FROM distinct_user_days
),
streaks AS (
  SELECT
    user_id,
    MIN(active_day) AS streak_start,
    MAX(active_day) AS streak_end,
    COUNT(*) AS streak_days
  FROM island_keys
  GROUP BY user_id, streak_island_key
),
ranked_streaks AS (
  SELECT
    user_id,
    streak_start,
    streak_end,
    streak_days,
    ROW_NUMBER() OVER (
      PARTITION BY user_id
      ORDER BY streak_days DESC, streak_end DESC
    ) AS rn
  FROM streaks
)
SELECT user_id, streak_start, streak_end, streak_days AS longest_streak_days
FROM ranked_streaks
WHERE rn = 1;

-- ============================================================================
-- 3. Sparse-Safe True 7-Day Rolling Revenue Average (Calendar Spine + Explicit Frame)
-- ============================================================================
WITH daily_orders AS (
  SELECT
    (paid_at AT TIME ZONE 'UTC')::DATE AS rev_date,
    SUM(amount_cents) AS daily_revenue_cents
  FROM orders
  GROUP BY 1
),
bounds AS (
  SELECT MIN(rev_date) AS min_day, MAX(rev_date) AS max_day FROM daily_orders
),
calendar_spine AS (
  SELECT generate_series(min_day, max_day, INTERVAL '1 day')::DATE AS rev_date
  FROM bounds
),
dense_daily AS (
  SELECT
    c.rev_date,
    COALESCE(d.daily_revenue_cents, 0) AS daily_revenue_cents
  FROM calendar_spine c
  LEFT JOIN daily_orders d ON d.rev_date = c.rev_date
)
SELECT
  rev_date,
  daily_revenue_cents,
  ROUND(
    AVG(daily_revenue_cents) OVER (
      ORDER BY rev_date ASC
      ROWS BETWEEN 6 PRECEDING AND CURRENT ROW
    ),
    2
  ) AS rolling_7d_avg_cents,
  COUNT(*) OVER (
    ORDER BY rev_date ASC
    ROWS BETWEEN 6 PRECEDING AND CURRENT ROW
  ) AS days_in_window
FROM dense_daily
ORDER BY rev_date ASC;
```
