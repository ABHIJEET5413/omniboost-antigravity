---
name: core-08-prompt-optimizer
category: 01-cognitive-core
tags: [prompt-engineering, specification-clarity, constraints, acceptance-criteria, decomposition]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Transforms vague, underspecified, or bloated user prompts into compact,
  falsifiable, constraint-rich task prompts with explicit inputs, non-goals,
  output schemas, and mechanical verification criteria.
  Use when a user asks to rewrite an ambiguous prompt, sharpen system instructions,
  eliminate prompt bloat that causes everyday models to drift, or convert a rough
  idea into a copy-paste multi-step agent prompt. Do not use when writing full
  repository architecture specs (use core-01-deep-architect), generating Mermaid
  diagrams (use core-02-schematics-logical), implementing source code
  (use core-03-spec-builder), debugging software crashes (use core-04-root-debugger),
  running adversarial code audits (use core-05-adversarial-qa), updating
  PROJECT_STATE.md (use core-06-state-keeper), routing skill bundles
  (use core-07-task-router), or running automated LLM benchmark evals
  (use ai-prompt-eval-harnesses).
---

# Core 08 — Prompt Optimizer & Constraint Sharpener

Convert fuzzy, bloated, or open-ended prompts into crisp, high-leverage instructions that make everyday, budget, and open-weight models perform with deterministic precision.

## Pre-Flight Inspection Gate

Before rewriting or compressing any prompt:

1. **Identify Target Audience & Runtime**: Determine whether the prompt runs in an interactive coding agent (Antigravity, Claude Code, Codex, Cursor), a ChatGPT Project / Custom GPT (hard `<= 7,500`-char instruction cap), or a headless API call.
2. **Audit Failure Signals in the Draft Prompt**: Flag missing target files/schemas, ambiguous verbs ("improve", "optimize", "make secure"), contradictory directives, or buried rules hidden inside dense prose paragraphs.
3. **Separate Static Rules From Dynamic Task Context**: Split persistent guardrails (which belong in skills or system instructions) from per-task inputs, constraints, and acceptance checks.

## Deterministic Execution Protocol

Apply the 6-part **C-I-O-C-F-V Prompt Refinement Protocol** from [references/prompt-sharpening-playbook.md](references/prompt-sharpening-playbook.md):

1. **Context & Grounding (`C`)**: Anchor the prompt to concrete files, stack versions, data shapes, or audience constraints—never rely on unstated assumptions.
2. **Intent & Explicit Non-Goals (`I`)**: State the exact deliverable in 1–2 sentences and declare `2–3` explicit out-of-scope exclusions to stop scope sprawl.
3. **Output Contract (`O`)**: Lock exact file paths, JSON/Markdown schemas, section headings, or line/character ceilings.
4. **Checkable Constraints (`C`)**: Replace every subjective adjective ("fast", "clean", "scalable") with a falsifiable numeric or structural constraint (`<= 120 ms p95`, `zero external deps`, `100% parameterized SQL`, `<= 3 files per edit`).
5. **Failure Firewall (`F`)**: State the top `3–4` model-specific traps to forbid (e.g., stub comments, guessing library versions, skipping error branches, mutating unrelated files).
6. **Verification Exit Gate (`V`)**: Append the exact terminal commands, assertions, or review rubric that prove completion (`exit 0`).

## Quantitative & Structural Guardrails

- **Token Compression Ratio**: When optimizing bloated system prompts (`> 800` words), cut fluff by at least **35%** while increasing concrete falsifiable checks.
- **Zero Unquantified Adjectives**: Every quality requirement in the rewritten prompt must pair with a measurable threshold or mechanical check.
- **Platform Budget Compliance**: ChatGPT Custom GPT / Project instruction prompts MUST stay strictly **`<= 7,500` characters**; single-task coding prompts target `120–350` words.
- **Explicit Before/After Diff**: Always list the exact ambiguities eliminated alongside the ready-to-paste optimized prompt.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Inflating a short prompt into a 1,500-word wall of generic persona fluff ("You are a 10x ninja genius rockstar developer...").
- **Strictly Forbidden**: Inventing unrequested product features or hidden assumptions without labeling them clearly as editable placeholders (`<TARGET_STACK>`).
- **Strictly Forbidden**: Leaving subjective success criteria with no runnable test, linter, or structural checklist.
- **Strictly Forbidden**: Embedding secrets, private keys, or live customer PII inside reusable prompt templates.

## Progressive References & Worked Example

- Prompt sharpening & anti-bloat playbook: [references/prompt-sharpening-playbook.md](references/prompt-sharpening-playbook.md)
- Concrete before/after prompt transformation: [examples/vague-to-crisp-prompt-example.md](examples/vague-to-crisp-prompt-example.md)
