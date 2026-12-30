# Worked Example: 4-Week Usage-Based Billing Cutover Risk Register

## Input Request
> "Build a sprint risk register and dependency map for a 4-week project migrating 1,800 B2B accounts from flat-rate Stripe subscriptions to metered usage-based billing ahead of a fixed Q3 pricing launch date."

## Frontier-Grade Output (`docs/planning/q3-metered-billing-risk-register.md`)

### 1. Executive Readiness Snapshot
- **Launch Date**: `T-0` (Hard external pricing announcement in 20 workdays).
- **Effective Capacity**: 3 backend + 1 frontend engineer × 20 days = 80 gross days -> **60 net build days** after `25%` deduction for on-call rotation, PR reviews, and 4 planned PTO days.
- **Critical Risks (`>= 15`)**: `2` active risks requiring Sprint-1 spikes before customer migration begins.

### 2. Ranked Sprint Risk Register
| ID | Risk Statement (`If X -> Then Y`) | P | I | Score | Tier | Named Owner | Mitigation (Reduce P) & Dated Contingency (Plan B) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `R-01` | **If** legacy accounts contain negative/null usage events from 2024 imports, **then** metered invoice generation bills wrong totals and triggers mass refunds. | 4 | 5 | **20** | Critical | Data Eng Lead | **Mitigate**: Run read-only shadow billing job against all 1,800 accounts on Day 4 and diff against flat-rate invoices (`0` unexplainable deltas). **Plan B (Tripwire Day 10)**: Freeze automated Stripe push for flagged accounts (`> $1` variance) and route to manual finance verification queue. |
| `R-02` | **If** Stripe Meter Events API rate-limits our midnight batch flush (1,800 tenants × 24h), **then** end-of-month usage lags into the next billing cycle. | 3 | 5 | **15** | Critical | Staff Backend | **Mitigate**: Run 2-day Sprint-1 load spike in Stripe test mode measuring real sustained RPS; switch from midnight batch to hourly jittered aggregation with idempotency keys. **Plan B (Tripwire Day 8)**: Shard flush across 6 staggered hourly windows by `tenant_id % 6`. |
| `R-03` | **If** Enterprise annual contracts (`42` accounts) are accidentally swept into self-serve metered cutover, **then** we breach signed MSA price locks. | 3 | 4 | **12** | High | Product Ops DRI | **Mitigate**: Export explicit allowlist/denylist (`billing_cohort = 'legacy_msa_locked'`) verified by Finance before dry-run. **Plan B (Tripwire Day 12)**: Enforce hard DB check constraint blocking automated plan transitions for locked cohorts. |
| `R-04` | **If** Finance legal copy for proration disclosures slips past Day 10, **then** checkout UI review misses QA freeze. | 3 | 3 | **9** | Moderate | PM Lead | **Mitigate**: Deliver draft disclosure copy on Day 2 with 5-day legal SLA. **Plan B (Tripwire Day 11)**: Load disclosure banner from remote config JSON so UI QA finishes with placeholder text and legal swaps text pre-launch without redeploy. |
| `R-05` | **If** sole Stripe-specialist engineer gets pulled into P1 incident during Week 3, **then** webhook retry hardening stalls. | 2 | 4 | **8** | Moderate | Eng Manager | **Mitigate**: Pair second backend engineer on webhook handlers during Week 1 and remove primary billing dev from Week 2–3 P1 rotation. **Plan B**: Defer non-essential usage-export CSV to Week 5. |

### 3. Critical-Path Dependency Map
| Dep ID | Upstream | Downstream | Deliverable | Hard Due | Float | Escalation Rule |
| --- | --- | --- | --- | --- | --- | --- |
| `DEP-01` | Finance Lead | Backend Lead | Signed CSV of 42 MSA-locked accounts | Day 5 | `3d` | Escalate to VP Finance on Day 4 noon if undelivered |
| `DEP-02` | Staff Backend | Frontend Eng | OpenAPI contract for `/v1/billing/usage-preview` | Day 6 | `2d` | Frontend develops against Prism mock server from Day 3 |
| `DEP-03` | Security Eng | Release DRI | Webhook signature & RBAC audit sign-off | Day 16 | `2d` | Submit staging env + test ledger on Day 12 |
| `DEP-04` | Support Lead | GTM Launch | Customer FAQ + billing dispute refund macro | Day 17 | `2d` | Draft runbook alongside Day 10 shadow-billing audit |

### 4. Go / No-Go Release Gate (Day 18 — 48 Hours Pre-Launch)
1. Shadow billing reconciliation passes on `100%` of 1,758 eligible accounts (`0` drift `> $0.01`) and `0` of 42 MSA-locked accounts touched.
2. Hourly metered flush sustains `2x` peak tenant volume in staging with zero `429` drops and idempotent replay verified.
3. Rollback drill verified: flipping `feat_metered_billing_sync = false` halts outbound meter events cleanly within `60 seconds`.

### 5. Weekly Sprint Risk Review Protocol (Days 5, 10, 15, 18)
| Review Checkpoint | Mandatory Evidence Reviewed | Escalation Trigger |
| --- | --- | --- |
| **Day 5 (End Sprint 1 W1)** | Shadow-billing dry-run diff CSV (`R-01`) + Stripe test-mode RPS ceiling (`R-02`) | Any variance `> $1.00` on `> 2%` of accounts escalates to Engineering VP + Finance |
| **Day 10 (Midpoint Tripwire)** | Count of unresolved legacy data anomalies & final legal disclosure text (`R-04`) | Activate `R-01` manual finance queue OR `R-04` remote-config fallback immediately |
| **Day 15 (Feature Freeze)** | Staging 2x load soak (`3,600` simulated tenant hourly flushes) + RBAC/webhook audit | Any `429` drop or idempotency duplicate blocks release candidate tag |
| **Day 18 (Go / No-Go)** | Rollback drill sign-off (`60s` kill-switch verified) + Support FAQ live | Missing sign-off from Backend Lead, Finance DRI, or Security defers cutover 7 days |
| **Day 21 (Post-Cutover +24h)** | Live invoice reconciliation diff across first 24h metered cohorts (`0` billing tickets) | Any double-metered tenant triggers instant flag pause and automated credit script |
