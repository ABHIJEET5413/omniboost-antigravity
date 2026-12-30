---
name: gh-repo-health-maintainer
category: 02-github-git-ops
tags: [oss-governance, community-health, issue-forms, spdx-licensing, security-policy]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Bootstraps and audits GitHub community health governance files including SECURITY.md,
  CODE_OF_CONDUCT.md, CONTRIBUTING.md, structured YAML issue forms, PR templates, funding
  and support guides, humane stale policies, and SPDX license compliance. Use when
  bootstrapping or auditing GitHub community health files including SECURITY.md,
  CODE_OF_CONDUCT.md, CONTRIBUTING.md, structured YAML issue forms under
  .github/ISSUE_TEMPLATE/, FUNDING.yml, SUPPORT.md, SPDX license headers, or humane
  stale-issue automation policies. Do not use when triaging individual incoming bug or
  feature tickets (use gh-issue-triage), writing marketing-focused root README.md landing
  pages (use gh-oss-readme-landing), configuring branch protection rulesets or CODEOWNERS
  review routing (use gh-branch-protection-codeowners), drafting GitHub Security Advisories
  for active CVEs (use gh-security-advisory-cve), or authoring CI/CD build pipelines (use
  gh-actions-cicd).
---

# GitHub Community Health & OSS Governance Maintainer (`gh-repo-health-maintainer`)

Establish clear, legally sound, contributor-friendly repository governance files so GitHub's Community Standards score reaches 100%, vulnerability reports stay private, and issue noise drops mechanically.

## Pre-Flight Inspection Gate

Before authoring or modifying community governance files:

1. **Audit Current Community Profile**: Query GitHub's live health score via `gh api repos/{owner}/{repo}/community/profile` and list existing files in root and `.github/` to preserve active conventions and avoid duplicate conflicting templates.
2. **Verify Legal & Licensing Posture**: Inspect `LICENSE` (and `package.json`/`Cargo.toml`/`pyproject.toml` license fields) plus third-party dependency licenses to identify SPDX identifiers and compatibility constraints (permissive MIT/Apache-2.0 vs copyleft GPL/AGPL).
3. **Confirm Maintainer Contact & Support Channels**: Verify real private security reporting channels (GitHub Private Vulnerability Reporting preferred + security inbox), Code of Conduct enforcement contact, and support forum URLs (GitHub Discussions) before writing links.

## Deterministic Execution Protocol

Build or remediate the repository's community health suite across six pillars:

1. **Pillar 1 — Private Security Policy (`SECURITY.md`)**:
   - Define a Supported Versions table (which major/minor branches receive security fixes), direct reporters explicitly to GitHub Private Vulnerability Reporting (`https://github.com/<org>/<repo>/security/advisories/new`), publish numeric acknowledgment (`<= 72h`) and initial triage (`<= 7d`) SLAs, and forbid public issue disclosures.
2. **Pillar 2 — Contributor Conduct & Onboarding (`CODE_OF_CONDUCT.md`, `CONTRIBUTING.md`, `SUPPORT.md`)**:
   - Adopt standard Contributor Covenant v2.1 with an active enforcement email and clear scope/escalation ladder.
   - Author `CONTRIBUTING.md` with exact local setup commands, test/lint invocations, branch naming, PR sizing norms, and DCO/CLA policy if required.
   - Add `SUPPORT.md` redirecting general troubleshooting and usage Q&A to GitHub Discussions so the issue tracker stays clean.
3. **Pillar 3 — Structured YAML Issue Forms (`.github/ISSUE_TEMPLATE/`)**:
   - Replace legacy Markdown `.md` issue templates with typed GitHub Issue Forms (`bug_report.yml`, `feature_request.yml`) containing required `input`/`dropdown`/`textarea` fields (`version`, `repro`, `expected`, `os`) and auto-applied labels (`status/needs-triage`).
   - Add `.github/ISSUE_TEMPLATE/config.yml` with `blank_issues_enabled: false` and explicit `contact_links` for Security Advisories and Discussions.
4. **Pillar 4 — Pull Request Template & Funding (`.github/PULL_REQUEST_TEMPLATE.md`, `.github/FUNDING.yml`)**:
   - Provide a concise `.github/PULL_REQUEST_TEMPLATE.md` prompting authors for Summary, Linked Issue, Risk/Breaking Changes, and Verification Checklist.
   - Configure `.github/FUNDING.yml` only with verified sponsor handles (never placeholder usernames).
5. **Pillar 5 — Humane Stale Automation (`.github/workflows/stale.yml`)**:
   - Restrict `actions/stale` strictly to unresolved `status/needs-repro` or `status/awaiting-author` threads (`days-before-stale: 14`, `days-before-close: 7`).
   - Permanently exempt `status/confirmed`, `priority/p0`, `priority/p1`, `security`, `good first issue`, `pinned`, and open milestones so valid confirmed bugs are never robotically silenced.
6. **Pillar 6 — License & SPDX Verification**:
   - Ensure root `LICENSE` uses canonical unmodified SPDX license text (plus `NOTICE` for Apache-2.0), matches manifest `license` fields identically, and validates cleanly with `gh api repos/{owner}/{repo}/community/profile`.

## Quantitative & Structural Guardrails

- **100% GitHub Community Profile**: All 7 GitHub Community Standards files (`README.md`, `CODE_OF_CONDUCT.md`, `CONTRIBUTING.md`, `LICENSE`, `SECURITY.md`, Issue Forms, PR Template) present and detected by GitHub's profile API (`health_percentage == 100`).
- **Typed Issue Form Enforcement**: `blank_issues_enabled: false` in `.github/ISSUE_TEMPLATE/config.yml` and `>= 3` required structured fields on `bug_report.yml` (Version, Minimal Repro, Observed Output).
- **Humane Stale Scope**: Stale bot must specify `only-labels: status/needs-repro,status/awaiting-author` (or equivalent wait-state labels) and `>= 5` exempt labels; never run unbounded stale closure across all open bugs.
- **Exact SPDX Alignment**: Root `LICENSE` SPDX ID (e.g., `Apache-2.0` or `MIT`) matches `package.json`/`pyproject.toml`/`Cargo.toml` license metadata 100%.
- **Zero Dead Contact Links**: Every mailto, security advisory link, and discussion URL in governance files must point to an active channel—zero `example@example.com` stubs in production repos.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Configuring an indiscriminate `actions/stale` bot that auto-closes valid `status/confirmed` bug reports simply because maintainers haven't fixed them in 60 days.
- **Strictly Forbidden**: Telling security researchers in `SECURITY.md` to open a public GitHub issue for vulnerability reports.
- **Strictly Forbidden**: Mixing incompatible license clauses (e.g., shipping GPL-3.0 code inside a repository declared MIT without legal clearance) or editing standard OSI license text into an unapproved custom variant.
- **Strictly Forbidden**: Leaving placeholder template fields (`[INSERT EMAIL]`, `[YOUR ORG]`) inside `CODE_OF_CONDUCT.md`, `SECURITY.md`, or `FUNDING.yml`.
- **Strictly Forbidden**: Duplicating conflicting `.md` and `.yml` issue templates of the same name inside `.github/ISSUE_TEMPLATE/`.

## Progressive References & Worked Example

- Community standards checklist, Issue Form YAML schema, SPDX matrix, and humane stale config: [references/oss-governance-file-matrix.md](references/oss-governance-file-matrix.md)
- Complete OSS governance bootstrap (`SECURITY.md`, YAML issue forms, `config.yml`, humane stale policy): [examples/oss-community-health-bootstrap.md](examples/oss-community-health-bootstrap.md)
