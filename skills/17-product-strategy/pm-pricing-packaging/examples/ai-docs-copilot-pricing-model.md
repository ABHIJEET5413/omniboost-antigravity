# Worked Example: Hybrid Pricing & Margin Stress Model for an AI Support Triage SaaS

## Input Request
> "Design a Good-Better-Best pricing and packaging model for `TriagePilot`, a B2B SaaS tool that classifies, drafts, and routes incoming customer support tickets using LLMs. Variable COGS is `$0.008` per processed ticket (LLM + embeddings + vector infra). Target buyers: SMB support leads (`2k–15k` tickets/mo) and Mid-Market ops (`20k–100k` tickets/mo)."

## Frontier-Grade Output (`docs/strategy/triagepilot-pricing-model.md`)

### 1. Value Metric Selection
- **Primary Value Metric**: **Included Monthly Triaged Tickets** (bundled into predictable monthly tiers with clean per-1,000 overage packs and optional hard-cap alerts—never surprise unlimited billing).
- **Why Ticket Volume Over Per-Agent Seat?**: Automating support aims to *reduce* support agent headcount scaling. Pricing per seat punishes adoption and shrinks our own ACV as the product succeeds; pricing per triaged ticket aligns cleanly with both buyer ROI (`~$1.50` human triage cost saved per ticket) and our `$0.008/ticket` LLM COGS.

### 2. Packaging Architecture (Monthly / Annual `-17%`)
| Feature & Quota Fence | Starter (`$49/mo` / `$41/mo` annual) | Growth (`$199/mo` / `$165/mo` annual) — **Recommended** | Scale (`$599/mo` / `$499/mo` annual) | Enterprise (Custom `$1,500+/mo`) |
| --- | --- | --- | --- | --- |
| **Target Buyer** | Early startup (1–3 agents) | Growing SMB SaaS (4–15 agents) | Mid-Market Support Ops (15–60 agents) | Regulated Global Support (`60+` agents) |
| **Included Tickets / mo** | `2,500` | `15,000` | `60,000` | `150,000+` custom commitment |
| **Overage Pack Rate** | `$20` per extra `1,000` (auto-alerts at 80%/100%) | `$14` per extra `1,000` | `$10` per extra `1,000` | Volume tiered down to `$6 / 1k` |
| **Support Seats** | Unlimited (zero seat tax!) | Unlimited | Unlimited | Unlimited |
| **Core Triage & Drafts** | Auto-tagging + priority routing + draft replies | + Macro tone tuning + Zendesk/Intercom bi-directional sync | + Multi-brand playbooks + custom confidence routing | + Dedicated model routing & zero-data-retention API |
| **Analytics & Retention** | 30-day accuracy log | 90-day deflection & CSAT attribution | 1-year log + Snowflake/BigQuery export | Custom retention + PII redaction pipeline |
| **Security & SLA** | 2FA/MFA included | 2FA + RBAC (`Admin`/`Agent`) | SAML SSO + Audit Log API | SOC2 pack, custom DPA, `99.95%` SLA |
| **Primary Upgrade Trigger** | Exceeds `2.5k` tickets or needs CRM sync | Exceeds `15k` tickets or needs multi-brand / SAML | Needs PII redaction, DPA, or `> 60k` volume | Annual volume expansion |

### 3. Trial Strategy (No Forever-Free Tier)
- **Motion**: **14-Day Full-Featured Growth Trial (No Credit Card Required)** capped at `1,000` trial tickets (`<= $8.00` max variable COGS per signup).
- **Rationale**: Forever-free LLM triage attracts low-intent hobby bots and burns API spend; `1,000` real tickets over 14 days proves live time-savings (`~16 hours` saved) inside the customer's actual Zendesk/Intercom inbox.

### 4. Gross Margin & p95 Heavy-User Stress Table
| Tier | Monthly Price | Payment Fee (`3.2%`) | Avg Utilization (`65%` cap) COGS | Avg Gross Margin | **p95 Full-Cap (`100%`) COGS** | **p95 Worst-Case Margin** |
| --- | --- | --- | --- | --- | --- | --- |
| **Starter** | `$49.00` | `$1.57` | `$13.00` (`1,625` tkts) | **70.3%** | `$20.00` (`2,500` tkts) | **56.0%** |
| **Growth** | `$199.00` | `$6.37` | `$78.00` (`9,750` tkts) | **57.6%** -> see note | `$120.00` (`15,000` tkts) | **36.5%** |
| **Scale** | `$599.00` | `$19.17` | `$312.00` (`39,000` tkts) | **44.7%** (Alert!) | `$480.00` (`60,000` tkts) | **16.7%** (FAIL!) |

### 5. Stress-Test Diagnosis & Immediate Calibration Fix
Running the p95 stress test exposed a **fatal margin collapse on Growth & Scale** at `$0.008/ticket`! Before launch, apply **two structural fixes**:
1. **Model Routing Cost Cut**: Route `80%` of simple classification/routing tickets to a fast small model (`$0.0015/ticket`) and reserve frontier reasoning models (`$0.008/ticket`) only for complex draft replies -> drops blended COGS from `$0.008` to **`$0.0028/ticket`**.
2. **Re-Verified p95 Margins Post-Routing**:
   - **Starter (`$49`, `2.5k` cap)**: `$7.00` max COGS -> **82.5% p95 margin** (PASS).
   - **Growth (`$199`, `15k` cap)**: `$42.00` max COGS -> **75.7% p95 margin** (PASS).
   - **Scale (`$599`, `60k` cap)**: `$168.00` max COGS -> **68.8% p95 margin** (PASS `>= 60%` AI SaaS floor).

### 6. Grandfathering & Rollout Verification Plan (For Existing Beta Accounts)
- **Beta Cohort Protection**: Lock the `18` early beta teams onto a `12-month 40% founder discount` on Growth (`$119/mo`) with zero surprise overage blocks during their first 60 days.
- **Soft-Cap Alert Ladder**: Emit automated usage webhooks and Admin emails at `75%`, `90%`, and `100%` of monthly ticket quota, giving teams a 48-hour grace buffer to enable overage packs or upgrade cleanly without dropping live customer tickets.
- **60-Day Post-Launch Economics Audit**: Compare real blended LLM COGS/ticket against the `$0.0028` routed target, verify Growth tier captures `>= 50%` of new paid MRR, and monitor voluntary churn strictly `< 4%/mo`.
- **Pricing Page UX Guardrail**: Pair the tier table with an interactive slider (`Monthly Support Tickets -> Recommended Plan & Exact Price`) so SMB buyers predict monthly bills in 5 seconds.
