---
name: doc-codebase-onboarding
category: 16-docs-architecture
tags: [onboarding, developer-experience, architecture-tour, contributor-guide, setup]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Creates high-signal repository onboarding guides (ONBOARDING.md, ARCHITECTURE.md tours, local dev setup runbooks, and first-PR maps) that take a new engineer from git clone to passing tests in under 15 minutes. Use when documenting repository layout, bootstrap commands, request flow maps, or contributor setup for new hires and open-source contributors. Do not use when investigating an unfamiliar legacy codebase for a refactor (use prod-codebase-archaeology), drafting a public marketing landing README (use gh-oss-readme-landing), writing step-by-step product tutorials (use doc-technical-tutorials), or recording architectural tradeoffs (use doc-rfc-adr-decisions).
---

# Codebase Onboarding & Architecture Tour Author

## Pre-Flight Inspection Gate
1. Read root manifests (`package.json`, `Makefile`, `docker-compose.yml`, `.env.example`, `.nvmrc`, `pyproject.toml`, `.github/workflows/*.yml`) to extract the exact runtime versions and commands verified in CI.
2. Execute (or dry-run inspect) the local setup, build, and unit test commands so every command documented in the guide matches actual script names.
3. Inspect top-level directory structure (`src/`, `apps/`, `packages/`, `migrations/`, `tests/`) to identify the true request entry points and shared domain modules.

## Deterministic Execution Protocol
1. **Build the 15-Minute Quickstart Path**: List exact prerequisite tool versions, copy-paste bootstrap commands (`git clone` -> env copy -> seed -> `test`), and the exact expected terminal output confirming a healthy local environment.
2. **Map the Directory & Ownership Topology**: Create a scannable directory table mapping each top-level folder to its single responsibility, primary entry file, and team owner or codeowner handle.
3. **Trace One End-to-End Request Lifecycle**: Walk a new engineer through one concrete feature path (HTTP/CLI entry -> validation -> business service -> persistence -> test fixture) citing exact clickable file paths.
4. **Document Environment Variables & Local Troubleshooting**: Summarize every required `.env` key (purpose, local default, where to obtain safely) and include the top 5 local setup failures with exact fix commands.
5. **Define the "Day-1 Safe First Change"**: Point newcomers to a low-risk test command, linter check, and PR template checklist so they can submit a verified pull request on day one.

## Quantitative & Structural Guardrails
- Time-to-green local test suite from clean clone MUST target `<= 15 minutes` using `<= 6` sequential terminal commands.
- Every documented command MUST be copied verbatim from `package.json`, `Makefile`, or CI workflows; zero invented flags or unverified scripts.
- Every required environment variable MUST appear in `.env.example` with a safe non-secret placeholder and documented default; zero instructions to "DM a teammate for prod `.env`".
- Directory maps MUST cover `100%` of top-level source directories and stay under `25` rows by grouping generated/build artifacts cleanly.
- Include a "Last Verified Date" and CI badge or script check so stale setup steps are caught quickly.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **"Works on My Machine" Gaps**: Assuming global tools (`postgres`, `redis`, `jq`, specific Node minor version) are preinstalled without listing exact version managers or Docker alternatives.
- **Prod-Credential Local Dev**: Instructing new hires to point local development at staging/production databases or shared live API keys.
- **File-by-File Inventory Bloat**: Listing all 300 individual files in `src/` instead of explaining the 6–10 architectural seams and where invariants live.
- **Undocumented Hidden Commands**: Omitting required codegen, DB migration, or workspace build steps that silently break `npm test` on fresh clones.
- **Missing Verification Signal**: Ending setup instructions without stating what URL, port, or terminal exit code proves the app actually booted correctly.

## Progressive References & Worked Example
- Day-1 onboarding structure, env contract matrix, and troubleshooting playbook: [references/onboarding-guide-blueprint.md](references/onboarding-guide-blueprint.md)
- Complete worked example: [examples/payments-monorepo-onboarding.md](examples/payments-monorepo-onboarding.md)
