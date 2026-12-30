# OmniBoost v2.0 Architecture: Anti-Bloat Cognitive Scaffolding & Mechanical Verification

## 1. Why Everyday Fast Models Fail Without Scaffolding

Everyday, fast, budget, and open-weight AI models (Gemini Flash, GPT-4o-mini/o4-mini, Claude Haiku/Sonnet, DeepSeek, Qwen, Llama) deliver extraordinary speed and throughput—making them the daily driver for students, indie builders, and engineering teams. Yet when driven by unstructured prompts or bloated monolithic system instructions, they fail in predictable, measurable ways:

1. **Premature Implementation Without Problem Framing**: Emitting code before reading manifests, dependency versions, or edge cases—inventing APIs that do not exist in the installed library.
2. **Context Dilution Under Giant Monolithic Prompts**: Dumping 200+ skills or 2,000 lines of generic advice into every turn degrades attention, inflates latency/cost, and causes critical rules buried in the middle to be ignored.
3. **Silent Domain-Specific Blind Spots**: Code compiles and looks plausible, yet subtle production defects ship unnoticed—pre-split ML leakage, frame-rate-coupled game physics, N+1 ORM queries, GitHub Actions `pull_request_target` secret leaks, clickable `<div>` accessibility violations, or non-idempotent SQL backfills.
4. **Long-Session Drift & Stub Regression**: After 15+ turns, context saturates and models begin inserting stub comments, truncating unchanged code, weakening test assertions, or forgetting earlier architecture decisions.
5. **Unverified Visual Schematics**: Hand-typed Mermaid diagrams silently break rendering due to unclosed `subgraph`/`alt` blocks, invalid ERD cardinality tokens, or unquoted labels with parentheses.

Prompt engineering cannot rewrite model weights. **OmniBoost v2.0 solves the reliability gap through 3-tier anti-bloat context loading, mandatory disk-artifact decomposition, and closed-loop mechanical verification.**

---

## 2. The Four Core Architectural Pillars

```mermaid
flowchart TB
    subgraph P1["Pillar 1: Mandatory Disk-Artifact Pipeline"]
        S0["0. Task Router<br/>core-07-task-router"] --> S1["1. docs/SPEC.md<br/>Architect"]
        S1 --> S2["2. docs/SCHEMATICS.md<br/>Schematic Modeler"]
        S2 --> S3["3. Atomic <= 3 File Code<br/>Spec Builder"]
        S3 --> S4["4. Root-Cause Fix<br/>Root Debugger"]
        S4 --> S5["5. docs/AUDIT_REPORT.md<br/>Adversarial Auditor"]
        S5 --> S6["6. PROJECT_STATE.md<br/>State Keeper (< 120 lines)"]
    end

    subgraph P2["Pillar 2: 3-Tier Anti-Bloat Loading"]
        T0["Tier 0: 202-Skill Library<br/>skills/<category>/<skill-id>/ (Zero Idle Cost)"]
        T1["Tier 1: Curated Role Bundle<br/>8-18 Active Skills (<= 160 Lines Each)"]
        T2["Tier 2: On-Demand Playbooks<br/>references/*.md & examples/*.md"]
        T0 -->|"cli/install.mjs --bundle"| T1
        T1 -->|"Lazy Read on Trigger"| T2
    end

    subgraph P3["Pillar 3: Falsifiable Guardrails"]
        G1["<= 160 lines per SKILL.md"]
        G2["<= 3 files per build/test cycle"]
        G3["<= 18 active skills per bundle"]
        G4["Anti-slop overlap <= 45%"]
    end

    subgraph P4["Pillar 4: Mechanical Verification Gates"]
        V1["cli/verify.mjs (Portable)"]
        V2["validate-skills.mjs & check-trigger-overlap.mjs"]
        V3["check-uniqueness.mjs (Anti-Slop)"]
        V4["build-registry.mjs --check"]
    end

    P2 --> P1
    P3 --> P1
    P1 --> P4
```

### Pillar 1: Mandatory Stage Decomposition via Disk Artifacts
Rather than relying on volatile single-turn memory, OmniBoost decomposes complex tasks into explicit disk artifacts:
- `docs/SPEC.md` locks assumptions, non-goals, architectural tradeoffs, and atomic milestones before editing source files.
- `docs/SCHEMATICS.md` locks SRH requirements, trust-boundary HLDs, 3NF Logical ERDs, and failure-path sequences before schema migrations or API handlers are written.
- `docs/AUDIT_REPORT.md` records objective verification findings from an independent adversarial audit pass.
- `PROJECT_STATE.md` compacts session decisions to `< 120` lines after every phase so fresh conversations resume cleanly with zero drift.

### Pillar 2: Why 202 Skills Will Never Bloat Your Agent Context (3-Tier Loading)
Installing 202 skills into one active agent context at once would drown routing metadata and waste thousands of tokens per turn. OmniBoost enforces strict three-tier isolation:

| Tier | Storage Location | Active Footprint | Loading Trigger |
| --- | --- | --- | --- |
| **Tier 0 — Full Catalog Library** | `skills/<category>/<skill-id>/` + `CATALOG.md` + `registry.json` | **0 tokens** in active sessions | Queried offline via `node cli/install.mjs search <query>` |
| **Tier 1 — Curated Active Bundle** | `.agents/skills/`, `.claude/skills/`, `.cursor/skills/`, etc. | **8–18 skills** (`~40` tokens metadata/skill; `<= 160` lines when triggered) | Installed via `--bundle <role>` or surgical `add <skill-id>` |
| **Tier 2 — On-Demand Deep Playbooks** | `references/*.md` (`>= 30` substantive lines) & `examples/*.md` (`>= 35` lines) | **0 idle tokens**; deep senior rigor when opened | Lazy-loaded strictly after a Tier 1 skill activates |

This repo itself models the exact anti-bloat contract: all **202 skills** live in `skills/`, while `.agents/skills/` holds only the lean **8-skill Cognitive Core** bundle.

### Pillar 3: Falsifiable Quantitative Guardrails Over Generic Advice
Every OmniBoost skill replaces uncheckable platitudes with concrete numeric or structural rules:
- Instead of *"avoid shortcuts"*: **Max `3` files changed per build/test cycle; zero stubs; zero empty catches.**
- Instead of *"keep docs distinct"*: **5-gram shingle overlap strictly `<= 45%` across all `SKILL.md`, `references/`, and `examples/` files, plus zero hollow filler phrases.**
- Instead of *"write safe ML code"*: **Split train/val/test strictly before fitting any scaler/imputer/encoder; pin RNG seeds; pass a 1-batch overfit check.**
- Instead of *"secure GitHub Actions"*: **Never checkout untrusted fork code under `pull_request_target` with secrets; pin third-party actions to 40-char SHAs; enforce `permissions: contents: read`.**

### Pillar 4: Closed-Loop Mechanical Verification & Portable Verifier
Critical quality gates live in deterministic, zero-dependency Node.js 20+ ESM scripts:
- `cli/verify.mjs` — Portable standalone verifier that any external workspace can invoke for Mermaid syntax and stub/secret scanning.
- `scripts/validate-skills.mjs` — Verifies v2 YAML frontmatter (`name`, `category`, `tags`, `compatible_agents`, `Use when` + `Do not use when`), `<= 160`-line caps, all required sections, substantive reference/example depths, and valid Markdown links.
- `scripts/check-trigger-overlap.mjs` — Audits trigger similarity within **every category and every curated bundle** to prevent routing ambiguity.
- `scripts/check-uniqueness.mjs` — Anti-slop gate computing 5-gram shingle overlap across all 202 skills and flagging hollow filler phrases.
- `scripts/build-registry.mjs` — Generates deterministic `registry.json` and `CATALOG.md` and enforces CI sync via `--check`.

---

## 3. Cross-Agent Distribution & Manifest-Scoped Safety Model

`cli/install.mjs` deploys cleanly across every major AI coding platform with zero external npm dependencies:
- **Native Skill Targets**: `antigravity`, `claude`, `codex`, `cursor`, `copilot`, `windsurf`, and `universal` (`SKILL.md` open standard).
- **Non-CLI Export Target**: `--agent chatgpt` / `claude-projects` compiles any curated bundle into an instructions file strictly capped at **`<= 7,500` characters** plus an uploadable full knowledge pack.
- **Manifest-Scoped `doctor` & `uninstall`**: `.omniboost-manifest.json` records SHA-256 hashes of every OmniBoost-managed file. `doctor` audits strictly OmniBoost-managed skills (never failing on unrelated custom user skills in the same folder), upgrades never clobber locally customized files without `--force`, and `uninstall` leaves custom user skills untouched.
