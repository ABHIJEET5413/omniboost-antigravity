# Qualitative Feedback Synthesis & JTBD Evidence Protocol

## 1. Evidence Strength Ladder (Mom Test Calibration)
Weight every coded utterance by behavioral reliability rather than enthusiasm:
| Tier | Evidence Class | Example Utterance | Weight |
| --- | --- | --- | --- |
| **Tier 1 (Strongest)** | Current paid workaround or active churn | "We spend 4 hrs/week pasting CSVs into Airtable because export breaks." | `3x` |
| **Tier 2 (Strong)** | Concrete recent past failure (< 30 days) | "Last Tuesday I missed the SLA because notifications went to spam." | `2x` |
| **Tier 3 (Moderate)** | Repeated friction with tolerable workaround | "It takes 6 clicks to filter by region, which gets annoying." | `1x` |
| **Tier 4 (Weak)** | Hypothetical future compliment / wish | "Yeah, I'd probably use an AI dashboard if you built one." | `0.25x` |

## 2. Standard Atomic Coding Schema
Log raw observations into a structured evidence matrix before writing any prose summary:
| Field | Allowed Values | Purpose |
| --- | --- | --- |
| `Source ID` | `INT-01`, `TKT-402`, `CHURN-19` | Enables auditability back to raw transcript |
| `Account / Persona` | `SMB Admin`, `Mid-Market Dev`, `Free Solo` | Detects segment divergence |
| `Severity` | `Blocker (3)`, `Friction (2)`, `Delighter (1)` | Separates must-fix churn drivers from polish |
| `Evidence Tier` | `Tier 1..Tier 4` | Down-weights speculative polite compliments |
| `Root JTBD` | `"When [situation], I want to [progress], so I can [outcome]"` | Decouples problem from literal UI request |

## 3. Sampling Bias Audit Checklist
Check and report these 5 biases at the top of every synthesis memo:
1. **Plan-Tier Skew**: Did free users submit 80% of tickets while paying enterprise accounts stayed silent?
2. **Survivorship Bias**: Did we only interview happy power users while excluding Day-1 signups who never returned?
3. **Recency / Incident Distortion**: Did a single outage last Tuesday spike support complaints artificially?
4. **Interviewer Leading Bias**: Did questions ask *"Would you use feature X?"* instead of *"Walk me through the last time you did Y"*?
5. **Channel Self-Selection**: Power users post in GitHub/Discord; silent mainstream buyers rarely open forums.

## 4. Opportunity Solution Tree Mapping Format
Translate each top validated theme directly into product discovery next steps:
- **Outcome Target**: Quantified product metric impacted (e.g., `Week-1 activation %`).
- **Validated Opportunity (Root Pain)**: Exact `k / N` accounts + verbatim anchor quote + current workaround cost.
- **Candidate Experiments (2–3 Distinct Options)**:
  - *Option A (Low-Effort Fix)*: Copy/default/workflow tweak testable in `< 3 days`.
  - *Option B (Structural Product Change)*: Deeper capability requiring 1–2 sprint PRD.
- **Cheapest Falsification Test**: Clickable prototype test, concierge manual test, or instrumentation check before full build.

## 5. Pre-Share Synthesis Verification Gate
- [ ] Every single verbatim quote matches its cited `Source ID` character-for-character.
- [ ] Every frequency reports **unique accounts/respondents (`k / N`)**, never raw mention counts.
- [ ] Sample size `N`, segment breakdown, and `>= 2` explicit sampling biases appear above the fold.
- [ ] At least one contradictory or disconfirming data point is documented honestly.
- [ ] Zero fake market-wide percentages extrapolated from small qualitative cohorts (`N < 30`).
