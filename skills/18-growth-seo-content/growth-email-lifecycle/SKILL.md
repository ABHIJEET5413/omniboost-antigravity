---
name: growth-email-lifecycle
category: 18-growth-seo-content
tags: [lifecycle-email, onboarding-drip, deliverability, retention-email, reactivation]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Designs behavior-triggered lifecycle email sequences (onboarding activation, trial-expiry conversion, expansion nudges, churn win-back) with deliverability hygiene (SPF/DKIM/DMARC), exit triggers, and plain-text-first copy. Use when architecting product lifecycle drips, trial nurture flows, or transactional email journeys. Do not use when drafting public web landing copy (use growth-landing-copywriting), planning social community launches (use growth-devrel-launch-playbook), building backend SMTP/webhook workers (use be-background-jobs-queues), or analyzing funnel SQL drop-off (use growth-funnel-analytics).
---

# Lifecycle Email & Retention Sequence Architect

## Pre-Flight Inspection Gate
1. Map the user's exact behavioral activation milestones (`signed_up`, `first_project_created`, `core_action_completed`, `trial_day_11`, `inactive_14d`) — NEVER design calendar-blind blasts that ignore what the user already accomplished in-app.
2. Verify sender domain authentication readiness (`SPF`, `DKIM`, `DMARC`, dedicated marketing subdomain vs. root transactional domain, RFC 8058 one-click `List-Unsubscribe` header) so messages reach the Primary inbox.
3. Confirm email type boundaries: separate strictly **Transactional** (receipts, password resets, security alerts — no marketing links) from **Lifecycle/Marketing** (requires explicit opt-out and compliance with CAN-SPAM/GDPR).

## Deterministic Execution Protocol
1. **Architect Trigger & Exit State Rules First**: For every sequence, specify exact **Entry Trigger**, **Suppression / Exit Condition** (e.g., `"Exit immediately once core_action_completed = true"`), **Frequency Cap**, and **Send-Window Guard** so active users never get nagged about steps they already finished.
2. **Sequence 4–6 High-Utility Touchpoints**: Limit onboarding/trial drips to concise, single-goal emails spaced by natural product cadence (`Day 0 -> Day 2 -> Day 5 -> Day 10 -> Day 13`), each addressing ONE specific obstacle or aha-moment.
3. **Write Scannable Plain-Text-First Copy With One CTA**: Craft specific, non-clickbait subject lines (`<= 48` chars), personalized behavioral context, `<= 140` words of body copy, and strictly ONE unmistakable link/button CTA per email.
4. **Embed Deliverability & Compliance Safeguards**: Isolate bulk lifecycle sending on a warmed subdomain (`mail.example.com`), enforce double-opt-in or bounce suppression (`hard bounce -> instant block`), and monitor spam complaint rates strictly below `0.1%`.
5. **Define Per-Email Conversion & Unsubscribe Metrics**: Measure downstream **product action completion (`%` activating within 48h of send)** — NOT vanity open rates distorted by Apple MPP bot pre-fetching.

## Quantitative & Structural Guardrails
- Enforce strict global frequency cap: `<= 2` lifecycle emails per user per `7-day` rolling window (excluding critical transactional receipts/alerts).
- Keep subject lines `<= 48` characters (avoiding mobile truncation), preview text `35–80` characters, and body length `75–150` words with strictly `1` primary CTA link.
- `100%` of onboarding/trial emails MUST declare a deterministic **Exit Condition** tied to live behavioral events (never email `"Finish setup!"` to a user who finished setup 2 hours ago).
- Maintain deliverability health ceilings: spam complaint rate `< 0.1%` (Gmail/Yahoo hard limit `0.3%`), hard bounce rate `< 2%`, and unsubscribe rate `< 0.5%` per send.
- Never mix promotional upsells into critical transactional security/billing emails (password reset, 2FA code, invoice receipt).

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Calendar-Blind Nagging**: Sending `"Hey, you haven't created your first project yet!"` on Day 3 to a paying power user who created 12 projects on Day 1.
- **Newsletter-Style 5-CTA Kitchen Sink**: Jamming blog posts, webinar promos, feature changelogs, and pricing links into one onboarding email, splitting click intent to zero.
- **Fake "Re:" / "Fwd:" Deceptive Subjects**: Using fake reply prefixes or urgent `"Account Suspended"` clickbait to game open rates while spiking spam complaints and destroying sender reputation.
- **Shared Transactional & Bulk IP/Domain**: Blasting cold/re-engagement campaigns from the same root domain that sends password resets, landing login codes in Spam.
- **Open-Rate Optimization Theater**: Celebrating a `45%` open rate inflated by email privacy proxies while actual in-app activation stays flat at `2%`.

## Progressive References & Worked Example
- Behavioral trigger matrix, deliverability checklist (SPF/DKIM/DMARC), and lifecycle templates: [references/lifecycle-email-architecture.md](references/lifecycle-email-architecture.md)
- Complete worked example: [examples/14-day-saas-trial-drip.md](examples/14-day-saas-trial-drip.md)
