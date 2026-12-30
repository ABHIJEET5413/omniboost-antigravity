---
name: doc-technical-tutorials
category: 16-docs-architecture
tags: [tutorial, walkthrough, diataxis, learning-guide, developer-docs]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Authors progressive, runnable hands-on technical tutorials and how-to guides (Diataxis framework) with verified checkpoints, copy-paste code steps, and troubleshooting callouts. Use when teaching developers how to build a concrete end-to-end feature, integrate a library, or solve a specific workflow task step by step. Do not use when documenting exhaustive API schemas (use doc-openapi-sdk-reference), writing internal repo setup tours (use doc-codebase-onboarding), authoring breaking-change upgrade notes (use doc-migration-changelog-guides), or crafting study recall flashcards (use prod-study-active-recall).
---

# Technical Tutorial & Hands-On Guide Author

## Pre-Flight Inspection Gate
1. Classify the document under the Diataxis quadrant before outlining: **Tutorial** (learning-oriented, guided end-to-end build for newcomers) vs. **How-To Guide** (goal-oriented recipe solving one concrete problem for practitioners).
2. Pin exact versions of all frameworks, CLIs, and runtimes used in the tutorial so code blocks do not silently rot on breaking minor/major releases.
3. Verify the target deliverable: define the concrete working artifact the reader will run and observe on screen by the end of the guide.

## Deterministic Execution Protocol
1. **Open With Outcome, Prerequisites & Time Box**: State in 3 lines what the reader will build, exact prerequisite tools/versions, and realistic completion time (e.g., `20 minutes`).
2. **Design Sequential Runnable Checkpoints**: Break the build into `4–7` atomic steps where **every step leaves the project in a runnable or testable state** — never ask the reader to paste 400 lines before running anything.
3. **Show File Paths & Explicit Diff Context**: Prefix every code block with the exact target filename (e.g., `src/worker.ts`) and indicate clearly whether lines are newly created or inserted into an existing block.
4. **Embed Observable Verification Output After Each Milestone**: After every command or code edit, display the exact trimmed terminal output, HTTP status, or UI state confirming the step succeeded, plus a 1-line fix if it fails.
5. **Close With Next Steps & Concept Links**: Point readers to reference docs for deeper tuning knobs rather than bloating tutorial steps with every optional flag.

## Quantitative & Structural Guardrails
- Never exceed `45` lines in a single tutorial code snippet without splitting the logic into logical named steps.
- Every tutorial MUST include `>= 3` verifiable checkpoints (`Run X -> Expect Y`) distributed across the workflow so errors surface immediately at the broken step.
- Declare exact dependency versions (`express@4.21.2`, `zod@3.24.1`) in install commands rather than unpinned `@latest` packages.
- Maintain strict Diataxis separation: keep deep architectural theory and exhaustive option tables out of hands-on steps (link them under "Further Reading").
- Zero skipped middle code (`// ... rest of implementation`) inside files the learner is expected to copy and run directly.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Rest-of-the-Owl Jumps**: Skipping imports, config files, or glue wiring while assuming readers know where undocumented boilerplate belongs.
- **Flag Encyclopedia Detours**: Halting Step 2 for six paragraphs to explain every obscure CLI option instead of staying focused on the working build.
- **Unrunnable Elided Snippets**: Writing `// add validation here` inside a tutorial file that fails to compile when copied verbatim.
- **Condescending Adverbs**: Using "simply", "just", "obviously", or "easily", which alienate learners when a real environment quirk blocks them.
- **Missing Cleanup / Cost Warnings**: Spinning up paid cloud resources or persistent local containers without a final teardown command.

## Progressive References & Worked Example
- Diataxis taxonomy, checkpoint pacing, and technical editing checklist: [references/diataxis-tutorial-standards.md](references/diataxis-tutorial-standards.md)
- Complete worked example: [examples/rate-limiter-tutorial.md](examples/rate-limiter-tutorial.md)
