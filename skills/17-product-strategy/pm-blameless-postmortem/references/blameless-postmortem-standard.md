# Blameless Postmortem & Systemic Remediation Standard

## 1. Blameful -> Systemic Language Rewrite Table
Audit every sentence of a postmortem draft against this translation table:
| Blameful Phrasing (Forbidden) | Systemic Blameless Reframing (Required) |
| --- | --- |
| "Alice forgot to add `--dry-run`." | "The deploy CLI defaulted to destructive execution without a confirmation prompt or dry-run gate." |
| "The reviewer missed the missing index." | "CI lacked an automated query-plan or migration-lock linter to flag unindexed queries on 10M-row tables." |
| "On-call panicked and restarted the wrong pod." | "Runbook lacked clear cluster-context prefixes, and staging/prod kubeconfig prompts looked visually identical." |
| "QA didn't catch the race condition." | "Staging test fixtures ran single-threaded and could not reproduce concurrent webhook delivery load." |
| "Developer should have checked Redis memory." | "Redis lacked `maxmemory-policy` guardrails and memory-utilization paging prior to 95% saturation." |

## 2. Four-Lens Contributing Factor Model (Swiss Cheese)
Never stop at a single root cause; investigate all four layers:
1. **Immediate Trigger**: What specific code change, traffic shift, dependency failure, or config flip initiated the fault?
2. **Amplifiers (Blast Radius Multipliers)**: Why did a local error cascade into a customer-facing outage (missing timeouts, retry storms, shared connection pool, zero circuit breaker)?
3. **Detection Gaps (`TTD`)**: Why did paging take `X` minutes? Did customers report it before monitors fired? Were synthetic probes missing?
4. **Mitigation Friction (`TTM`)**: Why couldn't responders recover in `< 5` minutes? (Slow CI rebuilds, irreversible migrations, missing feature-flag kill switch, stale runbook.)

## 3. Corrective Action Hierarchy of Effectiveness
Prioritize actions from top (strongest systemic immunity) to bottom (weakest):
1. **Elimination / Guardrail in Code or CI (Preferred)**: Make the failure class structurally impossible (strict schema validation, safe default flag, circuit breaker, automated lock linter).
2. **Automated Containment / Fast Rollback**: Cap blast radius automatically (per-tenant bulkhead, kill-switch flag, canary auto-abort on error spike).
3. **Early High-Signal Detection**: Page before user pain crosses SLO (burn-rate alerts, queue depth ceiling, synthetic E2E probes).
4. **Runbook / Tooling Polish**: Shorten manual recovery time with copy-paste verified diagnostic commands.
5. **Policy / Verbal Reminder (Rejected for P0/P1)**: Humans under fatigue inevitably slip; NEVER accept as the sole remediation for a Sev-1/Sev-2 outage.

## 4. Standard Incident Metrics Definitions
- **TTD (Time to Detect)**: `First Alert/Detection UTC - Customer Impact Start UTC`
- **TTA (Time to Acknowledge)**: `Responder Ack UTC - Alert Fired UTC`
- **TTM (Time to Mitigate)**: `Customer Impact Ended UTC - Customer Impact Start UTC`
- **TTR (Time to Resolve)**: `Root Cause Fixed & Normal Operations Restored UTC - Impact Start UTC`

## 5. Postmortem Review Meeting & Follow-Through Gate
- [ ] Draft circulated `>= 24 hours` before synchronous review so attendees read timelines silently beforehand.
- [ ] `100%` of timeline timestamps converted to UTC with matching commit SHAs and dashboard links.
- [ ] Every `P0` action item is already created in the issue tracker and pulled into the current sprint (`<= 14d` SLA).
- [ ] Action-item completion rate is audited at the next weekly engineering review until all `P0/P1` items verify closed.
