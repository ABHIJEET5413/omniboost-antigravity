# Worked Example: Flash-Sale Booking Blueprint (`core-02-schematics-logical`)

## Input Request

> "Design the complete SRH/SRS, High-Level Schematic, Normalized Logical ERD, and failure-path booking sequence diagram for a flash-sale event ticket booking platform handling 10,000 concurrent users competing for 500 seats."

---

## Frontier-Grade Output (`docs/SCHEMATICS.md`)

### 1. System Requirements Hierarchy (SRH / SRS)

#### External Actors & Trust Boundaries
| Actor / External System | Trust Zone | Protocol | Key Threat / Failure Mode |
| --- | --- | --- | --- |
| Ticket Buyer (Web/Mobile) | Untrusted Public | HTTPS + JWT + Idempotency-Key | Bot bursts, double-submission, forged seat prices |
| Event Organizer | Authenticated Admin | HTTPS + RBAC | Unauthorized price edits during active sale |
| Payment Processor (Stripe) | External Third-Party | HTTPS + Signed Webhooks | 5xx timeouts, delayed/duplicate webhook delivery |

#### Functional Requirements Tree
```mermaid
flowchart LR
    ROOT["Flash-Sale Booking Platform"] --> FR1["FR-1: Catalog & Live Stock"]
    ROOT --> FR2["FR-2: Seat Hold & Checkout"]
    ROOT --> FR3["FR-3: Payment & Ticket Issuance"]

    FR1 --> FR11["FR-1.1: Cached Event Listing"]
    FR1 --> FR12["FR-1.2: Real-Time Seat Map Query"]

    FR2 --> FR21["FR-2.1: Atomic 10-Min Seat Hold"]
    FR2 --> FR22["FR-2.2: Automatic Hold Expiry Sweeper"]

    FR3 --> FR31["FR-3.1: Idempotent Payment Intent"]
    FR3 --> FR32["FR-3.2: Signed Webhook Confirmation & QR Ticket"]
```

#### Quantitative Non-Functional Requirements
| NFR ID | Attribute | Target | Verification |
| --- | --- | --- | --- |
| NFR-01 | Checkout Hold Latency | p95 <= 150 ms, p99 <= 400 ms at 2,000 hold req/s | k6 burst benchmark |
| NFR-02 | Zero Overselling | Exactly <= 500 confirmed tickets for 500 inventory seats | 1,000-goroutine contention test |
| NFR-03 | Hold Reclamation | Expired holds return to available pool within <= 15 s | Sweeper integration test |
| NFR-04 | Security | Server-computed totals; strict JWT + webhook HMAC verification | AppSec + tamper unit tests |

---

### 2. High-Level System Schematic (HLD)

```mermaid
flowchart TB
    subgraph Z_PUBLIC["Untrusted Public Zone"]
        BUYER["Buyer Web / Mobile App"]
    end

    subgraph Z_EDGE["Edge & Protection Zone"]
        CDN["CDN + Static Event Pages"]
        GW["API Gateway (WAF + Token Bucket + JWT)"]
    end

    subgraph Z_APP["Private Application Zone"]
        BOOK["Booking Service (Hold & Idempotency)"]
        PAYSVC["Payment Webhook Service"]
        SWEEP["Hold Expiry Sweeper Worker"]
    end

    subgraph Z_DATA["Private Persistence Zone"]
        REDIS["Redis Cluster (Seat Map Cache + Rate Limits)"]
        PG["PostgreSQL Primary (Serializable Seat Holds)"]
        OUTBOX["Transactional Outbox Table"]
    end

    subgraph Z_EXT["External Third-Party Zone"]
        STRIPE["Payment Processor API"]
        MAIL["Email / Ticket Delivery API"]
    end

    BUYER -->|"HTTPS Static"| CDN
    BUYER -->|"HTTPS + JWT + Idempotency-Key"| GW
    GW -->|"Rate Check"| REDIS
    GW -->|"Hold / Checkout"| BOOK
    BOOK -->|"Atomic Seat Lock + Outbox"| PG
    BOOK -->|"Create Payment Intent"| STRIPE
    STRIPE -->|"Signed Webhook"| GW
    GW -->|"Verified Event"| PAYSVC
    PAYSVC -->|"Confirm Ticket ACID"| PG
    SWEEP -->|"Release Expired Holds"| PG
    PG -->|"Outbox Events"| OUTBOX
    OUTBOX -->|"Send QR Ticket"| MAIL
```

---

### 3. Normalized Logical Data Model (ERD)

```mermaid
erDiagram
    USER_ACCOUNT {
        uuid id PK
        varchar email UK
        varchar role
        timestamptz created_at
    }

    FLASH_EVENT {
        uuid id PK
        varchar slug UK
        varchar title
        timestamptz sale_starts_at
        integer total_seats
        varchar status
    }

    SEAT_INVENTORY {
        uuid id PK
        uuid event_id FK
        varchar seat_code UK
        bigint price_cents
        varchar status
        integer lock_version
    }

    BOOKING_ORDER {
        uuid id PK
        uuid user_id FK
        uuid event_id FK
        varchar idempotency_key UK
        varchar status
        bigint total_cents
        timestamptz hold_expires_at
        timestamptz created_at
    }

    BOOKING_SEAT {
        uuid booking_id PK,FK
        uuid seat_id PK,FK
        bigint locked_price_cents
    }

    PAYMENT_TX {
        uuid id PK
        uuid booking_id FK
        varchar provider_intent_id UK
        varchar status
        bigint amount_cents
        timestamptz updated_at
    }

    USER_ACCOUNT ||--o{ BOOKING_ORDER : "creates"
    FLASH_EVENT ||--|{ SEAT_INVENTORY : "allocates"
    FLASH_EVENT ||--o{ BOOKING_ORDER : "receives"
    BOOKING_ORDER ||--|{ BOOKING_SEAT : "reserves"
    SEAT_INVENTORY ||--o{ BOOKING_SEAT : "assigned_in"
    BOOKING_ORDER ||--o{ PAYMENT_TX : "paid_by"
```

#### Normalization Notes (3NF Audit)
- **1NF/2NF**: Seat assignments are normalized into `BOOKING_SEAT` with composite PK `(booking_id, seat_id)`, eliminating repeating seat columns on `BOOKING_ORDER`.
- **3NF**: Event metadata lives exclusively on `FLASH_EVENT`; seat price lives on `SEAT_INVENTORY`.
- **Justified Denormalization**: `BOOKING_SEAT.locked_price_cents` and `BOOKING_ORDER.total_cents` capture immutable point-in-time pricing at checkout so future price edits never corrupt historical financial receipts.

#### Query-Driven Index Table
| Table | Hot Query Pattern | Index Columns | Type | Rationale |
| --- | --- | --- | --- | --- |
| `seat_inventory` | Fetch available seats for an event | `(event_id, status, seat_code)` | B-Tree | Index-only scan for seat availability map |
| `seat_inventory` | Enforce unique seat per event | `(event_id, seat_code)` | Unique B-Tree | Prevents duplicate seat seeding |
| `booking_order` | Deduplicate client hold retries | `(user_id, idempotency_key)` | Unique B-Tree | Atomic retry safety without distributed locks |
| `booking_order` | Sweeper reclaims expired holds | `(hold_expires_at) WHERE status = 'held'` | Partial B-Tree | Sweeper scans only active unpaid holds |
| `payment_tx` | Webhook lookup by gateway ID | `(provider_intent_id)` | Unique B-Tree | O(log N) idempotent webhook processing |

---

### 4. Happy-Path & Failure-Path Booking Sequence

```mermaid
sequenceDiagram
    actor Buyer
    participant GW as API Gateway
    participant Book as Booking Service
    participant PG as PostgreSQL
    participant Pay as Payment Processor

    Buyer->>GW: POST /holds (seat_ids, Idempotency-Key)
    alt JWT Expired or Rate Limit Exceeded
        GW-->>Buyer: 401 Unauthorized / 429 Too Many Requests
    else Request Authorized
        GW->>Book: Forward hold request
        Book->>PG: BEGIN + SELECT seat_inventory FOR UPDATE SKIP LOCKED
        alt Any Seat Already Held or Sold
            PG-->>Book: Locked row count < requested
            Book->>PG: ROLLBACK
            Book-->>GW: 409 Conflict (seat_unavailable)
            GW-->>Buyer: 409 Conflict
        else All Seats Locked
            Book->>PG: UPDATE seats=held + INSERT booking_order (expires +10m) + COMMIT
            loop Up to 3 retries with exponential backoff + jitter
                Book->>Pay: Create PaymentIntent (idempotency_key)
                alt Payment API 5xx / Timeout
                    Pay-->>Book: 504 Timeout
                else Intent Created
                    Pay-->>Book: 200 client_secret
                end
            end
            alt Payment Intent Created
                Book->>PG: INSERT payment_tx (status=requires_payment)
                Book-->>GW: 201 Created (booking_id, client_secret)
                GW-->>Buyer: 201 Created
            else Payment Processor Down After Retries
                Book->>PG: Compensating tx (release seats + mark booking failed)
                Book-->>GW: 503 Service Unavailable (retry_later)
                GW-->>Buyer: 503 Service Unavailable
            end
        end
    end
```

### 5. Validation Gate Result
- Command: `node scripts/validate-diagrams.mjs --path docs/SCHEMATICS.md` -> **Exit 0 (4/4 Mermaid diagrams valid)**.
