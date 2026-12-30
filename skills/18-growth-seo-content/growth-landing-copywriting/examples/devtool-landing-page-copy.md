# Worked Example: Complete Landing Page Copy for a Zero-Downtime SQL Linter

## Input Request
> "Rewrite the homepage landing copy for `SchemaGuard` (a GitHub Actions CLI that catches locking PostgreSQL migrations using `libpg_query` AST + optional table-size manifests, zero prod DB credentials needed, MIT open-source CLI + `$49/mo` Team Cloud). Audience: Senior Backend Engineers & Engineering Managers."

## Frontier-Grade Output (`copy/homepage-v2.md`)

```markdown
## Section 1: Hero (Above the Fold)
**Eyebrow**: PostgreSQL Migration Safety for GitHub Actions
**H1 (8 words)**: Catch locking Postgres migrations before they hit production.
**Subheadline (24 words)**: SchemaGuard parses every SQL pull request with the real Postgres AST and blocks table-locking DDL in 4 seconds—without ever touching your production database credentials.
**Primary CTA**: `Add GitHub Action Free`
**Secondary CTA**: `Inspect Live PR Example`
**Friction Microcopy**: `Open-source MIT CLI • 2-minute YAML setup • Zero production DB access`
**Hero Visual**: Split terminal/PR screenshot showing `ALTER TABLE orders ADD COLUMN ...` flagged with `LOCK RISK: ACCESS EXCLUSIVE (table: 42M rows)` + 1-click safe expand-and-contract SQL suggestion.

---

## Section 2: Status-Quo Contrast ("Why Staging Misses Production Locks")
**H2**: Staging has 500 rows. Production has 50 million.
- **Without SchemaGuard**: Your `ADD COLUMN NOT NULL` migration finishes in `3 ms` on staging, passes human review, and freezes checkout writes for 38 minutes in production while holding an `ACCESS EXCLUSIVE` lock.
- **With SchemaGuard**: Every migration PR runs through real `libpg_query` AST rules weighted by a safe, read-only row-count snapshot—blocking unsafe DDL before merge and posting the exact lock-safe rewrite inline.

---

## Section 3: Core Capability Blocks
### 1. Real Postgres AST — Zero Regex False Positives
Regex SQL linters break on CTEs, comments, and multi-statement blocks. SchemaGuard compiles PostgreSQL's own parser to detect lock escalations, full table rewrites, missing `CONCURRENTLY` index builds, and unsafe foreign keys accurately.

### 2. Table-Size-Aware Risk Scoring
A table rewrite on a 200-row lookup table is harmless; the same statement on `invoices` (80M rows) causes a Sev-1 outage. Export a sanitized `table-stats.json` (row counts only, zero customer data) so CI alerts fire only when real lock risk exists.

### 3. Inline 1-Click Safe SQL Rewrites
Don't force every developer to memorize Postgres lock matrices. When CI blocks a migration, SchemaGuard posts the verified expand-and-contract SQL (`NOT VALID` -> `VALIDATE CONSTRAINT`, `CREATE INDEX CONCURRENTLY`) directly inside the PR diff.

---

## Section 4: How It Works (3 Steps)
1. **Drop in 6 lines of YAML**: Add `uses: schemaguard/action@v2` to `.github/workflows/migrations.yml`.
2. **Optional row-count snapshot**: Pipe `pg_class.reltuples` into `.schemaguard-stats.json` for size-aware thresholds.
3. **Merge with confidence**: Safe migrations pass in `< 4s`; risky locks get an inline fix suggestion before deploy.

---

## Section 5: Security & Objection Defusal
- **Zero Production Credentials**: SchemaGuard runs entirely inside your GitHub Runner against SQL diff files—never connects to your live database.
- **No Lock-In**: Core linter CLI is MIT-licensed and runs locally (`npx schemaguard check ./migrations`) or offline in air-gapped CI.
- **Predictable Flat Pricing**: Open-source CLI is free forever. Team Cloud (`$49/mo` flat per org—unlimited developers) adds historical lock audits, Slack digests, and custom policy packs `[VERIFY FINAL TIER PRICE]`.

---

## Section 6: Bottom Conversion Band
**H2**: Stop turning routine schema PRs into Friday night outages.
**Primary CTA**: `Add GitHub Action Free` | **Secondary CTA**: `Read 2-Minute Quickstart`
```
