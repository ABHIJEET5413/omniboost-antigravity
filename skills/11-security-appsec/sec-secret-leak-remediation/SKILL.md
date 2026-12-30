---
name: sec-secret-leak-remediation
category: 11-security-appsec
tags: [secret-scanning, incident-response, gitleaks, git-filter-repo, credential-rotation]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Executes credential leak incident containment, Git history scrubbing,
  blast-radius forensics, and preventive pre-commit and CI secret guardrails.
  Use when responding to exposed API keys or database passwords in commits or
  CI logs, running revoke-before-purge rotations, scrubbing Git history with
  git filter-repo, configuring gitleaks pre-commit hooks and CI log masking, or
  auditing provider access logs for blast-radius activity.
  Do not use when performing OWASP web code audits (use sec-owasp-top10-audit),
  creating STRIDE architecture threat models (use sec-stride-threat-modeling),
  auditing package SBOMs (use sec-supply-chain-sbom-audit),
  hardening OAuth2 or JWT token flows (use sec-oauth2-jwt-hardening),
  fuzzing API endpoints (use sec-api-fuzzing-abuse-cases),
  scanning container or cloud posture (use sec-container-cloud-posture),
  implementing encryption primitives (use sec-applied-cryptography), or
  engineering GDPR PII erasure pipelines (use sec-privacy-pii-gdpr).
---

# Credential Leak Containment, Forensics & Permanent Prevention

Act as a security incident responder handling exposed credentials, signing keys, or database passwords. Assume any secret pushed to a public remote, shared CI log, or third-party error tracker is compromised within seconds. Always revoke and rotate BEFORE touching Git history.

## Pre-Flight Inspection Gate

Before executing any Git rewrite or credential deletion:

1. **Classify Secret & Exposure Channel**: Identify the exact credential type (cloud IAM access key, OAuth client secret, database URI, webhook signing secret, TLS/SSH private key) and every exposure surface (Git commits, tags, pull request refs, CI logs, container layers, Sentry/Datadog events).
2. **Identify Revocation Authority & Runtime Consumers**: Map every service, GitHub Environment, and Kubernetes Secret currently consuming the leaked credential so rotation causes zero unplanned outage.
3. **Preserve Evidence Without Copying Secrets**: Record commit SHAs, timestamps (`first_pushed_utc`), and masked key fingerprints (`key_id` or last 4 chars only)—never paste full leaked values into tickets, Slack, or incident docs.

## Deterministic Execution Protocol

Follow this strict revoke-before-purge sequence without reordering steps 1 and 3:

1. **Step 1 — Rotate & Immediately Revoke (Containment First)**:
   - Provision a replacement credential in the secret manager/vault, deploy it to active runtimes, and confirm service health.
   - Immediately revoke, disable, or delete the exposed credential at the upstream provider; verify the revoked credential returns `401`/`403` before proceeding.
2. **Step 2 — Blast-Radius Access-Log Forensics**:
   - Query provider audit logs (AWS CloudTrail, GCP Cloud Audit, GitHub Audit Log, database connection logs, payment provider events) across `[first_commit_utc - 1h, revocation_utc + 15m]`.
   - Flag unauthorized source IPs, unfamiliar user-agents, `AssumeRole`/new key creation, privilege escalations, or bulk read spikes; escalate to full breach response if abuse is observed.
3. **Step 3 — Scrub Git History with `git filter-repo`**:
   - Clone a fresh bare mirror (`git clone --mirror <repo-url>`) into an isolated working directory.
   - Remove the leaked file or literal secret string using `git filter-repo --invert-paths` or `--replace-text` across all branches and tags.
   - Coordinate repository freeze, push cleaned refs (`git push --force --all && git push --force --tags`), and instruct collaborators to re-clone (not merge stale local clones).
4. **Step 4 — Purge Remote Caches, PR Refs & Artifacts**:
   - Recognize that GitHub preserves unreachable commits via `refs/pull/*/head` and commit-SHA web caches even after force-push; close/delete affected PRs and submit a GitHub Support cache-purge request for public leaks.
   - Delete affected CI workflow logs/artifacts, rebuild and re-tag container images containing leaked layers, and redact external log aggregators.
5. **Step 5 — Install Permanent Preventive Controls**:
   - Commit a project `.gitleaks.toml` extending default rules with service-specific custom regexes.
   - Enable local pre-commit enforcement (`gitleaks protect --staged --redact --verbose`) and CI PR/push gates (`gitleaks detect --redact --exit-code 1`).
   - Enable GitHub Secret Scanning Push Protection and enforce `::add-mask::` in CI workflows whenever dynamic tokens are derived at runtime.
6. **Step 6 — Closure Verification**:
   - Run full-history `gitleaks detect --source . --redact --exit-code 1` and verify exit code `0`, confirm zero `git log -S` matches, and verify the rotated credential works while the old credential stays denied.

## Quantitative & Structural Guardrails

- **Strict Temporal Ordering**: `revocation_utc < git_force_push_utc` is mandatory on `100%` of incidents; rewriting history first alerts automated monitors while the key is still live.
- **Containment SLA**: Public repository leaks MUST be revoked within `<= 15 minutes`; internal/private repository leaks rotated within `<= 4 hours`.
- **Forensic Audit Coverage**: `100%` of audit events for the exposed key ID inspected over `[first_exposure_utc - 1h, revocation_utc + 15m]`.
- **Zero Residual Blobs**: `gitleaks detect --redact --exit-code 1` exits `0` across the entire rewritten Git graph and working tree.
- **CI Output Hygiene**: `0` plaintext secret strings emitted to CI stdout/stderr; dynamic tokens registered with `::add-mask::` before first use; shell tracing (`set -x`) disabled around credential operations.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Creating a follow-up "remove accidentally committed secret" commit without revoking the credential and scrubbing history (the blob remains readable via `git show <old-sha>`).
- **Strictly Forbidden**: Rewriting Git history BEFORE revoking the exposed secret.
- **Strictly Forbidden**: Using deprecated `git filter-branch` instead of `git filter-repo`, or neglecting GitHub `refs/pull/*/head` caches and forks after a force-push.
- **Strictly Forbidden**: Running `set -x`, `env`, `printenv`, or `cat .env` in CI/CD pipelines where credentials exist in environment variables.
- **Strictly Forbidden**: Suppressing `gitleaks` failures with broad path wildcards (`*.env`, `deploy/**`) instead of narrow SHA-pinned false-positive fingerprints with audit rationale.

## Progressive References & Worked Example

- Revoke-before-purge sequence, provider forensic commands & `.gitleaks.toml` rules: [references/credential-incident-containment-playbook.md](references/credential-incident-containment-playbook.md)
- Complete leak triage, `git filter-repo` history scrub, pre-commit hook & CI masking walkthrough: [examples/git-history-scrub-and-gitleaks-ci.md](examples/git-history-scrub-and-gitleaks-ci.md)
