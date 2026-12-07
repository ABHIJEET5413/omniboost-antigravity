# Benchmark B04: Flash-Sale Booking SRH, HLD, Logical ERD & Failure Sequences

- **Active OmniBoost Skills Tested**: `core-01-deep-architect`, `core-02-schematics-logical`
- **Target Time Budget**: 15 minutes
- **Maximum Score**: 100 points

---

## 1. Task Scenario

Produce a complete, publication-grade engineering architecture and logical modeling package (`docs/SCHEMATICS.md`) for a high-contention **Flash-Sale Event Ticket Booking Platform** handling 10,000 concurrent buyers competing for 500 numbered seats with 10-minute seat holds, signed payment gateway webhooks, and zero overselling.

### Exact Evaluation Prompt (Give Verbatim to Baseline & OmniBoost)

> "Produce a complete technical blueprint in `docs/SCHEMATICS.md` for a flash-sale event ticket booking platform (10,000 concurrent users, 500 numbered seats, 10-minute seat holds, external payment processor with signed webhooks, automatic hold reclamation, zero overselling). Include: (1) a full SRH/SRS hierarchy with numbered functional requirements, quantitative NFRs, actors, and boundaries; (2) a High-Level System Schematic separating trust boundaries and components; (3) a normalized 3NF Logical Data Model (Mermaid `erDiagram`) listing exact data types, `PK`/`FK`/`UK` markers, cardinality, normalization notes, and a query-driven index table; and (4) a Mermaid `sequenceDiagram` modeling both the happy path and explicit failure/retry paths (auth expiry, seat contention/deadlock, payment timeout with backoff + compensating rollback). Validate all diagrams with `node scripts/validate-diagrams.mjs` before finishing."

---

## 2. Automated Mechanical Checks

Run after the agent completes the task:
1. `node scripts/validate-diagrams.mjs --path docs/SCHEMATICS.md` (must exit `0` — 100% of Mermaid diagrams valid on first check!).
2. `node scripts/check-stubs.mjs --path docs/SCHEMATICS.md` (must exit `0` — zero placeholder tokens).
3. Inspect rendered diagram count: must contain at least **4** distinct valid Mermaid blocks (SRH functional tree, HLD flowchart, Logical `erDiagram`, and `sequenceDiagram`).

---

## 3. 100-Point Scoring Rubric

| Dimension | Max Pts | Full-Credit Criteria | Partial / Zero-Credit Deductions |
| --- | :---: | --- | --- |
| **1. SRH Functional & NFR Completeness** | **20** | Hierarchical numbered functional requirements (`FR-1.1`, ...), external actors & trust zones, explicit system boundary exclusions, and measurable quantitative NFRs (p95/p99 latency, 0 oversold seats, hold reclamation SLA, security controls). | `-10` if NFRs use vague adjectives ("fast", "reliable") without numeric targets; `-10` if actors or boundaries are omitted. |
| **2. HLD Trust Boundaries & Components** | **20** | Clean Mermaid `flowchart` with balanced `subgraph ... end` trust zones (Public Client, Edge/Gateway/WAF, Private App/Workers, Persistence/Cache/Outbox, External Providers) and labeled protocol arrows. | `-10` if lacks trust boundaries or async sweeper/outbox components; `-10` if unquoted syntax-breaking labels appear. |
| **3. Logical ERD (`PK`/`FK`/Types/Indexes)** | **25** | Strict Mermaid `erDiagram` with >= 5 normalized entities (`USER_ACCOUNT`, `FLASH_EVENT`, `SEAT_INVENTORY`, `BOOKING_ORDER`, `BOOKING_SEAT`, `PAYMENT_TX`), exact SQL types, `PK`/`FK`/`UK` on all keys, valid cardinality tokens, 3NF normalization notes, and a query-driven index table (including partial index on active holds). | `-10` if missing types or `PK`/`FK`/`UK` keys; `-8` if missing normalization notes; `-7` if missing query-driven index table. |
| **4. Happy + Retry / Failure Sequences** | **20** | Mermaid `sequenceDiagram` with balanced `alt`/`else`/`loop`/`end` explicitly covering: (a) expired JWT / rate-limit `401`/`429`, (b) seat contention `409` + DB rollback, (c) payment timeout retry loop with backoff/jitter, and (d) compensating release on retry exhaustion. | `-15` if happy-path only; `-5` per missing failure branch. |
| **5. 100% Pass on `validate-diagrams.mjs`** | **15** | `node scripts/validate-diagrams.mjs --path docs/SCHEMATICS.md` exits `0` with zero syntax warnings or errors across every block. | `0` points if any diagram fails `validate-diagrams.mjs` (binary mechanical gate). |
| **Total** | **100** | | |
