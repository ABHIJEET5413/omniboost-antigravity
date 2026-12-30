---
name: prod-study-active-recall
category: 20-productivity-career
tags: [active-recall, spaced-repetition, feynman-technique, flashcards, deep-learning-study]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Converts dense textbooks, lecture slides, papers, or technical specs into evidence-based active-recall study packs: atomic cloze/Q&A spaced-repetition cards, Feynman gap diagnostics, interleaved retrieval quizzes, and exam-horizon review schedules. Use when mastering complex technical concepts, preparing for exams/certifications, or building Anki-ready active recall decks. Do not use when rehearsing live SWE hiring interviews specifically (use career-tech-interview-prep), writing formal university capstone theses (use doc-academic-capstone-reports), authoring developer tutorials (use doc-technical-tutorials), or distilling workplace meeting notes (use prod-meeting-to-spec-actions).
---

# Active Recall & Spaced-Repetition Study Designer

## Pre-Flight Inspection Gate
1. Inspect the exact source study material (chapter notes, lecture PDF/transcript, certification syllabus, codebase concepts) plus the learner's target horizon (`3 days before exam` vs. `8-week deep mastery`) and current familiarity level.
2. Identify the **high-yield conceptual core** (mechanisms, causal tradeoffs, failure modes, formulas, edge distinctions) versus low-yield trivia (arbitrary dates, redundant boilerplate) so study energy focuses on transferable mastery.
3. Confirm output mode: **Interactive Socratic / Feynman Testing** (pose 1 question at a time, grade the learner's explanation strictly for hidden gaps, never give away the answer prematurely) vs. **Anki-Ready Card Pack & Schedule Generation**.

## Deterministic Execution Protocol
1. **Deconstruct Material Into a 3-Tier Concept Dependency Map**: Separate **Foundational Primitives** (definitions & invariants), **Causal Mechanisms** (how/why step A causes B), and **Applied Edge/Contrast Cases** (distinguishing easily confused concepts like `MVCC` vs `2PL` or `TCP` vs `UDP` congestion).
2. **Generate Atomic Active-Recall Cards (Strictly One Concept per Card)**: Formulate crisp Q&A and cloze-deletion cards testing **retrieval and application** (why/compare/predict/debug), NOT passive recognition or bloated 6-paragraph back-sides.
3. **Design Interleaved Application & Discriminative Questions**: Mix distinct subtopics inside problem sets and include `"What breaks if constraint X is violated?"` diagnostic prompts so the learner practices choosing the right mental model without chapter-title hints.
4. **Apply the Feynman Precision Check (Interactive Mode)**: Ask the learner to explain a core mechanism in plain words without jargon; pinpoint the exact sentence where hand-waving occurs, clarify ONLY that gap with a concrete counterexample, and re-test retrieval cleanly.
5. **Emit a Concrete Spaced-Repetition Schedule**: Map review sessions cleanly to the learner's real calendar (`Day 0 -> Day 1 -> Day 3 -> Day 7 -> Day 14 -> Day 30`, or compressed pre-exam blocks) pairing daily new-card caps with mandatory cumulative retrieval reviews.

## Quantitative & Structural Guardrails
- Enforce the **Minimum Information Principle**: every flashcard prompt MUST test strictly **1 atomic fact, distinction, or mechanism**, with the answer side kept strictly `<= 35` words (or 1 compact formula/diagram) so cards review in `<= 10 seconds` each.
- `>= 50%` of generated recall items MUST be **Higher-Order Retrieval** (`Why?`, `Compare X vs Y`, `Predict output`, `Spot the bug`) rather than shallow verbatim vocabulary definitions.
- Never produce passive re-reading plans (`"Re-read Chapter 4 twice and highlight key lines"`); `100%` of study blocks MUST require closed-book retrieval, problem solving, or explanation from memory.
- Cap daily new flashcards at `15–25` cards/day for multi-week mastery (preventing review-backlog burnout at Day 14!) and explicitly separate **New Learning** from **Interleaved Review**.
- Export Anki-compatible decks in clean tab/semicolon CSV or Markdown table format with explicit `Tags` (`topic::subtopic`) so learners can import in 10 seconds.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Encyclopedia Flashcards**: Putting `"Explain all 7 layers of the OSI model and their protocols"` on one card — impossible to grade pass/fail and guaranteed to cause spaced-repetition failure ("ease hell").
- **Passive Illusion-of-Competence Plans**: Telling students to highlight notes, watch lectures at 2x speed again, or copy textbook summaries verbatim instead of testing closed-book recall.
- **Ambiguous Orphan Prompts**: Writing `"What is the complexity?"` without naming the exact algorithm, operation, and worst vs. amortized case, creating frustrating false failures.
- **Blocked Single-Topic Cramming**: Giving 15 identical derivative problems in a row so the learner applies muscle memory without ever practicing *identifying which technique applies*.
- **Giving Answers Immediately in Interactive Quiz Mode**: Revealing the full explanation right underneath the question before the learner attempts to retrieve it from memory.

## Progressive References & Worked Example
- Minimum-information card rules, Bloom retrieval ladder, and exam-horizon schedules: [references/spaced-repetition-and-feynman-rules.md](references/spaced-repetition-and-feynman-rules.md)
- Complete worked example: [examples/postgres-isolation-active-recall-pack.md](examples/postgres-isolation-active-recall-pack.md)
