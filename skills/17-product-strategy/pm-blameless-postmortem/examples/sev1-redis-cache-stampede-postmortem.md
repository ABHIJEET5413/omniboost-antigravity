# Worked Example: Sev-1 Postmortem — Pricing Catalog Cache Stampede Outage

## Input Request
> "Write a blameless postmortem for a 34-minute Sev-1 checkout outage (`2026-06-08 15:10–15:44 UTC`) caused when a global 60-minute Redis TTL expired simultaneously for our pricing catalog key during a flash sale, triggering a thundering herd that saturated PostgreSQL connections and caused 41% of checkout calls to return HTTP 503."

## Frontier-Grade Output (`docs/postmortems/2026-06-08-sev1-pricing-cache-stampede.md`)

```markdown
# Postmortem: Sev-1 Checkout Outage via Pricing Cache Stampede

- **Incident ID**: `INC-2026-041` | **Severity**: `Sev-1` | **DRI**: Checkout Tech Lead
- **Impact Window**: `2026-06-08 15:10 UTC` – `15:44 UTC` (`34 minutes`)
- **Timings**: `TTD: 4m` | `TTA: 2m` | `TTM: 34m` | `TTR: 58m`
- **Quantified Customer Impact**: `18,940` of `46,195` (`41.0%`) `POST /v1/checkout/quote` requests returned HTTP `503` across all US/EU regions; `0` duplicate charges and `0` corrupted ledger rows verified post-recovery.

## 1. Executive Summary
At `15:10 UTC`, the single global Redis cache key `catalog:pricing:v4` expired simultaneously across all 24 API pods during peak promotional traffic (`1,450 RPS`). Because the cache loader lacked single-flight request coalescing and stale-while-revalidate fallback, every pod queried PostgreSQL concurrently with an uncached 4-table join (`~420 ms` each), exhausting the PgBouncer pool (`max_client_conn = 400`) within 18 seconds. Mitigation completed at `15:44 UTC` after responders applied temporary edge rate-shaping, restarted wedged workers, and manually warmed the cache with jittered TTLs.

## 2. Minute-by-Minute Chronology (All Times UTC)
| Time (UTC) | Event & Verifiable Evidence |
| --- | --- |
| `14:10` | Deploy `sha:91b4c2d` ran startup cache pre-warmer setting a fixed `3600s` TTL on `catalog:pricing:v4` (no jitter). |
| `15:10` | Key `catalog:pricing:v4` expired; `~1,400` concurrent API requests missed Redis and hit Postgres simultaneously. |
| `15:11` | PgBouncer active connections pinned at `400/400`; `POST /v1/checkout/quote` p99 jumped `95 ms -> 15,000 ms` (timeout). |
| `15:14` | `TTD (4m)`: PagerDuty fired `checkout_5xx_burn_rate_high`; on-call acknowledged at `15:16 UTC`. |
| `15:21` | Initial hypothesis suspected bad SQL deploy; responders verified `git log` showed zero schema changes since `14:10`. |
| `15:27` | Postgres `pg_stat_activity` inspection revealed `382` identical `SELECT ... FROM price_books JOIN tiers` queries queued. |
| `15:33` | Responders enabled `edge_promo_throttle = 50%` and ran manual cache warm script; stampede continued because pods retried aggressively every `200 ms` without jitter. |
| `15:39` | Responders paused retry loop via config flag `pricing_db_fallback_enabled = false`, pre-warmed `catalog:pricing:v4` with `7200s` TTL, and re-enabled fallback. |
| `15:44` | `TTM (34m)`: Checkout `5xx` dropped `< 0.1%`; `edge_promo_throttle` lifted cleanly at `16:08 UTC` (`TTR: 58m`). |

## 3. Contributing Factors (Multi-Factor Analysis)
1. **Trigger (Synchronized Fixed TTL)**: The deploy warmup script wrote a single monolithic cache key with a uniform `3600s` expiry instead of staggered probabilistic early refresh.
2. **Amplifier #1 (No Single-Flight Coalescing)**: `PricingCache.getOrFetch()` allowed unbounded concurrent DB misses per pod rather than coalescing identical in-flight fetches behind a single lock/promise.
3. **Amplifier #2 (Aggressive Client Retries Without Backoff)**: Checkout frontend retried `503` quotes after `200 ms` fixed delay, multiplying database queue depth by `3x` during saturation.
4. **Mitigation Friction**: No runbook existed for clearing a PgBouncer connection stampede, costing `~13 minutes` during triage.

## 4. What Went Well & Where We Got Lucky
- **Went Well**: Burn-rate alert paged within `4 minutes`; ledger idempotency prevented any double billing during retries.
- **Got Lucky**: Secondary payment webhook worker used a separate DB pool, preventing post-payment fulfillment delays for users who already checked out before `15:10`.

## 5. Systemic Corrective Action Items
| ID | Type | Concrete Engineering Deliverable | Priority | DRI | Due Date |
| --- | --- | --- | --- | --- | --- |
| `ENG-3101` | Prevent | Add single-flight coalescing + stale-while-revalidate (`softTTL=45m, hardTTL=6h`) to `PricingCache` with unit load test | `P0` | Checkout Tech Lead | `2026-06-15` |
| `ENG-3102` | Prevent | Replace fixed `200 ms` checkout frontend retry with jittered exponential backoff (max 2 retries) + circuit breaker | `P0` | Frontend Lead | `2026-06-17` |
| `ENG-3103` | Prevent | Add PgBouncer query timeout (`statement_timeout = 3000ms`) and dedicated read-replica pool for catalog reads | `P1` | Data Infra Lead | `2026-06-24` |
| `ENG-3104` | Detect | Add alert paging when `redis_cache_miss_ratio > 20%` for 2m OR PgBouncer pool utilization `> 75%` | `P1` | SRE On-Call Lead | `2026-06-22` |
| `ENG-3105` | Mitigate | Author & game-day verify `docs/runbooks/db-stampede-shedding.md` with exact cache-warm CLI commands | `P2` | SRE On-Call Lead | `2026-07-01` |
```
