---
name: career-resume-github-portfolio
category: 20-productivity-career
tags: [resume, ats-optimization, github-portfolio, engineering-career, impact-bullets]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Crafts ATS-clean technical resumes, quantified XYZ/STAR impact bullets, and recruiter-ready GitHub portfolio profiles grounded strictly in the candidate's true experience with zero fabricated metrics or inflated claims. Use when tailoring an engineering resume for a target role, rewriting vague project bullets, or polishing pinned GitHub repositories. Do not use when rehearsing live coding/system-design interviews (use career-tech-interview-prep), writing OSS repo README landing pages broadly (use gh-oss-readme-landing), drafting academic capstone reports (use doc-academic-capstone-reports), or preparing startup pitch decks (use doc-pitch-slide-narratives).
---

# Technical Resume & GitHub Portfolio Strategist

## Pre-Flight Inspection Gate
1. Collect the candidate's real raw facts: current resume/CV, actual GitHub repositories/commits, internships/work roles, real shipped artifacts, and 1–3 target job descriptions (`New Grad SWE`, `Backend Engineer`, `ML Engineer`, `DevOps/SRE`).
2. Extract ONLY true, defensible skills and achievements — NEVER invent percentages (`"improved latency by 47%"`), fake user counts, or unlisted tools. Where a metric is missing, insert an explicit bracketed prompt (`[INSERT MEASURED % OR BEFORE->AFTER MS]`) and ask the candidate to measure or recall it.
3. Verify formatting constraints: 1-page ceiling for `< 8` years experience (2 pages max for Staff/Senior `8+` years), single-column ATS-parseable layout, zero tables/graphics/skill-progress bars that scramble resume parsers.

## Deterministic Execution Protocol
1. **Align Skills & Section Hierarchy to Target Role**: Order sections by strongest signal (`Experience -> Projects -> Skills -> Education` for professionals; `Education -> Experience -> Projects -> Skills` for students/new grads) and mirror exact truthful keywords from target job descriptions inside grouped skill categories (`Languages`, `Frameworks`, `Data & Infra`).
2. **Rewrite Every Bullet Using the Google XYZ Formula**: Transform duty-based descriptions (`"Worked on backend APIs"`) into `Accomplished [X concrete outcome], measured by [Y real metric/scale], by doing [Z specific technical mechanism]` — starting every bullet with a strong past/present engineering verb (`Engineered`, `Reduced`, `Automated`, `Migrated`, `Eliminated`).
3. **Eliminate Fluff & Generic Clone Projects**: Replace tutorial clones (`"Todo App"`, `"Netflix UI Clone"`) with 2–4 deployed, tested, non-trivial engineering projects showing architecture tradeoffs, CI verification, live demo/benchmarks, and real problem ownership.
4. **Audit GitHub Profile & Top 6 Pinned Repositories**: Configure a crisp 8-line profile README, pin 4–6 flagship repositories matching the target role, ensure every pinned repo has a 1-sentence description, relevant topics, visual screenshot/GIF, architecture diagram, and passing CI badge.
5. **Run the 6-Second Recruiter & ATS Verification Pass**: Audit scannability (`<= 2` lines per bullet, bolded core tech or key delta sparingly, clean reverse-chronological dates, zero typos, zero clickable-link breaks).

## Quantitative & Structural Guardrails
- Strictly `1 page` for students, new grads, and engineers with `< 8` years of experience; `<= 2` pages max for `8+` years.
- Limit bullets to `3–5` per recent work role and `2–3` per featured project; keep every single bullet `<= 2` lines (`18–32` words) to pass the 6-second recruiter scan.
- `0` fabricated percentages, user numbers, or revenue figures — ALWAYS mark unmeasured deltas with `[MEASURE: before -> after]` or use verifiable structural scope (`"across 14 REST endpoints"`, `"covering 94 unit/integration tests"`, `"eliminating 3 manual deploy steps"`).
- `0` subjective self-ratings (`"Python: 4/5 stars"`, `"90% proficient in React"`), multi-column graphic templates, headshots (for US/UK/global tech ATS), or `"Objective: Seeking a challenging role..."` filler paragraphs.
- `100%` of technical skills listed in the Skills block MUST appear naturally inside at least one Experience or Project bullet proving real usage (zero keyword-stuffing dumps!).

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Fabricated AI Metrics**: Hallucinating `"Boosted user engagement by 63% and saved $240k/year"` on a college hackathon project, which instantly gets exposed and rejected during technical screening.
- **Duty-List Bullets**: Writing `"Responsible for developing React components and fixing bugs"` with zero scope, mechanism, or verifiable engineering complexity.
- **Visual ATS-Killer Templates**: Using two-column Canva infographics, icons instead of text headers, or progress bars that parse into garbled plain text in Greenhouse/Lever/Workday.
- **Ghost GitHub Pins**: Linking a GitHub profile on the resume whose pinned repos are forked tutorials with empty READMEs and broken setup commands.
- **Unbacked Tech-Stack Word Clouds**: Listing 45 languages/tools (`Kubernetes, Rust, Blockchain, TensorFlow, Cobol...`) when the candidate cannot answer a basic interview question on half of them.

## Progressive References & Worked Example
- XYZ bullet calibration formulas, truthful quantification patterns, and GitHub pin checklist: [references/ats-resume-and-github-rubric.md](references/ats-resume-and-github-rubric.md)
- Complete worked example: [examples/backend-resume-and-github-rewrite.md](examples/backend-resume-and-github-rewrite.md)
