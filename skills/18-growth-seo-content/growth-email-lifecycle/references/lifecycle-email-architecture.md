# Lifecycle Email Architecture & Deliverability Reference

## 1. Core Lifecycle Journey Trigger & Exit Matrix
| Journey | Entry Trigger | Mandatory Exit / Suppression Rule | Max Emails | Primary Success Metric |
| --- | --- | --- | --- | --- |
| **Activation Onboarding** | `account_created` | Exit immediately on `core_action_completed = true` | 4 (over 10d) | `%` reaching core activation in 7d |
| **Trial Conversion** | `trial_started` (14d) | Exit on `subscription_active` or `account_deleted` | 5 (over 14d) | Trial-to-paid conversion `%` |
| **Feature Adoption Nudge** | Active 14d+ AND `secondary_feature_used = false` | Exit on `secondary_feature_used = true` | 2 (over 10d) | Feature adoption lift vs. holdout |
| **Dunning / Failed Payment** | `invoice_payment_failed` | Exit immediately on `invoice_paid` | 4 (over 12d) | Involuntary churn recovery `%` |
| **At-Risk / Win-Back** | Paid/Active user silent `>= 21 days` | Exit on any `session_started` or `unsubscribed` | 2 (over 14d) | 30-day reactivation rate `%` |

## 2. Deliverability & Authentication Checklist (Gmail / Yahoo 2024+ Rules)
- [ ] **SPF**: Single valid TXT record authorizing sending ESPs with `<= 10` DNS lookups (`~all` or `-all`).
- [ ] **DKIM**: `2048-bit` RSA cryptographic signing enabled on custom sending domain (`s1._domainkey.mail.example.com`).
- [ ] **DMARC**: Published at `_dmarc.example.com` (`p=quarantine` or `p=reject` after monitoring `p=none` aggregate reports).
- [ ] **Subdomain Isolation**: Transactional mail (`auth.example.com`) separated completely from marketing/lifecycle (`mail.example.com`).
- [ ] **One-Click Unsubscribe**: RFC 8058 `List-Unsubscribe-Post: List-Unsubscribe=One-Click` header + visible footer opt-out link processed within `48 hours` (instant preferred).
- [ ] **Sunset Policy**: Auto-suppress chronically unengaged recipients (zero clicks & zero app logins across `90–120 days`) before they trigger spam traps.

## 3. High-Converting Lifecycle Email Anatomy (`75–150` Words)
1. **From Identity**: Real human or role name (`Alex at SchemaGuard <alex@mail.example.com>`) — avoid `noreply@` so replies feed product discovery.
2. **Subject (`<= 48` chars)**: Clear, concrete, lowercase/sentence case (`Your first PR check is 1 YAML file away`).
3. **Opening Hook (1–2 lines)**: Anchor directly in the user's real state (`You connected acme/api yesterday, but no migration workflow has run yet`).
4. **Single Concrete Value Block (3–4 lines)**: Exact copy-paste step, mini-proof, or obstacle solver.
5. **One Primary CTA**: Plain text link or single button (`Copy 6-line workflow ->`).
6. **Human Sign-Off**: Short P.S. inviting direct reply if stuck (`Hit reply if you run Postgres on GitLab or Bitbucket—I read every message`).

## 4. Holdout Testing & Measurement Discipline
- Always hold out `10%` of eligible users from non-essential lifecycle drips for 30 days to verify **true incremental lift** rather than taking credit for users who would have activated organically.
- Track four KPIs per email node: `Delivered %`, `In-App Action Conversion % (48h window)`, `Unsubscribe %`, and `Spam Complaint %`.
- Pause any email node automatically if its spam complaint rate exceeds `0.15%` or unsubscribe rate exceeds `1.0%` over `>= 500` sends.

## 5. Pre-Send Lifecycle QA & Telemetry Gate
- [ ] Liquid/Handlebars merge fallbacks tested (`{{first_name | default: "there"}}`) so zero users ever receive `"Hi ,"` or raw `{{variable}}` tags.
- [ ] Plain-text multipart MIME version included cleanly alongside minimal HTML (never image-only emails that trigger spam filters).
- [ ] Behavioral exit rules verified against live staging event replay (e.g., upgrading at Day 1 cancels Day 2, Day 5, and Day 11 scheduled jobs cleanly).
- [ ] Every CTA link carries clean attribution params (`utm_source=lifecycle&utm_medium=email&utm_campaign=trial_e02`) and lands directly on the target in-app step (deep link, never generic homepage).
- [ ] Seed inbox test passed across Gmail, Outlook, and Apple Mail verifying `SPF=PASS`, `DKIM=PASS`, `DMARC=PASS`, and clean mobile rendering (`375px`).
