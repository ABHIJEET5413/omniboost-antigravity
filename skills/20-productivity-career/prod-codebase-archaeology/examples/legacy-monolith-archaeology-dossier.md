# Worked Example: Forensic Codebase Archaeology Dossier (Inherited 6-Year-Old Order Monolith)

## Input Request
> "We just inherited `acme-orders` (85k LOC Node/JS + Postgres repo, 3 original authors left, stale 2022 README). Produce a forensic archaeology dossier summarizing true runtime entry points, top churn hotspots, Chesterton's Fences uncovered in Git history, hidden DB coupling, and the safest first refactoring targets."

## Frontier-Grade Output (`docs/archaeology/acme-orders-dossier.md`)

### 1. Ground-Truth Runtime Topology (Verified From `Dockerfile` & `k8s/deployments/`)
*(Note: `README.md` claims Express 4 + RabbitMQ, which is **false**—production actually runs Fastify 4 + PostgreSQL `SKIP LOCKED` polling workers since commit `e82a19c` in 2024.)*

```mermaid
flowchart LR
    edge["Nginx Ingress"] --> api["API Process<br/>src/boot/httpServer.js"]
    api --> pg[("PostgreSQL 15<br/>orders + outbox_jobs")]
    api --> stripe["Stripe REST API"]
    cron["Worker Pod<br/>src/boot/jobRunner.js"] --> pg
    cron --> ship["ShipStation API"]
    pg -.->|"DB Trigger:<br/>trg_sync_ledger"| ledger[("ledger_entries table<br/>(shared w/ finance-svc)")]
```

### 2. Verified Entry Points & Implicit Surfaces
| Surface | Verified File Path | Runtime Role | Critical Discovery |
| --- | --- | --- | --- |
| HTTP API | `src/boot/httpServer.js` | Serves 28 REST endpoints on `:8080` | Registers global auth hook at `L42` skipping `/webhooks/*` |
| Background Worker | `src/boot/jobRunner.js` | Polls `outbox_jobs` every `500ms` | Runs 4 job handlers dynamically resolved by string key in `src/jobs/index.js` |
| Hidden DB Trigger | `migrations/0041_ledger_trigger.sql` | Auto-inserts `ledger_entries` on `orders.status = 'paid'` | **Undocumented in JS code**—external `finance-svc` reads `ledger_entries` directly! |
| Nightly Cron | `k8s/cron-reconcile.yaml` -> `scripts/reconcile.js` | Reconciles uncaptured Stripe intents at `02:00 UTC` | Requires `STRIPE_RECONCILE_LOOKBACK_HOURS=48` env var |

### 3. Churn × Complexity Hotspot Matrix (Trailing 180 Days)
| File Path | 6-Mo Commits | LOC | Quadrant | Hidden Coupling / Risk Notes |
| --- | --- | --- | --- | --- |
| `src/orders/checkoutController.js` | **47** | `1,180` | **Red Hotspot** | Mixes Zod-less body parsing, coupon math, Stripe charges, and SQL TX; `12%` test coverage |
| `src/pricing/discountEngine.js` | **31** | `640` | **Red Hotspot** | Co-changes with `src/orders/checkoutController.js` in `74%` of commits (temporal coupling!) |
| `src/webhooks/stripeHandler.js` | **19** | `410` | **Amber Risk** | Processes 9 webhook types in one giant `switch`; idempotency table missing TTL cleanup |
| `src/legacy/xmlInvoiceExport.js` | **1** | `1,420` | **Stable Fossil** | Zero defects in 18 months; called by 1 legacy EU enterprise account -> **DO NOT REWRITE** |

### 4. Discovered Chesterton's Fences (Do NOT Delete Casually)
1. **`src/webhooks/stripeHandler.js:L188` — 1500ms retry sleep on `ORDER_NOT_FOUND`**:
   - *Git Forensics (`git log -S` -> commit `7b40d1e`)*: Stripe occasionally delivers `payment_intent.succeeded` 300–800ms BEFORE the browser checkout transaction finishes committing `orders.stripe_pi_id`. Removing this retry immediately breaks ~1.4% of real checkouts!
2. **`src/pricing/discountEngine.js:L94` — Explicit rounding via `Math.floor(x + 0.5)` for `EUR`**:
   - *Git Forensics (commit `3c11f90`)*: Matches legacy ERP reconciliation rules used by `finance-svc`; changing to banker's rounding triggers daily 1-cent audit alerts.

### 5. Prioritized Intervention Roadmap
1. **Immediate (Zero-Risk Docs & Safety)**: Fix stale `README.md`, add `migrations/0041_ledger_trigger.sql` warning header, and lock `src/pricing/discountEngine.js` with 25 characterization unit tests.
2. **Milestone 1 (Highest ROI)**: Extract pure coupon & tax calculation out of `checkoutController.js` (Red Hotspot #1) using minimal seams.
3. **Explicitly Deferred**: Leave `src/legacy/xmlInvoiceExport.js` (Stable Fossil, 1 commit/6mo) completely untouched until that single enterprise contract sunsets.
