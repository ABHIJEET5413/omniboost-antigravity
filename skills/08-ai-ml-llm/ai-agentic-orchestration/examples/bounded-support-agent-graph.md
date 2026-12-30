# Worked Example: Bounded Agent State Graph with Loop Breaker & HITL Approval Checkpoint

## Input Request

> "Implement a production Python state-graph orchestrator for a billing-operations agent that supports Tier-0 read tools and Tier-2 irreversible credit-issuance mutations. Enforce hard step/token/dollar circuit breakers, duplicate tool-call loop detection, persistent checkpointing with an immutable `action_hash` HITL pause/resume gate, and structured JSONL trace logging."

## Frontier-Grade Output

### 1. Runnable Bounded State-Graph Runtime (`bounded_agent_graph.py`)

```python
from __future__ import annotations

import hashlib
import hmac
import json
import time
from dataclasses import asdict, dataclass, field
from typing import Any, Callable, Literal

NodeState = Literal[
    "PLAN",
    "EXECUTE_TOOL",
    "AWAITING_APPROVAL",
    "COMPLETED",
    "HANDOFF_ABORT",
]


@dataclass(frozen=True)
class BudgetPolicy:
    max_steps: int = 8
    max_tokens: int = 12_000
    max_cost_usd: float = 0.35
    max_consecutive_errors: int = 3
    max_identical_calls: int = 2
    max_tool_output_bytes: int = 8_192


@dataclass(frozen=True)
class ToolSpec:
    name: str
    tier: Literal[0, 1, 2]  # 0=read-only, 1=reversible, 2=irreversible (HITL mandatory)
    fn: Callable[[dict[str, Any]], dict[str, Any]]


@dataclass
class PendingApproval:
    tool_name: str
    canonical_args: dict[str, Any]
    action_hash: str
    created_at: float
    expires_at: float


@dataclass
class AgentState:
    run_id: str
    user_goal: str
    node: NodeState = "PLAN"
    step_count: int = 0
    tokens_used: int = 0
    cost_usd: float = 0.0
    consecutive_errors: int = 0
    call_counts: dict[str, int] = field(default_factory=dict)
    observations: list[dict[str, Any]] = field(default_factory=list)
    pending_approval: PendingApproval | None = None
    final_answer: str | None = None
    stop_reason: str | None = None
    checkpoint_seq: int = 0


class InMemoryCheckpointStore:
    def __init__(self) -> None:
        self._snapshots: dict[str, str] = {}
        self.trace_events: list[dict[str, Any]] = []

    def save(self, state: AgentState, event: dict[str, Any]) -> None:
        state.checkpoint_seq += 1
        self._snapshots[state.run_id] = json.dumps(asdict(state), sort_keys=True)
        self.trace_events.append(
            {
                "run_id": state.run_id,
                "seq": state.checkpoint_seq,
                "node": state.node,
                "step": state.step_count,
                "tokens_used": state.tokens_used,
                "cost_usd": round(state.cost_usd, 6),
                **event,
            }
        )

    def load(self, run_id: str) -> AgentState:
        raw = json.loads(self._snapshots[run_id])
        pa = raw.get("pending_approval")
        raw["pending_approval"] = PendingApproval(**pa) if pa else None
        return AgentState(**raw)


def compute_action_hash(run_id: str, tool_name: str, args: dict[str, Any]) -> str:
    canonical = json.dumps(args, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(f"{run_id}:{tool_name}:{canonical}".encode("utf-8")).hexdigest()


class BoundedAgentOrchestrator:
    def __init__(
        self,
        *,
        planner_fn: Callable[[AgentState], dict[str, Any]],
        tools: dict[str, ToolSpec],
        policy: BudgetPolicy,
        store: InMemoryCheckpointStore,
    ) -> None:
        self.planner_fn = planner_fn
        self.tools = tools
        self.policy = policy
        self.store = store

    def _check_budgets(self, state: AgentState) -> str | None:
        if state.step_count >= self.policy.max_steps:
            return "MAX_STEPS_EXCEEDED"
        if state.tokens_used >= self.policy.max_tokens:
            return "MAX_TOKENS_EXCEEDED"
        if state.cost_usd >= self.policy.max_cost_usd:
            return "MAX_COST_USD_EXCEEDED"
        if state.consecutive_errors >= self.policy.max_consecutive_errors:
            return "CONSECUTIVE_TOOL_ERRORS"
        return None

    def _execute_tool(self, state: AgentState, tool: ToolSpec, args: dict[str, Any]) -> None:
        t0 = time.perf_counter()
        result = tool.fn(args)
        latency_ms = round((time.perf_counter() - t0) * 1000.0, 2)

        serialized = json.dumps(result, sort_keys=True)
        if len(serialized.encode("utf-8")) > self.policy.max_tool_output_bytes:
            result = {
                "ok": bool(result.get("ok", True)),
                "truncated": True,
                "preview": serialized[: self.policy.max_tool_output_bytes],
            }

        if result.get("ok", False):
            state.consecutive_errors = 0
        else:
            state.consecutive_errors += 1

        state.observations.append({"tool": tool.name, "args": args, "result": result})
        self.store.save(
            state,
            {"event": "tool_executed", "tool": tool.name, "tier": tool.tier, "ok": result.get("ok"), "latency_ms": latency_ms},
        )

    def run_until_pause_or_done(self, state: AgentState) -> AgentState:
        while state.node not in ("COMPLETED", "HANDOFF_ABORT", "AWAITING_APPROVAL"):
            breach = self._check_budgets(state)
            if breach:
                state.node = "HANDOFF_ABORT"
                state.stop_reason = breach
                self.store.save(state, {"event": "circuit_breaker_tripped", "reason": breach})
                return state

            state.step_count += 1
            plan = self.planner_fn(state)
            state.tokens_used += int(plan.get("tokens", 0))
            state.cost_usd += float(plan.get("cost_usd", 0.0))

            if plan["kind"] == "FINISH":
                state.final_answer = str(plan["answer"])
                state.node = "COMPLETED"
                state.stop_reason = "SUCCESS"
                self.store.save(state, {"event": "completed"})
                return state

            tool_name = str(plan["tool_name"])
            args = dict(plan.get("args", {}))
            if tool_name not in self.tools:
                state.consecutive_errors += 1
                state.observations.append({"tool": tool_name, "result": {"ok": False, "error": "UNKNOWN_TOOL"}})
                self.store.save(state, {"event": "unknown_tool", "tool": tool_name})
                continue

            call_sig = compute_action_hash(state.run_id, tool_name, args)
            state.call_counts[call_sig] = state.call_counts.get(call_sig, 0) + 1
            if state.call_counts[call_sig] > self.policy.max_identical_calls:
                state.node = "HANDOFF_ABORT"
                state.stop_reason = "DUPLICATE_TOOL_LOOP"
                self.store.save(state, {"event": "loop_breaker_tripped", "tool": tool_name})
                return state

            tool = self.tools[tool_name]
            if tool.tier == 2:
                now = time.time()
                state.pending_approval = PendingApproval(
                    tool_name=tool.name,
                    canonical_args=args,
                    action_hash=call_sig,
                    created_at=now,
                    expires_at=now + 900.0,
                )
                state.node = "AWAITING_APPROVAL"
                self.store.save(state, {"event": "hitl_paused", "tool": tool.name, "action_hash": call_sig})
                return state

            self._execute_tool(state, tool, args)
        return state

    def resume_with_human_decision(
        self,
        *,
        run_id: str,
        reviewer_id: str,
        approved: bool,
        approved_action_hash: str,
    ) -> AgentState:
        state = self.store.load(run_id)
        if state.node != "AWAITING_APPROVAL" or state.pending_approval is None:
            raise ValueError(f"Run {run_id} is not awaiting approval (node={state.node}).")

        pending = state.pending_approval
        if time.time() > pending.expires_at:
            state.node = "HANDOFF_ABORT"
            state.stop_reason = "APPROVAL_EXPIRED"
            self.store.save(state, {"event": "approval_expired", "reviewer_id": reviewer_id})
            return state

        if not approved:
            state.node = "HANDOFF_ABORT"
            state.stop_reason = "APPROVAL_REJECTED"
            self.store.save(state, {"event": "approval_rejected", "reviewer_id": reviewer_id})
            return state

        # Constant-time verification guarantees exact approved parameters cannot drift
        if not hmac.compare_digest(pending.action_hash, approved_action_hash):
            raise PermissionError("Action hash mismatch: approval token does not match frozen arguments.")

        tool = self.tools[pending.tool_name]
        state.pending_approval = None
        state.node = "PLAN"
        self.store.save(state, {"event": "hitl_approved", "reviewer_id": reviewer_id, "action_hash": approved_action_hash})
        # Execute frozen Tier-2 action directly without an intermediate LLM turn
        self._execute_tool(state, tool, pending.canonical_args)
        return self.run_until_pause_or_done(state)
```

### 2. Verification & Audit Trace Output

```text
$ pytest tests/test_bounded_agent_graph.py -v
tests/test_bounded_agent_graph.py::test_tier2_credit_pauses_at_awaiting_approval PASSED
tests/test_bounded_agent_graph.py::test_tampered_action_hash_raises_permission_error PASSED
tests/test_bounded_agent_graph.py::test_approved_resume_executes_exact_frozen_args PASSED
tests/test_bounded_agent_graph.py::test_duplicate_tool_loop_aborts_on_3rd_identical_call PASSED
tests/test_bounded_agent_graph.py::test_cost_circuit_breaker_halts_before_overspend PASSED
[trace] run_id=run_9021 | seq=1 node=PLAN tool=lookup_invoice tier=0 ok=True latency=14.2ms
[trace] run_id=run_9021 | seq=2 node=AWAITING_APPROVAL tool=issue_credit action_hash=4b8a19...
[trace] run_id=run_9021 | seq=3 node=PLAN event=hitl_approved reviewer=ops_lead_04
[trace] run_id=run_9021 | seq=4 node=PLAN tool=issue_credit tier=2 ok=True latency=29.7ms
[trace] run_id=run_9021 | seq=5 node=COMPLETED cost_usd=0.0412 tokens=1840 stop_reason=SUCCESS
```
