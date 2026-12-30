# Worked Example: Bootstrapping 100% Community Health Governance for an OSS Repo

## Input Request

Audit and bootstrap community governance files for `acme/streamkit` (Apache-2.0 open-source TypeScript SDK). Currently `gh api repos/acme/streamkit/community/profile` reports `health_percentage: 42`—missing `SECURITY.md`, typed YAML issue forms, `config.yml`, and a humane stale workflow that only cleans unanswered `status/needs-repro` tickets.

---

## Frontier-Grade Output

### 1. `SECURITY.md`

```markdown
# Security Policy

## Supported Versions

Security fixes are backported to the current major line and the previous LTS minor line:

| Version | Supported | Security SLA |
| --- | --- | --- |
| `2.x` (Current) | Yes | Active patches + advisories |
| `1.8.x` (LTS) | Yes (until 2027-06-30) | Critical/High CVEs only |
| `< 1.8` | No | Upgrade to `2.x` |

## Reporting a Vulnerability

**Do not report security vulnerabilities through public GitHub issues or discussions.**

Report suspected vulnerabilities privately using GitHub Private Vulnerability Reporting:
- Direct link: `https://github.com/acme/streamkit/security/advisories/new`
- Fallback encrypted contact: `security@acme-oss.org`

### Disclosure Timeline & Response Targets
- **Acknowledgment:** Within 72 hours of submission.
- **Initial Triage & Severity Assessment:** Within 7 calendar days.
- **Coordinated Fix & Advisory Publication:** Target 30–60 days depending on severity and downstream patch readiness, with CVE/GHSA credit granted unless anonymity is requested.
```

### 2. `.github/ISSUE_TEMPLATE/config.yml`

```yaml
blank_issues_enabled: false
contact_links:
  - name: Report a Security Vulnerability (Private)
    url: https://github.com/acme/streamkit/security/advisories/new
    about: Never file security defects in public issues; submit a private advisory here.
  - name: Q&A and Usage Discussions
    url: https://github.com/acme/streamkit/discussions/categories/q-a
    about: Ask configuration, integration, or usage questions in GitHub Discussions.
```

### 3. `.github/ISSUE_TEMPLATE/bug_report.yml`

```yaml
name: Bug Report
description: Report a reproducible defect in StreamKit
title: "bug: <concise summary>"
labels: ["type/bug", "status/needs-triage"]
body:
  - type: markdown
    attributes:
      value: |
        Thank you for reporting a defect. Please search open and closed issues before submitting.
  - type: input
    id: version
    attributes:
      label: StreamKit Version
      placeholder: "e.g. 2.1.4 (do not write 'latest')"
    validations:
      required: true
  - type: dropdown
    id: runtime
    attributes:
      label: Runtime & OS
      options:
        - Node.js 22 (Linux)
        - Node.js 22 (macOS)
        - Node.js 22 (Windows)
        - Node.js 20 (Linux / macOS / Windows)
        - Browser / Edge Runtime
    validations:
      required: true
  - type: textarea
    id: repro
    attributes:
      label: Minimal Reproducible Example
      description: Self-contained snippet or CLI command (<= 40 lines) reproducing the failure.
      render: typescript
    validations:
      required: true
  - type: textarea
    id: actual
    attributes:
      label: Observed Output / Stack Trace
      render: text
    validations:
      required: true
  - type: textarea
    id: expected
    attributes:
      label: Expected Behavior
    validations:
      required: true
  - type: checkboxes
    id: checks
    attributes:
      label: Pre-Submission Checks
      options:
        - label: I confirmed this is not a security vulnerability (use Private Advisories instead).
          required: true
        - label: I searched existing open and closed issues for duplicates.
          required: true
```

### 4. Humane Stale Policy (`.github/workflows/needs-repro-stale.yml`)

```yaml
name: Close Unanswered Needs-Repro Issues

on:
  schedule:
    - cron: "30 4 * * *"
  workflow_dispatch:

permissions: {}

jobs:
  stale-needs-repro:
    runs-on: ubuntu-24.04
    timeout-minutes: 10
    permissions:
      issues: write
    steps:
      - name: Follow up only on tickets awaiting reporter repro
        uses: actions/stale@5bef64f19d7facfb25b37b414482c7164d639639 # v9.1.0
        with:
          only-labels: status/needs-repro,status/awaiting-author
          exempt-issue-labels: status/confirmed,priority/p0,priority/p1,security,good first issue,pinned
          exempt-milestones: true
          days-before-issue-stale: 14
          days-before-issue-close: 7
          days-before-pr-stale: -1
          days-before-pr-close: -1
          close-issue-reason: not_planned
          stale-issue-label: status/stale-repro
          stale-issue-message: >
            We still need a minimal reproducible example to investigate this report.
            If no additional details are added within 7 days, this ticket will close
            automatically as `not planned` (you can reply anytime to reopen).
          close-issue-message: >
            Closing as `not planned` due to missing reproduction details after 21 days.
            Feel free to reply with a minimal repro snippet and we will reopen promptly.
```

### 5. Community Profile Verification Output

```text
$ python3 -c "import glob, yaml; [yaml.safe_load(open(f)) for f in glob.glob('.github/ISSUE_TEMPLATE/*.yml')]; print('Issue forms valid')"
Issue forms valid

$ gh api repos/acme/streamkit/community/profile --jq '{health_percentage, license: .files.license.spdx_id, security_policy: (.files.security_policy != null), coc: (.files.code_of_conduct != null), contributing: (.files.contributing != null), issue_template: (.files.issue_template != null), pr_template: (.files.pull_request_template != null)}'
{
  "health_percentage": 100,
  "license": "Apache-2.0",
  "security_policy": true,
  "coc": true,
  "contributing": true,
  "issue_template": true,
  "pr_template": true
}
```
