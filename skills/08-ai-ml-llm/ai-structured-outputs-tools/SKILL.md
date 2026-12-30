---
name: ai-structured-outputs-tools
category: 08-ai-ml-llm
tags: [structured-outputs, json-schema, tool-calling, pydantic, zod]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces deterministic LLM JSON extraction and tool-calling contracts through
  strict schemas, constrained decoding, bounded repair loops, and pre-execution
  argument guards. Use when defining Pydantic or Zod response schemas with
  additionalProperties false, configuring constrained grammar decoding,
  authoring idempotent function-calling tool definitions with strict enums,
  implementing bounded schema-repair retries, or validating parsed tool
  arguments before side effects. Do not use when designing multi-node stateful
  agent graphs or human-in-the-loop approval loops (use
  ai-agentic-orchestration), building document chunking and hybrid RAG indices
  (use ai-rag-chunking-retrieval), sanitizing untrusted inputs against jailbreaks
  and PII leaks (use ai-guardrails-injection-defense), running offline LLM
  regression evals (use ai-prompt-eval-harnesses), or optimizing tier routing
  and token caching (use ai-llm-cost-latency-routing).
---

# Reliable LLM Structured Outputs & Tool-Calling Contracts

Eliminate malformed JSON crashes, hallucinated enum values, extra untyped keys, silent argument coercion bugs, and non-idempotent side-effect tool executions.

## Pre-Flight Inspection Gate

Audit schema compatibility and downstream side effects before wiring any structured generation or tool registry:

1. **Inspect Model Constrained-Decoding Dialect**: Check whether the target inference engine supports native strict JSON Schema (`strict: true`), grammar/CFG decoding (Outlines/vLLM/llama.cpp), or tool-call forcing, and verify unsupported JSON Schema keywords (`oneOf` vs `anyOf`, `patternProperties`, recursive `$ref`, `minimum`/`maximum`).
2. **Classify Tool Side Effects**: Tag every tool function explicitly as `READ_ONLY`, `IDEMPOTENT_WRITE` (requires an `idempotency_key`), or `IRREVERSIBLE_MUTATION` (must return a dry-run preview or require external confirmation).
3. **Define Failure Semantics**: Decide upfront whether schema failure after bounded retries triggers a typed `StructuredOutputError`, a deterministic fallback payload, or dead-letter queueing—never return raw unparsed text to callers expecting typed objects.

## Deterministic Execution Protocol

Execute in strict order (consult [references/schema-constraints-and-tool-contracts.md](references/schema-constraints-and-tool-contracts.md)):

1. **Author Strict, Flat-First Schemas (Pydantic v2 / Zod)**:
   - Set `ConfigDict(extra="forbid")` in Pydantic or `.strict()` in Zod so compiled JSON Schemas emit `"additionalProperties": false` and list every property under `"required"`.
   - Use explicit string enums (`Literal[...]` / `z.enum([...])`), ISO-8601 date strings, integer minor units for currency (`amount_cents: int`), and nullable fields (`Optional[T]` mapped to `["T", "null"]`) for optional values rather than omitting required keys.
   - Include a concise `reasoning` or `evidence_quote` field *before* the classification/decision field so autoregressive decoding computes rationale prior to committing an enum label.
2. **Enable Constrained Decoding & Deterministic Sampling**:
   - Pass the compiled strict JSON Schema via the provider's native structured output or grammar parameter (`response_format` / `guided_json` / strict tool schema) with `temperature = 0.0` (or `<= 0.1`) and an explicit `max_tokens` ceiling.
3. **Implement Bounded Parse-Validate-Repair Retries (`<= 2` retries)**:
   - Parse raw output strictly (`model_validate_json` / `safeParse`) with **zero regex-scraping heuristics** as primary path.
   - On validation failure, send a minimal repair turn containing only the exact machine validation error list (`path`, `expected`, `received`) and cap retries at `max_retries = 2`; never loop indefinitely.
4. **Harden Tool Specifications for Unambiguous Model Selection**:
   - Write action-oriented tool names (`lookup_invoice_by_id`, never `handle_data`), concise single-purpose descriptions stating *when* and *when not* to invoke, strict parameter enums, and explicit bounds (`limit: 1..50`).
   - Keep active tool count per request `<= 12` to prevent tool-selection accuracy degradation and prompt bloat.
5. **Enforce Pre-Execution Argument & Authorization Validation**:
   - Treat every LLM-emitted tool call as **untrusted external input**: validate against the Pydantic/Zod parameter schema, enforce business invariants (allowlisted IDs, ceiling amounts, SSRF-safe URLs, authenticated `actor_id` injected from server session—never from LLM arguments), and require an `idempotency_key` on write tools.
   - Return structured JSON error envelopes (`{"ok": false, "error_code": "INVALID_DATE_RANGE", "retryable": true, "hint": "..."}`) to the model instead of raw stack traces.

## Quantitative & Structural Guardrails

- **First-Pass Schema Validity**: `>= 98.5%` valid on pass 1 under constrained decoding; `>= 99.8%` valid after at most `2` repair turns.
- **Retry & Token Ceilings**: `max_repair_retries <= 2`; schema nesting depth `<= 4` levels; `<= 12` active tools exposed in any single LLM turn.
- **Zero Untrusted Identity Fields**: `0` tool schemas may accept `user_id`, `tenant_id`, or `role` directly from LLM arguments when those values belong to the authenticated server session.
- **Strict Type Discipline**: `100%` of object nodes emit `"additionalProperties": false`; `100%` of write tools enforce deterministic `idempotency_key` deduplication.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Parsing LLM JSON by slicing between ` ```json ` fences with ad-hoc regexes or calling `eval()`/`ast.literal_eval()` on model text.
- **Strictly Forbidden**: Allowing `"additionalProperties": true` (or default non-strict Pydantic/Zod models) that silently drop or accept hallucinated keys.
- **Strictly Forbidden**: Executing database writes, HTTP POSTs, or shell commands directly from raw `tool_call.arguments` without server-side schema validation and session-bound authorization.
- **Strictly Forbidden**: Passing `user_id`, `org_id`, or `discount_override` as LLM-fillable tool parameters, enabling trivial horizontal privilege escalation.
- **Strictly Forbidden**: Dumping `40+` overloaded tools with vague descriptions into every completion call or retrying invalid JSON in an unbounded `while True:` loop.

## Progressive References & Worked Example

- Strict JSON Schema dialect compatibility, repair protocol, and tool security checklist: [references/schema-constraints-and-tool-contracts.md](references/schema-constraints-and-tool-contracts.md)
- Complete runnable Pydantic v2 + bounded repair + idempotent tool dispatcher: [examples/strict-pydantic-tool-dispatcher.md](examples/strict-pydantic-tool-dispatcher.md)
