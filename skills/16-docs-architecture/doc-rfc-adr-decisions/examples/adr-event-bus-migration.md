# Worked Example: ADR for Transactional Outbox vs. Dual-Write Event Publishing

## Input Request
> "Write an ADR documenting our decision to move order-service event publishing from inline Kafka dual-writes to a PostgreSQL transactional outbox with a polling relay worker. Existing ADRs stop at `ADR-0011`."

## Frontier-Grade Output (`docs/adr/0012-transactional-outbox-order-events.md`)

```markdown
# ADR-0012: Adopt PostgreSQL Transactional Outbox for Order Domain Events

- **Status**: Accepted
- **Date**: 2026-06-14
- **Deciders**: Staff Backend Lead, Payments Tech Lead, SRE Lead
- **Supersedes**: [ADR-0004: Inline Kafka Publishing from API Handlers](0004-inline-kafka-publishing.md)
- **Tracking Epic**: `ENG-2418`

## Context & Problem Statement
Between Q1 and Q2, `order-service` suffered 4 production reconciliation incidents where an order row committed in PostgreSQL (`orders`), but the subsequent `kafka.produce()` call timed out during broker leader elections. Because the HTTP handler had already committed the DB transaction, downstream billing and fulfillment consumers missed 312 paid orders over 90 days, requiring 14 engineering hours of manual replay scripts.

## Decision Drivers
1. **Zero silent event loss**: Committed `orders` state transitions MUST publish an event within 5 seconds at p99.
2. **Bounded API latency**: `POST /v1/orders` p99 MUST stay `<= 180 ms`, decoupled from Kafka broker hiccups.
3. **Minimal infra footprint**: Team operates 6 engineers; cannot absorb new stateful distributed middleware.
4. **Reversible rollout**: Must support dual-mode validation before removing legacy inline publish paths.

## Considered Options
| Criterion | Option 1: Status Quo (Inline Dual-Write) | Option 2: Postgres Outbox + Polling Relay (Chosen) | Option 3: Debezium CDC via Kafka Connect |
| --- | --- | --- | --- |
| Delivery Guarantee | Best-effort (loses events on crash) | At-least-once transactional | At-least-once transactional |
| Build Effort | 0 eng-weeks | 1.5 eng-weeks | 4.5 eng-weeks (Connect cluster + WAL tuning) |
| Extra Infra Cost | $0/mo | $45/mo (2 lightweight relay pods) | $620/mo (managed Connect + monitoring) |
| API p99 Overhead | +35–400 ms on broker jitter | +4 ms (single local INSERT) | +4 ms (single local INSERT) |
| Reversibility (1–5) | 5 | 4 (feature-flagged per event type) | 2 (WAL slot & schema registry coupling) |

## Decision Outcome
Adopt **Option 2: PostgreSQL Transactional Outbox (`order_outbox`) + `SKIP LOCKED` Relay Worker**.
- API handlers write the `orders` row and an `order_outbox` event record inside the same ACID transaction.
- A stateless Go relay worker polls `order_outbox` every 250 ms using `FOR UPDATE SKIP LOCKED` (batch size 100), publishes to Kafka with `event_id` as the idempotency key, and sets `published_at`.
- Published rows older than 7 days are pruned by a daily partition drop job to prevent table bloat.

## Consequences
### Positive
- Eliminates dual-write split-brain between PostgreSQL state and Kafka topics.
- Shields `POST /v1/orders` p99 latency from Kafka broker restarts and network blips.
- Reuses existing PostgreSQL monitoring, backups, and on-call playbooks.

### Negative & Mitigations
- **Duplicate delivery on relay crash after Kafka ack**: Mitigated by requiring consumers to deduplicate on `event_id` (UUIDv7) in a 72-hour ledger (`ENG-2420`).
- **Polling load on primary DB**: Capped at 8 QPS across 2 relay replicas; index `(published_at) WHERE published_at IS NULL` keeps index scans under 1 ms.

## Reversal Triggers
Revisit toward **Option 3 (Debezium CDC)** if sustained event volume exceeds **2,500 events/sec** or if outbox polling consumes `> 8%` of primary PostgreSQL CPU for 7 consecutive days.
```
