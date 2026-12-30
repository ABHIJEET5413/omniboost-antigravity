---
name: core-03-spec-builder
category: 01-cognitive-core
tags: [implementation, atomic-commits, zero-stubs, spec-driven, unit-tests]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Executes atomic, zero-stub, spec-locked code implementation across any
  programming language or stack tied directly to approved milestones in
  docs/SPEC.md and docs/SCHEMATICS.md.
  Use when writing production source modules, implementing approved specification
  milestones in bounded 1-to-3 file cycles, wiring verified dependencies, or
  authoring unit tests during planned feature construction. Do not use when
  scoping initial architecture specs (use core-01-deep-architect), generating
  Mermaid diagrams or ERDs (use core-02-schematics-logical), diagnosing unknown
  runtime bugs or failing tests (use core-04-root-debugger), running independent
  pre-handoff QA audits (use core-05-adversarial-qa), summarizing session state
  (use core-06-state-keeper), selecting skill bundles (use core-07-task-router),
  or refining ambiguous prompts (use core-08-prompt-optimizer).
---

# Core 03 — Spec Builder

Translate approved specifications (`docs/SPEC.md`) and schematics (`docs/SCHEMATICS.md`) into complete, production-ready, zero-stub code through tight, mechanically verified 1-to-3 file implementation cycles.

## Pre-Flight Inspection Gate

Complete every check before creating or editing a single source file:

1. **Load Approved Artifacts**: Read `docs/SPEC.md`, `docs/SCHEMATICS.md`, and `PROJECT_STATE.md` (if present). Identify the exact current milestone and its target file list.
2. **Verify Installed Packages & APIs**: Inspect `package.json`/lockfiles, `pyproject.toml`, `Cargo.toml`, or `go.mod` to confirm exact installed versions and exported symbols before importing any library. Never guess method signatures from memory.
3. **Confirm Verification Toolchain**: Identify the exact build, typecheck, lint, and unit-test commands configured in the workspace and confirm they run cleanly before modifying code.
4. **Activate Matching Tier 2 Pack**: Load the relevant `domain-*` skill's `SKILL.md` and targeted `references/` checklist for the file types being authored.

## Deterministic Execution Protocol

Repeat this atomic loop for each milestone in `docs/SPEC.md` (see [references/atomic-build-protocol.md](references/atomic-build-protocol.md)):

1. **Lock the Cycle Scope (<= 3 Files)**:
   - Select at most **3 files** for the current atomic slice (e.g., 1 schema/type file + 1 implementation module + 1 co-located test file).
2. **Implement Complete Production Logic**:
   - Write complete functions, explicit types/schemas, concrete error handling, input validation, and clean resource cleanup.
   - Apply all active Tier 2 domain invariants (e.g., RBAC checks, parameterized SQL, `deltaTime` physics, split-before-fit ML transforms).
   - Consult [references/dependency-and-diff-checklist.md](references/dependency-and-diff-checklist.md) when modifying existing files so edits stay minimal and surgically scoped.
3. **Write Focused Verification Tests**:
   - Cover at least one happy path, one invalid-input / boundary condition, and one error or authorization failure path in the same cycle.
4. **Run Mechanical Verification Immediately**:
   - Execute the workspace's typechecker, linter, and targeted test command after every 1-to-3 file slice.
   - If a check fails, inspect the exact error output and fix root causes before touching the next milestone; if the cause is non-obvious, switch immediately to `core-04-root-debugger`.
5. **Scan for Stubs & Secrets**:
   - Run this skill's bundled scanner [scripts/check-stubs.mjs](scripts/check-stubs.mjs) first (`node <skill-dir>/scripts/check-stubs.mjs --path <modified-dir>`, e.g., `node .agents/skills/core-03-spec-builder/scripts/check-stubs.mjs` or `node ~/.gemini/config/skills/core-03-spec-builder/scripts/check-stubs.mjs`), falling back to repo-root `node scripts/check-stubs.mjs` if present, before declaring a milestone done.
6. **Advance or Hand Off**:
   - Once all planned milestones pass, hand off to `core-05-adversarial-qa` for independent audit and `core-06-state-keeper` to update `PROJECT_STATE.md`.

## Quantitative & Structural Guardrails

- **3-File Atomic Cap**: Never modify more than **3 source files** before running compiler/typecheck/lint/test verification.
- **Zero Unresolved Stubs**: Zero placeholder comments, zero ellipsis omissions, zero empty `catch` blocks, and zero unimplemented function bodies anywhere in modified files.
- **100% Verified Imports**: Every third-party import must match a package present in the workspace manifest and verified against its installed version/types.
- **Explicit Error & Rollback Handling**: Every I/O, network, database, or filesystem call must handle failures explicitly with actionable context and clean teardown/rollback.
- **Minimal Diff Discipline**: When editing existing modules, change only lines required by the milestone—never reformat or rewrite unrelated functions.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Leaving placeholder comments, abbreviated ellipsis blocks, `pass # implement`, or stubbed helper functions "to finish later".
- **Strictly Forbidden**: Hallucinating library functions, flags, or framework hooks without verifying the installed package version first.
- **Strictly Forbidden**: Weakening, skipping, or deleting failing assertions to make a test suite appear green.
- **Strictly Forbidden**: Performing full-file rewrites when a minimal targeted diff achieves the milestone cleanly.
- **Strictly Forbidden**: Claiming code compiles or tests pass without actually executing the verification command and observing exit code `0`.

## Progressive References & Worked Example

- Atomic milestone build loop: [references/atomic-build-protocol.md](references/atomic-build-protocol.md)
- Dependency verification & minimal diff checklist: [references/dependency-and-diff-checklist.md](references/dependency-and-diff-checklist.md)
- Bundled standalone stub & secret scanner: [scripts/check-stubs.mjs](scripts/check-stubs.mjs)
- Complete worked example: [examples/atomic-milestone-build-example.md](examples/atomic-milestone-build-example.md)
