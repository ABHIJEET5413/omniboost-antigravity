# Task Routing Decision Matrix & Context Budget Playbook

## 1. Execution Track Selection Rules

| Task Characteristics | Required Track | Entry Skill | Mandatory Exit Artifacts |
| --- | --- | --- | --- |
| Greenfield project, `>= 4` files, DB schema change, new service, or auth/billing flow | **Track A (Full Pipeline)** | `core-01-deep-architect` | `docs/SPEC.md`, `docs/SCHEMATICS.md`, code + tests, `docs/AUDIT_REPORT.md`, `PROJECT_STATE.md` |
| Failing test, runtime stack trace, memory leak, flaky CI, N+1 query, race condition | **Track B (Bug Fast-Path)** | `core-04-root-debugger` | Observed reproducer, proven root cause, minimal diff (`<= 3` files), permanent regression test |
| PR review, release changelog, RFC/ADR, PRD, SEO metadata, study guide, resume | **Track C (Specialist Track)** | Matching Category Skill | Concrete disk deliverable + mechanical verification (`cli/verify.mjs` / linters) |
| Underspecified one-liner prompt ("build me a better app") lacking goals or constraints | **Track 0 (Prompt Clarity)** | `core-08-prompt-optimizer` | Structured task specification with explicit scope, constraints, and acceptance criteria |

## 2. Manifest-to-Bundle Auto-Mapping Table

| Workspace Manifest / Signal | Primary Curated Bundle | Surgical Add-Ons (`cli/install.mjs add`) |
| --- | --- | --- |
| `next.config.*` + `prisma/` + `package.json` | `fullstack` (18) | `be-payments-billing-ledger`, `qa-e2e-playwright-cypress` |
| `pyproject.toml` (`torch`, `transformers`, `peft`, `sklearn`) | `ml` (16) | `ai-rag-chunking-retrieval`, `ai-prompt-eval-harnesses` |
| `Dockerfile` + `k8s/` + `terraform/` + `.github/workflows/` | `devops` (18) | `gh-actions-cicd`, `sec-container-cloud-posture` |
| `dbt_project.yml` + `dags/` + `*.sql` | `data` (16) | `db-query-plan-optimization`, `sql-window-analytics-mastery` |
| `ProjectSettings/` (Unity), `project.godot`, `*.uproject`, `three` | `gamedev` (16) | `doc-mermaid-system-diagrams` |
| `pubspec.yaml`, `app.json` (Expo), `src-tauri/`, `electron` | `mobile` (16) | `sec-oauth2-jwt-hardening` |
| `Cargo.toml`, `CMakeLists.txt`, `go.mod`, `platformio.ini` | `systems-iot` (14) | `gh-release-changelog` |
| `foundry.toml`, `hardhat.config.*`, `contracts/*.sol` | `web3` (12) | `sec-applied-cryptography` |

## 3. Context-Budget Math for Everyday Models

| Active Skill Count | Approx. Level-0 Metadata Tokens | Approx. Active `SKILL.md` Tokens (2–3 triggered) | Attention Reliability |
| --- | ---: | ---: | --- |
| **8–18 skills (Recommended)** | ~400–850 tokens | ~2,500–3,800 tokens | High — crisp routing, zero instruction drift |
| **25–50 skills (Degraded)** | ~1,400–2,800 tokens | Risk of sibling trigger overlap | Medium — higher risk of skipped guardrails |
| **200+ skills (Forbidden)** | ~10,000+ tokens | Severe attention dilution | Low — fast models drop constraints mid-turn |

## 4. Multi-Domain Conflict Escalation Checklist

When a milestone crosses two domains (for instance, Next.js frontend + FastAPI backend + Postgres migration + Docker container):
1. Map each directory to **one** primary skill (`web/` -> `fe-nextjs-app-router`, `api/` -> `be-python-fastapi-django`, `migrations/` -> `db-zero-downtime-migrations`, `infra/` -> `ops-docker-multistage-hardening`).
2. At security boundaries (auth routes, SQL queries, file uploads, webhooks), apply the union of the **strictest** rules from both sides (schema validation + RBAC + parameterized SQL + rate limit).
3. Never modify files across more than **3 paths** in a single unverified edit cycle regardless of how many domains are involved.
