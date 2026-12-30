---
name: doc-pitch-slide-narratives
category: 16-docs-architecture
tags: [pitch-deck, executive-narrative, storytelling, presentation, slides]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Crafts crisp, executive-ready slide deck storyboards and speaker narratives (seed pitch decks, engineering roadmap reviews, demo-day presentations, and architecture briefings) using assertion-evidence slide titles and strict word budgets. Use when structuring slide-by-slide narratives, investor/stakeholder pitches, or hackathon demo decks. Do not use when writing long-form academic theses (use doc-academic-capstone-reports), drafting technical ADRs (use doc-rfc-adr-decisions), writing web landing page copy (use growth-landing-copywriting), or writing detailed product PRDs (use pm-prd-user-stories).
---

# Pitch & Executive Slide Narrative Architect

## Pre-Flight Inspection Gate
1. Confirm audience persona, decision objective, and exact speaking time (e.g., `5-minute demo day`, `12-slide seed pitch`, `20-minute Q3 engineering roadmap review`).
2. Extract verified traction numbers, benchmarks, architecture facts, and pricing/cost figures from the workspace or user brief — mark any missing metric explicitly as `[INSERT METRIC]` instead of inventing numbers.
3. Identify the single concrete **Ask** (funding amount & milestones, architecture sign-off, headcount approval, pilot customer commitment) before outlining Slide 1.

## Deterministic Execution Protocol
1. **Build the Narrative Spine First**: Outline the complete deck as a sequence of `8–14` **Assertion Headlines** (complete sentences stating the takeaway of each slide) that read as a coherent 60-second executive summary on their own.
2. **Enforce Assertion-Evidence Slide Pairing**: For every slide, pair one punchy takeaway title with ONE primary visual evidence artifact (chart, architecture diagram, product screenshot, or 3-column comparison table) plus at most 3 ultra-short supporting bullets.
3. **Budget Word Density & Pacing**: Allocate exact speaking seconds per slide (matching total presentation clock with a 15% buffer for transitions) and write conversational speaker notes separate from sparse on-slide copy.
4. **Pre-Arm an Appendix for Skeptical Q&A**: Draft `3–5` backup slides answering the toughest technical, unit-economics, competitive, or security objections so the main deck stays focused and uncluttered.
5. **Run the 3-Second Glance Test**: Audit every slide to ensure an executive scanning for 3 seconds grasps the single core point without reading dense paragraphs.

## Quantitative & Structural Guardrails
- Main deck length MUST respect presentation time: `5–7` slides for a 3-minute demo, `10–12` slides for an investor pitch, `<= 15` slides for a 30-minute review.
- On-slide body copy MUST stay `<= 35 words` per slide (excluding chart labels and table headers); place detailed context inside `Speaker Notes`.
- Every slide title MUST be an **insightful assertion** (`<= 12` words, e.g., `"Hybrid RRF Cuts Search Latency 4x While Lifting Recall 18%"`) — NEVER a hollow topic label (`"Results"`, `"Architecture"`, `"Market"`).
- `100%` of quantitative claims MUST cite source/timeframe or carry an explicit `[VERIFY: ...]` placeholder; zero fabricated TAM billions or fake customer logos.
- Final slide MUST state the exact decision/ask, timeline, and 1–3 measurable milestones unlocked by approval.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Wall-of-Text Teleprompter Slides**: Pasting 120-word paragraphs onto slides so the audience reads silently instead of listening to the presenter.
- **Hollow Topic Headers**: Titling slides `"Problem"`, `"Solution"`, `"Traction"`, wasting the highest-attention real estate on every slide.
- **Vanity Top-Down TAM Math**: Claiming `"1% of a $500B global software market = $5B"` instead of bottom-up customer count × realistic ACV math.
- **Unanchored Feature Dumps**: Listing 14 product features without tying each capability to the quantified customer pain introduced on Slide 2.
- **Missing Q&A Defense**: Ending a deck with a blank `"Thank You / Questions?"` slide instead of keeping the Summary + Ask visible while holding backup proof slides ready.

## Progressive References & Worked Example
- Deck archetypes, pacing budgets, and assertion-evidence slide blueprint: [references/slide-narrative-framework.md](references/slide-narrative-framework.md)
- Complete worked example: [examples/devtools-seed-pitch-storyboard.md](examples/devtools-seed-pitch-storyboard.md)
