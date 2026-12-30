# Analytical SQL Window Frames, Recipes & Dialect Matrix

## 1. `ROWS` vs. `RANGE` vs. `GROUPS` Frame Semantics
| Frame Mode | Offset Unit | Behavior on Tied `ORDER BY` Keys | Ideal Use Case |
| --- | --- | --- | --- |
| **`ROWS`** | Exact physical rows | Processes each row independently (order needs tie-breaker) | Running ledger balances, `N`-event moving windows, exact row diffs |
| **`RANGE`** | Logical value/interval delta | Includes ALL peer rows with identical `ORDER BY` value | True calendar windows (`RANGE BETWEEN INTERVAL '6 days' PRECEDING AND CURRENT ROW`) |
| **`GROUPS`** | Distinct peer-value groups | Steps across `K` distinct `ORDER BY` values (Postgres 11+, DuckDB) | `"Last 3 distinct trading days"` ignoring weekend gaps |

**Critical Default Reminder**: Whenever `ORDER BY` is present and NO frame clause is written, ANSI SQL defaults to:
`RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`
This is the #1 source of subtle `LAST_VALUE()` bugs and running-total tie jumps!

## 2. Six Canonical Analytical SQL Recipes
| Problem Pattern | Key Window Mechanism | Mandatory Prerequisite Guard |
| --- | --- | --- |
| **Latest-State Deduplication** | `ROW_NUMBER() OVER (PARTITION BY id ORDER BY ts DESC, pk DESC) = 1` | Unique secondary tie-breaker column |
| **30-Min Inactivity Sessionization** | `LAG(ts)` -> `flag = (ts - prev > 30m)` -> `SUM(flag) OVER (...)` | Sort by `(user_id, ts, event_id)` |
| **Consecutive Active-Day Streaks** | `grp = active_date - (ROW_NUMBER() OVER (...) * INTERVAL '1 day')` | Deduplicate to 1 row per `(user_id, active_date)` first! |
| **True 7-Day Rolling Metric** | Daily aggregate -> `LEFT JOIN date_spine` -> `ROWS BETWEEN 6 PRECEDING` | Fill missing zero-activity days with `COALESCE(val, 0)` |
| **Forward-Fill Last Non-Null (LOCF)** | `LAST_VALUE(val IGNORE NULLS)` OR `MAX(val) OVER (PARTITION BY id, non_null_grp)` | Group counter `COUNT(val) OVER (PARTITION BY id ORDER BY ts)` works in ALL SQL engines (even Postgres without `IGNORE NULLS`!) |
| **Period-over-Period Growth (WoW/YoY)** | `LAG(metric, 7) OVER (ORDER BY day)` on dense spine | Never use `LAG(metric, 7)` if calendar dates have gaps! |

## 3. Dialect Feature Compatibility Table
| Feature | PostgreSQL 16 | DuckDB | BigQuery | Snowflake |
| --- | --- | --- | --- | --- |
| `QUALIFY` clause (filter windows directly) | No (use CTE) | Yes | Yes | Yes |
| `IGNORE NULLS` in `LAG`/`LAST_VALUE` | No (use `COUNT(col)` group trick) | Yes | Yes | Yes |
| `RANGE BETWEEN INTERVAL '6 days'` | Yes | Yes | Numeric `UNIX_SECONDS` only | Numeric / Date offset |
| `FILTER (WHERE ...)` on aggregates | Yes | Yes | No (use `CASE WHEN`) | No (use `IFF`/`CASE`) |
| Named `WINDOW w AS (...)` | Yes | Yes | Yes | No |

## 4. Analytical SQL Pre-Run Audit Checklist
- [ ] Every `ROW_NUMBER()`, `LAG()`, `LEAD()`, and running `SUM()` includes a unique tie-breaker in `ORDER BY`.
- [ ] Every `LAST_VALUE()` / `NTH_VALUE()` explicitly declares `BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING`.
- [ ] Every streak/island calculation deduplicates duplicate dates/events BEFORE numbering rows.
- [ ] Every rolling calendar metric handles missing dates via dense spine or `RANGE INTERVAL` (never raw `ROWS` over sparse events).
- [ ] Every ratio uses `NULLIF(denom, 0)` and explicit decimal casting (`1.0 * num`) to avoid integer truncation (`3 / 4 = 0` in Postgres!).
