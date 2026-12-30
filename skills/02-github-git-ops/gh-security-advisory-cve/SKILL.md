---
name: gh-security-advisory-cve
category: 02-github-git-ops
tags: [ghsa, cve, cvss, epss, reachability]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Executes GitHub Security Advisory (GHSA) triage, direct vs transitive CVE
  reachability proofs, CVSS/EPSS/KEV prioritization, coordinated private
  vulnerability disclosure, and patched-version verification.
  Use when triaging GitHub Security Advisories, analyzing CVE exploitability and
  call-graph reachability, scoring vulnerability SLAs via CVSS and EPSS, opening
  private GHSA disclosure forks, or validating CVE remediation overrides.
  Do not use when batch-triaging non-security Dependabot or Renovate PRs (use
  gh-dependency-update-triage), scrubbing leaked credentials from Git commits
  (use git-history-hygiene), hardening repository rulesets (use
  gh-branch-protection-codeowners), performing OWASP app audits (use
  sec-owasp-top10-audit), or authoring SBOM inventories (use
  sec-supply-chain-sbom-audit).
---

# GitHub Security Advisory & CVE Forensics

Separate genuine exploitable vulnerability paths from scanner noise using deterministic call-graph reachability, multi-signal risk scoring (CVSS + EPSS + CISA KEV), and coordinated GitHub Security Advisory disclosure.

## Pre-Flight Inspection Gate

Collect exact evidence before modifying any manifest, lockfile, or advisory status:

1. **Pull Exact Advisory Metadata**: Fetch GHSA ID, CVE ID, CWE classification, affected version range, patched version, CVSS vector string, EPSS percentile, and CISA KEV listing status.
2. **Locate Dependency Coordinates**: Resolve whether the vulnerable package is a direct dependency, transitive dependency, or dev/test-only tool via `npm explain <pkg>`, `pnpm why <pkg>`, `cargo tree -i <crate>`, `uv tree --invert`, or `go mod why <mod>`.
3. **Check Deployment Exposure**: Inspect runtime topology (public ingress vs internal worker vs offline CLI vs CI-only) and verify whether the vulnerable component ships inside production container layers or release binaries.
4. **Confirm Disclosure Channel**: For maintainer-owned vulnerabilities, verify GitHub Private Vulnerability Reporting (PVR) is enabled so fix commits stay inside a temporary private fork until embargo lift.

## Deterministic Execution Protocol

Follow every stage in order referencing [ghsa-reachability-playbook.md](references/ghsa-reachability-playbook.md):

1. **Prove Call-Path Reachability (4-Level Ladder)**:
   - **L0 Package Scope**: Confirm whether the package is bundled into production artifacts (`devDependencies` / test runners only = non-production unless executed on untrusted PR inputs in CI).
   - **L1 Import Path**: Trace whether production code imports the affected module directly or through a parent library.
   - **L2 Vulnerable Symbol**: Search AST/source and upstream library code for calls to the exact vulnerable function, parser flag, or protocol handler named in the CVE description.
   - **L3 Attacker-Controlled Input**: Verify whether untrusted external bytes reach the vulnerable symbol without prior sanitization or schema validation.
2. **Compute Priority SLA (CVSS x EPSS x KEV x Reachability)**:
   - Escalate to **P0 (<= 24h)** for any reachable CVE listed in CISA KEV or having `EPSS >= 0.50` regardless of CVSS score.
   - Downgrade provably unreachable CVEs (`L0/L2` negative) and record a machine-readable OpenVEX justification rather than blindly forcing risky major overrides.
3. **Execute Coordinated Remediation**:
   - **Third-Party Dependency CVE**: Prefer upgrading the direct parent library first; use lockfile `overrides` / `pnpm.overrides` / Cargo `[patch]` only when no parent release exists, tagging every override with an issue link and removal trigger.
   - **Maintainer-Owned Vulnerability**: Create a draft GitHub Security Advisory (`gh api repos/{owner}/{repo}/security-advisories`), develop the patch and regression test in a temporary private fork, request a CVE ID from GitHub CNA, coordinate disclosure date, and publish simultaneously with the patched release.
4. **Verify Patched Resolution & Exploit Non-Reproducibility**:
   - Confirm lockfile resolution eliminates all vulnerable version ranges (`npm ls` / `cargo tree` / `osv-scanner` exits `0`).
   - Run a failing-before / passing-after security regression test demonstrating the exact CVE payload is neutralized.

## Quantitative & Structural Guardrails

- **Zero Raw-CVSS Panic**: Never assign P0/P1 solely from a base CVSS score without checking deployment reachability, EPSS probability, and CISA KEV presence.
- **Embargo Confidentiality**: Zero commits, PR titles, issue comments, or branch names on a public repository may mention an unpatched maintainer vulnerability prior to coordinated GHSA publication.
- **Transitive Override Hygiene**: Every `overrides` / `resolutions` pin must declare a narrow upper bound or exact patched semver and link a tracking issue so stale overrides never silently block future patches.
- **VEX Evidence Requirement**: Dismissing a Dependabot or GHSA alert as "not affected" requires documented `L0-L3` evidence (command output + symbol grep) mapped to an OpenVEX justification string.
- **Regression Proof**: Every patched maintainer vulnerability must ship a deterministic automated test asserting the exploit vector fails closed (HTTP `400`/`403` or parser rejection) with exit code `0`.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Opening a public GitHub Issue or public PR containing a working PoC exploit for an undisclosed maintainer vulnerability.
- **Strictly Forbidden**: Running `npm audit fix --force` blindly, which can jump multiple major versions and break production auth or serialization contracts.
- **Strictly Forbidden**: Dismissing a reachable transitive CVE as "indirect" without proving the vulnerable symbol is uninvoked by the parent library.
- **Strictly Forbidden**: Publishing a patched npm/PyPI/crate release while forgetting to update the GHSA `patched_versions` field and publish the advisory, leaving downstream scanners blind.
- **Strictly Forbidden**: Pinning an unmaintained vulnerable fork permanently without documenting compensating network/WAF controls and a migration deadline.

## Progressive References & Worked Example

- Reachability ladder, CVSS/EPSS/KEV SLA table & OpenVEX playbook: [references/ghsa-reachability-playbook.md](references/ghsa-reachability-playbook.md)
- End-to-end transitive CVE reachability proof & GHSA private advisory workflow: [examples/cve-reachability-and-ghsa-disclosure.md](examples/cve-reachability-and-ghsa-disclosure.md)
