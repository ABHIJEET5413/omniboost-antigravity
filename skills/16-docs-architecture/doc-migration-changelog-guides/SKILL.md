---
name: doc-migration-changelog-guides
category: 16-docs-architecture
tags: [migration-guide, breaking-changes, upgrade-path, deprecation, semver]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Authors breaking-change upgrade guides, codemod instructions, deprecation timelines, and consumer-facing migration checklists between major library, API, or schema versions. Use when documenting major version upgrades (v1 to v2), deprecated endpoint/flag removals, or step-by-step breaking-change transitions. Do not use when cutting GitHub Releases and auto-generating commit changelogs (use gh-release-changelog), executing zero-downtime database DDL migrations (use db-zero-downtime-migrations), documenting static REST references (use doc-openapi-sdk-reference), or teaching greenfield workflows (use doc-technical-tutorials).
---

# Migration & Breaking-Change Upgrade Guide Author

## Pre-Flight Inspection Gate
1. Diff the public API surface between the previous major tag and `HEAD` (`git diff v1.0.0..HEAD -- exports/ openapi.yaml cli/` or typed `.d.ts` files) so zero silent breaking changes are missed.
2. Inventory all removed flags, renamed environment variables, altered default values, changed exit codes, and runtime version bumps (e.g., Node 18 -> Node 20).
3. Verify whether an automated codemod, compatibility shim, or dual-version flag exists so users get the lowest-friction upgrade sequence first.

## Deterministic Execution Protocol
1. **Lead With Upgrade Eligibility & Blast Radius**: State minimum runtime prerequisites, estimated upgrade duration by repo size, and whether rolling zero-downtime upgrades are supported or require a coordinated cutover.
2. **Classify Every Change by Consumer Impact**: Group deltas strictly into **Breaking Changes (Action Required)**, **Behavior Changes (Silent Default Shifts)**, **Deprecations (Sunset Date Declared)**, and **Safe Additions**.
3. **Provide Side-by-Side Before/After Diffs**: For every single breaking symbol, flag, config field, or payload shape, show exact `Before (vN)` vs `After (vN+1)` code or CLI invocations plus a grep command to find all call sites.
4. **Sequence the Rollout & Rollback Path**: Order migration steps chronologically (bump runtime -> run codemod -> fix type/lint errors -> dual-run verification -> remove shims) and explicitly document the point-of-no-return for rollbacks.
5. **Embed Post-Upgrade Smoke Verification**: Supply deterministic CLI commands, health checks, or contract assertions proving the upgraded application operates cleanly.

## Quantitative & Structural Guardrails
- `100%` of breaking symbols/endpoints identified in `git diff` MUST have a matching `Before` / `After` code block and a codebase search regex (`rg` / `grep`) to locate affected usages.
- Every deprecation entry MUST specify three fields: version deprecated, scheduled removal version/date, and exact replacement API.
- Every upgrade guide MUST include an explicit **Rollback Feasibility** box stating whether state/schema changes are backward-compatible during canary rollout.
- Keep each breaking-change card concise (`<= 25` lines per change) so upgrading engineers can scan 10 changes in under 3 minutes without wading through release marketing prose.
- Never bury silent default changes (timeout changes, strict mode toggles, timezone switches) inside "Bug Fixes" or "Miscellaneous".

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Vague "Some APIs Changed" Notes**: Listing "Refactored auth client" without exact old/new import paths, constructor signatures, and thrown error classes.
- **Hidden Silent Behavior Shifts**: Changing default page size, sorting order, or null-handling without calling it out under **Behavior Changes**.
- **Missing Search Commands**: Forcing users to manually hunt through 500 files when a single `rg "oldFunction\("` locates every migration site.
- **No Rollback Warning**: Omitting warnings when an upgrade mutates persistent state, token formats, or lockfiles in a way that breaks old replicas.
- **Unverified Upgrade Steps**: Publishing codemod commands or CLI flags that were never executed against a realistic vN fixture repository.

## Progressive References & Worked Example
- Breaking-change audit matrix, deprecation policy, and upgrade template: [references/migration-guide-matrix.md](references/migration-guide-matrix.md)
- Complete worked example: [examples/sdk-v1-to-v2-migration.md](examples/sdk-v1-to-v2-migration.md)
