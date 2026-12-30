---
name: prod-workflow-api-automation
category: 20-productivity-career
tags: [workflow-automation, webhooks, n8n, zapier, api-glue]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Designs resilient personal, ops, and cross-SaaS workflow automations (Node/Python cron scripts, n8n/Make/Zapier/Apps Script bridges, webhook glue) with idempotency keys, dry-run previews, rate-limit backoff, and dead-letter alerting. Use when automating repetitive multi-app API workflows, sync scripts, or scheduled reporting bots. Do not use when building high-throughput backend queue workers (use be-background-jobs-queues), orchestrating warehouse data pipelines (use data-airflow-dagster-pipelines), writing GitHub Actions CI workflows (use gh-actions-cicd), or designing distributed webhooks for external customers (use be-webhooks-idempotency).
---

# Resilient Workflow & Cross-App API Automation Engineer

## Pre-Flight Inspection Gate
1. Inspect every connected API's actual contract: auth mechanism (`OAuth2`, scoped API token in env/secret manager — NEVER hardcoded), rate-limit headers (`Retry-After`, `X-RateLimit-Remaining`), pagination cursor shape, and payload schema.
2. Verify idempotency & side-effect severity: classify each step as **Read-Only**, **Idempotent Upsert**, or **Irreversible External Side-Effect** (sending customer emails, charging cards, posting public Slack/social messages, deleting rows).
3. Confirm execution cadence, state-checkpoint storage (JSON cursor file, SQLite state DB, KV store), and exact failure notification destination (Slack/Discord/email alert) before wiring triggers.

## Deterministic Execution Protocol
1. **Build Dry-Run Mode (`--dry-run`) Before Enabling Live Writes**: Every automation script or no-code flow MUST support a safe read-only preview mode logging exact intended mutations (`CREATE`, `UPDATE`, `SKIP_DUPLICATE`) without touching destination SaaS state.
2. **Enforce Idempotency & Checkpoint Watermarks**: Track processed `(source_id, event_hash)` in a durable deduplication store so re-running a failed cron job or receiving duplicate SaaS webhooks NEVER sends duplicate Slack notifications, duplicate invoices, or duplicate CRM leads.
3. **Add Bounded Retries, Rate-Limit Pacing & Circuit Breakers**: Wrap every outbound HTTP call with explicit request timeouts (`<= 15s`), jittered exponential backoff on `429`/`5xx` (honoring `Retry-After`), zero retries on `400`/`401`/`403`, and an upper batch ceiling per run so a glitch cannot wipe or flood a workspace.
4. **Isolate Poison Records Into a Dead-Letter Log**: When record #47 of 200 fails schema validation or destination API constraints, log `(record_id, redacted_payload, error_code)` to a dead-letter file/sheet and continue processing valid records cleanly instead of crashing the whole sync loop silently.
5. **Emit End-of-Run Summary Telemetry & Failure Alerts**: Output a single structured run summary (`scanned`, `created`, `skipped_duplicate`, `failed`, `duration_ms`) and trigger an immediate alert if `failed > 0` or `scanned == 0` when volume is normally non-zero (silent broken-trigger detection!).

## Quantitative & Structural Guardrails
- `100%` of external HTTP calls MUST specify explicit connect/read timeouts (`<= 15 seconds`) and parse HTTP status codes explicitly — never swallow non-2xx responses silently.
- `100%` of automations with external write/send actions MUST implement a persistent **deduplication key** (`source_id + action_type`) preventing duplicate sends across reruns.
- Enforce a **Blast-Radius Circuit Cap** (`MAX_WRITES_PER_RUN`, e.g., `<= 50` emails or `<= 250` CRM mutations per scheduled tick) requiring an explicit override flag if exceeded, preventing runaway loop incidents.
- Store `0` API keys, webhook URLs, or OAuth tokens inline in scripts or exported workflow JSON; inject strictly via environment variables or platform secret vaults.
- Include an explicit **Dead-Man's-Switch / Silent-Failure Check** so broken expired OAuth tokens alert within 1 cycle instead of failing silently for 3 weeks.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Infinite Webhook Echo Loops**: Syncing Notion <-> Linear or Slack <-> Jira bidirectionally without a `source_bot` / `origin_tag` filter, creating an infinite ping-pong storm that exhausts API quotas in 60 seconds.
- **Unchecked Fire-and-Forget Cron Scripts**: Running a nightly script with `|| true` or swallowed `catch` blocks so an expired token breaks reporting silently for a month.
- **No-Dry-Run Live Mutation**: Testing a brand-new bulk CRM/email sync directly against 2,000 real customer records on the first execution.
- **Offset Pagination Drift**: Using `?page=1,2,3` over a live changing inbox/CRM list while records insert/delete mid-sync, silently skipping or double-processing items instead of using `updated_since` cursors.
- **Hardcoded Credentials in Workflow JSON**: Exporting n8n/Make/Zapier or Apps Script files containing plaintext Bearer tokens and committing them to Git.

## Progressive References & Worked Example
- Build-vs-no-code decision matrix, webhook loop guards, and idempotency patterns: [references/resilient-automation-patterns.md](references/resilient-automation-patterns.md)
- Complete worked example: [examples/idempotent-github-to-slack-sync.md](examples/idempotent-github-to-slack-sync.md)
