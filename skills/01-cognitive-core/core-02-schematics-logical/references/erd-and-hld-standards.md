# HLD/LLD Schematics & Normalized Logical ERD Standards

All architecture and data-model diagrams inside `docs/SCHEMATICS.md` MUST obey these Mermaid syntax and modeling standards so `node scripts/validate-diagrams.mjs` exits `0` on the first run.

---

## 1. High-Level & Low-Level Schematic Rules (C4-Style `flowchart`)

1. **Explicit Trust Boundaries**: Wrap each layer in a named `subgraph` with a clean identifier and quoted display label:
   - `subgraph TB_CLIENT["Untrusted Client Zone"]`
   - `subgraph TB_EDGE["Edge & API Gateway Zone"]`
   - `subgraph TB_CORE["Private Application Zone"]`
   - `subgraph TB_DATA["Private Persistence & Async Zone"]`
   - `subgraph TB_EXT["External Third-Party Providers"]`
2. **Protocol & Direction Labels**: Label every cross-boundary arrow with protocol/purpose (`-->|"HTTPS JSON + JWT"|`, `-->|"SQL (TLS)"|`, `-->|"Async Event"|`).
3. **Syntax Safety Rules**:
   - Always quote labels that contain spaces, parentheses, colons, slashes, or brackets: `API["API Gateway (Rate Limit + JWT)"]`.
   - Use `<br/>` only inside double-quoted labels for line breaks.
   - Never leave an unclosed `subgraph`; every `subgraph` must match one `end`.
   - Avoid raw semicolons, unescaped quotes, or nested `[]` inside unquoted labels.

### Reference HLD Pattern
```mermaid
flowchart TB
    subgraph TB_CLIENT["Untrusted Client Zone"]
        WEB["Web SPA / Mobile Client"]
    end

    subgraph TB_EDGE["Edge & API Gateway Zone"]
        GW["API Gateway (TLS + Rate Limit + JWT)"]
    end

    subgraph TB_CORE["Private Application Zone"]
        SVC["Core Domain Service"]
        WRK["Async Worker Pool"]
    end

    subgraph TB_DATA["Private Persistence Zone"]
        CACHE["Redis (Rate Limits + Short-TTL Cache)"]
        DB["PostgreSQL Primary (ACID Ledger)"]
        QUEUE["Message Queue / Outbox"]
    end

    subgraph TB_EXT["External Providers"]
        PAY["Payment Gateway"]
    end

    WEB -->|"HTTPS + Idempotency-Key"| GW
    GW -->|"Validated Request"| SVC
    SVC -->|"Check Quota"| CACHE
    SVC -->|"ACID Write + Outbox"| DB
    DB -->|"Poll / Stream"| QUEUE
    QUEUE -->|"Consume"| WRK
    WRK -->|"HTTPS + Backoff"| PAY
```

---

## 2. Normalized Logical Data Model (Strict `erDiagram`)

### Mandatory Entity Rules
1. **Concrete Types**: Every attribute uses a real SQL/logical type (`uuid`, `varchar`, `text`, `integer`, `bigint`, `numeric`, `boolean`, `timestamptz`, `jsonb`). Never omit types.
2. **Key Markers**: Annotate every primary key (`PK`), foreign key (`FK`), and unique constraint (`UK`). Composite/combined keys use comma separation inside Mermaid (`PK,FK` or `FK,UK`).
3. **Valid Mermaid Cardinality Tokens Only**:
   - `||--||` : one-to-one
   - `||--o|` : one-to-zero-or-one
   - `||--o{` : one-to-zero-or-many
   - `||--|{` : one-to-one-or-many
   - `}o--||` : zero-or-many-to-one
   - `}|--||` : one-or-many-to-one
   - `o|--o{` : zero-or-one-to-zero-or-many
4. **Descriptive Relationship Labels**: Always provide a quoted verb phrase (`: "places"`, `: "contains"`, `: "belongs_to"`).

### Reference Logical ERD Pattern
```mermaid
erDiagram
    TENANT {
        uuid id PK
        varchar slug UK
        varchar plan_tier
        timestamptz created_at
    }

    USER_ACCOUNT {
        uuid id PK
        uuid tenant_id FK
        varchar email UK
        varchar role
        timestamptz created_at
    }

    ORDER_RECORD {
        uuid id PK
        uuid tenant_id FK
        uuid user_id FK
        varchar idempotency_key UK
        varchar status
        bigint total_cents
        timestamptz created_at
    }

    TENANT ||--o{ USER_ACCOUNT : "employs"
    TENANT ||--o{ ORDER_RECORD : "owns"
    USER_ACCOUNT ||--o{ ORDER_RECORD : "submits"
```

---

## 3. Mandatory Normalization Notes & Query-Driven Index Table

Every Logical ERD in `docs/SCHEMATICS.md` MUST be followed by these two tables:

### Normalization Audit (1NF -> 2NF -> 3NF)
- **1NF**: Atomic column values; no comma-separated lists or repeating numbered columns.
- **2NF**: Non-key attributes depend on the full primary key (critical for junction tables).
- **3NF**: Zero transitive dependencies between non-key attributes (e.g., move currency/plan metadata into lookup tables or document immutable historical snapshots like `unit_price_cents` on `ORDER_ITEM` as justified denormalization).

### Query-Driven Index Table
| Table | Access Pattern / Hot Query | Index Definition | Type | Rationale |
| --- | --- | --- | --- | --- |
| `order_record` | List recent orders per tenant | `(tenant_id, created_at DESC)` | B-Tree | Avoids full table scan & filesort on tenant dashboard |
| `order_record` | Deduplicate client retries | `(tenant_id, idempotency_key)` | Unique B-Tree | Enforces idempotency atomically at storage layer |
| `order_record` | Worker fetches pending orders | `(created_at) WHERE status = 'pending'` | Partial B-Tree | Keeps active queue index tiny and RAM-resident |
