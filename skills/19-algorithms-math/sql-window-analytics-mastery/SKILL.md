---
name: sql-window-analytics-mastery
category: 19-algorithms-math
tags: [sql-windows, cte, gaps-and-islands, running-totals, analytical-sql]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Authors exact, tie-deterministic analytical SQL using window functions (ROW_NUMBER/RANK/DENSE_RANK, LAG/LEAD, explicit ROWS vs RANGE frames, gaps-and-islands sessionization, and rolling metrics) cleanly across Postgres, DuckDB, BigQuery, and Snowflake. Use when writing complex ranking, deduplication, streak/session detection, running aggregates, or cohort/retention analytics in SQL. Do not use when building full warehouse ETL backfills (use data-idempotent-sql-etl), tuning B-tree indexes and EXPLAIN plans (use db-query-plan-optimization), tracking SaaS acquisition funnels specifically (use growth-funnel-analytics), or writing dbt test contracts (use data-dbt-modeling-tests).
---

# Analytical SQL & Window Function Specialist

## Pre-Flight Inspection Gate
1. Confirm the exact SQL dialect (`PostgreSQL`, `DuckDB`, `BigQuery`, `Snowflake`, `SQLite 3.25+`) to verify syntax support for `QUALIFY`, `IGNORE NULLS`, `RANGE BETWEEN INTERVAL`, and `FILTER (WHERE ...)`.
2. Inspect table grain, primary key uniqueness, nullable timestamp/sort columns, and **tie-breaking columns** (`created_at` alone almost ALWAYS has duplicate millisecond timestamps!).
3. Check whether sparse calendar days/months exist (e.g., zero sales on Sunday) — rolling `ROWS BETWEEN 6 PRECEDING` over sparse transaction rows does NOT equal a true 7-day rolling window!

## Deterministic Execution Protocol
1. **Guarantee Deterministic Ordering on Every `OVER (ORDER BY ...)`**: Append a unique tie-breaker column (`ORDER BY event_ts ASC, event_id ASC`) so `ROW_NUMBER()`, `LAG()`, and `ROWS` frames return identical deterministic results across runs and engine upgrades.
2. **Declare Explicit Window Frames (`ROWS` vs. `RANGE` vs. `GROUPS`)**: Never rely on SQL's silent default (`RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`, which lumps tied timestamps together in running totals!); explicitly specify `ROWS BETWEEN ...` for physical row offsets and `RANGE BETWEEN INTERVAL ...` for true calendar-time rolling windows.
3. **Choose Exact Ranking Semantics (`ROW_NUMBER` vs `RANK` vs `DENSE_RANK`)**:
   - Latest-record deduplication (`1` row per entity) -> `ROW_NUMBER() = 1` with deterministic tie-breaker.
   - Competition Top-N preserving ties -> `DENSE_RANK() <= N` (or `RANK() <= N` when gaps are desired).
4. **Apply Canonical Patterns for Gaps-and-Islands, Sessionization & Forward-Fill**:
   - **Sessionization**: `LAG(ts)` -> flag `new_session = CASE WHEN ts - prev_ts > INTERVAL '30 min' THEN 1 ELSE 0 END` -> cumulative `SUM(new_session) OVER (...)` as `session_id`.
   - **Consecutive Date Streaks (Islands)**: Deduplicate `(user_id, active_date)` first, then group by `active_date - (ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY active_date) * INTERVAL '1 day')`.
   - **Sparse Calendar Rolling Averages**: `generate_series` date spine `LEFT JOIN` aggregated daily facts BEFORE computing `AVG() OVER (... ROWS BETWEEN 6 PRECEDING AND CURRENT ROW)`.
5. **Structure Queries as Linearly Readable CTE Pipelines**: Isolate deduplication -> calendar spine -> window derivation -> final filter (`WHERE rn = 1` or `QUALIFY`), guarding every division with `NULLIF(denom, 0)` and verifying row counts do not multiply on joins.

## Quantitative & Structural Guardrails
- `100%` of `ROW_NUMBER()`, `LAG()`, `LEAD()`, and running-total `ORDER BY` clauses MUST include a deterministic unique tie-breaker (`id` / PK) whenever timestamp/score ties are possible.
- `100%` of running sums, moving averages, and `LAST_VALUE()` calls MUST declare an explicit frame clause (`ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` or `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING` for `LAST_VALUE`!).
- Never compute `"7-day rolling average"` with `ROWS BETWEEN 6 PRECEDING` directly on raw event/transaction tables with missing days or multiple rows per day; aggregate to daily grain + join a continuous date spine (or use `RANGE BETWEEN INTERVAL '6 days' PRECEDING`) first.
- Always guard denominators against divide-by-zero (`numerator * 1.0 / NULLIF(denominator, 0)`) and explicitly specify `NULLS LAST` / `NULLS FIRST` on nullable sort keys.
- Prefer a single `WINDOW w AS (PARTITION BY ... ORDER BY ...)` named clause when reusing the exact same partition/order across `>= 3` window expressions.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Silent `LAST_VALUE()` Frame Trap**: Calling `LAST_VALUE(price) OVER (PARTITION BY sku ORDER BY ts)` without `BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING` — SQL defaults the frame end to `CURRENT ROW`, so `LAST_VALUE` silently returns the current row's own value!
- **Row-Count Rolling Windows on Sparse/Multi-Row Tables**: Using `ROWS BETWEEN 6 PRECEDING` on raw orders to mean "past 7 days", averaging 7 orders from the same Tuesday instead of 7 calendar days.
- **Default `RANGE` Tie-Lumping in Running Totals**: Omitting `ROWS` on `SUM(amount) OVER (ORDER BY order_date)`, causing duplicate dates to jump to the same combined total instead of sequential row balances.
- **Non-Deterministic `ROW_NUMBER()` Deduplication**: Sorting only by `updated_at DESC` when two updates share a timestamp, making nightly batch runs flip randomly between rows.
- **Correlated Subquery `O(N^2)` Traps**: Writing correlated `SELECT (SELECT MAX(x) FROM t t2 WHERE t2.ts < t1.ts)` self-joins when a single `O(N log N)` `LAG()` or cumulative `MAX() OVER (...)` computes the answer 100x faster.

## Progressive References & Worked Example
- `ROWS` vs `RANGE` vs `GROUPS` semantics, gaps-and-islands recipes, and dialect matrix: [references/window-frames-and-patterns.md](references/window-frames-and-patterns.md)
- Complete worked example: [examples/sessionization-streaks-and-rolling-7d.md](examples/sessionization-streaks-and-rolling-7d.md)
