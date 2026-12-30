---
name: prod-legacy-code-refactoring
category: 20-productivity-career
tags: [refactoring, characterization-tests, strangler-fig, technical-debt, legacy-code]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Executes behavior-preserving legacy code refactoring using characterization (golden-master) tests, seam extraction, Strangler Fig incremental cutovers, and tiny reversible PR slices without big-bang rewrites. Use when untangling monolithic legacy modules, extracting dependencies safely, or paying down high-risk technical debt. Do not use when mapping an unfamiliar codebase before deciding whether to change it (use prod-codebase-archaeology), hunting down a specific live runtime crash (use core-04-root-debugger), authoring brand-new planned greenfield milestones (use core-03-spec-builder), or doing database schema DDL cutovers (use db-zero-downtime-migrations).
---

# Safe Legacy Code Refactoring Engineer

## Pre-Flight Inspection Gate
1. Verify test coverage around the exact target module BEFORE touching a single production line — if unit/integration coverage is `0%`, writing characterization tests is MANDATORY Step 1.
2. Map all inbound callers (`rg "<symbolName>"`), implicit side effects (global mutable state, env vars, hidden DB writes, reflection/dynamic imports), and external wire contracts (JSON keys, HTTP status codes, exit codes) that MUST remain identical.
3. Confirm whether the refactor is **strictly behavior-preserving** (same outputs & edge quirks) or intentionally changing behavior — NEVER mix behavior changes and structural refactors in the same commit!

## Deterministic Execution Protocol
1. **Lock Existing Behavior With Characterization Tests First**: Capture the legacy module's current real outputs across normal, boundary, and quirky inputs (Golden Master / snapshot assertions) and verify tests pass `100%` BEFORE refactoring.
2. **Introduce Minimal Testable Seams Without Rewriting Core Logic**: Break hard-coded globals (`Date.now()`, `Math.random()`, direct `fetch()`/`fs` calls, static DB singletons) via thin constructor/parameter dependency injection with backward-compatible defaults so existing callers keep working untouched.
3. **Apply Strangler Fig or Branch-by-Abstraction in Tiny Atomic Steps**: Extract one cohesive helper/service at a time (`<= 3` files per commit), run the full characterization + typecheck suite after EVERY extraction, and keep `main` shippable after every single commit.
4. **Shadow-Verify High-Risk Replacements (Scientist Pattern)**: For critical billing, pricing, or permission logic, run the old and new implementations side-by-side in shadow mode (returning old output while logging any diff mismatches) until `0` mismatches occur over real traffic before flipping the primary path.
5. **Delete Dead Code Cleanly Only After Cutover Proof**: Remove legacy branches, compatibility shims, and feature flags in a dedicated final cleanup PR once production metrics confirm zero remaining legacy invocations.

## Quantitative & Structural Guardrails
- `0` production lines refactored before a green baseline test command is observed and recorded.
- Strictly separate **Pure Refactor Commits** (zero intentional behavior changes) from **Feature / Bugfix Commits** so `git bisect` and reviewers can verify behavioral invariance cleanly.
- Cap each incremental refactor PR/cycle at `<= 300` changed lines across `<= 5` files; decompose multi-thousand-line God classes across sequential safe milestones rather than one unreviewable mega-PR.
- Preserve `100%` of public signatures, serialized field names, error types, and quirk compatibility until downstream callers are proven migrated.
- Every refactor cycle MUST leave cyclomatic complexity, duplication, or coupling demonstrably lower while keeping test runtime stable.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Big-Bang Rewrite Hubris**: Throwing away a battle-tested 5-year-old module to rewrite it "cleanly from scratch" in a 4-week unmerged branch, silently dropping 37 obscure production edge cases.
- **Refactoring Without a Safety Net**: Rearranging untested 800-line business logic based on "visual inspection" and hoping callers don't break.
- **Trojan Horse Commits**: Sneaking a subtle business-logic tweak inside a 600-line file-rename/reformat PR where reviewers cannot spot it.
- **Premature Abstraction Over-Engineering**: Replacing one readable 90-line function with 7 single-implementation `AbstractFactoryStrategyManager` classes.
- **Half-Finished Dual Paths Left Forever**: Introducing a new Strangler Fig module and never deleting the old path, doubling permanent maintenance burden.

## Progressive References & Worked Example
- Feathers seam techniques, Strangler Fig steps, and Scientist shadow-diff checklist: [references/safe-legacy-refactoring-playbook.md](references/safe-legacy-refactoring-playbook.md)
- Complete worked example: [examples/god-function-seam-and-extract.md](examples/god-function-seam-and-extract.md)
