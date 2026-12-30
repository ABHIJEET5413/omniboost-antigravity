---
name: ai-llm-cost-latency-routing
category: 08-ai-ml-llm
tags: [model-routing, prompt-caching, ttft, latency, finops]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Optimizes LLM inference cost and tail latency through confidence-gated model
  cascades, static prefix and semantic caching, streaming TTFT tuning, and
  per-tenant spend circuit breakers. Use when implementing small-to-frontier
  cascading routers triggered by uncertainty or entropy thresholds, structuring
  prompts for KV prefix cache hits, tuning streaming Time-To-First-Token (TTFT)
  and Inter-Token Latency (ITL), capping max output tokens by intent class, or
  enforcing per-tenant rolling dollar budgets. Do not use when quantizing local
  weights to GGUF/AWQ/EXL2 for vLLM or llama.cpp hosting (use
  ai-local-quantization-inference), sizing GPU training VRAM for LoRA
  fine-tuning (use ml-pytorch-hf-lora-vram), designing multi-turn stateful agent
  graphs and HITL gates (use ai-agentic-orchestration), building structured JSON
  repair loops (use ai-structured-outputs-tools), or engineering cloud FinOps
  for non-LLM Kubernetes/database fleets (use ops-finops-cost-optimization).
---

# LLM Cost, Tail Latency & Tier-Cascade Routing

Slash LLM unit inference spend by `50%–85%` and hold streaming TTFT under SLA without sacrificing answer quality on hard queries through calibrated model cascades, prefix KV caching, and tenant spend governance.

## Pre-Flight Inspection Gate

Profile traffic shape and real cost drivers before introducing routers or caches:

1. **Instrument Baseline Token & Latency Distribution**: Capture `p50`/`p95`/`p99` for input tokens, output tokens, **TTFT** (Time-To-First-Token), **ITL** (Inter-Token Latency), total request duration, and blended `USD / 1,000 requests` broken down by endpoint/intent.
2. **Audit Prompt Prefix Mutability**: Inspect system prompts, tool schemas, and few-shot blocks for dynamic values (timestamps, request UUIDs, user names) injected near the top—a single mutating byte at token `12` invalidates `100%` of downstream KV prefix cache hits.
3. **Measure Difficulty Skew**: Evaluate a `200`-query production sample on a fast small tier (`$0.10–$0.40/M`) vs. frontier tier (`$3–$15/M`); cascading only pays off when `>= 60%` of queries achieve quality parity on the fast tier.

## Deterministic Execution Protocol

Apply these six optimizations in order (consult [references/cascade-routing-caching-and-slo-matrix.md](references/cascade-routing-caching-and-slo-matrix.md)):

1. **Restructure Prompts for Prefix KV Cache Hits**:
   - Order prompt blocks strictly from most static to most volatile: `(1) Static System Rules -> (2) Frozen Tool Definitions -> (3) Shared Corpus/Schema Docs -> (4) Conversation History -> (5) Dynamic User Input & Timestamp`.
   - Keep static cacheable prefixes `>= 1,024` tokens (minimum threshold for most KV prefix caches) and pin exact tool ordering deterministically (`sort_keys=True`).
2. **Layer Exact & High-Precision Semantic Caching**:
   - Check an **exact hash cache** `(model_tier, prompt_version, sha256(normalized_input))` first (`< 5 ms`, `$0`).
   - Only enable **embedding semantic caching** for idempotent, non-personalized FAQ/classification traffic with strict cosine similarity `>= 0.96`, mandatory `tenant_id` namespace isolation, and bounded TTL (`<= 24h`) invalidated on prompt/knowledge updates.
3. **Implement Confidence-Gated Model Cascading**:
   - Route incoming traffic through a lightweight fast tier first (`tier-fast`) unless a pre-router rule detects high-risk/high-complexity signals (e.g., long legal diff, multi-file refactor, VIP escalation).
   - Escalate to `tier-frontier` only when `tier-fast` triggers a calibrated uncertainty signal: mean logprob confidence `< tau_conf`, schema/verifier check failure, or explicit self-abstain/escalation flag.
   - Calibrate escalation thresholds so `70%–85%` of traffic resolves at `tier-fast`, holding blended quality within `<= 1.0%` of all-frontier while cutting blended cost by `>= 60%`.
4. **Optimize Streaming TTFT & Cap Output Verbosity**:
   - Enable Server-Sent Events (SSE) token streaming for all interactive UI paths so users perceive first token in `<= 600 ms` rather than waiting `8–15s` for full completion.
   - Set intent-specific `max_tokens` caps (e.g., `64` for classifiers, `350` for summaries, `1,200` for code diffs) because output tokens typically cost `3x–5x` more than input tokens and dominate total wall-clock latency (`total_latency ≈ TTFT + output_tokens * ITL`).
5. **Offload Asynchronous Work to Batch APIs**:
   - Route non-interactive workloads (nightly tagging, bulk extraction, eval backfills, digest emails) to async `50%`-discounted batch endpoints with dead-letter retry queues instead of synchronous online pools.
6. **Enforce Per-Tenant Spend & Rate Circuit Breakers**:
   - Track real-time token spend in an atomic rolling-window counter (Redis Lua/INCRBYFLOAT in integer micro-dollars) keyed by `tenant_id`: soft alert at `80%`, automatic downgrade to `tier-fast` at `90%`, and HTTP `429` (`Retry-After`) hard block at `100%` daily/monthly budget.

## Quantitative & Structural Guardrails

- **Interactive Streaming SLO**: Fast-tier TTFT `p95 <= 600 ms`, frontier-tier TTFT `p95 <= 1,800 ms`, ITL `p95 <= 45 ms/token`.
- **Prefix Cache Hit Rate**: `>= 75%` cached input token ratio on repeated multi-turn or template-heavy endpoints after static-first reordering.
- **Cascade Economics**: Escalation rate bounded between `10%–30%` on balanced traffic; blended quality delta vs. all-frontier `>= -1.0%` verified via paired evals.
- **Zero Cross-Tenant Cache Bleed**: `100%` of exact and semantic cache keys MUST include `tenant_id`, `acl_hash`, and `prompt_version`; semantic similarity threshold `>= 0.96`.
- **Accounting Precision**: Store spend ledgers in integer **micro-dollars** (`1 USD = 1_000_000 micro_usd`) to eliminate floating-point drift across millions of calls.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Placing current timestamps, trace IDs, or user session IDs at the top of the system prompt, destroying KV prefix cache hits on every call.
- **Strictly Forbidden**: Running a heavy LLM call as the pre-router classifier when a deterministic rule, linear/DeBERTa classifier (`< 15 ms`), or fast-tier confidence cascade achieves lower latency and cost.
- **Strictly Forbidden**: Sharing a global semantic cache across tenants or deploying semantic cache thresholds `< 0.92` on personalized/transactional queries (returning User A's data to User B).
- **Strictly Forbidden**: Omitting `max_tokens` on production completions, allowing degenerate repetition loops to bill `16,384` output tokens on a single request.
- **Strictly Forbidden**: Enforcing spend limits via delayed hourly billing exports instead of atomic in-flight micro-dollar reservation and settlement.

## Progressive References & Worked Example

- Cascade math, prefix-cache layout, TTFT/ITL latency decomposition, and tenant FinOps policy: [references/cascade-routing-caching-and-slo-matrix.md](references/cascade-routing-caching-and-slo-matrix.md)
- Complete runnable confidence-cascade router with prefix hashing and atomic micro-dollar tenant breaker: [examples/confidence-cascade-router-service.md](examples/confidence-cascade-router-service.md)
