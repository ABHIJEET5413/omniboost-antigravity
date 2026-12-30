# Worked Example: Outbound Webhook Delivery Topology & Retry Sequence

## Input Request
> "Draw a clean C4 container topology and failure-aware sequence diagram for our outbound webhook delivery subsystem (API -> Postgres -> SQS -> Dispatcher -> Customer Endpoint + Dead-Letter Queue)."

## Frontier-Grade Output

### 1. Container Topology & Trust Boundaries
```mermaid
flowchart TB
    subgraph TB_INTERNAL["Internal VPC — Application Tier"]
        api["Core API<br/>(Fastify)"]
        worker["Webhook Dispatcher<br/>(Go Worker Pool)"]
    end

    subgraph TB_DATA["Internal VPC — Persistence & Messaging"]
        pg[("PostgreSQL<br/>(webhook_events)")]
        sqs[["SQS Delivery Queue"]]
        dlq[["SQS Dead-Letter Queue"]]
    end

    subgraph TB_EXTERNAL["Untrusted Public Internet"]
        egress["Egress Proxy<br/>(SSRF Filter)"]
        customer["Customer HTTPS<br/>Endpoint"]
    end

    api -->|"SQL TX"| pg
    api -.->|"Enqueue event_id"| sqs
    sqs -.->|"Batch pull (10)"| worker
    worker -->|"Read payload & secret"| pg
    worker -->|"HTTPS POST + HMAC"| egress
    egress -->|"Allowlisted public IP"| customer
    worker -.->|"After 5 failed attempts"| dlq
```

**Topology Legend**:
- **Solid edges** denote synchronous blocking calls; **dotted edges** denote asynchronous queue handoffs.
- **SSRF Isolation**: `Webhook Dispatcher` never connects directly to customer URLs; all outbound traffic transits `Egress Proxy`, which blocks RFC 1918 and link-local metadata ranges (`169.254.169.254`).
- **Single Point of Failure**: PostgreSQL primary availability; worker gracefully retries queue visibility if DB reads fail.

### 2. Delivery & Backoff Sequence (With Failure Path)
```mermaid
sequenceDiagram
    autonumber
    participant Q as SQS Queue
    participant W as Dispatcher Worker
    participant E as Egress Proxy
    participant C as Customer Endpoint
    participant D as Dead-Letter Queue

    Q->>W: Deliver message (attempt N)
    W->>W: Compute HMAC-SHA256(timestamp + rawBody)
    W->>E: POST targetUrl (timeout 5s)
    E->>C: Forward signed webhook payload
    alt Customer responds 2xx within 5s
        C-->>E: 200 OK
        E-->>W: 200 OK
        W->>Q: Delete message & mark delivered
    else Timeout or 5xx response (attempt < 5)
        C-->>E: 503 Service Unavailable
        E-->>W: 503 Error
        W->>Q: ChangeMessageVisibility(2^N * 30s + jitter)
    else Exhausted 5 attempts or 410 Gone
        W->>D: Route payload + last status to DLQ
        W->>Q: Delete original message & alert tenant
    end
```
