# North Star Metric & Causal KPI Tree Methodology

## 1. Validated North Star Metric Patterns by Business Model
| Business Model | Weak Vanity Metric (Avoid) | Strong Value-Exchange NSM | Why It Predicts Durable Revenue |
| --- | --- | --- | --- |
| **B2B Collaboration SaaS** | Total registered seats | Weekly Active Teams completing `>= 3` core workflows | Multi-user habit locks in expansion & renewal |
| **Developer Tool / API** | Total API keys issued | Weekly Production Workspaces hitting `>= 1,000` successful calls | Proves moved past local sandbox into prod |
| **Two-Sided Marketplace** | App installs or GMV alone | Weekly Completed Transactions with 5-star/no-dispute fulfillment | Balances liquidity across both supply & demand |
| **Consumer Subscription** | Total trial starts | Weekly Subscribers completing `>= 2` core habit sessions | Strongly predicts Month-2+ renewal before billing |
| **Data / Analytics SaaS** | Total dashboards created | Weekly Active Decision-Makers viewing `>= 2` shared queries | Filters abandoned one-off charts from real usage |

## 2. The 4-Lever MECE Decomposition Equation
Nearly every product North Star factors cleanly into four distinct operational levers:
- **Breadth** (How many accounts/users are active?): `New Activated Accounts + Retained Active Accounts + Resurrected Accounts`.
- **Depth** (How deeply does each active account engage?): `Core Actions per Active Account` or `Active Seats per Team`.
- **Frequency** (How often do they return within the natural usage cycle?): `Active Days per Week` (`L4+/7` for daily tools, `W3+/4` for weekly tools).
- **Efficiency** (How reliably does intent convert into delivered value?): `Successful Action Rate` (e.g., `1 - Error/Abandonment Rate`).

## 3. Anti-Gaming Counter-Metric Pairing Reference
| Target Input Metric | Classic Gaming Failure Mode | Required Anti-Gaming Counter-Metric |
| --- | --- | --- |
| `7-Day Activation %` | Lowering activation bar to a meaningless click | `Week-4 Retained % among Activated Cohort` |
| `Trial-to-Paid Conversion %` | Tricking users with hidden auto-renewal | `30-Day Refund & Chargeback Rate %` |
| `Viral Invites Sent / Org` | Spammy pre-checked bulk contact importers | `Invite Acceptance %` + `Spam Complaint Rate <= 0.2%` |
| `Automated Support Deflection %` | Hiding the human contact button | `CSAT Score` + `Repeat Contact Within 48h %` |
| `Content / AI Outputs Generated` | Triggering auto-generations users immediately discard | `Output Accepted / Copied / Saved Rate %` |
| `Deployment / Feature Velocity` | Shipping untested changes that break customers | `Change Failure Rate %` + `P0/P1 Incident Count` |

## 4. Metric Definition Dictionary Spec (Zero Ambiguity)
Every metric node in a KPI tree MUST specify all 6 metadata fields:
1. **Metric Name & Level**: e.g., `L2 — Qualified Trial Activation Rate`.
2. **Exact Formula**: `COUNT(DISTINCT org_id WHERE activated_at <= created_at + 7d) / COUNT(DISTINCT org_id WHERE email_verified = true AND is_internal = false)`.
3. **Unit & Direction**: `% (↑)` or `ms (↓)`.
4. **Data Source & Grain**: `analytics.fct_org_lifecycle` (daily rollup, UTC).
5. **Squad Owner (DRI)** & **Review Cadence**: e.g., `Activation Squad PM — Weekly Monday Review`.
6. **Paired Counter-Metric**: Exact metric guarding against shortcuts.

## 5. Quarterly OKR Translation Rule
Convert KPI tree nodes into crisp quarterly OKRs without confusing tasks with outcomes:
- **Objective**: Qualitative directional focus tied to ONE bottleneck branch of the KPI tree.
- **Key Results (`2–3` per Objective)**: Strictly Level-1 or Level-2 quantitative deltas (`From X baseline -> Y target by Date`), NEVER binary shipped-feature checklists (`"Launch dark mode"` is an Initiative, not a Key Result).
