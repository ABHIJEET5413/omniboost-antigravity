# Worked Example: North Star Metric & KPI Driver Tree for a CI Security Scanner SaaS

## Input Request
> "Design a North Star Metric, Mermaid causal driver tree, exact metric definitions, and anti-gaming guardrails for a PLG B2B SaaS product (`RepoShield`) that runs automated PR dependency & secret scans inside GitHub repositories."

## Frontier-Grade Output (`docs/strategy/reposhield-kpi-tree.md`)

### 1. North Star Metric (Value Exchange)
- **NSM**: **Weekly Protected Active Repositories (`WPAR`)**
- **Exact Formula**: `COUNT(DISTINCT repo_id)` across non-internal organizations that executed `>= 1` automated PR scan AND had `>= 1` developer view or act on a check result in the trailing 7 UTC days.
- **Why Not Revenue or Raw Installs?**: Organizations frequently install GitHub Apps on 40 archived repos and ignore noisy bots. `WPAR` verifies active developer trust on living codebases and historically correlates `r = 0.86` with 90-day paid team upgrades `[BASELINE_VERIFY]`.

### 2. Causal Driver Tree
```mermaid
flowchart TD
    NSM["North Star: Weekly Protected<br/>Active Repos (WPAR)"]
    B["L1 Breadth:<br/>Activated Orgs"]
    D["L1 Depth:<br/>Active Repos per Org"]
    R["L1 Retention:<br/>Week-8 Org Retention %"]
    E["L1 Efficiency:<br/>Signal-to-Noise Trust %"]

    NSM --> B
    NSM --> D
    NSM --> R
    NSM --> E

    B1["L2: GitHub App Install<br/>Completion % (< 10m)"]
    B2["L2: First PR Scan<br/>Within 48h %"]
    D1["L2: Multi-Repo Rollout %<br/>(>= 3 repos in 14d)"]
    R1["L2: Monthly Fix Merge<br/>Rate per Alert %"]
    E1["L2: False-Positive<br/>Dismissal Rate % (Lower)"]
    E2["L2: p95 PR Check<br/>Latency sec (Lower)"]

    B --> B1
    B --> B2
    D --> D1
    R --> R1
    E --> E1
    E --> E2
```

### 3. Formula Dictionary & Anti-Gaming Guardrails
| Level | Metric | Exact Formula (UTC, Excluding Internal Test Orgs) | Squad Owner | Anti-Gaming Counter-Metric |
| --- | --- | --- | --- | --- |
| **NSM** | Weekly Protected Active Repos | `COUNT(DISTINCT repo_id)` with `>= 1` PR scan + `>= 1` check view/action in trailing 7d | VP Product | Paid Net Dollar Retention (`NDR >= 110%`) |
| **L1** | Activated Orgs (7d) | `orgs` completing `>= 1` real PR scan within 7d of signup | Growth PM | Week-4 Retained % of Activated Cohort |
| **L2** | GitHub App Install `< 10m` | `orgs installing GH App <= 10m after OAuth / email-verified signups` | Onboarding Squad | `Uninstall rate within 24h <= 4%` |
| **L2** | First PR Scan `< 48h` | `orgs receiving >= 1 PR webhook scan within 48h / GH App installs` | Onboarding Squad | `Zero-finding dry-run spam rate` |
| **L2** | Multi-Repo Rollout (`14d`) | `activated orgs scanning >= 3 active repos by Day 14 / activated orgs` | Core Eng PM | `Active repos with >= 1 PR/mo` (blocks enabling dead archive repos) |
| **L2** | Fix Merge Rate | `alerts resolved via merged PR within 14d / total high-severity alerts opened` | Security Rules PM | `Critical CVE miss / escape count` (stops suppressing real bugs) |
| **L2** | False-Positive Dismissal % | `alerts marked "False Positive" / total alerts opened (trailing 28d)` | Security Rules PM | `Benchmark Recall >= 96% on OWASP test corpus` |
| **L2** | p95 PR Check Latency | `PERCENTILE_CONT(0.95)` of `check_completed_at - webhook_received_at` | Platform Squad | `Scan timeout / partial-skip rate <= 0.2%` |

### 4. Sample Q3 Squad OKR Alignment (Onboarding Squad)
- **Objective**: Make installing `RepoShield` and getting the first trustworthy PR scan effortless for self-serve engineering teams.
- **KR-1**: Lift `GitHub App Install < 10m` from `44%` -> `>= 60%` while keeping 24h uninstall rate `<= 4%`.
- **KR-2**: Lift `First PR Scan < 48h` from `52%` -> `>= 68%` (measured on trailing 28d rolling cohorts).
- **KR-3**: Cut `p95 PR Check Latency` from `48s` -> `<= 18s` with scan error rate `<= 0.2%`.
