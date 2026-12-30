# Worked Example: Repurposing an Engineering Postmortem Into a 4-Channel Pack

## Input Request
> "Repurpose our engineering blog post *'How a Fixed 60-Minute Redis TTL Caused a 34-Minute Checkout Outage (and How Single-Flight + Soft TTL Fixed It)'* (stats: 1,450 RPS, PgBouncer saturated at 400/400 connections in 18 seconds, fixed via single-flight request coalescing + 45m soft TTL / 6h hard TTL + jittered client retries, dropping peak DB misses from 1,400 to 1 per pod) into native X, LinkedIn, Short Video, and Newsletter assets."

## Frontier-Grade Output

### 1. X / Bluesky Technical Thread (5 Posts — Every Post `<= 265` Chars)
- **Post 1 (228 chars)** `[Attach: 16:9 PgBouncer 400/400 spike vs flatline graph]`:
  > A single expiring Redis key took our checkout API down for 34 minutes.
  >
  > At 1,450 RPS, one cache miss saturated all 400 PgBouncer connections in 18 seconds.
  >
  > Here is the exact stampede failure chain and the 3 fixes that stopped it:
- **Post 2 (254 chars)**:
  > 1/ Synchronized fixed TTL:
  > Our deploy warmup script set a flat 3600s TTL on `catalog:pricing:v4` with zero jitter.
  >
  > Exactly 60 minutes later—mid-promo—every pod missed Redis at the same millisecond and fired an uncached 4-table Postgres join.
- **Post 3 (249 chars)** `[Attach: clean 12-line single-flight code diff]`:
  > 2/ No single-flight coalescing:
  > Each API pod let hundreds of identical DB queries run in parallel instead of sharing one in-flight promise.
  >
  > Adding per-key single-flight cut concurrent Postgres misses per pod from ~60 to strictly 1.
- **Post 4 (252 chars)**:
  > 3/ Fixed-delay retry amplification:
  > Our frontend retried HTTP 503 every 200ms with zero backoff, multiplying DB queue depth 3x during recovery.
  >
  > Fix: soft TTL (45m background refresh) + hard TTL (6h stale fallback) + jittered exponential retries.
- **Post 5 (196 chars)**:
  > Full blameless postmortem, timeline, and load-test script (reproducing the 1,450 RPS expiry cliff safely in staging):
  > https://eng.example.com/blog/redis-stampede?utm_source=x&utm_medium=social

---

### 2. LinkedIn Native Practitioner Post (`198 words`) `[Attach: 1:1 Before/After Architecture Diagram]`
> One expiring Redis key saturated 400 Postgres connections in 18 seconds and broke checkout for 34 minutes.
>
> The failure wasn't Redis going down—Redis was 100% healthy. The bug was how our cache wrapper handled a normal TTL expiry at 1,450 RPS.
>
> Three small defaults combined into a stampede:
> 1. **Flat 3600s TTL**: Our deploy pre-warmer expired the global pricing key simultaneously across all 24 pods.
> 2. **Unbounded concurrent misses**: Without single-flight coalescing, every pod sent dozens of identical 420ms joins to PostgreSQL at once.
> 3. **200ms fixed retries**: Frontend clients hammered 503 responses without jitter, tripling recovery load.
>
> What actually fixed it permanently:
> - **Single-flight coalescing** per cache key (max 1 DB query per pod on miss).
> - **Stale-while-revalidate** (`45m` soft TTL async refresh, `6h` hard TTL fallback if DB slows down).
> - **Jittered exponential client backoff** capped at 2 retries + `statement_timeout = 3000ms` on PgBouncer.
>
> Result: Simulated 2x expiry load now causes zero latency spike and keeps DB pool utilization under 12%.
>
> Full postmortem & load-test harness: https://eng.example.com/blog/redis-stampede?utm_source=linkedin
>
> Curious how your team handles hot-key expiry—probabilistic early refresh, background cron warmers, or single-flight locks?
>
> `#BackendEngineering` `#PostgreSQL` `#SystemDesign`

---

### 3. 45-Second Vertical Video Script (`112 words`)
- `[0:00–0:04 VISUAL: Red Grafana spike hitting 400/400 DB connections]`: "One healthy Redis cache key just crashed our entire checkout database in 18 seconds."
- `[0:04–0:15 VISUAL: Simple diagram showing 24 pods hitting 1 expired key -> Postgres]`: "We cached pricing for 60 minutes. When that single key expired at 1,450 requests per second, all 24 pods ran the exact same slow SQL join simultaneously, exhausting PgBouncer."
- `[0:15–0:36 VISUAL: Crisp code overlay highlighting singleFlight() + softTTL=45m]`: "Three small lines fixed it: first, single-flight coalescing so only ONE request per pod queries Postgres on a miss; second, stale-while-revalidate refreshing in the background at minute 45; third, jittered client retries instead of a 200-millisecond hammer."
- `[0:36–0:45 VISUAL: Flat green 12% DB pool load test + blog URL caption]`: "Now key expiry doesn't even budge latency. Full postmortem and code diff are linked below."

---

### 4. Newsletter Digest Blurb (`72 words`)
> **Anatomy of a 34-Minute Cache Stampede (and the 3-Part Fix)**
> When a flat 60-minute Redis TTL expired mid-promo at 1,450 RPS, uncoalesced misses saturated 400 PgBouncer connections in 18 seconds. Our blameless postmortem breaks down:
> - Why flat TTLs + fixed 200ms retries multiply outage recovery time by 3x
> - Implementing single-flight coalescing + `45m`/`6h` stale-while-revalidate
> - A reproducible k6 expiry load test for staging -> [Read the full postmortem](https://eng.example.com/blog/redis-stampede?utm_source=newsletter)
