# SaaS Pricing, Value Metric & Unit Economics Playbook

## 1. Value Metric Selection Matrix
Evaluate candidate scaling axes against all 4 tests before committing:
| Value Metric | Best Fit | Predictability | Expansion Power | Main Risk |
| --- | --- | --- | --- | --- |
| **Per Active Seat** | Daily team collaboration & workflow tools | High | Strong as headcount grows | Discourages viral seat sharing ("login sharing") |
| **Tiered Usage Packs** | APIs, observability, CI minutes, AI credits | Medium-High | Scales automatically with value | Overage anxiety if soft caps/alerts are missing |
| **Hybrid (Base + Metered)** | AI SaaS & infra tools with high variable COGS | High | Protects margin + captures expansion | Requires clean visual usage estimator on pricing page |
| **Flat Per Workspace / Repo** | DevTools, security scanners, monitoring | Very High | Upgrades via tier limits/compliance | Leaves enterprise expansion money on table without Enterprise tier |

## 2. Clean Tier-Fencing Architecture (Good-Better-Best)
| Fence Category | Free / Starter | Pro / Team (Anchor) | Business / Scale | Enterprise |
| --- | --- | --- | --- | --- |
| **Primary Persona** | Solo / Evaluator | Core 3–15 person team | Multi-team scaling org | Regulated `200+` org |
| **Core Workflow** | Full core magic (capped volume) | Full workflow + high quotas | Priority compute + advanced rules | Custom limits + dedicated infra |
| **Collaboration** | 1 user / 1 workspace | Shared workspaces + roles | Granular RBAC + approval flows | Multi-org + SCIM provisioning |
| **History & Audit** | 7–14 days | 90 days | 1 year + audit log export | Custom retention + SIEM stream |
| **Security & SLA** | 2FA/MFA included | 2FA + API token scopes | SAML SSO + IP allowlist | Custom DPA, SOC2 pack, `99.95%` SLA |

## 3. Freemium vs. Time-Boxed Free Trial Decision Rules
- Choose **Freemium** when: marginal COGS per free user is `< $0.25/mo`, product has natural viral/sharing loops, and free users convert organically as volume grows.
- Choose **14-Day Reverse/Full Free Trial (No Credit Card)** when: variable COGS is moderate (`$1–$5/trial`), full power needs experiencing before purchase, and time-to-value is `< 30 minutes`.
- Choose **Guided Pilot / Paid Proof-of-Value** when: ACV exceeds `$15,000/yr` and integration requires custom engineering support.

## 4. Unit Economics & Heavy-User Stress Formula
Compute both **Average** and **p95 Power-User** gross margins before publishing any price:
- `Gross Margin % = (Monthly Tier Revenue - Monthly Variable COGS - Payment Fees) / Monthly Tier Revenue`
- `Payment Fees`: Model `~3.2%` (`2.9% + $0.30` Stripe + FX/invoicing overhead).
- `Variable COGS`: Sum exact LLM tokens (input + output), storage GB, egress, third-party enrichment API calls, and dedicated compute hours.
- **Safety Rule**: If `p95 Power-User Margin < 30%`, replace "Unlimited" with transparent monthly quota packs plus optional overage billing or soft throttling.

## 5. Price-Change Rollout & Grandfathering Protocol
1. **Segment Impact**: Calculate exact % increase per existing account cohort; flag any account facing `> 25%` jump for high-touch outreach.
2. **Legacy Protection**: Offer existing paying users either `12-month legacy rate lock` or an early-lock annual renewal at old rates.
3. **Notice Window**: Send clear email `>= 45–60 days` before effective renewal date summarizing new delivered value and exact next-invoice amount.
4. **Post-Change Monitoring**: Track 60-day voluntary churn, downgrade %, expansion MRR, and support ticket volume against pre-change baseline.
