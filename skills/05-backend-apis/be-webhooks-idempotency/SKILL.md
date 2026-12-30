---
name: be-webhooks-idempotency
category: 05-backend-apis
tags: [webhooks, hmac-sha256, transactional-outbox, ssrf-guard, replay-protection]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Hardens inbound and outbound HTTP webhook delivery pipelines using constant-time HMAC-SHA256
  signature checks, replay timestamp tolerances, DNS-rebinding SSRF defenses, transactional outbox
  dispatch, exponential backoff with jitter, and dead-letter replay. Use when verifying inbound
  webhook HMAC signatures and timestamp windows, persisting outbound webhook events via a
  transactional outbox, blocking SSRF and DNS rebinding on customer callback URLs, scheduling
  delivery retries, or replaying dead-lettered webhook attempts. Do not use when architecting
  internal BullMQ/SQS/PG background workers (use be-background-jobs-queues), implementing
  double-entry billing ledgers (use be-payments-billing-ledger), designing synchronous OpenAPI REST
  endpoints (use be-rest-openapi-contracts), streaming client WebSockets (use be-realtime-websockets),
  or enforcing API request rate limits (use be-rate-limiting-abuse).
---

# Inbound & Outbound Webhook Reliability Engineering

Guarantee cryptographic authenticity, exact-once business effect under duplicate deliveries, and zero SSRF exposure across untrusted customer callback endpoints.

## Pre-Flight Inspection Gate

Inspect the service before wiring inbound receivers or outbound dispatchers:

1. **Verify Raw Request Body Access**: Confirm the HTTP framework preserves the unparsed raw byte buffer (`req.rawBody` / `Buffer`) before JSON middleware deserializes and re-serializes whitespace or key ordering.
2. **Audit Event Persistence & Deduplication Tables**: Check whether an `inbound_webhook_events(provider, event_id)` unique table and an `outbound_webhook_outbox` table already exist inside the primary relational database.
3. **Check Egress Network Posture**: Determine whether outbound webhook dispatch runs through a dedicated egress proxy (Smokescreen/Envoy) or direct Node/Go HTTP clients requiring pinned-IP socket dialing.
4. **Locate Secret Rotation Strategy**: Verify how dual active signing secrets (`current`, `previous` with grace TTL) are stored in KMS or environment config so secret rotation never drops in-flight deliveries.

## Deterministic Execution Protocol

Execute these six engineering invariants (detailed CIDR deny lists, backoff schedules, and schema DDL live in [references/hmac-ssrf-outbox-replay-guide.md](references/hmac-ssrf-outbox-replay-guide.md)):

1. **Authenticate Inbound Webhooks on Raw Bytes**:
   - Compute `HMAC-SHA256(secret, "${timestamp}.${rawBodyBytes}")` across all active secret versions (supporting zero-downtime key rotation) and compare digests strictly with `crypto.timingSafeEqual` after verifying equal byte lengths.
   - Reject timestamps older than `300s` (5 minutes) or more than `60s` in the future with HTTP `401` to neutralize replay attacks.
2. **Acknowledge Fast & Deduplicate Atomically**:
   - Insert `(provider, event_id, received_at)` via `INSERT ... ON CONFLICT DO NOTHING` inside the receiver transaction; if conflict occurs (0 rows inserted), return `200 OK` immediately without re-executing side effects.
   - Offload heavy processing asynchronously and reply `200`/`202` within `< 2s` so upstream providers never trigger cascading retries.
3. **Write Outbound Events via Transactional Outbox**:
   - Commit domain state changes and the corresponding `webhook_outbox` row inside the **same ACID database transaction**; never emit outbound HTTP webhooks directly inside a request handler or after an uncommitted write.
4. **Eliminate SSRF & DNS-Rebinding on Outbound Callbacks**:
   - Require `https://` URLs with default port `443` (rejecting raw IP literals, credentials in URL, and redirects `redirect: 'manual'`).
   - Resolve DNS once via a custom `lookup`/dialer hook, reject every resolved IPv4/IPv6 address matching loopback, RFC 1918 private ranges, CGNAT (`100.64.0.0/10`), link-local/cloud metadata (`169.254.0.0/16`, `fe80::/10`), or IPv4-mapped IPv6 (`::ffff:127.0.0.1`), and connect directly to the validated socket IP with original SNI `Host`.
5. **Retry with Full Jitter & Circuit-Break Dead Endpoints**:
   - Retry only `408`, `429` (honoring `Retry-After` capped at `1h`), `5xx`, and network timeouts using exponential backoff with full jitter (`delay = random(0, min(cap, base * 2^attempt))`), capping total delivery attempts at `8` over ~`24h`.
   - Treat non-retryable `4xx` (`400`, `401`, `403`, `404`, `410`) as terminal failures; pause endpoint subscriptions automatically after `50` consecutive failures and alert the tenant.
6. **Provide Auditable Dead-Letter Replay**:
   - Persist every delivery attempt (HTTP status, latency ms, truncated 1 KiB response body, error code) and expose a scoped replay operation that re-signs payloads with fresh timestamps while preserving the original `Webhook-Id` for consumer deduplication.

## Quantitative & Structural Guardrails

- **Replay Window Ceiling**: Inbound timestamp tolerance strictly bounded to `<= 300s` past and `<= 60s` future clock skew.
- **Inbound Ack Latency**: Receiver HTTP endpoint completes signature check + dedup insert and returns `2xx` in `p99 <= 500ms` (hard ceiling `< 2s`).
- **Outbound Per-Attempt Timeout**: Strict `connectTimeout <= 3s`, total `requestTimeout <= 10s`, response body read capped at `4 KiB`, `maxRedirects = 0`.
- **Dual-Key Rotation Support**: Inbound verifiers and outbound signers support `>= 2` simultaneous active secrets (Standard Webhooks multi-signature header `v1,<sigA> v1,<sigB>`) during `>= 24h` rotation windows.
- **Zero Dual-Write Event Loss**: 100% of outbound domain events originate from the same DB transaction as the state mutation via an outbox table.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Comparing HMAC hex strings with `===` / `!=` (timing side-channel) or signing `JSON.stringify(req.body)` instead of raw HTTP request bytes.
- **Strictly Forbidden**: Validating a callback URL with `dns.lookup()` and then passing the hostname separately to `fetch()` (vulnerable to time-of-check/time-of-use DNS rebinding onto `169.254.169.254`).
- **Strictly Forbidden**: Following HTTP `301`/`302`/`307` redirects automatically on outbound webhook requests (lets attackers bounce requests into internal VPC services).
- **Strictly Forbidden**: Firing `await fetch(webhookUrl)` inline inside a checkout/mutation HTTP route without an outbox or durable retry mechanism.
- **Strictly Forbidden**: Retrying immediately in a tight loop without jitter, or generating a brand-new `Webhook-Id` on every retry attempt (breaks consumer idempotency).

## Progressive References & Worked Example

- Standard Webhooks headers, SSRF CIDR deny table, outbox DDL & jitter retry schedule: [references/hmac-ssrf-outbox-replay-guide.md](references/hmac-ssrf-outbox-replay-guide.md)
- Complete inbound HMAC verifier + pinned-IP SSRF-safe outbox dispatcher walkthrough: [examples/stripe-outbound-webhook-walkthrough.md](examples/stripe-outbound-webhook-walkthrough.md)
