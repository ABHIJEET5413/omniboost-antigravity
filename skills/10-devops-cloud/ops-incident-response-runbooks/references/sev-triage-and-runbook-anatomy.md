# Incident Severity Matrix, Command Structure & Runbook Anatomy

## 1. Objective SEV1–SEV4 Classification & SLA Matrix

| Severity | Customer & Business Impact Criteria | Ack SLA | Comms Cadence | Required Roles | Postmortem Mandatory? |
| --- | --- | --- | --- | --- | --- |
| **SEV1 (Critical)** | Complete core service outage, checkout/auth broken for `> 10%` users, active data corruption, or active security breach | `<= 5 min` | External status page + internal update every `15 min` | Incident Commander (IC), Ops Lead, Comms Lead, Scribe | Yes (within 48h) |
| **SEV2 (High)** | Major degradation (`5xx > 2%` or P99 latency `> 3x` SLO), single-region failover active, or key workflow degraded with no simple workaround | `<= 15 min` | Internal update every `30 min`; status page if user-visible | Incident Commander, Ops Lead | Yes (within 5 business days) |
| **SEV3 (Moderate)** | Non-critical feature degraded, async job backlog elevated (`< 2h` delay), or single redundant replica failing with healthy failover | `<= 4 hours` (business hours) | Ticket / Slack thread update at open & close | Assigned Engineer | Optional (if recurring `>= 2x/quarter`) |
| **SEV4 (Low)** | Minor cosmetic/internal tooling issue, single transient warning, or slow-burn SLO ticket with zero immediate customer impact | Next business day | Ticket comment | Service Owner | No |

## 2. Incident Command System (ICS) Role Boundaries

- **Incident Commander (IC)**: Owns severity declaration, delegates hypotheses, enforces timeboxed mitigation windows (`10 min` per hypothesis), decides rollback vs. fail-forward, and keeps the bridge quiet. **Does not run terminal commands** unless solo on-call.
- **Operations Lead (OL)**: Executes diagnostic queries, feature-flag toggles, rollbacks, and capacity scaling; narrates every mutating command before hitting Enter.
- **Communications Lead (CL)**: Publishes factual updates to status pages, support teams, and leadership using the **Status / Impact / Next Update ETA** template—never speculates on unproven root causes.

## 3. Canonical Runbook File Contract (Git-Tracked)

Store runbooks alongside service repos or a central `runbooks/<service>/<alert-slug>.md` repository with YAML frontmatter audited in CI:

```yaml
---
alert_name: CheckoutDbPoolExhausted
service: checkout-api
owner_team: payments-platform
default_severity: SEV1
last_verified_utc: 2026-12-15
verified_by: "@sre-oncall-lead"
review_cadence_days: 90
---
```

### Mandatory 6-Section Skeleton
1. **Quick Triage Header**: Blast radius, severity criteria, live dashboard URL, escalation Slack/PagerDuty handle.
2. **Immediate Context Variables**: Export block (`CLUSTER`, `NAMESPACE`, `DEPLOYMENT`, `DB_HOST`) copy-pasteable in one block.
3. **Diagnostic Decision Tree**: 3–5 read-only commands mapped to concrete numeric thresholds (`active_conns / max_conns > 0.90` -> Branch A; `idle_in_transaction > 20` -> Branch B; `recent deploy < 30m` -> Branch C).
4. **Ordered Mitigation Levers**: Numbered from safest/fastest reversible action (1. Rollback release, 2. Enable load shedding / circuit breaker, 3. Terminate stuck queries, 4. Scale pooler/replicas) — each with explicit **Precondition**, **Command**, and **Revert Command**.
5. **Objective Verification Probes**: Quantitative PromQL + CLI checks proving sustained stability (`>= 15m` green window).
6. **Escalation & Post-Mitigation Handoff**: When to page DBA/Network/Security secondary, temporary override cleanup checklist, and postmortem creation link.

## 4. External & Internal Status Communication Template

Post every status update during `SEV1`/`SEV2` using this strict 4-line cadence so executives and support staff never interrupt the Operations Lead:

- **Current Status**: `Investigating` | `Identified` | `Mitigating` | `Monitoring` | `Resolved` (timestamp in UTC).
- **Verified Customer Impact**: Exact affected endpoints/regions and observed error rate or latency delta (zero speculation).
- **Active Mitigation**: Concrete reversible lever currently executing (e.g., "Rolling back `checkout-api` from `rev 42` to `rev 41`").
- **Next Update ETA**: Fixed clock timestamp (`T+15m` for SEV1, `T+30m` for SEV2).

## 5. Safe Mitigation Ordering Hierarchy

| Priority | Lever Class | Typical Recovery Time | Risk Profile | Reversible? |
| --- | --- | --- | --- | --- |
| 1 | Rollback recent deployment or config commit | `30s – 120s` | Low | Instant re-deploy |
| 2 | Flip runtime feature flag / kill switch / load shed | `5s – 30s` | Low | Immediate toggle |
| 3 | Shift traffic away from degraded AZ/region | `60s – 180s` | Medium (verify spare capacity) | Restore DNS/LB weights |
| 4 | Scale replicas / widen pooler / clear bounded stuck locks | `60s – 300s` | Medium | Scale back post-soak |
| 5 | Stateful primary failover or manual DB write intervention | `3m – 15m` | High (requires IC + DBA sign-off) | Complex resync |

## 6. Automated Runbook Hygiene CI Checks

| Check | Enforcement Command / Rule | Failure Action |
| --- | --- | --- |
| Freshness TTL | Parse `last_verified_utc`; fail warning if `age_days > 90` | Open weekly game-day verification ticket |
| Alert URL Coverage | Parse Prometheus/Alertmanager YAML; assert every `severity: sev1\|sev2` rule has valid `annotations.runbook_url` matching a repo file | Block PR merge |
| Shell Safety Lint | Extract `bash` fences and run `shellcheck` + scan for unescaped placeholder tokens (`<YOUR_...>`) | Block PR merge |
| Quarterly Game-Day Drill | Execute read-only diagnostics + rollback lever in staging once per quarter and bump `last_verified_utc` | Audit log sign-off |
