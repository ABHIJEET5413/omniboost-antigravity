---
name: doc-academic-capstone-reports
category: 16-docs-architecture
tags: [capstone, thesis, ieee-report, academic-writing, methodology]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Structures rigorous engineering capstone reports, thesis chapters, IEEE/ACM technical papers, and evaluation methodologies with falsifiable claims, reproducibility appendices, and honest limitation analysis. Use when writing university capstone project reports, research papers, experimental evaluation chapters, or viva defense briefs. Do not use when drafting investor/executive slide narratives (use doc-pitch-slide-narratives), writing engineering ADRs for production teams (use doc-rfc-adr-decisions), authoring developer tutorials (use doc-technical-tutorials), or building career resumes (use career-resume-github-portfolio).
---

# Academic Capstone & Technical Paper Author

## Pre-Flight Inspection Gate
1. Confirm target format and rubric weights (IEEE two-column, ACM, LaTeX/Markdown university capstone rubric, page/word ceiling, citation style: IEEE numeric vs. APA).
2. Inspect actual experimental artifacts (benchmark CSVs, confusion matrices, repository commits, hardware specs, dataset splits) — NEVER fabricate citation keys, p-values, accuracy numbers, or related-work papers.
3. Verify whether human-subjects data, third-party datasets, or open-source licenses require an explicit ethics and attribution statement.

## Deterministic Execution Protocol
1. **Write a Quantitative Structured Abstract**: Deliver a 150–250 word abstract containing exactly 4 parts: Problem & Gap -> Proposed System/Method -> Experimental Setup & Baseline -> Measured Quantitative Delta.
2. **Construct a Synthesis Literature Matrix**: Compare `>= 5` verified prior approaches across structured dimensions (Method, Dataset/Domain, Core Strength, Verified Limitation) rather than writing isolated summary paragraphs.
3. **Document Methodology for Independent Replication**: Specify exact architecture diagrams, mathematical formulation, dataset split boundaries, hyperparameters, hardware specs (CPU/GPU/RAM), and pinned software versions.
4. **Report Results Against Fair Baselines With Variance**: Present primary and secondary metrics alongside baselines, runtime/memory cost, ablation studies, and error-mode slices (where the system fails, not just aggregate averages).
5. **Close With Threats to Validity & Reproducibility Appendix**: Enumerate internal, external, and construct validity threats plus exact commands/seeds to reproduce every table and figure from the repository.

## Quantitative & Structural Guardrails
- `0` fabricated citations, DOIs, author lists, or benchmark scores; every unverified citation placeholder MUST be flagged explicitly as `[CITATION_NEEDED: <topic>]` for author lookup rather than invented.
- Every figure and table MUST be numbered sequentially (`Figure 1`, `Table 1`), referenced explicitly in body prose, and carry a self-contained caption stating units and sample size `n`.
- Every experimental claim MUST report **baseline vs. proposed system**, metric units, and variance/confidence intervals across `>= 3` seeds or cross-validation folds where stochasticity exists.
- Dedicated **Limitations & Threats to Validity** subsection MUST list `>= 3` concrete technical constraints (data bias, latency ceiling, edge-case failure modes).
- Maintain objective third-person or restrained first-person-plural academic voice; eliminate marketing hype ("revolutionary", "groundbreaking", "seamlessly solves").

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Hallucinated Bibliography Entries**: Inventing plausible-sounding paper titles, arXiv IDs, or DOIs that do not exist.
- **Cherry-Picked Baselines**: Comparing a tuned proposed system against an untuned trivial strawman while omitting strong standard baselines.
- **Metric Without Cost**: Claiming "+2.1% F1" while hiding a 15x inference latency explosion or massive VRAM increase.
- **Unreferenced Figures**: Dropping charts or Mermaid diagrams into a chapter without interpreting what quantitative trend the reader should notice in prose.
- **Vague Future Work Padding**: Ending with generic "in the future we will improve accuracy using deep learning" instead of specific engineering follow-ups tied to measured error slices.

## Progressive References & Worked Example
- Capstone chapter blueprint, evaluation rigor checklist, and threats-to-validity taxonomy: [references/capstone-evaluation-rubric.md](references/capstone-evaluation-rubric.md)
- Complete worked example: [examples/capstone-evaluation-chapter.md](examples/capstone-evaluation-chapter.md)
