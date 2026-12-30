# Resilient Workflow & Cross-App API Automation Reference

## 1. Code Script vs. Visual Orchestrator Decision Matrix
| Automation Trait | Choose Code Script (Node/Python + Cron/GH Actions) | Choose Visual Orchestrator (n8n / Make / Zapier) |
| --- | --- | --- |
| Complex pagination, deduplication, or transforms | **Strong Fit** (unit-testable, clean diffs) | Fragile spaghetti visual branches |
| Non-technical ops team needs to edit copy/routing | Poor fit (requires Git PRs) | **Strong Fit** (visual edit + run history UI) |
| High volume (`> 10,000` events/month) | **Strong Fit** (`~$0` compute cost) | Expensive per-task SaaS overage bills |
| Simple 2–3 step webhook glue (`Form -> Slack + Sheet`) | Overkill if zero custom state needed | **Strong Fit** (ships in 10 minutes) |
| Strict version control, secret hygiene & CI testing | **Strong Fit** | Requires JSON export discipline + vaulting |

## 2. Five Mandatory Resilience Guards for Every Automation
| Guard | Failure Mode Prevented | Concrete Implementation Pattern |
| --- | --- | --- |
| **1. Deduplication Ledger** | Duplicate emails/tickets on cron retry or webhook replay | SQLite/JSON table `processed_events(event_key PK, processed_at)` |
| **2. Origin / Echo Guard** | Bidirectional A <-> B sync infinite feedback loop | Stamp synced metadata `sync_origin=bot` OR compare normalized content hash before write |
| **3. Blast-Radius Cap** | Buggy query sending 5,000 alerts or deleting all rows | Abort before executing if `plannedActions.length > MAX_ACTIONS_PER_RUN` unless `--allow-large-batch` |
| **4. Retry-After Backoff** | HTTP `429` bans or transient `502/503` drops | Retry max `3` times on `429/5xx` only; sleep `Retry-After` or `2^n * 1000ms + jitter` |
| **5. Dead-Letter Queue + Summary** | One malformed record halting 199 valid rows | Append failed item + reason to `dlq.jsonl`; emit single run summary + alert if `failed > 0` |

## 3. Cursor & Watermark Syncing Rules
- **Overlap Window Safety**: When polling `updated_since = last_cursor`, subtract a small safety overlap (`last_cursor - 5 minutes`) to catch clock skew and late-committing remote transactions — then let the **Deduplication Ledger** cleanly ignore already-processed IDs!
- **Advance Cursor Atomically**: Persist the new watermark ONLY AFTER the batch commits cleanly (never advance watermark before writing destination records).
- **Empty-Run Anomaly Guard**: If a daily sync that normally sees `20–200` items suddenly sees `0` items for 2 consecutive runs, alert the owner to check expired OAuth scopes or upstream schema renames.

## 4. Secret & PII Hygiene Checklist
- [ ] All tokens read strictly from `process.env.*` / secret manager; zero inline strings in source or exported workflow JSON.
- [ ] Error logs and dead-letter payloads redact `Authorization` headers, cookies, API keys, and sensitive PII fields before writing to disk or Slack.
- [ ] OAuth tokens request **least-privilege scopes** (e.g., `issues:read` instead of full `repo` admin).
- [ ] Dry-run mode (`--dry-run`) executed and inspected on real read-only source data before turning on live writes.
- [ ] Explicit run-lock file / concurrency group prevents overlapping cron ticks from racing when a run runs slow.

## 5. Observability, Concurrency Locks & Safe Rollout Matrix
| Operational Concern | Common Failure Mode | Concrete Guardrail |
| --- | --- | --- |
| **Overlapping Cron Runs** | Slow 12-min job collides with 10-min cron tick, duplicating mutations | Acquire exclusive lockfile (`flock` / GitHub Actions `concurrency: cancel-in-progress: false`) |
| **Schema Drift Upstream** | Third-party webhook renames `user.email` -> `user.primary_email`, passing `undefined` | Validate inbound payloads with explicit strict schema check before mutating target app |
| **Partial Outage Recovery** | Target API returns 503 halfway through 80-item batch | Commit dedup ledger per-item (or atomic batch) so next tick resumes cleanly from item 41 |
| **Rate-Limit Quota Burn** | Polling every 60s burns 43,200 API calls/month needlessly | Prefer event-driven webhooks with infrequent 6-hour reconciliation poll fallback |
| **Silent Credential Expiry** | Refresh token revoked; job fails quietly for 2 weeks | Route non-zero exit codes & `0`-item anomaly alerts directly to monitored ops channel |
