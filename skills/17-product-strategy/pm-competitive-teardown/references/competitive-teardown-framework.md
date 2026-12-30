# Competitive Teardown & Structural Wedge Framework

## 1. Three-Ring Competitive Landscape Model
| Ring | Definition | Typical Buyer Objection | How to Win Against Them |
| --- | --- | --- | --- |
| **Ring 1: Direct Rivals** | Same ICP, same core product category | "Why switch from established tool X?" | 10x faster time-to-value, superior workflow depth, or transparent pricing |
| **Ring 2: Bundled Incumbents** | Giant suite with 70%-good built-in module | "We already pay for Suite Y." | Deep specialized workflow where suite UX causes measurable failure/toil |
| **Ring 3: Status Quo / DIY** | Spreadsheets, bash scripts, manual reviews | "We can just hack this in-house." | Prove maintenance cost, outage risk, and 15-minute setup ROI |

## 2. The Structural-Tradeoff Test (Can They Easily Copy Us?)
Before betting a roadmap on a competitive gap, run every wedge through this 4-question filter:
1. **Business Model Conflict**: Would copying our wedge cannibalize their seat-based or usage-based revenue? (Strong moat if YES.)
2. **Architecture Lock-In**: Does copying require rewriting a 10-year legacy data model or dropping on-prem/monolith assumptions? (Strong moat if YES.)
3. **GTM / Sales Motion Conflict**: Are they optimized for `$100k+` top-down enterprise sales while we win bottom-up self-serve developer adoption? (Strong moat if YES.)
4. **Pure UI / Feature Gap**: Could 2 engineers clone this in 3 weeks? (Weak moat — treat as tactical velocity, not long-term defensibility.)

## 3. Buyer-Decisive Teardown Dimensions
Evaluate every competitor through the buyer's actual chronological journey:
- **Discovery & Trial Friction**: Can a user try without booking a sales demo? Minutes from signup to first real result?
- **Workflow Depth**: Exact number of manual steps, failure modes, and integration blind spots on the #1 daily job.
- **Hidden Pricing Cliffs**: Mandatory annual contracts, SSO "tax" (forcing Enterprise tier just for SAML), per-seat vs. metered overage traps.
- **Data Portability & Lock-In**: Ease of import/export via standard formats (SQL, CSV, JSON, API) vs. proprietary traps.
- **Verified User Pain Themes**: Recurring complaints across public forums, GitHub issues, G2/Reddit (`>= 3` independent reports required to qualify as a theme).

## 4. Honest Sales & Product Battlecard Structure
Every competitor battlecard fits on ONE scannable page (`<= 80` lines):
1. **Quick Verdict (2 sentences)**: Who they are built for and where they shine.
2. **Where They Beat Us Today (Honest)**: 2–3 real scenarios where we should NOT force a bad fit or where we must proactively set expectations.
3. **Where We Structurally Win**: 3 concrete workflow/cost advantages with live proof steps the buyer can test in 5 minutes.
4. **Landmine Discovery Questions**: 3 neutral questions that naturally expose the competitor's hidden limitation without trash-talking (e.g., `"How does your team test lock impact on 50M-row tables before merge today?"`).
5. **Switching Playbook**: Exact import path, parallel-run period, and estimated migration hours to cut switching fear.

## 5. Win/Loss Signal Audit & Cadence Rules
- **Verify Every 90 Days**: Pricing pages and enterprise tiers change quietly; stamp every row with `Verified YYYY-MM` and archive stale sheets.
- **Triangulate With 3 Independent Signals**: Confirm claimed competitor pain across public docs/changelogs, hands-on sandbox trials, and `>= 3` independent customer reviews before putting it on a sales battlecard.
- **Track Lost-Deal Reasons**: Distinguish `"Lost on missing table-stakes compliance"` (roadmap priority) from `"Lost on irrational discounting"` (do not chase).
- **Avoid Competitor-Obsessed Roadmaps**: Reserve `<= 20%` of sprint capacity for defensive parity items and `>= 80%` for deepening your primary structural wedge.
