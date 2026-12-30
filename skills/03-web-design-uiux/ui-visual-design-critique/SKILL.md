---
name: ui-visual-design-critique
category: 03-web-design-uiux
tags: [design-critique, nielsen-heuristics, visual-hierarchy, ux-audit, cognitive-load]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Conducts objective, rubric-scored visual design and UX heuristic audits that pinpoint hierarchy, alignment, whitespace, contrast, and cognitive-load flaws alongside concrete CSS/layout patches.
  Use when conducting objective heuristic UI/UX critiques, scoring visual hierarchy, alignment grids, whitespace rhythm, cognitive load, and Nielsen's 10 usability heuristics on existing screens or prototypes, and producing prioritized concrete CSS/layout remediation plans.
  Do not use when running automated WCAG screen-reader/ARIA conformance checks (use ui-accessibility-wcag), architecting fluid typographic scales from scratch (use ui-typography-hierarchy), writing conversion landing-page copy and CTAs (use ui-landing-page-conversion), translating greenfield Figma frames into code (use ui-figma-to-code), designing KPI dashboard information architecture (use ui-dashboard-info-arch), or building dark/light theme engines (use ui-dark-light-theming).
---

# UI Visual Design Critique

Evaluate shipped interfaces, HTML/CSS prototypes, and UI screenshots through a falsifiable visual and usability scoring rubric—replacing subjective taste commentary ("looks dated", "feels cluttered") with measurable defects, Nielsen severity ratings, and drop-in CSS/markup patches.

## Pre-Flight Inspection Gate

Gather observable UI evidence before scoring or recommending redesign changes:

1. **Identify Screen Goal & Primary User Task**: State the exact primary action a user enters this screen to complete (e.g., "Rotate an expired webhook secret" or "Compare three subscription tiers") so hierarchy is judged against task priority, not aesthetics alone.
2. **Inspect Live Markup, Styles & Screenshots**: Read the rendered HTML/JSX, computed CSS rules (spacing, font sizes, contrast pairs, button variants), and viewport screenshots across desktop (`1440px`) and mobile (`390px`) if available.
3. **Inventory Competing Visual Signals**: Count primary-styled CTAs, distinct font sizes/weights, border boxes, alert banners, and navigation items visible above the fold.
4. **Separate Structural UX Defects from Polish Tweaks**: Flag blocking usability failures (invisible affordances, destructive buttons styled identically to cancel, ambiguous system status) ahead of micro-alignment or palette refinements.

## Deterministic Execution Protocol

Execute a structured six-step critique and output a prioritized remediation dossier:

1. **Score the 6 Visual & Cognitive Pillars (`0–5` Rubric)**:
   - Evaluate **Visual Hierarchy**, **Alignment & Grid Discipline**, **Contrast & Legibility**, **Whitespace & Gestalt Proximity**, **Cognitive Load & Action Clarity**, and **Nielsen Usability Heuristics (H1–H10)** using [nielsen-visual-audit-rubric.md](references/nielsen-visual-audit-rubric.md).
   - Cite concrete evidence from the screen/code for every score (exact pixel spacing, competing CTA counts, font-size ratios, or missing feedback states).
2. **Perform the Squint & 5-Second Scan Test**:
   - Identify the top 3 visual focal anchors by size, weight, luminance contrast, and isolation; verify whether focal Anchor #1 matches the screen's primary task.
3. **Audit Gestalt Grouping & Whitespace Rhythm**:
   - Verify Law of Proximity: internal spacing inside a logical group (`gap_inner`) must be strictly smaller than spacing between sibling groups (`gap_outer >= 1.5x gap_inner`).
   - Flag "div-soup boxing" where redundant `1px` card borders around every single field add visual noise instead of whitespace separation.
4. **Audit Nielsen's 10 Usability Heuristics**:
   - Map concrete interface defects to exact Nielsen IDs (`H1` System Status, `H4` Consistency, `H5` Error Prevention, `H6` Recognition vs. Recall, `H8` Aesthetic & Minimalist Design, `H9` Error Recovery) with severity levels `S0` (cosmetic) through `S4` (usability catastrophe).
5. **Prescribe Concrete CSS & Markup Patches**:
   - For every `S2–S4` finding, provide the exact before/after CSS properties, token swap, semantic hierarchy adjustment, or DOM restructuring needed—never stop at abstract commentary.
6. **Verify Expected Impact Against Before/After Scorecard**:
   - Summarize projected rubric score deltas and list 3 objective verification checks (visual regression check, CTA-count reduction, spacing ratio audit) to confirm the redesign succeeded.

## Quantitative & Structural Guardrails

- **One Primary CTA Rule**: Each viewport or modal focal region exposes at most `1` high-emphasis solid primary button; competing sibling actions step down to secondary outline or ghost tiers.
- **Gestalt Proximity Ratio**: Outer section separation `>= 1.5x` inner item gap (`gap_outer / gap_inner >= 1.5`, e.g., `24px` between form sections vs. `8px–12px` between label and input).
- **Typographic Scale Distinction**: Adjacent hierarchy levels (Page Title -> Section Heading -> Body -> Meta) maintain `>= 1.2x` size delta OR clear weight + color step (`>= 200` weight delta + muted secondary tone).
- **Evidence-Backed Findings Only**: 100% of critique items specify `[Severity S1–S4] + [Heuristic/Pillar] + [Observed Element/CSS] + [Concrete Fix]`.
- **Cognitive Density Cap**: Actionable toolbars and card headers expose `<= 5` top-level actions before moving low-frequency items into an overflow menu; card metadata displays `<= 4` simultaneous data points at default zoom.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Issuing subjective taste platitudes ("make it pop", "feels boring", "use cleaner spacing", "modernize the vibe") without exact numeric measurements or CSS remedies.
- **Strictly Forbidden**: Recommending a ground-up brand redesign or new component library when targeted hierarchy, spacing, contrast, and CTA-tier fixes resolve `>= 80%` of usability defects.
- **Strictly Forbidden**: Treating all findings with equal priority—burying an `S4` destructive-action trap beneath `S1` border-radius nitpicks.
- **Strictly Forbidden**: Suggesting visual minimalism that deletes essential labels, borders around inputs, focus outlines, or status indicators needed for `H1` System Status and `H6` Recognition.
- **Strictly Forbidden**: Critiquing only the static desktop screenshot while ignoring error prevention (`H5`), destructive confirmation friction, or narrow-screen collapse behavior.

## Progressive References & Worked Example

- 6-pillar scoring rubric, Nielsen `H1–H10` severity matrix & visual defect-to-CSS fix table: [references/nielsen-visual-audit-rubric.md](references/nielsen-visual-audit-rubric.md)
- Complete scored visual critique & concrete CSS/JSX redesign of a cluttered SaaS API Settings panel: [examples/saas-settings-panel-critique.md](examples/saas-settings-panel-critique.md)
