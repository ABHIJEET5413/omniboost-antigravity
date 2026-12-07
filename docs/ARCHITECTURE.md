# OmniBoost Architecture: Cognitive Scaffolding & Mechanical Verification

## 1. Why Fast High-Quota Models Fail Without Scaffolding

Fast, high-quota coding models (such as Gemini 4 Hydrogen in Google Antigravity) deliver exceptional speed and throughput, making them the daily driver for students, indie builders, and engineering teams. Yet when driven by unstructured prompts or giant monolithic system instructions, fast models fail in predictable, measurable ways:

1. **Premature Coding Without Problem Framing**: They emit implementation files before checking package manifests, dependency versions, or edge cases—inventing APIs that do not exist in the installed version.
2. **Attention Dilution Under Monolithic Prompts**: Cramming 2,000 lines of generic advice ("write clean code", "handle edge cases", "be secure") into every prompt bloats baseline tokens and causes the model to ignore rules buried in the middle of the prompt.
3. **Silent Domain-Specific Defects**: Syntax compiles, yet severe domain flaws ship unnoticed—train/test data leakage before scaling in ML, frame-rate-dependent movement in games, N+1 ORM queries in web backends, blocking I/O on mobile UI threads, or non-idempotent ETL backfills.
4. **Long-Session Drift & Lazy Shortcuts**: After 15+ turns, context saturates and models begin inserting stub comments, truncating unchanged code, weakening assertions to turn failing tests green, or forgetting earlier schema decisions.
5. **Broken Technical Schematics**: Unvalidated Mermaid diagrams frequently fail to render due to unclosed subgraphs, invalid ERD cardinality tokens, or unescaped parentheses inside node labels.

Prompt engineering cannot rewrite model weights. **OmniBoost solves the practical reliability gap by replacing monolithic prose with deterministic cognitive scaffolding and closed-loop mechanical verification.**

---

## 2. The Four Core Architectural Pillars

```mermaid
flowchart TB
    subgraph L1["Pillar 1: Mandatory Stage Decomposition"]
        S1["docs/SPEC.md<br/>Architect"] --> S2["docs/SCHEMATICS.md<br/>Schematic Modeler"]
        S2 --> S3["Atomic Code + Tests<br/>Spec Builder"]
        S3 --> S4["Root-Cause Fix<br/>Root Debugger"]
        S4 --> S5["docs/AUDIT_REPORT.md<br/>Adversarial Auditor"]
        S5 --> S6["PROJECT_STATE.md<br/>State Keeper"]
    end

    subgraph L2["Pillar 2: 2-Tier Progressive Context Loading"]
        T1["Tier 1: 6 Core Skills<br/>Always active, <= 160 lines each"]
        T2["Tier 2: 6 Domain Packs<br/>Dormant until trigger match"]
        Ref["references/ & examples/<br/>Lazy-loaded on demand"]
        T1 --> Ref
        T2 --> Ref
    end

    subgraph L3["Pillar 3: Numeric & Structural Guardrails"]
        G1["<= 160 lines per SKILL.md"]
        G2["<= 3 files per build/test cycle"]
        G3["<= 120 lines in PROJECT_STATE.md"]
        G4["Zero stubs & mandatory rollback paths"]
    end

    subgraph L4["Pillar 4: Executable Verification Gates"]
        V1["scripts/validate-skills.mjs"]
        V2["scripts/check-trigger-overlap.mjs"]
        V3["scripts/validate-diagrams.mjs"]
        V4["scripts/check-stubs.mjs"]
    end

    L2 --> L1
    L3 --> L1
    L1 --> L4
```

### Pillar 1: Mandatory Stage Decomposition via Disk Artifacts
Rather than relying on transient reasoning inside a single response, OmniBoost decomposes complex tasks into explicit disk artifacts:
- `docs/SPEC.md` locks assumptions, non-goals, tradeoffs, and milestones before a single line of code is written.
- `docs/SCHEMATICS.md` locks system boundaries, normalized Logical ERDs, and failure-path sequences before schema migrations or API routes are implemented.
- `PROJECT_STATE.md` compresses session state to under 120 lines after every phase so a fresh conversation resumes with full fidelity.
- `docs/AUDIT_REPORT.md` records objective verification results from an independent adversarial audit pass.

### Pillar 2: 2-Tier Progressive Context Loading
Context budget is a scarce engineering resource. OmniBoost uses a strict three-level loading hierarchy aligned with Google Antigravity's native `.agents/skills/` and `~/.gemini/config/skills/` discovery system:

| Context Level | What Loads | Token Footprint | When Loaded |
| --- | --- | --- | --- |
| **Level 0 — Metadata Index** | YAML `name` + `description` (`Use when` / `Do not use when`) | Minimal (~40 tokens/skill) | Always visible for routing |
| **Level 1 — Skill Entrypoint** | `SKILL.md` (hard-capped at <= 160 lines) | Lean (~1,000–1,400 tokens) | Only when skill triggers |
| **Level 2 — Deep Playbooks** | `references/*.md` and `examples/*.md` | High depth, zero idle cost | Lazy-loaded on demand during execution |

This design keeps baseline context small and focused while still making senior-level playbooks (PyTorch VRAM budgeting, Roblox RemoteEvent security, OWASP/STRIDE threat modeling, 3NF ERD design) immediately available when needed.

### Pillar 3: Numeric & Structural Guardrails Over Vague Prose
Vague prompts produce vague compliance. Every OmniBoost skill replaces subjective advice with falsifiable rules:
- Instead of *"keep files modular and test often"*: **Edit at most 3 files before executing typecheck, lint, and tests.**
- Instead of *"avoid shortcuts"*: **Zero stub markers, zero empty catch blocks, zero unverified package imports.**
- Instead of *"write good ML code"*: **Split train/val/test before fitting any scaler/encoder; fix RNG seeds; pass a 1-batch overfit sanity test before full training.**
- Instead of *"draw an architecture diagram"*: **Include PK/FK/UK keys, exact types, query-driven indexes, happy + failure sequence paths, and pass `validate-diagrams.mjs`.**

### Pillar 4: Closed-Loop Mechanical Verification
Fast models are notoriously optimistic when grading their own work. OmniBoost moves critical checks out of natural language and into deterministic, zero-dependency Node.js 20+ ESM scripts:
- `scripts/validate-skills.mjs` guarantees every skill honors the frontmatter contract, line cap, required sections, non-empty references/examples, and valid internal Markdown links.
- `scripts/check-trigger-overlap.mjs` computes token and bigram overlap across all skill descriptions so Antigravity never suffers ambiguous routing collisions.
- `scripts/validate-diagrams.mjs` parses every Mermaid code block across all Markdown files to guarantee balanced blocks, valid ERD cardinality syntax, and properly escaped labels.
- `scripts/check-stubs.mjs` recursively audits workspaces for placeholders, empty catch handlers, and leaked credentials.

---

## 3. Antigravity Scope & Safe Distribution Model

OmniBoost ships with `cli/install.mjs` (pure Node.js 20+ ESM, zero external npm dependencies) supporting:
- **Workspace Scope** (`.agents/skills/`): Project-local installation committed or gitignored per repo.
- **Global Scope** (`~/.gemini/config/skills/`): User-wide installation available across every Antigravity workspace.
- **Legacy Compatibility Scope** (`~/.gemini/antigravity/skills/` via `--compat-antigravity`): Seamless fallback for environments using the legacy path.
- **Manifest-Tracked Safety**: Every installation writes SHA-256 content hashes to `.omniboost-manifest.json`. Upgrades never silently clobber locally customized skill files unless `--force` is explicitly provided, and `uninstall` removes only OmniBoost-managed directories without touching custom user skills.

---

## 4. Monolithic Prompt vs. OmniBoost Comparison

| Dimension | Giant Monolithic System Prompt | OmniBoost 2-Tier Cognitive Scaffolding |
| --- | --- | --- |
| Baseline context overhead | High on every turn regardless of task | Lean metadata routing + <= 160-line active entrypoints |
| Trigger precision | All rules compete simultaneously | Mutually exclusive `Use when` / `Do not use when` gates verified by script |
| Multi-file edit stability | High drift after 10–15 turns | Disk artifacts (`SPEC.md`, `PROJECT_STATE.md`) + max 3-file atomic cycles |
| Domain bug prevention | Generic reminders easily ignored | Targeted `references/` checklists loaded per domain |
| Verification reliability | Self-reported confidence | Executable Node.js scripts with non-zero exit codes on defects |
