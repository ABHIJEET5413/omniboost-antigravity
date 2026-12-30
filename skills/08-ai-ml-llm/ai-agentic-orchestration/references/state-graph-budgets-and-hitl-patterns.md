# Agentic State Graphs, Budget Circuit Breakers & HITL Checkpoint Playbook

## 1. Workflow vs. Agentic Pattern Selection Table

Choose the simplest topology that satisfies runtime uncertainty—every added degree of freedom multiplies failure states:

| Pattern | Control Flow | Max Steps | Failure Containment | Appropriate Use Case |
| --- | --- | --- | --- | --- |
| Deterministic Chain / DAG | Static code edges | Fixed `2–5` | Very High | Extraction -> Validation -> DB Write |
| Router + Specialist Nodes | 1 classification branch -> static sub-DAG | Fixed `2–6` | High | Ticket triage (Billing vs. Tech vs. Legal) |
| Bounded Tool State Graph | Planner <-> Tool Executor <-> Verifier | Hard cap `<= 12` | High (with breakers) | Diagnostic investigation, multi-source research |
| Supervisor + Bounded Workers | Depth `<= 2`, shared budget ledger | Global cap `<= 20` | Medium | Parallel read-only sub-tasks merged by synthesizer |
| Unbounded Autonomous Swarm | Open-ended agent-to-agent chat | Unbounded | **Unacceptable** | **Banned in production** |

## 2. Canonical Bounded State-Graph Topology

```mermaid
stateDiagram-v2
    [*] --> INTAKE
    INTAKE --> PLAN: "budget_ok"
    PLAN --> EXECUTE_READ_TOOL: "tier0_tool"
    PLAN --> AWAITING_APPROVAL: "tier2_mutation"
    PLAN --> VERIFY: "final_draft"
    EXECUTE_READ_TOOL --> PLAN: "obs_ok_and_budget_ok"
    EXECUTE_READ_TOOL --> HANDOFF_ABORT: "loop_or_budget_tripped"
    AWAITING_APPROVAL --> EXECUTE_MUTATION: "approved_hash_match"
    AWAITING_APPROVAL --> HANDOFF_ABORT: "rejected_or_expired"
    EXECUTE_MUTATION --> VERIFY: "mutation_ok"
    VERIFY --> COMPLETED: "checks_pass"
    VERIFY --> PLAN: "retry_under_cap"
    COMPLETED --> [*]
    HANDOFF_ABORT --> [*]
```

## 3. Five Mandatory Runtime Circuit Breakers

| Breaker | Trigger Condition | Immediate Transition | Logged Diagnostic Field |
| --- | --- | --- | --- |
| Step Ceiling | `state.step_count >= max_steps` | `HANDOFF_ABORT` | `stop_reason = "MAX_STEPS_EXCEEDED"` |
| Token / Spend Ceiling | `tokens_used >= max_tokens` or `cost_usd >= max_cost_usd` | `HANDOFF_ABORT` | `stop_reason = "BUDGET_EXCEEDED"` |
| Wall-Clock SLA | `now - started_at >= max_wall_seconds` | `HANDOFF_ABORT` | `stop_reason = "WALL_TIMEOUT"` |
| Duplicate Call Loop | Same `(tool_name, sha256(canonical_args))` invoked `>= 2` times | Inject corrective nudge once, then `HANDOFF_ABORT` | `stop_reason = "DUPLICATE_TOOL_LOOP"` |
| Error Streak | `>= 3` consecutive tool calls return `ok=false` | `HANDOFF_ABORT` | `stop_reason = "CONSECUTIVE_TOOL_ERRORS"` |

## 4. Sandboxing Specification for Code & Shell Tools

When an agent executes dynamic code, SQL, or browser actions, isolate the execution environment strictly:

| Isolation Layer | Required Flag / Control | Rationale |
| --- | --- | --- |
| Compute / Process | Ephemeral container (`--rm`, `--pids-limit=64`, `--cpus=1.0`, `--memory=512m`) | Blocks fork bombs and host memory exhaustion |
| Filesystem | `--read-only`, `--tmpfs /tmp:rw,noexec,nosuid,size=64m`, non-root UID `65532` | Prevents binary drops and host filesystem traversal |
| Network | `--network=none` (default) or explicit egress proxy allowlist | Prevents SSRF to cloud metadata `169.254.169.254` and data exfiltration |
| Credentials | Zero host env vars mounted; inject scoped short-lived tokens (`TTL <= 300s`) only | Eliminates accidental credential echo into agent traces |
| Output Cap | Hard timeout `<= 15s`; truncate stdout/stderr to `16,384` bytes + byte-count footer | Prevents context-window blowout and OOM in orchestrator |

## 5. Human-in-the-Loop (HITL) Interrupt & Immutable Resume Contract

1. **Freeze Exact Payload**: Before pausing, canonicalize the planned Tier-2 tool call (`json.dumps(args, sort_keys=True)`) and compute `action_hash = sha256(f"{run_id}:{tool_name}:{canonical_args}")`.
2. **Persist Checkpoint**: Atomically write `(run_id, checkpoint_seq, state_json, action_hash, expires_at)` to PostgreSQL/Redis with a strict approval TTL (e.g., `15 minutes` or `24 hours`).
3. **Deterministic Resume**: When the reviewer submits `(run_id, decision, reviewer_id, approved_hash)`:
   - Verify reviewer RBAC authorization and `now < expires_at`.
   - Assert `approved_hash == checkpoint.action_hash` using constant-time comparison (`hmac.compare_digest`).
   - Execute the exact frozen `(tool_name, canonical_args)` directly—bypassing any extra LLM planning call—and record `reviewer_id` inside the audit trail.

## 6. Structured OpenTelemetry Trace Attributes per Step

Emit one span per graph transition carrying:
`agent.run_id`, `agent.node`, `agent.step_index`, `agent.budget_remaining_usd`, `llm.model`, `llm.input_tokens`, `llm.output_tokens`, `tool.name`, `tool.tier`, `tool.latency_ms`, `tool.status`, and `checkpoint.seq`.
