---
name: gh-issue-triage
category: 02-github-git-ops
tags: [issue-triage, bug-repro, label-taxonomy, backlog-grooming, good-first-issue]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Triages incoming GitHub bug reports and feature requests with minimal reproducible example
  gates, duplicate detection, orthogonal priority/severity/area label taxonomies, and
  contributor-ready good first issue scoping. Use when evaluating incoming GitHub bug reports
  and feature requests, enforcing minimal reproducible example gates, deduplicating tracker
  tickets, applying P0-P3 severity and area labels, or scoping contributor-ready good first
  issues with acceptance hints. Do not use when authoring YAML issue form schemas or community
  health documents (use gh-repo-health-maintainer), investigating private vulnerability
  disclosures or CVEs (use gh-security-advisory-cve), triaging automated Dependabot or Renovate
  upgrade PRs (use gh-dependency-update-triage), bisecting git commits to locate a regression
  (use git-bisect-forensics), or reviewing pull request source diffs (use gh-pr-reviewer).
---

# GitHub Issue Triage & Backlog Grooming (`gh-issue-triage`)

Convert raw, noisy issue tracker reports into reproducible, accurately labeled, deduplicated engineering tickets—and scope self-contained tasks that first-time contributors can ship without guessing.

## Pre-Flight Inspection Gate

Before applying labels, assigning priority, or commenting on any incoming ticket:

1. **Screen for Security Disclosure Leakage**: Check whether the issue exposes an exploitable vulnerability, leaked credential, or auth bypass. If yes, immediately stop public debugging, hide sensitive comments via moderation controls, and escalate to private reporting (`gh-security-advisory-cve`).
2. **Audit Existing Label Taxonomy**: Inspect live repository labels (`gh label list --limit 100`) to reuse existing canonical prefixes (`type/`, `priority/`, `status/`, `area/`) instead of inventing ad-hoc duplicates.
3. **Search for Prior Art & Duplicates**: Query both open and recently closed issues (`gh issue list --state all --search "<error-symbol OR endpoint>"`) to catch regressions of previously fixed bugs or duplicate feature proposals.

## Deterministic Execution Protocol

Process every untriaged issue (`status/needs-triage` or unlabeled) through six deterministic stages:

1. **Stage 1 — Classify Ticket Intent**:
   - Route into exactly one primary type: `type/bug` (broken documented contract), `type/feature` (new capability), `type/docs`, `type/perf`, or redirect usage questions to GitHub Discussions (`status/question`).
2. **Stage 2 — Enforce Minimal Reproducible Example (MRE) Gate (Bugs Only)**:
   - Require four concrete elements: exact package/runtime version, minimal self-contained repro snippet or CLI command (`<= 40` lines), observed error/stack trace, and expected behavior.
   - If missing any element, apply `status/needs-repro`, post a concise checklist asking only for the missing inputs, and set a clear 14-day auto-close expectation if unanswered.
3. **Stage 3 — Deduplicate & Link Canonical Tracker**:
   - When an identical root cause already exists in `#N`, comment with `Duplicate of #N`, transfer any unique environment details (OS/runtime version) into `#N`, apply `status/duplicate`, and close as `not planned` (`gh issue close <id> --reason "not planned"`).
4. **Stage 4 — Score Severity & Priority Orthogonally**:
   - Evaluate impact vs urgency using [references/triage-priority-taxonomy.md](references/triage-priority-taxonomy.md): assign exactly one `priority/p0` through `priority/p3` label plus at least one owning `area/*` label.
   - Never inflate cosmetic UI glitches or single-user feature wishes to `priority/p0`.
5. **Stage 5 — Scope `good first issue` Candidates Rigorously**:
   - Apply `good first issue` ONLY when all 5 criteria pass: localized to `<= 3` files, requires zero breaking API/schema changes, has deterministic local tests, includes exact starter file pointers, and defines explicit acceptance criteria.
6. **Stage 6 — Finalize State Transition**:
   - Remove `status/needs-triage`, attach milestone or project board column when scheduled, and post one structured triage summary comment citing repro verification result and next owner action.

## Quantitative & Structural Guardrails

- **Single Orthogonal Value Per Dimension**: Every triaged issue must carry exactly 1 `type/*` label, 1 `status/*` label, `>= 1` `area/*` label, and (once confirmed) 1 `priority/p0..p3` label—zero conflicting dual priorities.
- **Repro Completeness Threshold**: Bugs lacking version + repro steps + expected vs actual output must never enter `status/confirmed` or sprint commitment; gate with `status/needs-repro`.
- **Contributor-Ready Scoping Floor**: Every `good first issue` comment must explicitly list: (a) target file path(s), (b) exact test command to run locally, (c) 2–4 falsifiable acceptance bullets, and (d) explicit out-of-scope boundaries.
- **SLA Routing Targets**: Tag `priority/p0` incidents immediately with maintainer `@mention` and incident escalation; triage standard queue items within 2 business days without letting untriaged backlog silently pile up.
- **Close Reason Accuracy**: Always distinguish GitHub close reasons—use `completed` for shipped fixes/features and `not planned` for duplicates, invalid repros, or declined proposals.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Slapping `good first issue` on ambiguous architectural epics, flaky concurrency bugs, security-sensitive auth paths, or tickets lacking starter pointers and tests.
- **Strictly Forbidden**: Leaving public PoC exploits for unpatched vulnerabilities sitting in an open issue thread instead of migrating to private security advisories.
- **Strictly Forbidden**: Closing an issue silently without a written reason or canonical duplicate link.
- **Strictly Forbidden**: Guessing root causes and committing to release dates during triage before reproducing the failure against the current default branch.
- **Strictly Forbidden**: Creating proliferation labels (`bug-urgent`, `high-prio`, `kind-of-broken`) outside the repository's structured prefix taxonomy.

## Progressive References & Worked Example

- Orthogonal label taxonomy, P0–P3 matrix, and `gh` CLI triage automation: [references/triage-priority-taxonomy.md](references/triage-priority-taxonomy.md)
- Complete walkthrough triaging a raw bug report + scoping a `good first issue`: [examples/bug-repro-and-good-first-issue.md](examples/bug-repro-and-good-first-issue.md)
