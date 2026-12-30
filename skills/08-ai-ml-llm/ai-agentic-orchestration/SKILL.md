---
name: ai-agentic-orchestration
category: 08-ai-ml-llm
tags: [ai-agents, state-graph, hitl, sandboxing, observability]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Designs bounded, fault-tolerant multi-step agent state graphs with hard
  step/token/spend ceilings, isolated tool sandboxes, human-in-the-loop
  approvals, and resumable trace checkpoints. Use when modeling agentic
  workflows as explicit finite state graphs instead of unbounded while-loops,
  enforcing step/token/dollar circuit breakers, sandboxing code or browser tool
  execution, wiring human-in-the-loop approval interrupts before destructive
  mutations, or persisting resumable execution traces. Do not use when defining
  single-turn JSON Schema extraction or individual tool parameter validators
  (use ai-structured-outputs-tools), building hybrid vector-BM25 retrieval
  pipelines (use ai-rag-chunking-retrieval), choosing cheap-to-frontier model
  routing cascades or prompt prefix caches (use ai-llm-cost-latency-routing),
  hardening prompt-injection classifiers and output DLP filters (use
  ai-guardrails-injection-defense), or running batch offline prompt benchmarks
  (use ai-prompt-eval-harnesses).
---

# Bounded Multi-Step AI Agent & State-Graph Orchestration

Prevent infinite tool-calling loops, runaway API bills, unapproved destructive side effects, and opaque agent crashes through explicit finite state graphs, sandboxing, HITL checkpoints, and deterministic traces.

## Pre-Flight Inspection Gate

Evaluate autonomy requirements before choosing an agentic architecture:

1. **Test the Deterministic Workflow Rule**: Confirm whether a fixed DAG / single prompt chain already solves the task reliably; introduce autonomous tool selection *only* for steps whose branch path genuinely depends on runtime observations.
2. **Inventory Action Blast Radius**: Classify every reachable tool into **Tier 0 (Read-only)**, **Tier 1 (Reversible draft/staging write)**, or **Tier 2 (Irreversible external mutation: payments, deletes, prod deploys, external emails)** to map mandatory human-in-the-loop (HITL) pause nodes.
3. **Lock Hard Budget Envelopes**: Define non-negotiable per-run caps—`max_steps`, `max_tool_calls`, `max_wall_seconds`, `max_total_tokens`, and `max_cost_usd`—before writing graph edges.

## Deterministic Execution Protocol

Build agent runtimes following this six-part architecture (consult [references/state-graph-budgets-and-hitl-patterns.md](references/state-graph-budgets-and-hitl-patterns.md)):

1. **Model Execution as an Explicit Typed State Graph**:
   - Define a strongly typed, serializable `AgentState` (`run_id`, `current_node`, `step_count`, `tokens_used`, `cost_usd`, `messages`, `tool_history`, `pending_approval`, `terminal_status`) and explicit transition edges rather than an unconstrained `while not done:` ReAct loop.
   - Include explicit `VERIFY`, `RECOVER`, `AWAITING_APPROVAL`, and `TERMINATED_BUDGET` states with deterministic transition guards.
2. **Enforce Multi-Dimensional Budget & Loop Circuit Breakers**:
   - Check `step_count < max_steps`, `tokens_used < max_tokens`, `cost_usd < max_cost_usd`, and `elapsed < max_wall_seconds` **before every node transition**.
   - Detect stalled cycles via a rolling signature window: if the exact `(tool_name, canonical_args_hash)` repeats `>= 2` times or consecutive tool errors exceed `3`, short-circuit to `FALLBACK_HANDOFF` with partial findings instead of burning remaining tokens.
3. **Isolate High-Risk Tool Execution in Ephemeral Sandboxes**:
   - Execute generated code, shell commands, or headless browser tasks strictly inside ephemeral containers/microVMs (non-root user, read-only rootfs, `--network=none` unless allowlisted, CPU/RAM/PID cgroups, hard per-tool timeout `<= 15s`, stdout/stderr truncated to `<= 16 KB`).
4. **Insert Interruptible Human-in-the-Loop (HITL) Approval Gates**:
   - Whenever the planner selects a Tier 2 irreversible action, serialize graph state to durable storage (`checkpoint_id`), transition to `AWAITING_APPROVAL`, and present a structured diff/preview (exact parameters, target resource, blast radius) to an authorized reviewer.
   - Resume strictly upon cryptographic/authenticated approval token matching the exact `action_hash`—never re-prompt the LLM between approval and execution so parameters cannot mutate post-approval!
5. **Persist Checkpointed, Replayable Execution Traces**:
   - Write an append-only event ledger per transition (`trace_id`, `step_idx`, `node`, `prompt_tokens`, `completion_tokens`, `latency_ms`, `tool_name`, `args_hash`, `outcome_code`) enabling mid-run resumption after worker restarts and offline deterministic replay.
6. **Prune Context Window Deterministically**:
   - Compact verbose raw tool payloads older than `2` turns into bounded summaries (`<= 400` tokens) while keeping raw payloads stored by reference ID so long runs never overflow context windows or degrade attention.

## Quantitative & Structural Guardrails

- **Default Run Ceilings**: `max_steps <= 12`, `max_consecutive_tool_errors <= 3`, `max_identical_tool_calls <= 2`, `per_tool_timeout <= 15s`, and hard `max_cost_usd` configured per tier (e.g., `<= $0.50` standard support, `<= $3.00` deep engineering).
- **Zero Unapproved Tier-2 Mutations**: `100%` of irreversible write actions require a persisted `AWAITING_APPROVAL` checkpoint and exact `action_hash` match on resume.
- **Sandbox Containment**: `0` untrusted code/shell tool calls executed on the host orchestrator process; max tool stdout returned into LLM context `<= 16 KB`.
- **100% Trace & Resume Durability**: Every state transition checkpoints to persistent storage (`checkpoint_version` monotonically incremented) so process crash loses at most `1` in-flight step.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Unbounded `while True:` ReAct loops lacking hard `max_steps`, `max_tokens`, `max_cost_usd`, and duplicate-call loop detectors.
- **Strictly Forbidden**: Granting an autonomous agent direct production DB write credentials, root shell access, or unrestricted outbound network access on the orchestrator host.
- **Strictly Forbidden**: Allowing the LLM to re-generate or modify action arguments *after* a human reviewer clicked "Approve" on a preview.
- **Strictly Forbidden**: Spawning recursive multi-agent swarms (`Agent A -> Agent B -> Agent C -> Agent A`) without a shared global budget ledger and max delegation depth (`<= 2`).
- **Strictly Forbidden**: Dumping raw megabyte HTTP responses or stack traces straight into agent message history without truncation and secret scrubbing.

## Progressive References & Worked Example

- State-graph topology catalog, budget circuit breakers, sandbox flags, and HITL resume protocol: [references/state-graph-budgets-and-hitl-patterns.md](references/state-graph-budgets-and-hitl-patterns.md)
- Complete runnable bounded state-graph agent with loop breaker, HITL `action_hash` checkpoint & replay log: [examples/bounded-support-agent-graph.md](examples/bounded-support-agent-graph.md)
