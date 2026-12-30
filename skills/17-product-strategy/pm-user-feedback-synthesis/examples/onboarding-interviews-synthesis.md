# Worked Example: Synthesizing 12 Trial Drop-Off Interviews & Support Tickets

## Input Request
> "Synthesize findings from 8 trial-exit user interviews (`INT-01..INT-08`) and 4 onboarding support tickets (`TKT-101..TKT-104`) for our API monitoring SaaS where 58% of trials stall before creating their first alert rule."

## Frontier-Grade Output (`docs/research/q2-trial-stall-synthesis.md`)

### 1. Study Metadata & Sampling Biases
- **Sample Size (`N = 12` unique trial accounts)**: 8 structured 20-min interviews (`INT-01..08`: 5 SMB Engineering Leads, 3 Solo Devs) + 4 Day-1 support tickets (`TKT-101..104`).
- **Collection Window**: May 4 – May 28, 2026 (accounts that signed up and did NOT activate within 7 days).
- **Explicit Sampling Biases**:
  1. *Non-Responder Bias*: `38` stalled accounts were emailed; `8` accepted interviews (self-selected more vocal technical leads).
  2. *SMB Skew*: Zero Enterprise (`> 500` employee) trial accounts appear in this cohort; findings apply strictly to self-serve SMB/Solo trials.
  3. *No Retained Control Group*: Only stalled accounts were sampled; themes must be cross-checked against activated trials before removing existing power-user controls.

### 2. Ranked Validated Pain Themes (Unique Accounts × Severity)
| Rank | Root JTBD Theme | Unique Accounts | Evidence Tier | Segment Breakdown | Representative Grounded Evidence |
| --- | --- | --- | --- | --- | --- |
| **1** | **Blind Auth Setup for Protected Endpoints**: Users need to verify an authenticated health check works before saving an alert, but get opaque `401` failures with zero response preview. | **7 / 12** (`58%`) | Tier 1 & 2 (Active blocker) | 5 SMB Leads, 2 Solo | `"I pasted our bearer header twice and it just said Check Failed with no status body, so I closed the tab."` `[INT-03]`; `"Can't tell if your IP is blocked or my token syntax is wrong."` `[TKT-102]` |
| **2** | **Slack/PagerDuty Permission Gate Too Early**: Wizard forces connecting team Slack workspace on Step 2 before the developer even knows if the monitor works, stalling non-admins waiting for IT approval. | **5 / 12** (`42%`) | Tier 1 (Active blocker) | 5 SMB Leads | `"I don't have Slack app install rights—I just wanted to test it against my email first and show my manager."` `[INT-06]` |
| **3** | **Alert Threshold Guesswork**: New users freeze on blank latency/error-rate threshold inputs because they lack baseline p95 numbers for their own endpoints. | **4 / 12** (`33%`) | Tier 2 (Friction) | 2 SMB Leads, 2 Solo | `"Asking me for an exact millisecond threshold on Day 1 made me realize I had to go dig through Datadog first."` `[INT-01]` |

### 3. Signals to Monitor & Disconfirming Evidence
- **Single-Account Outliers (Do Not Build Yet)**: Custom GraphQL schema assertion builder (`1 / 12`, `[INT-07]`); Terraform provider during free trial (`1 / 12`, `[INT-04]`).
- **Contradictory Signal**: Two Solo Devs (`[INT-02]`, `[INT-08]`) stated the setup wizard felt fast (`< 3 min`) for **public unauthenticated URLs** and churned simply because they were evaluating 4 tools simultaneously for a future Q4 project.

### 4. Opportunity Solution Tree & Cheapest Validation Experiments
1. **Opportunity #1 (`7/12`) — Inline "Test Check Now" Inspector**:
   - *Hypothesis*: Showing live HTTP status, redacted response headers, and first 500 bytes of error body inside the setup form will lift first-monitor completion by `>= 15 pp`.
   - *Cheapest Test*: Ship lightweight `/v1/monitors/dry-run` preview button behind `feat_dry_run_preview` to `50%` of new signups for 14 days.
2. **Opportunity #2 (`5/12`) — Email-First Default Alerting**:
   - *Hypothesis*: Defaulting alerts to the signup email and moving Slack/PagerDuty OAuth to an optional post-activation banner removes IT-admin stall.
   - *Cheapest Test*: A/B test optional "Skip Slack for now (use my email)" default on Step 2 across 400 consecutive trial signups.
3. **Opportunity #3 (`4/12`) — Auto-Suggested Baseline Thresholds**:
   - *Hypothesis*: Running 3 probe pings during dry-run and pre-filling `"Alert if latency > 3x observed baseline"` eliminates blank-form paralysis.

### 5. Raw Atomic Evidence Log (Traceability Sample)
| Source ID | Persona / Segment | Evidence Tier | Root JTBD Tag | Verbatim Excerpt Grounded in Raw Notes |
| --- | --- | --- | --- | --- |
| `INT-01` | SMB Eng Lead | Tier 2 (Friction) | Threshold Guesswork | `"Asking me for an exact millisecond threshold on Day 1 made me realize I had to go dig through Datadog first."` |
| `INT-02` | Solo Dev | Tier 3 (Neutral) | Multi-Tool Eval | `"Public URL setup took two minutes; we just aren't picking a vendor until Q4 budget opens."` |
| `INT-03` | SMB Eng Lead | Tier 1 (Blocker) | Blind Auth Setup | `"I pasted our bearer header twice and it just said Check Failed with no status body, so I closed the tab."` |
| `INT-06` | SMB Eng Lead | Tier 1 (Blocker) | Early Slack Gate | `"I don't have Slack app install rights—I just wanted to test it against my email first and show my manager."` |
| `TKT-102` | SMB Eng Lead | Tier 1 (Blocker) | Blind Auth Setup | `"Can't tell if your IP is blocked or my token syntax is wrong."` |

### 6. Next-Sprint Measurement & Follow-Up Plan
- **Success Bar**: Shipping Opportunities `#1` and `#2` together targets lifting 7-day trial-to-first-active-alert completion from `42%` to `>= 58%` across the next `500` non-internal signups while keeping onboarding support tickets per 100 signups strictly `<= 4`.
- **Follow-Up Discovery**: Interview `5` newly activated Enterprise trials next month to verify whether SAML/IP-allowlist docs become the next sequential bottleneck after Step-1 auth preview ships.
