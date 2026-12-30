---
name: pm-blameless-postmortem
category: 17-product-strategy
tags: [postmortem, incident-review, five-whys, corrective-actions, sre-culture]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Authors blameless incident postmortems with UTC minute-by-minute timelines, quantified customer impact, multi-factor contributing-cause analysis, and dated systemic corrective action items. Use after production outages, data incidents, security events, or severe launch failures to eliminate systemic failure modes. Do not use when executing live active incident triage/mitigation (use ops-incident-response-runbooks), debugging an active code crash (use core-04-root-debugger), modeling future sprint risks before launch (use pm-sprint-risk-register), or auditing code pre-release (use core-05-adversarial-qa).
---

# Blameless Incident Postmortem Facilitator

## Pre-Flight Inspection Gate
1. Collect primary factual logs before writing a single causal claim: UTC alert timestamps, incident channel transcript, deploy/migration commits, monitoring graphs (error rate, latency, saturation), and customer ticket counts.
2. Verify exact blast radius quantitatively: start/end UTC timestamps, duration (`TTD` time-to-detect, `TTM` time-to-mitigate, `TTR` time-to-resolve), affected endpoints/tenants, failed requests, and any data loss or billing impact.
3. Strip all individual blame or counterfactual scolding ("Bob forgot to check...") from raw notes; reframe every human action as a **systemic guardrail gap** ("Deployment pipeline allowed schema drop without lock check").

## Deterministic Execution Protocol
1. **Summarize Impact & Key Timings Upfront**: Open with a 1-paragraph executive summary plus a crisp metrics header (`Severity`, `Customer Impact`, `Start/End UTC`, `TTD`, `TTM`, `TTR`) so leadership grasps reality in 20 seconds.
2. **Reconstruct an Immutable UTC Chronology**: Build a timestamped timeline (`HH:MM UTC`) citing verifiable events (deploy SHA, monitor trigger, mitigation attempt, rollback, recovery confirmation) distinguishing facts from hypotheses.
3. **Analyze Contributing Factors (Not One Simplistic Scapegoat)**: Apply 5-Whys / Swiss-Cheese multi-factor analysis across **Trigger**, **Amplifier**, **Detection Delay**, and **Mitigation Friction** so hidden systemic weaknesses surface.
4. **Capture What Went Well & Where We Got Lucky**: Document effective alerts, fast rollbacks, and narrow escapes (e.g., `"Traffic happened to be at off-peak 03:00 UTC"`) so teams fix near-misses too.
5. **Convert Every Contributing Factor Into Systemic Action Items**: Classify actions into **Prevent**, **Detect Faster**, and **Mitigate Faster** — each assigned a Priority (`P0/P1/P2`), concrete engineering deliverable, tracking ticket ID, single DRI, and hard due date.

## Quantitative & Structural Guardrails
- `0` instances of blaming individuals (`"engineer failed to"`, `"should have known"`, `"careless mistake"`); human error is ALWAYS treated as a symptom of missing automation, ambiguous tooling, or unsafe defaults.
- Every timeline entry MUST carry an explicit **UTC timestamp** (`YYYY-MM-DD HH:MM UTC`) and link to evidence (alert ID, PR/commit SHA, dashboard metric).
- `100%` of `P0` and `P1` corrective actions MUST change the **system/code/tooling/automation** (CI gate, circuit breaker, alert rule, schema check) — NEVER `"be more careful"` or `"remind developers in Slack"`.
- Every action item MUST contain all 5 fields: `Action Type (Prevent/Detect/Mitigate)`, `Concrete Deliverable`, `Priority`, `Named DRI`, and `Due Date` (`<= 14 days` for P0, `<= 30 days` for P1).
- Publish draft within `48 business hours` of resolution while evidence and memory remain fresh.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Name-and-Shame Blame Culture**: Turning postmortems into disciplinary tribunals, which teaches engineers to hide mistakes and slows future incident response.
- **"Be More Careful" Action Items**: Closing an outage with `"Remind team to double-check config files before deploy"` instead of adding an automated schema validator in CI.
- **Single-Cause Tunnel Vision**: Stopping at `"Bad SQL migration merged"` while ignoring why staging missed it, why alerts took 18 minutes to page, and why rollback took 25 minutes.
- **Unquantified Impact Claims**: Writing `"Some users experienced slowness for a bit"` instead of `"14,210 checkout POST requests (38% of traffic) returned 503 between 14:12–14:39 UTC"`.
- **Write-Only Graveyard Actions**: Listing 12 vague follow-ups without ticket IDs, owners, or due dates so the exact same outage recurs 90 days later.

## Progressive References & Worked Example
- Blameless language rewrite guide, Swiss-Cheese factor model, and action-item hierarchy: [references/blameless-postmortem-standard.md](references/blameless-postmortem-standard.md)
- Complete worked example: [examples/sev1-redis-cache-stampede-postmortem.md](examples/sev1-redis-cache-stampede-postmortem.md)
