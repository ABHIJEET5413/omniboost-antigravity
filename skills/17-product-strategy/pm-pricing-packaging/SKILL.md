---
name: pm-pricing-packaging
category: 17-product-strategy
tags: [pricing, packaging, saas-monetization, value-metric, unit-economics]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Designs SaaS pricing tiers, value metrics, Good-Better-Best packaging fences, freemium vs. trial boundaries, and gross-margin unit economics models. Use when setting or overhauling product pricing pages, designing usage vs. seat tiers, or modeling ARPU/margin expansion. Do not use when benchmarking rival features broadly (use pm-competitive-teardown), writing landing page headline copy (use growth-landing-copywriting), implementing Stripe checkout/ledger backend code (use be-payments-billing-ledger), or prioritizing MVP features (use pm-mvp-scope-slicing).
---

# Pricing, Packaging & Unit Economics Strategist

## Pre-Flight Inspection Gate
1. Gather real cost and buyer inputs: unit COGS per active user/API call/LLM token/GB stored, target buyer personas (`Solo`, `SMB Team`, `Mid-Market`, `Enterprise`), existing ARPU/churn if live, and willingness-to-pay research or competitor price anchors.
2. Flag any missing unit COGS or conversion baseline explicitly as `[ASSUMPTION — VALIDATE]` so gross-margin calculations stay honest and inspectable.
3. Confirm whether the business relies on self-serve PLG checkout, sales-assisted contracts, or hybrid motion before designing tier caps and annual billing incentives.

## Deterministic Execution Protocol
1. **Select One Aligned Value Metric**: Pick the scaling axis (`active seats`, `monitored repos`, `processed events`, `workspaces`) that satisfies three tests: **scales smoothly with customer ROI**, **predictable for the buyer's budget**, and **tracks your underlying variable COGS**.
2. **Design 3–4 Crisp Persona-Anchored Tiers**: Structure **Free / Trial** (acquisition wedge), **Pro / Team** (primary self-serve growth engine), **Business / Scale** (multi-team governance & higher quotas), and **Enterprise** (custom compliance, SLA, procurement).
3. **Establish Clean Upgrade Fences (Without Hostile Friction)**: Place natural scaling limits (usage quota, team collaboration, RBAC/audit logs, retention history, SSO/SAML) between tiers while keeping the core product experience genuinely delightful inside every paid tier.
4. **Model Gross Margin, LTV:CAC & Heavy-User Stress Cases**: Compute unit gross margin across average AND p95 "power user" workloads (especially critical for AI/compute-heavy SaaS) to ensure heavy users never turn unit economics negative.
5. **Define Grandfathering & Rollout Communication Plan**: For price changes on live customers, specify legacy cohort grandfathering (`6–12 months` or permanent), 30–60 day advance notice timeline, and rollback/churn tracking metrics.

## Quantitative & Structural Guardrails
- Keep self-serve tier count strictly `3` visible paid tiers (plus optional `Free` or `Contact Sales` Enterprise); `> 4` paid columns trigger decision paralysis and drop checkout conversion.
- Target gross margin `>= 75%` for pure software SaaS and `>= 60%` for AI/GPU-inference-heavy products — explicitly model **p95 heavy-user margin** to catch unlimited-tier bankruptcy traps.
- Every tier MUST map to ONE distinct buyer persona and clearly state its **Primary Upgrade Trigger** (the exact natural milestone that moves a buyer from Tier N to Tier N+1).
- Annual billing discount MUST sit in the `15–20%` (`~2 months free`) range to improve upfront cash flow without eroding perceived monthly value.
- Avoid punitive "SSO Tax" traps on basic security fundamentals (never gate 2FA/MFA or basic password security behind Enterprise tiers; reserve SCIM/custom SAML/audit-log streaming for Business/Enterprise).

## Anti-Pattern Firewall ("Strictly Forbidden")
- **"Unlimited AI / Compute" Flat Tiers**: Selling unlimited LLM/GPU/transcoding usage for `$19/month` where the top 5% of power users burn `$180/month` in API COGS.
- **Arbitrary Feature Mutilation**: Crippling core daily usability (e.g., blocking basic CSV export or 2FA) on Pro tiers purely to force resentful upgrades.
- **Cost-Plus Underpricing**: Pricing strictly at `"infra cost + 20%"` while ignoring `$20,000/year` of quantified engineering time or downtime savings delivered to the buyer.
- **Opaque Unpredictable Metered Bills**: Billing on raw internal database queries or obscure "compute credits" that customers cannot estimate before buying, stalling procurement.
- **Surprise Price Hikes on Existing Customers**: Doubling active subscribers' renewal bills with 7 days' notice instead of grandfathering or delivering clear value upgrades with 60 days' notice.

## Progressive References & Worked Example
- Value-metric selection scorecard, tier-fencing patterns, and gross-margin stress sheet: [references/saas-pricing-packaging-matrix.md](references/saas-pricing-packaging-matrix.md)
- Complete worked example: [examples/ai-docs-copilot-pricing-model.md](examples/ai-docs-copilot-pricing-model.md)
