# Sprint Risk Scoring & Critical-Path Dependency Playbook

## 1. Probability × Impact Calibration Matrix
Anchor scores objectively so teams stop rating every annoyance as "High":
| Score | Probability (`P`) Anchor | Impact (`I`) Anchor |
| --- | --- | --- |
| `1` | `< 10%` — Rare edge event | Minor cosmetic flaw; `< 0.5` day slip; zero customer impact |
| `2` | `10–25%` — Unlikely but plausible | Localized rework; `1–2` days slip; non-critical feature degraded |
| `3` | `26–50%` — Coin-flip uncertainty | `3–5` days slip; cuts secondary scope or adds manual ops burden |
| `4` | `51–75%` — Likely without intervention | `1–2` weeks slip; misses external commitment or hits revenue flow |
| `5` | `> 75%` — Almost certain unless mitigated | Launch abort, data corruption, compliance breach, or `> 2` weeks slip |

**Exposure Action Tiers (`P × I`)**:
- **`15–25` (Critical / Red)**: Blocking — requires a Sprint-1 de-risking spike, executive visibility, and dated Plan B tripwire.
- **`10–14` (High / Amber)**: Active — named owner tracks weekly with concrete mitigation ticket inside current sprint.
- **`5–9` (Moderate / Yellow)**: Monitored — watch trigger condition during standup/weekly sync.
- **`1–4` (Low / Green)**: Accepted — log for awareness; spend zero extra engineering cycles unless probability rises.

## 2. Five-Domain Pre-Mortem Prompt Checklist
Run a 15-minute pre-mortem ("Imagine it is launch day and we failed—why?") across all 5 domains:
1. **Technical Unknowns**: Unproven third-party API rate limits, unbenchmarked query latency on prod data volume, breaking SDK upgrades, or browser/OS incompatibilities.
2. **External Dependencies**: App Store / Play Store review windows (3–7 days), vendor sandbox provisioning, legal DPA sign-off, DNS/SSL propagation, or partner webhook changes.
3. **Capacity & Bus Factor**: Planned PTO, national holidays, rotating on-call load, single engineer holding all domain knowledge of a legacy module.
4. **Data & Cutover**: Backfill duration exceeding maintenance window, dirty legacy rows violating new `NOT NULL` constraints, irreversible schema changes blocking rollback.
5. **Compliance & GTM**: Missing SOC2/GDPR audit logs, unapproved marketing pricing claims, support team lacking troubleshooting runbooks before launch.

## 3. Critical-Path Dependency Tracker Schema
| Dep ID | Upstream Provider | Downstream Consumer | Artifact Needed | Hard Due Date | Float (Days) | Decoupling Strategy |
| --- | --- | --- | --- | --- | --- | --- |
| `DEP-01` | Platform Infra | Payments API | Production KMS key & IAM role | T-10 days | `2` | Develop against local KMS mock; escalate at T-12 |
| `DEP-02` | Legal & Finance | Web Checkout | Approved Terms + Tax ID display | T-7 days | `3` | Feature-flag copy via config JSON for instant hot swap |
| `DEP-03` | AppSec Team | Release Lead | Pen-test / OWASP sign-off | T-5 days | `1` | Submit staging build + threat model at T-14 |

## 4. Weekly Risk Hygiene Cadence
- **Sprint Planning**: Promote all `Exposure >= 10` mitigations into real tracked sprint tickets (never invisible side work).
- **Mid-Sprint Check**: Verify every upcoming tripwire date; if a trigger fires, execute Plan B immediately instead of hoping for a last-minute miracle.
- **Retrospective**: Record which risks materialized unpredicted so the team's next pre-mortem checklist gets sharper.
