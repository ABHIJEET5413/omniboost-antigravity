---
name: ops-incident-response-runbooks
category: 10-devops-cloud
tags: [incident-response, runbooks, on-call, sev-matrix, sre-operations]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Authors crisp, copy-paste-executable on-call incident runbooks linking alerts
  directly to SEV1-SEV4 triage criteria, symptom-to-command diagnostics, safe
  mitigation and rollback levers, and objective recovery verification probes.
  Use when writing or auditing on-call incident runbooks, defining SEV1-SEV4
  severity escalation matrices, mapping paging alerts to diagnostic CLI/SQL
  commands, documenting safe emergency rollback or load-shedding levers, or
  retiring stale operational wiki procedures. Do not use when authoring
  OpenTelemetry SDK configs or PromQL SLO burn-rate alerts (use
  ops-observability-otel-logs), designing automated canary/blue-green rollout
  controllers (use ops-zero-downtime-deployments), root-causing application
  code defects (use core-04-root-debugger), drafting blameless postmortems
  after closure (use pm-blameless-postmortem), or hardening Bash scripts (use
  ops-linux-shell-safety).
---

# Actionable On-Call Incident Runbooks & Severity Response

Turn 3:00 AM pages into calm, deterministic recoveries: every runbook takes a sleep-deprived responder from alert signature to verified mitigation in under 10 minutes with zero guesswork or undocumented tribal commands.

## Pre-Flight Inspection Gate

Gather ground-truth system metadata before writing or refreshing any runbook:

1. **Bind Exact Alert Signature & Ownership**: Verify the firing alert name, PromQL/monitor ID, `runbook_url` target path, primary/secondary escalation rotation, and customer-visible blast radius.
2. **Validate Every Command Against Live Tooling**: Confirm exact Kubernetes namespaces, cluster contexts, AWS/GCP account aliases, dashboard URLs, feature-flag keys, and read-only vs. mutating RBAC permissions available to on-call responders.
3. **Establish Safe Mitigation Priority Order**: Rank levers from fastest/lowest-risk reversible action first (rollback deploy, flip feature flag, shift traffic/shed load, scale read replicas) before destructive or stateful interventions (failover, kill connections).

## Deterministic Execution Protocol

Structure every runbook strictly along this decision path (consult [references/sev-triage-and-runbook-anatomy.md](references/sev-triage-and-runbook-anatomy.md) for the SEV1–SEV4 SLA table and Incident Command roles):

1. **Open with a Scannable Triage Header (< 15 Lines)**:
   - State Alert Name, Service Owner, Severity Band (`SEV1`–`SEV4`), Customer Impact Statement, Primary Dashboard Link, Last Verified Date (must be `<= 90` days old), and Escalation Contact.
2. **Classify Severity & Declare Incident Roles Immediately**:
   - Evaluate impact against the objective `SEV1`–`SEV4` matrix (error rate, revenue/checkout halt, data-loss risk, affected customer percentage).
   - For `SEV1`/`SEV2`, assign **Incident Commander (IC)**, **Operations Lead**, and **Communications Lead** within 5 minutes so debugging and stakeholder updates never collide.
3. **Map Observable Symptoms -> Exact Copy-Paste Diagnostic Commands**:
   - Provide parameterized, read-only diagnostic commands (`kubectl`, `psql`, `curl`, PromQL, log queries) grouped by hypothesis, paired with explicit **"If output shows X -> branch to Mitigation Y"** decision criteria.
   - Annotate every command with expected execution time and read-only safety status.
4. **Document Ordered Mitigation & Rollback Levers**:
   - Write each lever as a self-contained procedure: exact preconditions, reversible command (with `--dry-run` or bounded blast radius where applicable), **Wait/Observe window**, and explicit **"Abort / Undo"** command if symptoms worsen.
   - Prioritize **restoring customer service first** (rollback, circuit-break, degrade non-critical feature) over deep root-cause forensics during an active outage.
5. **Define Objective Recovery Verification Probes & Closeout Handoff**:
   - List quantitative exit checks that prove stabilization (e.g., 5xx ratio `< 0.1%` for `15m` continuously, P99 latency `< 300ms`, queue lag trending downward, zero pods in `CrashLoopBackOff`).
   - End with a handoff checklist: silence temporary overrides, record timeline timestamps, open follow-up remediation tickets, and link the postmortem trigger for `SEV1`/`SEV2`.

## Quantitative & Structural Guardrails

- **Time-to-First-Diagnostic <= 60s**: Every runbook puts the alert signature, dashboard link, and top 3 copy-paste diagnostic commands within the first 40 lines—never buried under architecture essays.
- **100% Alert-to-Runbook Parity**: Every paging alert (`SEV1`/`SEV2`) has a non-404 `runbook_url` pointing to a version-controlled Markdown file in Git (not an unreviewed private wiki).
- **Freshness TTL <= 90 Days**: Every runbook header records `last_verified_utc` and `verified_by`; game-day drills or automated CI link/freshness checks flag runbooks older than `90` days as stale.
- **Zero Unparameterized Placeholders**: Every CLI snippet uses explicit environment variable assignments at the top (`NAMESPACE="payments-prod"`) so responders never accidentally run copy-pasted `<INSERT_PROD_DB>` placeholders.
- **Mandatory Undo Path**: 100% of mutating mitigation steps include an explicit rollback/revert command and quantitative verification probe proving stability for `>= 10–15` consecutive minutes.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Writing vague tribal instructions ("check the database", "restart pods if things look weird", "ask Alice how the cache works") instead of exact diagnostic commands and numeric branch thresholds.
- **Strictly Forbidden**: Putting unguarded destructive commands (`DROP`, `TRUNCATE`, `kubectl delete pvc`, `redis-cli FLUSHALL`) as first-line mitigations without dual-operator confirmation and backup checkpoints.
- **Strictly Forbidden**: Leaving dead dashboard links, renamed Kubernetes namespaces, or deprecated CLI flags unverified beyond 90 days.
- **Strictly Forbidden**: Embedding prose architecture history or root-cause theory ahead of immediate triage and mitigation levers.
- **Strictly Forbidden**: Declaring an incident resolved on a single healthy curl check instead of sustained metric/SLO recovery over a defined observation window.

## Progressive References & Worked Example

- SEV1–SEV4 classification matrix, ICS role charter, alert-to-runbook contract & freshness rubric: [references/sev-triage-and-runbook-anatomy.md](references/sev-triage-and-runbook-anatomy.md)
- Complete executable SEV1 PostgreSQL connection-pool exhaustion runbook with diagnostics, levers & verification: [examples/sev1-db-pool-exhaustion-runbook.md](examples/sev1-db-pool-exhaustion-runbook.md)
