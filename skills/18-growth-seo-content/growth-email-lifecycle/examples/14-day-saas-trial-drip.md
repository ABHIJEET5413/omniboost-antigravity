# Worked Example: Behavior-Triggered 14-Day SaaS Trial Sequence

## Input Request
> "Design a behavior-triggered 14-day trial lifecycle email flow for `RepoShield` (a GitHub PR security scanner SaaS). Include exact entry/exit triggers, suppression logic, frequency caps, and ready-to-send copy for the 3 highest-leverage touchpoints."

## Frontier-Grade Output (`docs/growth/reposhield-trial-lifecycle.md`)

### 1. State Machine & Global Guardrails
- **Sending Subdomain**: `mail.reposhield.example.com` (SPF + 2048-bit DKIM + DMARC `p=quarantine`, RFC 8058 one-click unsubscribe).
- **Global Frequency Cap**: Max `2` lifecycle emails per user in any `7-day` rolling window; `10%` randomized holdout cohort on non-expiry nudges to verify incremental lift.
- **Global Exit Conditions**: Suppress immediately upon `plan = paid`, `trial_cancelled = true`, `unsubscribed = true`, or `hard_bounced = true`.

### 2. Sequence Architecture Table
| Step | Timing | Behavioral Branch Condition | Suppression / Skip Rule | Goal / Primary CTA |
| --- | --- | --- | --- | --- |
| **E-01** | `T + 15 min` | `trial_started` AND `gh_app_installed = false` | Skip if GitHub App already connected during signup | Connect first repository (`2 min`) |
| **E-02** | `Day 2` | `gh_app_installed = true` AND `first_pr_scan = false` | Skip if `first_pr_scan = true` | Trigger dry-run scan on an open PR |
| **E-03** | `Day 5` | `first_pr_scan = true` AND `active_repos < 3` | Skip if `>= 3` repos active | Show concrete time/risk stats + enable on remaining core repos |
| **E-04** | `Day 11` | `trial_active = true` (all un-converted accounts) | Skip if already upgraded | Personalized trial summary (`N` PRs scanned, `K` secrets/CVEs caught) + Upgrade CTA |
| **E-05** | `Day 14` | `trial_expired = true` AND `plan = free` | Skip if upgraded | Transparent transition to Free 1-repo tier + 1-click Team activation |

---

### 3. Ready-to-Send Copy (Top 3 High-Leverage Nodes)

#### E-01 (`T + 15m` — Stalled Before GitHub App Install)
- **From**: `Maya at RepoShield <maya@mail.reposhield.example.com>`
- **Subject (43 chars)**: `Finish connecting your first repo (2 mins)`
- **Preview**: `Read-only PR access—zero code stored on our servers.`
- **Body (96 words)**:
  > Hi `{{first_name}}`,
  >
  > You created your RepoShield workspace a few minutes ago, and you're one step away from seeing your first automated PR dependency & secret check.
  >
  > Our GitHub App only requests read-only diff access on the single repo you pick—we never store source code or require production credentials.
  >
  > **[Connect 1 Repository ->](https://app.reposhield.example.com/onboarding/github)**
  >
  > If you need a GitHub org admin to approve the install, forward them our 1-page permissions summary inside the setup link. Hit reply if you hit any snag—I read every response.
  >
  > — Maya

#### E-02 (`Day 2` — Installed App, Zero PR Scans Yet)
- **Subject (46 chars)**: `Run a 10-second test scan on {{primary_repo}}`
- **Preview**: `No need to wait for a teammate's next pull request.`
- **Body (92 words)**:
  > Hi `{{first_name}}`,
  >
  > RepoShield is connected to `{{primary_repo}}`, but no pull request has triggered a check yet.
  >
  > Instead of waiting for your next feature branch, you can run a read-only baseline check against your default branch right now—it takes ~10 seconds and flags exposed tokens, outdated lockfile CVEs, and unsafe workflow permissions without opening a noisy PR.
  >
  > **[Run Read-Only Baseline Scan ->](https://app.reposhield.example.com/repos/{{primary_repo}}/baseline)**
  >
  > — Maya

#### E-04 (`Day 11` — Personalized Proof Before Expiry)
- **Subject (44 chars)**: `Your RepoShield trial ends in 3 days`
- **Preview**: `{{prs_scanned}} PRs checked • {{issues_caught}} risks flagged.`
- **Body (110 words)**:
  > Hi `{{first_name}}`,
  >
  > Your 14-day RepoShield Team trial wraps up on `{{trial_end_date}}`. Here is what your workspace checked so far:
  > - **{{prs_scanned}}** pull requests scanned (`median check time: {{median_sec}}s`)
  > - **{{issues_caught}}** high-severity dependency or secret risks flagged before merge
  > - **{{active_repos}}** protected repositories
  >
  > To keep multi-repo protection and Slack digests running without interruption (`$49/mo` flat per org—unlimited seats), activate Team billing before `{{trial_end_date}}`:
  >
  > **[Keep Team Protection Active ->](https://app.reposhield.example.com/billing/upgrade)**
  >
  > If you don't upgrade, you will automatically drop to our Free 1-repo tier—zero surprise charges.
  >
  > — Maya
