# OmniBoost v2.0 Cross-Agent Copy-Paste Workflows

Use these ready-to-run setup and prompt recipes across **Google Antigravity**, **Claude Code**, **Cursor**, **OpenAI Codex CLI**, **GitHub Copilot**, and **ChatGPT Projects**. Always install a focused **Curated Bundle (`8–18` skills)** rather than loading all 202 skills at once.

---

## Part A: Platform-Specific Quick Workflows

### 1. Google Antigravity (`--agent antigravity`)
```bash
node cli/install.mjs install --agent antigravity --workspace --bundle fullstack --with-agents
node cli/install.mjs doctor --agent antigravity --workspace
```
**Starter Prompt**:
```text
Read AGENTS.md and activate core-07-task-router to verify our active bundle.
Then run the Architect -> Schematic Modeler -> Spec Builder -> Adversarial Auditor pipeline for:
<DESCRIBE FEATURE OR REPOSITORY GOAL>
Verify docs/SCHEMATICS.md and final source files with `node cli/verify.mjs` before finishing.
```

### 2. Claude Code (`--agent claude`)
```bash
node cli/install.mjs install --agent claude --workspace --bundle backend
```
*(Automatically generates `CLAUDE.md` + installs `.claude/skills/`.)*
**Starter Prompt**:
```text
Follow CLAUDE.md and our installed .claude/skills/ bundle.
1. Inspect workspace manifests first, then write docs/SPEC.md (core-01-deep-architect).
2. Write docs/SCHEMATICS.md (core-02-schematics-logical) with 3NF Logical ERD and failure sequences.
3. Implement milestones in <= 3-file atomic cycles with unit/integration tests (core-03-spec-builder).
4. Audit diffs independently (core-05-adversarial-qa) and checkpoint PROJECT_STATE.md (< 120 lines).
```

### 3. Cursor (`--agent cursor`)
```bash
node cli/install.mjs install --agent cursor --workspace --bundle web-design
```
*(Automatically generates `.cursor/rules/omniboost.mdc` + installs `.cursor/skills/`.)*
**Starter Prompt**:
```text
Follow .cursor/rules/omniboost.mdc and activate ui-design-system-tokens + ui-accessibility-wcag + ui-async-states-skeletons.
Build <COMPONENT / DASHBOARD VIEW> using semantic light/dark CSS tokens (zero hardcoded hex),
WCAG 2.2 AA keyboard navigation & focus management, and all 4 async states (loading/empty/error/data).
Finish with strict typecheck, tests, and a core-05-adversarial-qa audit.
```

### 4. ChatGPT Projects & Custom GPTs (Zero-CLI Export)
1. Open [`exports/chatgpt/indie-saas-instructions.md`](../exports/chatgpt/indie-saas-instructions.md) (or generate any bundle with `node cli/install.mjs export --agent chatgpt --bundle <name> --out exports/chatgpt`).
2. Paste `*-instructions.md` (`<= 7,500` chars) into **Project Instructions** and upload `*-knowledge-pack.md` into **Project Files**.
3. **Starter Prompt**:
```text
Using our uploaded OmniBoost Knowledge Pack:
Phase 1 (core-01-deep-architect + pm-mvp-scope-slicing): Cut this idea into a 3-week vertical MVP and write a crisp SPEC with explicit Non-Goals and tradeoffs:
<DESCRIBE PRODUCT IDEA & CONSTRAINTS>
Wait for my approval before proceeding to Phase 2 (core-02-schematics-logical).
```

---

## Part B: Five Proven Multi-Domain Engineering Pipelines

### Workflow 1: Greenfield Full-Stack SaaS Application
**Install**: `node cli/install.mjs install --workspace --bundle fullstack --with-agents`
```text
Follow AGENTS.md:
1. Architect (core-01-deep-architect): Inspect package manifests and write docs/SPEC.md for <APP GOAL>
   with assumptions, non-goals, >= 2 tradeoffs, STRIDE risks, and <= 3-file milestones.
2. Schematic Modeler (core-02-schematics-logical): Write docs/SCHEMATICS.md with SRH hierarchy,
   trust-boundary HLD, 3NF Logical ERD (PK/FK/UK + indexes), and failure-path sequences.
   Validate via `node cli/verify.mjs --path docs/SCHEMATICS.md`.
3. Spec Builder (core-03-spec-builder + be-auth-rbac-abac + db-orm-hygiene-n-plus-one + fe-react-architecture):
   Enforce schema-first validation, DB-backed RBAC, zero N+1 queries, idempotency, and 4-state accessible UI.
4. Adversarial Auditor (core-05-adversarial-qa) -> docs/AUDIT_REPORT.md + PROJECT_STATE.md (< 120 lines).
```

### Workflow 2: Anti-Leakage ML Training & Evaluation Pipeline
**Install**: `node cli/install.mjs install --workspace --bundle ml --with-agents`
```text
Execute an anti-leakage ML build using core-01..06 + ml-anti-leakage-training + ml-pytorch-hf-lora-vram:
1. Inspect Python environment, hardware VRAM/CPU, and dataset schema; write docs/SPEC.md defining
   split strategy (stratified/group/chronological), target imbalanced metrics (PR-AUC/F1/MCC), and baseline.
2. Implement pipeline in <= 3-file cycles:
   - Global deterministic RNG seeds + persisted config/environment versions
   - Strict train/val/test split BEFORE any scaling, encoding, imputation, or resampling
   - Interpretable baseline + mandatory 1-batch overfit sanity check before full training
   - Mixed precision, gradient clipping, NaN circuit breaker, and atomic checkpoints
3. Run adversarial leakage & stub audit (core-05-adversarial-qa + `node cli/verify.mjs`) and update PROJECT_STATE.md.
```

### Workflow 3: GitHub PR Security Review & CI/CD Hardening
**Install**: `node cli/install.mjs install --workspace --bundle github-ops --with-agents`
```text
Activate gh-pr-reviewer + gh-actions-cicd + gh-branch-protection-codeowners:
1. Audit the current diff and .github/workflows/*.yml for pull_request_target secret leaks,
   shell script injection, mutable @main/@vN tags, overly broad permissions, and missing timeouts/concurrency.
2. Produce a severity-ranked review (Blocking / Non-Blocking / Nit) citing exact file:line locations.
3. Patch workflow files using least-privilege permissions, env-bound inputs, and SHA-pinned actions,
   then verify with `node cli/verify.mjs`.
```

### Workflow 4: Scientific Production Bug Investigation (Fast Path)
**Install**: `node cli/install.mjs install --workspace --bundle core` (+ matching domain skill via `add`)
```text
Activate Root Debugger mode (core-04-root-debugger) for this failing symptom:
<PASTE ERROR, STACK TRACE, OR FAILING COMMAND>

Non-negotiable rules:
1. Do NOT edit production files until you execute a failing reproducer and record exact stderr/exit code.
2. List 2-3 ranked falsifiable hypotheses citing file:line suspects.
3. Instrument and isolate until ONE single-sentence root cause is empirically proven.
4. Apply the minimal patch (<= 3 files), strip temporary debug logs, and add a permanent regression test.
5. Run core-05-adversarial-qa + full test suite and report exact exit codes.
```

### Workflow 5: Real-Time Game Architecture & Multi-FPS Determinism
**Install**: `node cli/install.mjs install --workspace --bundle gamedev --with-agents`
```text
Build <GAMEPLAY MECHANIC> for <Unity C# / Godot GDScript / Unreal C++ / Roblox Luau / Three.js / ESM>
using core-01..06 + game-fixed-timestep-physics + game-fsm-behavior-trees + game-object-pooling-gc:
1. Lock tick rate (dt = 1/60), spiral-of-death clamp (<= 0.25s, maxSubsteps <= 4), explicit FSM transitions
   (including terminal DEAD state), and fixed-capacity zero-GC object pool sizes in docs/SPEC.md & docs/SCHEMATICS.md.
2. Implement cleanly with decoupled input latching, fixed simulation, and render interpolation.
3. Add a headless determinism harness proving identical displacement at 30/60/144 FPS and 0 pool reallocations.
```
