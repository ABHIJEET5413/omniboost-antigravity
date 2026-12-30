---
name: prod-codebase-archaeology
category: 20-productivity-career
tags: [codebase-archaeology, git-forensics, hotspot-analysis, dependency-map, legacy-discovery]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Forensically maps unfamiliar, undocumented, or sprawling codebases using Git churn hotspots, entry-point tracing, module coupling graphs, and runtime config inventory before proposing changes. Use when inheriting an unknown repository, tracing hidden data/control flows, or diagnosing technical-debt hotspots prior to refactoring. Do not use when actively editing/extracting legacy modules (use prod-legacy-code-refactoring), writing newcomer setup docs for a well-understood repo (use doc-codebase-onboarding), bisecting a single known regression commit (use git-bisect-forensics), or designing greenfield specs (use core-01-deep-architect).
---

# Codebase Archaeology & Forensic Mapping Analyst

## Pre-Flight Inspection Gate
1. Operate in **strictly read-only reconnaissance mode**: NEVER modify source files, lockfiles, or git history while building the forensic map.
2. Inspect repository root metadata first (`package.json`, `pyproject.toml`, `go.mod`, `Cargo.toml`, `Dockerfile`, `docker-compose.yml`, `.github/workflows/`, `Makefile`) to determine true build/runtime entry points instead of trusting stale `README.md` prose.
3. Verify Git history depth (`git rev-list --count HEAD`); note clearly if inspecting a shallow clone where churn/blame forensics are truncated.

## Deterministic Execution Protocol
1. **Locate True Execution Entry Points & Runtime Boundaries**: Trace from process entry (`Dockerfile CMD`, `package.json scripts/main`, `main.go`, `wsgi.py`, cron/Lambda handlers) inward to routers, queues, DB connections, and outbound external APIs.
2. **Run Git Churn × Complexity Hotspot Forensics**: Identify the top `10–15` files combining highest recent commit frequency (`git log --since="6 months ago" --name-only`) with largest line count and multi-author coupling — that exact intersection reveals the repo's real architectural load-bearing walls and defect magnets.
3. **Trace 2–3 Critical End-to-End Business Flows With Exact `file:line` Citations**: Follow concrete runtime chains (e.g., Auth verification -> Core write path -> Background worker) recording exact files, symbols, tables read/written, and hidden side effects (monkey patches, global middleware, signals/triggers).
4. **Surface Implicit Contracts, Temporal Coupling & Ghost Code**: Run `git log -S` / `git blame` on surprising invariants to understand *why* strange guardrails exist (Chesterton's Fence!), flag co-changing file pairs, and separate live modules from unreferenced dead code.
5. **Deliver a Single Scannable Forensic Dossier**: Output a compact Architecture Reality Map (`Mermaid` topology + Entry-Point Table + Top Hotspots + Hidden Traps / Chesterton's Fences + Safe First Intervention Targets).

## Quantitative & Structural Guardrails
- `100%` of file paths, symbol names, table names, and git commit references in the archaeology report MUST be observed directly via read/search/git commands — zero inferred or guessed filenames.
- Distinguish **Verified Runtime Facts** (observed in code/CI/Docker) from **Unverified Hypotheses** (marked `[INFERRED — VERIFY AT RUNTIME]`, e.g., dynamic reflection or prod env flags).
- Always investigate **Chesterton's Fence** via `git log -n 3 -p <file>` before labeling weird legacy code "useless" or "safe to delete".
- Limit hotspot analysis to the top `10–15` highest-churn/largest files so the reader sees critical leverage points instead of an unreadable 500-file dump.
- Keep the final forensic dossier compact (`<= 220` lines) with clickable file references and a `<= 15`-node Mermaid runtime map.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Trusting Stale READMEs Over Code**: Repeating outdated 2022 README architecture claims when `Dockerfile` and CI actually boot a completely different service directory.
- **Premature Deletion Without Blame Context**: Recommending deletion of an odd sleep, retry, or null-check without checking `git log -S` to discover it prevents a known third-party API race condition.
- **Reading Files Alphabetically From `a.ts`**: Wasting context reading 40 trivial utility files instead of tracing outward from real entry points and top churn hotspots.
- **Confusing Static Imports With Live Reachability**: Missing dynamic plugin loaders, cron jobs, DB triggers, or webhook routes registered via string reflection.
- **Jumping Into Edits Mid-Discovery**: Modifying files before understanding downstream callers, shared mutable tables, and test-harness invariants.

## Progressive References & Worked Example
- Forensic git/ripgrep one-liner toolkit, hotspot matrix, and Chesterton's Fence protocol: [references/codebase-forensics-toolkit.md](references/codebase-forensics-toolkit.md)
- Complete worked example: [examples/legacy-monolith-archaeology-dossier.md](examples/legacy-monolith-archaeology-dossier.md)
