# GitHub Community Health & OSS Governance File Matrix

## 1. Canonical File Locations & GitHub Recognition Rules

| Governance Artifact | Canonical Path(s) | GitHub Platform Integration | Mandatory Elements |
| --- | --- | --- | --- |
| License | `LICENSE` (root) | Detected by Licensee; displayed in repo header & API `license.spdx_id` | Unmodified OSI/SPDX license text + copyright year/holder (`NOTICE` if Apache-2.0) |
| Security Policy | `SECURITY.md` or `.github/SECURITY.md` | Rendered under **Security -> Policy** tab; linked from new-issue chooser | Supported versions table, Private Vulnerability Reporting link, numeric response SLA |
| Code of Conduct | `CODE_OF_CONDUCT.md` or `.github/CODE_OF_CONDUCT.md` | Linked in Insights -> Community Standards & first-time contributor banner | Contributor Covenant v2.1 text, real enforcement contact, escalation steps |
| Contributing Guide | `CONTRIBUTING.md` or `.github/CONTRIBUTING.md` | Linked automatically on every new Issue and Pull Request page | Dev setup commands, test/lint runbooks, PR size expectations, DCO/CLA notice |
| Support Guide | `SUPPORT.md` or `.github/SUPPORT.md` | Linked from issue chooser and docs | Direct Q&A traffic to GitHub Discussions / docs instead of bug tracker |
| Issue Forms | `.github/ISSUE_TEMPLATE/*.yml` + `config.yml` | Renders validated HTML form fields before submission | `bug_report.yml`, `feature_request.yml`, `blank_issues_enabled: false`, contact links |
| PR Template | `.github/PULL_REQUEST_TEMPLATE.md` | Pre-populates every newly opened PR body | Context/linked issue, risk/breaking callout, verification checkboxes |
| Funding | `.github/FUNDING.yml` | Enables repository **Sponsor** button | Verified `github:`, `open_collective:`, or `custom:` URLs |

## 2. GitHub YAML Issue Form Field Reference

| `type` | Best Use Case | Key Validation Attributes |
| --- | --- | --- |
| `markdown` | Short pre-submission notice (e.g. search duplicates first) | `attributes.value` (not submitted in resulting issue body) |
| `input` | Version string, OS/runtime, reproduction repo URL | `id`, `label`, `placeholder`, `validations.required: true` |
| `dropdown` | Subsystem/area, OS family, severity self-report | `options: [...]`, `multiple: false`, `validations.required: true` |
| `textarea` | Minimal repro snippet (`render: bash` or `ts`), stack trace, expected output | `render:` syntax highlighting, `validations.required: true` |
| `checkboxes` | Confirming searched issues, tested latest version, agreed to CoC | `options: [{ label: "...", required: true }]` |

## 3. Humane vs Hostile Stale Automation Comparison

| Setting | Hostile Anti-Pattern | Humane Maintainer Policy |
| --- | --- | --- |
| Scope (`only-labels`) | None (scans EVERY open bug/feature) | Restricted strictly to `status/needs-repro,status/awaiting-author` |
| Exempt Labels | None or only `pinned` | `status/confirmed,priority/p0,priority/p1,security,good first issue,pinned` |
| Timing | Auto-closes silent bugs after 30 days | 14 days warning + 7 days grace ONLY while awaiting reporter input |
| Close Reason | Default `completed` (falsely implies fixed!) | `close-issue-reason: not_planned` |
| Re-open Policy | Locks thread permanently | Leaves thread unlocked so reporter can supply repro later |

## 4. SPDX License Compatibility Quick Reference

| Repo License (`spdx_id`) | Patent Grant? | Compatible Inbound Dependencies | Required Attribution Files |
| --- | --- | --- | --- |
| `MIT` | No explicit clause | MIT, BSD-2-Clause, BSD-3-Clause, ISC, Apache-2.0 | Preserve copyright + permission notice |
| `Apache-2.0` | Explicit patent grant & retaliation clause | MIT, BSD-2/3, ISC, Apache-2.0 | Preserve `LICENSE` + `NOTICE` file & mark modified files |
| `GPL-3.0-only` | Explicit patent grant | MIT, BSD, Apache-2.0, LGPL-3.0, GPL-3.0 | Full copyleft disclosure of derivative source under GPL-3.0 |
| `MPL-2.0` | Explicit patent grant | File-level weak copyleft; compatible with MIT/Apache-2.0 | File-level `SPDX-License-Identifier: MPL-2.0` headers |

## 5. Community Profile & YAML Verification Commands

```bash
# Inspect live GitHub Community Standards percentage and missing files
gh api repos/{owner}/{repo}/community/profile --jq '{health_percentage, files: (.files | with_entries(.value = (.value != null)))}'

# Validate YAML syntax across all issue forms and workflows locally
node -e "import('node:fs').then(fs => console.log(fs.readdirSync('.github/ISSUE_TEMPLATE')))"
python3 -c "import glob, yaml; [yaml.safe_load(open(f)) for f in glob.glob('.github/ISSUE_TEMPLATE/*.yml')]; print('YAML OK')"
```
