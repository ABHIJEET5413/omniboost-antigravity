# Webhook Signatures, SSRF Guard & Transactional Outbox Reference

## 1. Standard Webhooks Wire Format & Signature Construction

Follow the Standard Webhooks convention for predictable interoperability and zero-downtime key rotation:

- Headers sent on every outbound delivery (including retries and replays):
  - `webhook-id`: Stable immutable event UUID (`msg_01J9Z8...`) — identical across every retry of the same event.
  - `webhook-timestamp`: Unix epoch seconds at dispatch time (refreshed on each retry/replay so replay windows stay valid).
  - `webhook-signature`: Space-delimited signatures across active secret versions: `v1,<base64_sig_curr> v1,<base64_sig_prev>`.
- Canonical Signed Input:
  ```text
  signed_payload = "${webhook-id}.${webhook-timestamp}.${raw_utf8_body}"
  signature_b64  = Base64(HMAC-SHA256(secret_bytes, signed_payload))
  ```
- Inbound Verification Steps:
  1. Parse `webhook-id`, integer `webhook-timestamp`, and split `webhook-signature` on spaces.
  2. Assert `Math.abs(nowEpochSec - ts) <= 300` (and optionally reject `ts > nowEpochSec + 60`).
  3. Compute expected `Buffer` digest for each active secret; verify at least one `v1,<b64>` entry matches via `crypto.timingSafeEqual(expectedBuf, providedBuf)`.

## 2. Mandatory SSRF & DNS-Rebinding IP Deny Ranges

Every resolved address (both A and AAAA records) MUST be checked before opening the TCP socket, and the exact checked IP MUST be passed to the socket connect call (`lookup` callback pinning):

| IP Family | Blocked CIDR | Risk Mitigated |
| --- | --- | --- |
| IPv4 | `0.0.0.0/8` | Current network / unspecified interface |
| IPv4 | `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16` | RFC 1918 internal VPC & Kubernetes pod CIDRs |
| IPv4 | `100.64.0.0/10` | Shared CGNAT / Tailscale / cloud mesh interfaces |
| IPv4 | `127.0.0.0/8` | Loopback local services |
| IPv4 | `169.254.0.0/16` | AWS/GCP/Azure IMDSv1/v2 instance metadata (`169.254.169.254`) |
| IPv4 | `192.0.0.0/24`, `198.18.0.0/15`, `224.0.0.0/4`, `240.0.0.0/4` | IETF protocol, benchmark, multicast, reserved |
| IPv6 | `::/128`, `::1/128` | Unspecified & IPv6 loopback |
| IPv6 | `fc00::/7` | Unique local addresses (ULA internal mesh) |
| IPv6 | `fe80::/10` | Link-local & IPv6 cloud metadata (`fd00:ec2::254`) |
| IPv6 | `::ffff:0:0/96` | IPv4-mapped IPv6 bypass (`::ffff:169.254.169.254`) — unwrap and apply IPv4 rules |

## 3. Transactional Outbox Schema (PostgreSQL)

```sql
CREATE TABLE webhook_endpoints (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL,
  target_url TEXT NOT NULL,
  signing_secret_enc BYTEA NOT NULL,
  prev_secret_enc BYTEA,
  consecutive_failures INT NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('active', 'paused_auto', 'disabled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE webhook_outbox (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL,
  endpoint_id UUID NOT NULL REFERENCES webhook_endpoints(id),
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'delivered', 'dead_letter')),
  attempt_count INT NOT NULL DEFAULT 0,
  next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  locked_until TIMESTAMPTZ,
  last_http_status INT,
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_webhook_outbox_due
  ON webhook_outbox (next_attempt_at, id)
  WHERE status = 'pending';
```

## 4. Retry Schedule (Exponential Backoff + Full Jitter)

Formula: `sleepSec = Math.floor(Math.random() * Math.min(21600, 15 * (2 ** attempt)))` (capped at `6h` per hop, `8` attempts max over ~24 hours):

| Attempt | Upper Window (`15 * 2^attempt`) | Classification |
| --- | --- | --- |
| 1 | Immediate (`0s`) | Initial transactional outbox flush |
| 2 | `0..30s` | Fast transient glitch recovery |
| 3 | `0..60s` | Rolling deploy restart absorption |
| 4 | `0..2m` | Short upstream saturation |
| 5 | `0..4m` | Regional hiccup |
| 6 | `0..30m` (or `2^attempt` scaled) | Extended outage window |
| 7 | `0..2h` | Multi-hour maintenance window |
| 8 | `0..6h` -> transition to `dead_letter` | Terminal DLQ + tenant alert |

## 5. HTTP Response Disposition Rules

- `200..299`: Mark `delivered`; reset `consecutive_failures = 0`.
- `300..399`: Do **not** follow redirect; record `redirect_disallowed` and mark retryable or misconfigured endpoint.
- `408`, `429`, `500..599`, DNS/TLS/socket timeout: Increment `attempt_count`, schedule jittered retry (honor `Retry-After` on `429`/`503` clamped to `<= 3600s`).
- `400`, `401`, `403`, `404`, `410`, `422`: Transition straight to `dead_letter` without burning retry budget; `410 Gone` immediately pauses the endpoint.
