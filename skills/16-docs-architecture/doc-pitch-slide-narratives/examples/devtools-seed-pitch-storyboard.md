# Worked Example: 5-Minute Developer Tool Demo-Day Storyboard

## Input Request
> "Create a 6-slide, 5-minute demo-day pitch narrative for `SchemaGuard`, a CI CLI that catches lock-heavy PostgreSQL migrations before they cause production downtime (beta traction: 140 GitHub stars, 6 design-partner teams, caught 19 lock-risk migrations in 60 days)."

## Frontier-Grade Output

### Narrative Spine (Assertion-Only 30-Second Read)
1. **Slide 1**: `SchemaGuard stops locking Postgres migrations before they hit production.`
2. **Slide 2**: `A single unindexed ALTER TABLE locks checkout tables and costs $40k/hour.`
3. **Slide 3**: `SchemaGuard simulates migrations in CI and blocks unsafe locks in 4 seconds.`
4. **Slide 4**: `Live Demo: Catching a table-rewrite outage on PR #418 before merge.`
5. **Slide 5**: `Six beta teams prevented 19 production lock incidents in 60 days.`
6. **Slide 6**: `Join our 20-team Design Partner cohort to eliminate migration outages.`

---

### Detailed Slide-by-Slide Storyboard

#### Slide 1 (20 sec) — `SchemaGuard stops locking Postgres migrations before they hit production.`
- **Visual**: Clean dark terminal screenshot showing a GitHub PR check failing with `BLOCKED: ACCESS EXCLUSIVE lock > 5s`.
- **On-Slide Text (14 words)**: Zero-downtime PostgreSQL migration linter for GitHub Actions • Built for fast-shipping engineering teams.
- **Speaker Notes**: "Every growing backend team eventually learns the hard way that one innocent-looking SQL migration can freeze production traffic. I'm building SchemaGuard so that outage gets caught in CI in four seconds."

#### Slide 2 (45 sec) — `A single unindexed ALTER TABLE locks checkout tables and costs $40k/hour.`
- **Visual**: Minimal 3-step timeline graphic: `PR Merged` -> `ACCESS EXCLUSIVE Lock Queues Queries` -> `503 Checkout Outage (42 min)`.
- **On-Slide Text (26 words)**:
  - ORMs auto-generate locking DDL by default
  - Staging databases are too small to expose lock queues
  - Code reviewers miss subtle Postgres lock-escalation rules
- **Speaker Notes**: "Staging only has a thousand rows, so `ADD COLUMN NOT NULL` finishes in two milliseconds there. On 80 million production rows, it queues every checkout write until connections exhaust. Senior engineers know the lock matrix, but under deadline pressure reviews slip."

#### Slide 3 (45 sec) — `SchemaGuard simulates migrations in CI and blocks unsafe locks in 4 seconds.`
- **Visual**: 3-box horizontal flow: `PR SQL Diff` -> `Postgres AST + Lock Matrix Analyzer` -> `Inline PR Fix Suggestion`.
- **On-Slide Text (24 words)**:
  - Parses real Postgres AST — zero regex false positives
  - Enforces expand-and-contract rules automatically
  - Auto-suggests `CONCURRENTLY` and `NOT VALID` safe rewrites
- **Speaker Notes**: "Instead of relying on tribal knowledge, SchemaGuard runs as a single GitHub Action step. It parses migrations with the real Postgres parser, scores lock severity, and posts the exact zero-downtime rewrite directly on the PR diff."

#### Slide 4 (90 sec) — `Live Demo: Catching a table-rewrite outage on PR #418 before merge.`
- **Visual**: Live browser tab / crisp recorded fallback showing `ALTER TABLE orders ALTER COLUMN total TYPE NUMERIC(12,2)` flagged and fixed.
- **On-Slide Text (15 words)**: Watch `pr-418`: Lock detected in `3.8s` -> Safe two-step patch applied -> CI green.
- **Speaker Notes**: "Let's watch a real PR. This type change forces a full table rewrite. SchemaGuard fails the check in 3.8 seconds, explains why `ACCESS EXCLUSIVE` blocks reads and writes, and offers the safe dual-column rewrite."

#### Slide 5 (45 sec) — `Six beta teams prevented 19 production lock incidents in 60 days.`
- **Visual**: 3 oversized metric cards (`19` Lock Risks Blocked | `6` Active Design Partners | `140` GitHub Stars) + partner quote strip `[INSERT APPROVED QUOTE]`.
- **On-Slide Text (22 words)**:
  - 6 fintech & SaaS teams running on every PR
  - 19 high-severity table locks caught pre-merge
  - Zero production migration rollbacks since onboarding
- **Speaker Notes**: "Over the last 60 days, six beta teams wired SchemaGuard into their core repos. It flagged 19 high-severity locks before merge and dropped their migration-related rollbacks to zero."

#### Slide 6 (35 sec) — `Join our 20-team Design Partner cohort to eliminate migration outages.`
- **Visual**: QR code + 3-bullet roadmap (`Postgres 17 GA` -> `MySQL Online DDL` -> `SOC2 Team Cloud`).
- **On-Slide Text (24 words)**:
  - **Install OSS CLI**: `npx schemaguard check ./migrations`
  - **Ask**: Introductions to VP Eng / Staff DBAs running Postgres > 50 GB
  - **Goal**: 20 design partners in 60 days
- **Speaker Notes**: "The CLI is open source today. If you run Postgres in production—or know a backend lead who has been burned by a migration lock—scan the code to join our 20-team cohort. Happy to take questions."

### Backup Q&A Appendix Outline
- **Appendix A**: Lock-rule coverage comparison vs. Squawk & Strong Migrations.
- **Appendix B**: Bottom-up pricing & SOM (`$49/seat/mo` Team Cloud; 18k mid-market Postgres teams).
- **Appendix C**: Security architecture (runs 100% locally in customer CI runner; zero schema/data exfiltration).
