# Worked Example: Competitive Teardown — PostgreSQL Migration Safety Tools

## Input Request
> "Conduct an honest competitive teardown for `SchemaGuard` (our GitHub Actions PostgreSQL lock-safety CLI + Team Dashboard for 15–150 engineer SaaS teams) against open-source linters (`Squawk`), enterprise DB change suites (`Bytebase`), and Status Quo (`manual senior DBA PR review`)."

## Frontier-Grade Output (`docs/strategy/competitive-teardown-pg-migrations.md`)

### 1. Target ICP & Landscape Snapshot (`Verified: 2026-06`)
- **Target ICP**: Series A–C SaaS engineering orgs (`15–150` devs) running PostgreSQL `> 50 GB` without a dedicated full-time DBA per squad.
- **Core Job**: Prevent locking SQL migrations (`ACCESS EXCLUSIVE`, full table rewrites) from causing production outages during CI/CD deploys.

### 2. Honest Capability & 12-Month TCO Matrix (50-Engineer Team)
| Dimension | SchemaGuard (Us) | Squawk (OSS CLI) | Bytebase (DB DevOps Suite) | Status Quo (Manual PR Review) |
| --- | --- | --- | --- | --- |
| **Competitor Ring** | Subject | Ring 1 (Direct OSS) | Ring 2 (Broad Platform) | Ring 3 (DIY) |
| **Time to First PR Check** | `5 min` (1 GH Action step) | `10 min` (CLI install) | `1–3 days` (self-host server + DB creds) | `0 min` (existing process) |
| **Requires Prod DB Credentials?** | No (AST + optional schema snapshot) | No (static SQL AST) | Yes (centralized execution proxy) | No |
| **Table-Size-Aware Risk Scoring** | Yes (reads safe `pg_class` stats export) | No (same alert on 100-row & 100M-row table) | Yes (via live DB connection) | Ad-hoc (human memory) |
| **Auto-Suggested Safe SQL Rewrite** | Yes (inline GitHub PR suggestion) | Partial (prose hint links) | Partial (policy rules) | Manual rewrite by reviewer |
| **Multi-Engine Support** | PostgreSQL only | PostgreSQL only | Postgres, MySQL, Snowflake, Oracle | Any engine |
| **12-Month TCO (50 Devs)** | `$5,880/yr` (`$490/mo` flat team) | `$0` + ~4 hrs/mo rule tuning | `~$18,000–$36,000/yr` `[CHECK LIVE QUOTE]` | `$0` cash + 1 outage (`$25k+`) + senior bottleneck |

### 3. Honest Assessment: Where Competitors Beat Us Today
- **Where `Squawk` beats us**: Zero procurement friction (`$0` MIT/Apache OSS), battle-tested Rust binary, sufficient for small startups (`< 10` devs) with tiny tables who only want basic static lint rules.
- **Where `Bytebase` beats us**: Comprehensive multi-database GUI, enterprise approval workflows, SQL editor, data masking, and MySQL/Oracle support required by Fortune 500 regulated orgs.
- **Where `Manual Review` beats us**: Understands deep business-domain context (e.g., whether a brief maintenance window on Sunday 03:00 UTC is contractually acceptable).

### 4. Structural Wedges vs. Table Stakes
- **Structural Wedge #1 — Zero-Credential Table-Aware Linting**: Unlike `Bytebase` (which requires standing production DB credentials and hosting a central proxy—triggering long Infosec reviews), SchemaGuard accepts a lightweight sanitized `pg_class` row-count manifest JSON committed by a read-only cron. That eliminates 80% of false-positive noise on tiny lookup tables without touching prod credentials.
- **Structural Wedge #2 — Flat Team Pricing (No Seat Tax)**: Enterprise DB platforms price per developer seat, punishing orgs that want every developer protected in CI. Flat per-repo/org pricing aligns with CI usage and is structurally painful for per-seat incumbents to match.
- **Table Stakes (Must Keep Matching)**: Real `libpg_query` Postgres AST parsing (zero regex hacks), inline GitHub PR comment annotations, and `.schemaguard.yml` per-rule suppression with audit reason.
- **Distraction (Do Not Build)**: Full browser SQL IDE, MySQL/Oracle execution runners, or multi-step enterprise CAB ticketing portals.

### 5. Positioning Statement & Discovery Questions
- **Positioning**: *For fast-moving PostgreSQL SaaS teams (15–150 devs) tired of noisy static SQL linters and heavy credentialed DB proxies, SchemaGuard delivers table-size-aware lock prevention and 1-click safe SQL rewrites right inside GitHub PRs in 5 minutes—with zero production database credentials.*
- **Neutral Discovery Questions**:
  1. "When your static SQL linter fires on a brand-new 0-row table, how often do developers just disable the check?"
  2. "How long would Infosec take to approve a third-party server holding live production DDL credentials?"
  3. "How many senior engineers currently act as the manual bottleneck for reviewing every schema PR?"

### 6. Buyer Switching Playbook (From `Squawk` or Manual Review in `< 30 Minutes`)
1. **Drop-In Coexistence**: Run `SchemaGuard` in advisory (`--warn-only`) mode alongside existing `Squawk` checks for 14 days so zero PRs block unexpectedly during rule calibration.
2. **Import Custom Rule Ignores**: Translate existing `.squawk.toml` disabled-rule comments into `.schemaguard.yml` per-file annotations with audit rationale.
3. **Export Sanitized Table Row Counts**: Schedule one weekly read-only cron emitting `pg_class.reltuples` into `.schemaguard-stats.json` (zero row data, zero prod credentials).
4. **Cut Over Blocking Mode**: Switch `SchemaGuard` to required GitHub branch-protection check once false-positive dismissals stay `< 5%` across 20 consecutive schema PRs.
5. **Measure Post-Switch ROI**: Compare senior DBA PR review hours/week and lock-related staging/prod rollbacks over the following 60 days.
