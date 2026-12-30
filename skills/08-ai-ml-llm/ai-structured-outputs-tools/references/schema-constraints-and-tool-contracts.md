# Strict JSON Schema Dialect Matrix & Safe Tool Contract Playbook

## 1. JSON Schema Subset Supported by Constrained Decoders

Constrained finite-state / CFG decoders compile schemas into token masks. Restrict schemas to this universally portable subset:

| JSON Schema Feature | Constrained Decoding Support | Safe Production Pattern |
| --- | --- | --- |
| `type: "object"` + `required` + `additionalProperties: false` | Universal | Always emit `additionalProperties: false` and include every key in `required` |
| Nullable fields (`type: ["string", "null"]` or `anyOf` with `null`) | Universal | Represent optional fields as required-but-nullable (`str \| None`) |
| `enum` (string / integer literals) | Universal | Keep enum cardinality `<= 50`; include `"UNKNOWN"` / `"OTHER"` escape valve |
| `anyOf` discriminated unions (`type` literal tag) | High (prefer flat `type` discriminator) | Avoid deeply nested `oneOf`; tag each branch with `kind: Literal["..."]` |
| `minimum`, `maximum`, `minLength`, `pattern` | Partial (often ignored by cloud strict modes) | Enforce numerically/regex inside Pydantic/Zod validator + bounded repair loop |
| `patternProperties`, open `dict[str, Any]` | **Unsupported** in strict modes | Replace with `list[KeyValuePair]` (`[{key: str, value: str}]`) |
| Recursive `$ref` (`Node -> children: list[Node]`) | **Fragile / High Latency** | Unroll to fixed max depth (`<= 3`) or flatten with `parent_id` references |

## 2. Field Ordering for Autoregressive Accuracy

Because decoder LLMs sample strictly left-to-right, key declaration order inside the schema directly changes classification accuracy:

1. **First**: Extraction/grounding slots (`source_quotes`, `detected_entities`).
2. **Second**: Compact rationale (`rationale_summary`, capped via `max_length=240`).
3. **Third**: Final constrained decisions (`category_enum`, `confidence_tier`, `requires_escalation`).

Putting `category_enum` first forces the model to guess before computing intermediate reasoning tokens and measurably reduces extraction F1 on complex invoices and triage payloads.

## 3. Bounded Validation-Repair State Protocol

| Attempt | Input to Model | Token Cap | Exit Condition |
| --- | --- | --- | --- |
| Attempt `0` (Primary) | System contract + user payload + strict JSON Schema | `target_max_tokens` | Valid JSON + Pydantic/Zod invariants pass -> Return typed object |
| Attempt `1` (Repair #1) | Prior invalid JSON + exact structured error paths (`loc`, `msg`, `type`) | `target_max_tokens` | Valid -> Return typed object + increment `metric.schema_repaired` |
| Attempt `2` (Repair #2) | Minimal schema reminder + single failing field diff | `target_max_tokens` | Valid -> Return; Invalid -> Raise `SchemaValidationExhaustedError` |
| Attempt `>= 3` | **Blocked** | N/A | Emit dead-letter event (`raw_output_hash`, `errors`) and trigger fallback |

## 4. Tool Contract Security & Idempotency Checklist

| Risk Surface | Vulnerable Design | Hardened Design |
| --- | --- | --- |
| Identity Spoofing | Tool accepts `account_id: str` from LLM | Omit `account_id` from LLM schema; inject `session.account_id` in server wrapper |
| Duplicate Side Effects | `create_refund(order_id, amount_cents)` | Require `idempotency_key: str` derived from `(trace_id, step_id, order_id)` stored in unique DB index |
| Unbounded Queries | `search_logs(query: str)` returns 50,000 rows | Enforce `limit: int = Field(ge=1, le=25)` and truncate response payload `<= 8 KB` |
| Financial Drift | `amount: float` (`19.990000000000002`) | Require integer `amount_cents: int = Field(gt=0, le=500000)` + `currency: Literal["USD","EUR","GBP"]` |
| Path / URL Injection | `fetch_url(url: str)` allows `http://169.254.169.254` | Validate domain against strict allowlist and block private/link-local CIDRs before dispatch |
| Leaky Exceptions | Return Python traceback string to LLM | Map exceptions to `{ok: false, error_code, retryable, user_safe_hint}` |

## 5. Semantic Invariants Beyond JSON Syntax

Syntax-valid JSON can still be domain-invalid. Always attach model-level cross-field validators (`@model_validator(mode="after")` / `.superRefine()`):
- Verify `end_date >= start_date` for bookings and report queries.
- Verify `sum(line_items.total_cents) == invoice_total_cents` (or flag `reconciliation_mismatch = True`).
- Verify `confidence_tier == "LOW"` whenever `source_quotes` is empty.
- Verify referenced tool entity IDs match regex patterns issued in the current conversation context (`^INV-[0-9]{6}$`).
