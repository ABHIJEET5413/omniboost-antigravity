---
name: gh-oss-readme-landing
category: 02-github-git-ops
tags: [readme, open-source, documentation, benchmarks, quickstart]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Engineers high-conversion open-source README.md landing pages featuring an
  above-the-fold one-sentence value proposition, scannable architecture diagram,
  30-second quickstart, verifiable benchmarks, badge discipline, and contributor
  funnels.
  Use when authoring or overhauling a repository README.md, structuring OSS
  landing sections, cutting bloated badge walls, verifying quickstart snippets,
  or presenting reproducible benchmark tables.
  Do not use when configuring community health files like SECURITY.md or issue
  forms (use gh-repo-health-maintainer), generating tagged release changelogs
  (use gh-release-changelog), writing formal architecture RFCs or ADRs (use
  doc-rfc-adr-decisions), authoring academic capstone reports (use
  doc-academic-capstone-reports), or writing commercial SaaS marketing copy (use
  growth-landing-copywriting).
---

# GitHub Open-Source README Landing Engineering

Turn a GitHub repository's `README.md` into an authoritative, zero-fluff developer landing page that proves utility within 30 seconds and funnels readers smoothly into installation, docs, or contributions.

## Pre-Flight Inspection Gate

Verify ground truth from the repository before writing a single headline or benchmark row:

1. **Inspect Package & CLI Entrypoints**: Read `package.json`, `Cargo.toml`, `pyproject.toml`, `go.mod`, and `bin/` entrypoints to confirm the exact published package name, binary command, license identifier, and minimum runtime version.
2. **Execute Quickstart Commands**: Verify that the installation command and minimal example actually exist in the current repository rather than copying deprecated flags from stale docs.
3. **Audit Existing Docs & Community Files**: Inventory existing files (`docs/`, `CONTRIBUTING.md`, `SECURITY.md`, `LICENSE`, `CHANGELOG.md`, `benchmarks/`) so every funnel link resolves to a real path on disk.
4. **Verify Benchmark Provenance**: Locate reproducible benchmark scripts and raw measurement output; never invent speedup ratios or latency numbers lacking a runnable harness.

## Deterministic Execution Protocol

Structure every `README.md` in strict top-to-bottom conversion order using [readme-conversion-architecture.md](references/readme-conversion-architecture.md):

1. **Above-the-Fold Hero (First ~15 Lines)**:
   - Place the project H1 title, a **single crisp 1-sentence value proposition** stating *what it does, for whom, and its concrete technical edge*, and a clean row of `<= 5` functional badges.
   - Follow immediately with a 3-bullet "Why `<project>`?" capability summary or a compact terminal output/architecture visual so visitors grasp the tool without scrolling.
2. **30-Second Copy-Paste Quickstart**:
   - Provide **one canonical install command**, **one minimal runnable command or code block (<= 12 lines)**, and the **exact expected stdout/output**.
   - Keep zero-config defaults front and center; defer multi-flag configuration tables to `docs/`.
3. **Scannable Architecture & Mental Model**:
   - Render a compact Mermaid `flowchart LR` or `sequenceDiagram` (5–9 nodes max) illustrating data flow, runtime boundaries, and zero-dependency guarantees.
   - Quote every node label containing parentheses or brackets so GitHub renders cleanly across light and dark modes.
4. **Verifiable Benchmarks & Tradeoff Table**:
   - Present hardware specs (CPU, RAM, OS), dataset size, tool versions, commit SHA, warmup iterations, and exact CLI command alongside p50/p95/throughput columns.
   - Include a balanced **"When NOT to use `<project>`"** note to build immediate senior-engineer trust.
5. **Progressive Disclosure & Contributor Funnel**:
   - Link cleanly to deep documentation (`docs/`), `CONTRIBUTING.md` (with `good first issue` search URL), `SECURITY.md`, `CHANGELOG.md`, and exact `LICENSE`.
   - Cap root `README.md` length at `<= 350` lines by moving exhaustive API references, flag catalogs, and troubleshooting essays into `docs/`.

## Quantitative & Structural Guardrails

- **Badge Ceiling**: Maximum `5` status badges above the fold (CI build status, registry version, license, coverage or runtime floor, security/SSF scorecard); zero decorative vanity shields.
- **One-Sentence Hook**: Lead value proposition must stay `<= 28` words with zero buzzword fluff ("blazingly fast", "next-gen revolutionary", "AI-powered magic").
- **30-Second Quickstart Ceiling**: Quickstart install + invocation snippet must execute end-to-end in `<= 3` shell commands and `<= 15` lines total without requiring external paid API keys.
- **Benchmark Reproducibility**: Every numeric claim (`3.4x faster`, `14 ms p95`) must state dataset size, hardware spec, baseline tool version, and relative path to the runnable benchmark script.
- **Zero Dead Links or Stale Flags**: 100% of relative Markdown links and CLI flags referenced in `README.md` must match existing repository files and current CLI `--help` output.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Stacking 10–20 Shields.io badges (PRs welcome, coffee donations, Twitter followers, broken codeclimate widgets) that push the actual product description below the fold.
- **Strictly Forbidden**: Publishing unverified marketing benchmarks ("100x faster than competitors!") with missing hardware specs, tool versions, or reproduction scripts.
- **Strictly Forbidden**: Dumping a 1,000-line exhaustive API manual directly inside root `README.md` instead of linking progressive `docs/` pages.
- **Strictly Forbidden**: Shipping a quickstart code snippet containing broken imports, pseudo-code placeholders, or outdated v1 flags that fail when copied verbatim.
- **Strictly Forbidden**: Writing light-mode-only opaque PNG diagrams with dark text that become unreadable on GitHub's dark theme when clean Mermaid syntax works natively.

## Progressive References & Worked Example

- Above-the-fold layout, badge rules & benchmark rubric: [references/readme-conversion-architecture.md](references/readme-conversion-architecture.md)
- Complete bloated-README overhaul & verification walkthrough: [examples/oss-cli-readme-overhaul.md](examples/oss-cli-readme-overhaul.md)
