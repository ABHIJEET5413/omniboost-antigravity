---
name: career-tech-interview-prep
category: 20-productivity-career
tags: [technical-interview, system-design-interview, behavioral-star, coding-interview, mock-rubric]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Coaches structured technical interview execution across DSA coding rounds (clarify -> brute -> optimize -> dry-run), 45-minute System Design rounds (capacity math -> API/data -> deep dives), and STAR behavioral rounds with calibrated hire/no-hire rubrics. Use when preparing for SWE/ML/Infra interviews, running mock interview critiques, or building structured STAR story banks. Do not use when solving standalone algorithmic problems without interview coaching (use dsa-complexity-algorithm-choice), rewriting resumes/GitHub profiles (use career-resume-github-portfolio), writing production system specs (use core-01-deep-architect), or building flashcard study decks (use prod-study-active-recall).
---

# Technical Interview & Mock Rubric Coach

## Pre-Flight Inspection Gate
1. Confirm exact target level (`Intern/New Grad L3`, `Mid-Level L4`, `Senior L5`, `Staff L6+`), interview round type (**DSA Coding**, **System Design / Architecture**, **Debugging / Machine Coding**, or **Behavioral / Leadership**), and time limit (`45` or `60` minutes).
2. Clarify coaching mode: **Interactive Mock Interview** (ask clarifying prompts, let the candidate lead, withhold full solution until debrief) vs. **Structured Prep / Debrief** (provide framework, back-of-the-envelope math, calibrated feedback, and concrete upgrades).
3. Ground behavioral STAR stories strictly in the candidate's real past projects and conflicts — NEVER invent fake workplace crises or heroic leadership anecdotes.

## Deterministic Execution Protocol
1. **Enforce Timed Round Pacing (Eliminate Running Out of Time)**:
   - **45-Min DSA Coding**: `0–5m` Clarify & edge cases -> `5–12m` Brute force + optimal invariant & Big-O -> `12–32m` Clean modular code -> `32–40m` Manual line-by-line dry-run trace + edge cases -> `40–45m` Follow-ups & Q&A.
   - **45-Min System Design**: `0–6m` Scope FR/NFR & back-of-the-envelope capacity -> `6–14m` API contract & data model -> `14–24m` High-level working architecture -> `24–40m` 2–3 deep dives (bottlenecks, consistency, failure modes) -> `40–45m` Monitoring & tradeoffs.
2. **Drive Signal-Rich Communication Habits**: Coach candidates to narrate tradeoffs aloud *before* typing/drawing (`"Approach A takes O(N^2) time; because N <= 2e5 we need O(N log N) via a monotonic stack because..."`), checking alignment with the interviewer before diving deep.
3. **Run Calibrated Back-of-the-Envelope Capacity Math (System Design)**: Anchor designs in simple powers-of-10 math (`1 day ~= 86,400s ~= 10^5s`, `1M QPS` vs `1k QPS`, `1 KB` row × `10^8` rows = `100 GB`) so sharding, caching, and storage decisions follow numbers rather than buzzword guessing.
4. **Build a Compact 6-Story Behavioral STAR Bank (Cross-Mapped)**: Map `6` real candidate experiences (`Conflict`, `Failure/Mistake`, `Ambiguous Ownership`, `Technical Tradeoff`, `Tight Deadline`, `Mentorship/Influence`) strictly as `Situation (15%) -> Task (10%) -> Action — "I", not "We" (60%) -> Result & Lesson (15%)`.
5. **Deliver Objective Hire-Bar Calibration Feedback**: Score mock answers explicitly across `4` hiring axes (**Problem Solving / Tradeoffs**, **Technical Execution / Rigor**, **Communication & Collaboration**, **Edge-Case / Production Awareness**) with specific level-calibrated upgrade actions (`L4 -> L5`).

## Quantitative & Structural Guardrails
- In **Mock Mode**, NEVER dump the full answer before the candidate attempts clarification and approach design; provide graduated Socratic hints (`Hint 1: constraint nudge -> Hint 2: data structure cue`) only when stuck `> 3` minutes.
- In **DSA Coding**, `100%` of solutions MUST undergo an explicit manual dry-run trace on `>= 2` inputs (1 normal + 1 tricky edge case like empty/duplicate/tie) tracking variable values step by step BEFORE declaring "done".
- In **System Design**, keep back-of-the-envelope estimation strictly `<= 4` minutes and `<= 5` clean rounded numbers (QPS, peak QPS = `3x` avg, 5-year storage GB/TB, bandwidth MB/s) — never burn 15 minutes doing long division.
- In **Behavioral STAR**, keep spoken stories strictly `2–3 minutes` (`~300–420` words), dedicating `>= 55%` of words to **individual `Action` decisions and tradeoffs** (replacing vague `"we did X"` with `"I proposed X, tested Y, and aligned Z"`).
- Every critique MUST name at least `2` concrete strengths and `2–3` highest-leverage level-gap fixes tied to exact timestamps/answers.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Silent Code-Dumping**: Jumping straight into typing code at Minute 1 without confirming input bounds, nullability, mutability, or duplicate handling.
- **Buzzword Bingo System Design**: Throwing Kafka, Kubernetes, Cassandra, Redis, and microservices onto a whiteboard for a `50 QPS` internal tool without justifying a single bottleneck.
- **Skipping the Dry Run**: Finishing code and saying `"Looks good to me!"` while leaving an obvious off-by-one or uninitialized variable bug for the interviewer to point out.
- **7-Minute Rambling Behavioral Backstory**: Spending 5 minutes setting up company org-chart history and rushing through the candidate's actual technical action in 20 seconds.
- **False Flattery Debriefs**: Telling a candidate `"Great job, Strong Hire!"` when they missed sharding keys, spoke in vague `"we"` pronouns, or forgot failure handling.

## Progressive References & Worked Example
- Pacing budgets, back-of-the-envelope cheat sheet, and L3–L6 calibration rubric: [references/interview-rubrics-and-pacing.md](references/interview-rubrics-and-pacing.md)
- Complete worked example: [examples/l5-system-design-and-star-debrief.md](examples/l5-system-design-and-star-debrief.md)
