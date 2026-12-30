# OmniBoost v2.0 — Claude Code Project Instructions (`CLAUDE.md`)

This repository is **OmniBoost v2.0 — The Universal Cross-Agent Skill OS**: a zero-dependency, model-agnostic library of **202 skills across 20 categories** designed to give any everyday, fast, or open-weight AI model frontier-grade engineering rigor across Antigravity, Claude Code, Codex, Cursor, Copilot, Windsurf, and ChatGPT Projects.

Read [AGENTS.md](AGENTS.md) for the full 5-mode persona pipeline (`Architect -> Schematic Modeler -> Spec Builder -> Root Debugger -> Adversarial Auditor -> State Keeper`) and [PROJECT_STATE.md](PROJECT_STATE.md) (when present) before starting multi-phase work.

## Key Operating Rules for Claude Code

1. **Anti-Bloat Progressive Loading**:
   - The full 202-skill catalog lives in `skills/<category>/<skill-id>/`.
   - Never load all 202 skills into context at once. Load only the active Tier 1 core skills + the 1–3 domain skills matching the current file or task, and lazy-load `references/` / `examples/` only after activation.
2. **Stage Decomposition & Atomic Edits**:
   - For tasks spanning > 3 files, new schemas, or new services: write/update `docs/SPEC.md` and `docs/SCHEMATICS.md` first, then implement in verified slices of `<= 3` files before running typecheck, lint, and tests.
   - For isolated runtime bugs: reproduce the failure FIRST (`core-04-root-debugger`), prove root cause, apply a minimal patch, and ship a permanent regression test.
3. **Zero-Dependency Tooling Standard**:
   - Everything in `cli/` and `scripts/` MUST stay pure **Node.js 20+ ESM** with **zero external npm dependencies**.
   - Every `SKILL.md` MUST stay strictly **`<= 160` lines** with valid YAML frontmatter (`name`, `category`, `tags`, `compatible_agents`, `description` with both `Use when` and `Do not use when`), substantive `references/` (`>= 30` lines), and realistic `examples/` (`>= 35` lines).
4. **Mandatory Verification Commands Before Finishing**:
   ```bash
   node cli/verify.mjs
   node scripts/validate-skills.mjs
   node scripts/check-trigger-overlap.mjs
   node scripts/check-uniqueness.mjs
   node scripts/validate-diagrams.mjs
   node scripts/check-stubs.mjs
   node scripts/build-registry.mjs --check
   ```
5. **Cross-Session State Continuity**:
   - Update `PROJECT_STATE.md` (strictly `< 120` lines) at the end of every completed phase so the next session resumes cleanly with zero drift.
