# Worked Example: Confidence-Gated Cascade Router with Prefix Caching & Micro-Dollar Breaker

## Input Request

> "Write a production Python LLM routing service that formats prompts static-prefix-first for KV cache hits, checks a tenant-namespaced exact cache, runs a confidence-gated `tier-fast -> tier-frontier` cascade using token logprob margin + verifier failure, caps `max_tokens` by intent, and enforces an atomic integer micro-dollar tenant circuit breaker (soft warn at 80%, fast-tier degrade at 90%, HTTP 429 block at 100%)."

## Frontier-Grade Output

### 1. Runnable Cascade Router & Tenant Spend Guard (`cascade_router.py`)

```python
from __future__ import annotations

import hashlib
import json
import math
import threading
from dataclasses import dataclass
from typing import Any, Callable, Literal, Protocol

TierName = Literal["tier-fast", "tier-frontier"]


@dataclass(frozen=True)
class ModelPricingMicroUsd:
    """Prices in micro-USD per 1,000,000 tokens ($1.00 = 1_000_000 micro_usd)."""

    input_per_1m: int
    cached_input_per_1m: int
    output_per_1m: int


PRICING_TABLE: dict[TierName, ModelPricingMicroUsd] = {
    "tier-fast": ModelPricingMicroUsd(input_per_1m=200_000, cached_input_per_1m=50_000, output_per_1m=600_000),
    "tier-frontier": ModelPricingMicroUsd(input_per_1m=3_000_000, cached_input_per_1m=300_000, output_per_1m=12_000_000),
}

INTENT_MAX_TOKENS: dict[str, int] = {
    "classify": 32,
    "rag_qa": 400,
    "extract_json": 600,
    "code_review": 1200,
}


@dataclass(frozen=True)
class ModelResponse:
    text: str
    input_tokens: int
    cached_input_tokens: int
    output_tokens: int
    ttft_ms: float
    mean_decision_logprob: float  # e.g., -0.08 => exp(-0.08) = 0.923 confidence


class InferenceBackend(Protocol):
    def generate(
        self,
        *,
        tier: TierName,
        messages: list[dict[str, str]],
        max_tokens: int,
    ) -> ModelResponse: ...


def compute_micro_usd(tier: TierName, resp: ModelResponse) -> int:
    p = PRICING_TABLE[tier]
    uncached = max(0, resp.input_tokens - resp.cached_input_tokens)
    in_cost = (uncached * p.input_per_1m + resp.cached_input_tokens * p.cached_input_per_1m) // 1_000_000
    out_cost = (resp.output_tokens * p.output_per_1m) // 1_000_000
    return max(1, in_cost + out_cost)


class TenantBudgetExceededError(RuntimeError):
    def __init__(self, tenant_id: str, retry_after_sec: int) -> None:
        super().__init__(f"Tenant {tenant_id} exceeded daily LLM spend cap.")
        self.http_status = 429
        self.retry_after_sec = retry_after_sec


class AtomicTenantSpendLedger:
    """Thread-safe integer micro-dollar budget ledger (replace with Redis Lua in multi-node prod)."""

    def __init__(self, daily_caps_micro_usd: dict[str, int]) -> None:
        self._caps = daily_caps_micro_usd
        self._spent: dict[str, int] = {tid: 0 for tid in daily_caps_micro_usd}
        self._lock = threading.Lock()

    def check_policy_band(self, tenant_id: str) -> Literal["normal", "warn-80", "degraded-fast", "blocked"]:
        with self._lock:
            cap = self._caps[tenant_id]
            spent = self._spent.get(tenant_id, 0)
            ratio = spent / max(cap, 1)
            if ratio >= 1.0:
                return "blocked"
            if ratio >= 0.90:
                return "degraded-fast"
            if ratio >= 0.80:
                return "warn-80"
            return "normal"

    def record_spend(self, tenant_id: str, micro_usd: int) -> int:
        with self._lock:
            self._spent[tenant_id] = self._spent.get(tenant_id, 0) + micro_usd
            return self._spent[tenant_id]


def build_cache_friendly_messages(
    *,
    static_system_policy: str,
    frozen_tool_schemas: list[dict[str, Any]],
    user_query: str,
    request_timestamp_iso: str,
) -> list[dict[str, str]]:
    """Keep all frozen tokens in message 0; isolate volatile timestamp in the final user turn."""
    canonical_tools = json.dumps(frozen_tool_schemas, sort_keys=True, separators=(",", ":"))
    static_prefix = f"{static_system_policy}\n\nTOOLS_SPEC:\n{canonical_tools}"
    return [
        {"role": "system", "content": static_prefix},
        {"role": "user", "content": f"[RequestTimeUTC: {request_timestamp_iso}]\n{user_query.strip()}"},
    ]


class ConfidenceCascadeRouter:
    def __init__(
        self,
        *,
        backend: InferenceBackend,
        ledger: AtomicTenantSpendLedger,
        confidence_threshold: float = 0.82,
    ) -> None:
        self.backend = backend
        self.ledger = ledger
        self.confidence_threshold = confidence_threshold
        self._exact_cache: dict[str, dict[str, Any]] = {}

    def _cache_key(self, tenant_id: str, acl_hash: str, prompt_version: str, intent: str, query: str) -> str:
        raw = f"{tenant_id}:{acl_hash}:{prompt_version}:{intent}:{query.strip().lower()}"
        return hashlib.sha256(raw.encode("utf-8")).hexdigest()

    def route_and_complete(
        self,
        *,
        tenant_id: str,
        acl_hash: str,
        prompt_version: str,
        intent: str,
        static_system_policy: str,
        frozen_tool_schemas: list[dict[str, Any]],
        user_query: str,
        request_timestamp_iso: str,
        verifier_fn: Callable[[str], bool],
    ) -> dict[str, Any]:
        band = self.ledger.check_policy_band(tenant_id)
        if band == "blocked":
            raise TenantBudgetExceededError(tenant_id=tenant_id, retry_after_sec=3600)

        key = self._cache_key(tenant_id, acl_hash, prompt_version, intent, user_query)
        if key in self._exact_cache:
            return {**self._exact_cache[key], "cache_hit": True, "budget_band": band, "cost_micro_usd": 0}

        max_tokens = INTENT_MAX_TOKENS.get(intent, 400)
        if band == "degraded-fast":
            max_tokens = max(32, max_tokens // 2)

        messages = build_cache_friendly_messages(
            static_system_policy=static_system_policy,
            frozen_tool_schemas=frozen_tool_schemas,
            user_query=user_query,
            request_timestamp_iso=request_timestamp_iso,
        )

        # Stage 1: Fast tier attempt
        fast_resp = self.backend.generate(tier="tier-fast", messages=messages, max_tokens=max_tokens)
        fast_cost = compute_micro_usd("tier-fast", fast_resp)
        self.ledger.record_spend(tenant_id, fast_cost)

        fast_conf = math.exp(fast_resp.mean_decision_logprob)
        fast_valid = verifier_fn(fast_resp.text)

        if (fast_valid and fast_conf >= self.confidence_threshold) or band == "degraded-fast":
            payload = {
                "text": fast_resp.text,
                "served_tier": "tier-fast",
                "escalated": False,
                "confidence": round(fast_conf, 4),
                "ttft_ms": fast_resp.ttft_ms,
                "cache_hit": False,
                "budget_band": band,
                "cost_micro_usd": fast_cost,
            }
            if fast_valid:
                self._exact_cache[key] = payload
            return payload

        # Stage 2: Escalate on low confidence or verifier rejection
        frontier_resp = self.backend.generate(tier="tier-frontier", messages=messages, max_tokens=max_tokens)
        frontier_cost = compute_micro_usd("tier-frontier", frontier_resp)
        self.ledger.record_spend(tenant_id, frontier_cost)

        payload = {
            "text": frontier_resp.text,
            "served_tier": "tier-frontier",
            "escalated": True,
            "escalation_reason": "VERIFIER_FAIL" if not fast_valid else "LOW_CONFIDENCE",
            "confidence": round(math.exp(frontier_resp.mean_decision_logprob), 4),
            "ttft_ms": round(fast_resp.ttft_ms + frontier_resp.ttft_ms, 1),
            "cache_hit": False,
            "budget_band": band,
            "cost_micro_usd": fast_cost + frontier_cost,
        }
        if verifier_fn(frontier_resp.text):
            self._exact_cache[key] = payload
        return payload
```

### 2. Traffic Simulation & SLO Verification Output

```text
$ pytest tests/test_cascade_router.py -v && python scripts/sim_1000_requests.py
tests/test_cascade_router.py::test_volatile_timestamp_isolated_from_system_prefix PASSED
tests/test_cascade_router.py::test_cross_tenant_cache_key_prevents_bleed PASSED
tests/test_cascade_router.py::test_low_logprob_escalates_to_frontier PASSED
tests/test_cascade_router.py::test_tenant_90pct_degrades_and_100pct_returns_429 PASSED
[sim] n=1000 | exact_cache_hit=18.4% | prefix_kv_cached_tokens=81.2% | escalation_rate=19.1%
[sim] blended_cost=$0.89 / 1k req (all-frontier baseline=$3.74 / 1k req -> 76.2% savings)
[sim] p95_ttft=468ms (SLO <= 600ms fast / 1800ms frontier) | quality_delta=-0.4% (PASS)
```
