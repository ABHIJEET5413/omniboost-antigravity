# Model Cascade Economics, Prefix Caching & Inference SLO Matrix

## 1. Cost & Latency Decomposition Formulas

For a request with $T_{\text{in}}$ input tokens (of which fraction $c \in [0, 1]$ hits KV prefix cache at discount factor $d \in [0.10, 0.50]$) and $T_{\text{out}}$ output tokens:

$$\text{Cost}_{\text{req}} = T_{\text{in}} \cdot \left[(1 - c) \cdot p_{\text{in}} + c \cdot d \cdot p_{\text{in}}\right] + T_{\text{out}} \cdot p_{\text{out}}$$

$$\text{Latency}_{\text{total}} = \text{TTFT}(T_{\text{in}}, c) + T_{\text{out}} \cdot \text{ITL}$$

For a two-tier cascade with escalation probability $e \in [0, 1]$:

$$\text{Cost}_{\text{cascade}} = \text{Cost}_{\text{fast}} + e \cdot \text{Cost}_{\text{frontier}}$$
$$\text{Break-Even Escalation Ceiling}: \quad e_{\max} = 1 - \frac{\text{Cost}_{\text{fast}}}{\text{Cost}_{\text{frontier}}}$$

Example: If `tier-fast` costs `$0.25 / 1k` and `tier-frontier` costs `$4.00 / 1k`, then at $e = 0.20$ escalation, blended cost is `$0.25 + 0.20 * $4.00 = $1.05 / 1k` (**73.8% savings**).

## 2. Routing Strategy Decision Matrix

| Routing Mechanism | Added Latency | Quality Guarantee | Best Operational Fit |
| --- | --- | --- | --- |
| Static Intent Rules / Regex | `< 1 ms` | Exact by rule | Known low-complexity endpoints (extract, tag, summarize) |
| Lightweight Classifier (MiniLM/DeBERTa/LR) | `8–20 ms` | Calibrated ROC-AUC | Upfront routing before first token on heterogeneous chat |
| **Confidence-Gated Cascade** | `0 ms` (hit) / `+TTFT_fast` (escalate) | Highest (verifies actual draft) | Structured extraction, RAG QA, support triage, code review |
| Speculative / Hedged Parallel Race | `0 ms` (lowest p99) | Frontier parity | Ultra-low-SLA voice/trading paths where `2x` spend is acceptable |
| Async Batch Queue | Minutes–Hours | Identical to sync (`50%` off) | Backfills, nightly analytics, bulk labeling, offline evals |

## 3. Escalation Signal Reliability Comparison

| Signal | Compute Cost | Calibration Reliability | Trigger Rule Example |
| --- | --- | --- | --- |
| Deterministic Verifier / Schema Fail | `$0` | **Exact (`1.0`)** | JSON invalid, missing citations, unit test failed -> escalate |
| Token Mean Logprob / Min-Token Logprob | `$0` (from API `logprobs`) | High on classification/extraction | `exp(min_decision_logprob) < 0.78` -> escalate |
| Margin Between Top-1 and Top-2 Class Logprobs | `$0` | Very High on routing/triage | `p_top1 - p_top2 < 0.25` -> escalate |
| Self-Consistency (`2` fast samples disagree) | `2x` fast tier | High on reasoning/math | Sample 1 answer != Sample 2 answer -> escalate |
| Uncalibrated Verbal Confidence ("I am 95% sure") | Extra tokens | **Poor (overconfident)** | Never use alone without empirical calibration curve |

## 4. Prefix KV Cache Structural Layout

```mermaid
flowchart LR
    P1["1. Static System Policy (Frozen >= 1024 tok)"] --> P2["2. Sorted Tool Schemas (Frozen)"]
    P2 --> P3["3. Shared Reference Docs (Versioned)"]
    P3 --> P4["4. Prior Turns (Append-Only)"]
    P4 --> P5["5. Volatile Turn Metadata + User Query"]
```

- **Cache Hit Rule**: Prefix matching stops at the **first differing token**. Moving `Current timestamp: 2026-12-29T17:30Z` from block 1 to block 5 commonly raises cached-input share from `0%` to `82%+` and slashes TTFT by `40%–65%` on long-context prompts.

## 5. Per-Tenant Micro-Dollar Spend Circuit Breaker Tiers

| Spend Utilization (`rolling_24h / daily_cap`) | Automated Action | HTTP / Response Header |
| --- | --- | --- |
| `0% – 79%` | Full cascade routing (`tier-fast` -> `tier-frontier`) | `X-Budget-Tier: normal` |
| `80% – 89%` | Full routing + emit async webhook / Slack budget warning | `X-Budget-Tier: warn-80` |
| `90% – 99%` | Graceful degradation: pin requests to `tier-fast`, cap `max_tokens` by `50%` | `X-Budget-Tier: degraded-fast` |
| `>= 100%` | Hard circuit breaker: reject new completions with cached/fallback response | `HTTP 429`, `Retry-After: <seconds>` |

## 6. Streaming & Token-Cap SLO Targets by Endpoint

| Endpoint Archetype | Max Output Tokens Cap | Target TTFT p95 | Target Total p95 | Preferred Tier |
| --- | --- | --- | --- | --- |
| Intent Classification / Routing | `32` | `<= 250 ms` | `<= 400 ms` | `tier-fast` (`100%`) |
| Grounded RAG Support Answer | `400` | `<= 600 ms` | `<= 3.5 s` | Cascade (`80%` fast / `20%` frontier) |
| Structured Document Extraction | `600` | `<= 800 ms` | `<= 4.5 s` | Cascade (schema/logprob gated) |
| Complex Code Generation / RCA | `1,500` | `<= 1,500 ms` | `<= 18.0 s` | `tier-frontier` (`100%`, streamed) |
