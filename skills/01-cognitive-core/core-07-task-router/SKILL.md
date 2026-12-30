---
name: core-07-task-router
category: 01-cognitive-core
tags: [routing, context-budget, bundle-selection, triage, anti-bloat]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Classifies incoming tasks by repository footprint and risk profile to select a
  minimal active skill set (<= 18 skills) and exact stage path before work starts.
  Use when starting an ambiguous multi-domain request, choosing an OmniBoost role
  bundle, deciding whether a task takes the full Architect-to-QA pipeline or the
  Root Debugger fast path, or diagnosing context overload across many skills. Do
  not use when writing full technical specifications (use core-01-deep-architect),
  drawing Mermaid blueprints (use core-02-schematics-logical), editing application
  source files (use core-03-spec-builder), debugging an active crash
  (use core-04-root-debugger), performing pre-handoff audits
  (use core-05-adversarial-qa), updating PROJECT_STATE.md (use core-06-state-keeper),
  or rewriting vague prompts (use core-08-prompt-optimizer).
---

# Core 07 — Task Router & Context Budget Governor

Prevent attention dilution on fast, everyday, and open-weight models by routing every request to the smallest high-signal set of skills and the lightest valid execution track before any design or code turn begins.

## Pre-Flight Inspection Gate

Inspect these workspace signals before recommending a route or skill bundle:

1. **Check Existing State & Artifacts**: Look for `PROJECT_STATE.md`, `docs/SPEC.md`, `docs/SCHEMATICS.md`, and `registry.json` to see whether work is greenfield, mid-milestone, or a hotfix.
2. **Fingerprint Repository Manifests**: Inspect root manifests (`package.json`, `pyproject.toml`, `Cargo.toml`, `go.mod`, `Dockerfile`, `terraform/`, `foundry.toml`, `pubspec.yaml`, `.github/workflows/`) to identify exact languages, frameworks, and active domains.
3. **Estimate Change Blast Radius**: Count likely touched files (`1–3` vs. `4+`), schema/API contract impact, and external security/data risk.

## Deterministic Execution Protocol

Follow [references/routing-decision-matrix.md](references/routing-decision-matrix.md) to output a crisp 10-line **Routing Plan**:

1. **Select Execution Track (3 Tracks Only)**:
   - *Track A — Full Stage Pipeline*: Triggered by greenfield builds, `>= 4` touched files, schema migrations, new services, or auth/payment boundaries (`core-01` -> `core-02` -> `core-03` -> `core-05` -> `core-06`).
   - *Track B — Scientific Bug Fast-Path*: Triggered by isolated failing tests, crashes, or regressions without schema/architecture redesign (`core-04` -> `core-05`).
   - *Track C — Targeted Docs/Advisory*: Triggered by RFCs, PRDs, audits, SEO copy, or single-file refactoring (`core-01` or matching specialist skill + mechanical verification).
2. **Select Curated Bundle OR Surgical Skills (`<= 18` Total Active Skills)**:
   - Pick **1 primary curated bundle** from `registry.json` (e.g., `fullstack`, `ml`, `devops`, `github-ops`, `security`) OR query `node cli/install.mjs search <keyword>` and attach `1–4` surgical specialist skills alongside Tier 1 Core.
3. **Assign Primary Domain Owner Per File Boundary**:
   - Declare which single domain skill governs each directory/layer (e.g., `fe-nextjs-app-router` for `app/`, `be-auth-rbac-abac` for `src/api/`, `db-postgres-schema-indexing` for `db/migrations/`) and confirm the strictest-guardrail rule on shared seams.
4. **Declare Lazy-Load Trigger Points**:
   - Specify which `references/` playbooks stay unloaded until the matching milestone activates, keeping baseline prompt overhead minimal.
5. **Hand Off Immediately**:
   - Pass the Routing Plan directly to the first active stage (`core-01-deep-architect`, `core-04-root-debugger`, or the selected specialist skill).

## Quantitative & Structural Guardrails

- **Hard Active Skill Ceiling**: Never activate or recommend installing more than **18 skills** into a single agent session (ideal target: `6` core + `2–8` domain skills).
- **Single Primary Pack Per File**: Every file path in a multi-domain task maps to exactly **1** primary specialist skill plus conflict-escalation rules on security/data seams.
- **Zero Premature Reference Dumping**: Load `references/` files strictly on demand during the milestone that needs them—never preload every reference file upfront.
- **Track Justification**: Every routing output states exact file-count estimate, schema/security impact, selected track (A/B/C), and exact verification command.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Installing all 200+ OmniBoost skills into one active agent context at once.
- **Strictly Forbidden**: Skipping Track A (`core-01` + `core-02`) on schema-altering or multi-service features to save turns.
- **Strictly Forbidden**: Routing an active unexplained runtime crash straight to `core-03-spec-builder` instead of `core-04-root-debugger`.
- **Strictly Forbidden**: Activating mutually conflicting framework skills simultaneously (e.g., React + Vue + Svelte on a single React repository).
- **Strictly Forbidden**: Starting code edits inside the routing step itself.

## Progressive References & Worked Example

- Routing decision tree & bundle selector: [references/routing-decision-matrix.md](references/routing-decision-matrix.md)
- Complete multi-domain routing example: [examples/multi-domain-routing-example.md](examples/multi-domain-routing-example.md)
