# Codebase Onboarding Guide Blueprint

## 1. Ideal Section Ordering (`docs/ONBOARDING.md`)
Keep sections ordered strictly by what a new developer needs chronologically during their first 4 hours:
1. **System Snapshot (3 sentences)**: What the repo does, who calls it, and what downstream systems it depends on.
2. **Prerequisites & Tool Versions**: Exact versions (e.g., Node 22.x via `fnm`/`nvm`, Docker Desktop 4.x, pnpm 9.x) matching `.tool-versions` / CI.
3. **15-Minute Local Bootstrap**: Copy-paste block from `clone` to green test run, with expected output snippet.
4. **Repository Map**: Table of top-level directories -> responsibility -> entry point -> test command.
5. **Follow-a-Request Walkthrough**: 6–8 bullet trace of one core user flow through concrete file paths.
6. **Environment & Local Services Table**: Ports, Docker services, seed credentials, and `.env` contract.
7. **Common Setup Pitfalls (Top 5)**: Exact error string -> root cause -> one-line fix.
8. **PR & Verification Checklist**: Exact lint, typecheck, test, and migration commands CI enforces.

## 2. Environment Variable Documentation Matrix
| Column | Purpose | Example |
| --- | --- | --- |
| Variable Name | Exact key read by startup validator | `DATABASE_URL` |
| Required? | `Yes (boot fails)` or `Optional (default)` | `Yes` |
| Local Dev Value | Safe value working out of the box with Docker | `postgres://app:localdev@localhost:5432/app_dev` |
| Secret Scope | `Local synthetic` vs `Sandbox vendor key` | `Local synthetic` |
| Failure Mode | What breaks if omitted or malformed | Process exits `1` inside `src/config/env.ts` |

## 3. Codebase Tour Depth Budget
- **Level 1 (First 15 Minutes)**: Boot app, run unit suite, confirm `/healthz` returns `200`.
- **Level 2 (First 2 Hours)**: Understand module boundaries, shared types, DB schema migrations, and authentication middleware.
- **Level 3 (First Week)**: Know where observability traces live, how feature flags work, and how staging deployments trigger.

## 4. Onboarding Dry-Run Validation Protocol
Test every onboarding doc using the **Clean-Checkout Rule**:
- [ ] Clone into a fresh temporary folder (or GitHub Codespace / devcontainer) with zero cached `.env` files.
- [ ] Execute every documented command strictly in order without improvising undocumented tweaks.
- [ ] Confirm `git status` remains clean after running setup and tests (no untracked generated files missing from `.gitignore`).
- [ ] Verify every relative file link (`src/...`, `docs/...`) points to an existing file on disk.
- [ ] Measure wall-clock duration; if bootstrap exceeds 15 minutes, add a single `make dev-bootstrap` or `npm run setup` script.
