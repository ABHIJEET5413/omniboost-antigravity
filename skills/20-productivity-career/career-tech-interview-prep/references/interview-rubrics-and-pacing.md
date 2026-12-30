# Technical Interview Pacing, Estimation & Level Calibration Reference

## 1. Back-of-the-Envelope Powers-of-10 Cheat Sheet
Memorize these 8 rounded anchors so capacity math takes `< 3 minutes`:
| Constant | Exact / Practical Anchor | Quick Use |
| --- | --- | --- |
| Seconds per day | `86,400 ~= 10^5` sec (`2.5e6`/mo, `3e7`/yr) | `100M req/day ~= 1,000 avg QPS` (`3,000` peak) |
| Peak-to-Average Multiplier | `2x–3x` typical (`5x–10x` flash events) | Always size caches/DBs for peak QPS |
| RAM vs SSD vs Network | L1 `1 ns` \| RAM `100 ns` \| SSD `100 us` \| Same-AZ Net `0.5 ms` \| Cross-Region `50–150 ms` | Justify cache vs DB vs multi-region tradeoffs |
| Single Postgres Primary | `~5k–15k` simple writes/sec, `~30k+` indexed reads/sec, `1–4 TB` comfortable single node | Proves when you do NOT need premature sharding! |
| Single Redis Node | `~80k–100k` ops/sec, `64–256 GB` RAM | Sizes hot-key cache and rate-limit throughput |
| Typical Row / Payload | Metadata row `~0.5–1 KB` \| Tweet/Event `~1 KB` \| Compressed Image `~200 KB` \| 1-min 1080p Video `~50 MB` | `100M` rows × `1 KB` = `100 GB` (`500 GB` over 5 yrs) |

## 2. Hiring Level Calibration Matrix (L3 -> L6)
| Signal Axis | L3 (New Grad) | L4 (Mid-Level) | L5 (Senior) | L6 (Staff) |
| --- | --- | --- | --- | --- |
| **DSA Coding** | Solves optimal cleanly with minor hint; catches basic edge cases | Optimal without hints; clean modular code + thorough self-trace | Optimal + proactively handles scale, concurrency, API ergonomics | Connects algorithm choices to production memory/CPU realities |
| **System Design** | Basic working web + DB + cache components | Solid API, schema, indexes, caching, async queues | Drives round proactively; deep-dives bottlenecks, consistency, failures | Aligns multi-team org tradeoffs, migrations, cost & operational simplicity |
| **Behavioral (STAR)** | Clear ownership of tasks; learns fast from feedback | Owns features end-to-end; navigates peer disagreements cleanly | Resolves ambiguity, influences cross-team tradeoffs, prevents repeat failures | Shapes org strategy, mentors seniors, balances short-term vs multi-year risk |

## 3. Six Reusable Behavioral STAR Story Slots
Prepare exactly `6` crisp real stories (`2–3` min each) that flexibly answer `90%` of behavioral prompts:
1. **Hardest Technical Problem / Ambiguity**: Undefined root cause or scaling bottleneck you diagnosed systematically.
2. **Productive Disagreement / Influence Without Authority**: Disagreed with a peer/PM/lead using data/prototypes, reached alignment cleanly.
3. **Mistake, Outage, or Missed Deadline**: Honest accountability (zero blaming teammates!) + concrete systemic fix preventing recurrence.
4. **High-Stakes Tradeoff Under Tight Deadline**: Deliberate scope cut + tech debt tracked & paid down later.
5. **Cross-Team Collaboration / Unblocking Others**: Unstuck a dependent team or resolved misaligned API contracts.
6. **Mentorship / Raising Engineering Bar**: Code review culture, automated tooling, or onboarding a teammate effectively.

## 4. DSA Coding 5-Step Verbal Protocol
1. **Clarify (`0–5m`)**: Bounds (`N`, negatives, duplicates), mutability, return format on ties/empty input.
2. **Approach (`5–12m`)**: State brute-force Big-O in 20s -> pivot cleanly to optimal invariant + time/space complexity -> confirm alignment before writing code.
3. **Code (`12–32m`)**: Meaningful variable names, helper decomposition, zero pseudo-code hand-waving.
4. **Trace (`32–40m`)**: Walk through normal case + 2 edge cases updating a compact variable table line by line.
5. **Extend (`40–45m`)**: Answer streaming/concurrency/memory follow-ups calmly.
