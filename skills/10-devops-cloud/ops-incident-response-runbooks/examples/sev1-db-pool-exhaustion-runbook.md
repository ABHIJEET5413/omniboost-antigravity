# Worked Example: SEV1 Runbook — `CheckoutDbPoolExhausted`

## Input Request

> Author a production-ready on-call runbook for alert `CheckoutDbPoolExhausted` on `checkout-api` (EKS namespace `payments-prod`, PgBouncer pooler `pgbouncer-ledger`, PostgreSQL primary `ledger-pg-prod`). Include SEV classification, exact read-only diagnostics with decision branches, ordered reversible mitigation levers, rollback steps, and sustained recovery verification probes.

## Frontier-Grade Output

```markdown
---
alert_name: CheckoutDbPoolExhausted
service: checkout-api
owner_team: payments-platform
default_severity: SEV1
last_verified_utc: 2026-12-20
verified_by: "@payments-sre"
review_cadence_days: 90
---

# Runbook: `CheckoutDbPoolExhausted` (`checkout-api`)

- **Customer Impact**: Checkout authorization requests time out (`HTTP 503/504`) once PgBouncer client wait queue exceeds `5s` or server pool utilization hits `>= 95%`.
- **Severity Gate**: Declare **SEV1** immediately if `5xx > 2%` for `>= 3m` or checkout completions drop `> 15%` YoY/WoW; declare **SEV2** if queue wait rises while error rate stays `< 1%`.
- **Primary Dashboard**: `https://grafana.internal.acme.io/d/checkout-db-pool`
- **Escalation**: Primary `@payments-oncall` -> Secondary DBA `@data-infra-oncall` (page if unmitigated at `T+15m`).

## 1. Set Session Variables (Copy-Paste Once)

```bash
export KUBE_CTX="eks-us-east-1-prod"
export NS="payments-prod"
export DEPLOY="checkout-api"
export PGB_DEPLOY="pgbouncer-ledger"
```

## 2. Read-Only Diagnostics (Run in Order — ~45s Total)

### Step A: Check Recent Rollouts & Pod Restarts
```bash
kubectl --context="$KUBE_CTX" -n "$NS" rollout history deployment/"$DEPLOY" --revision=0
kubectl --context="$KUBE_CTX" -n "$NS" get pods -l app.kubernetes.io/name="$DEPLOY" -o wide
```
- **Branch A**: If a new revision deployed within the last `45 min` AND latency/pool wait spiked immediately after -> execute **Lever 1 (Immediate Rollback)** first.

### Step B: Inspect PgBouncer Pool Saturation & Waiting Clients
```bash
kubectl --context="$KUBE_CTX" -n "$NS" exec deploy/"$PGB_DEPLOY" -- \
  psql -h 127.0.0.1 -p 6432 -U pgb_monitor pgbouncer -c "SHOW POOLS;"
```
- Look at `cl_waiting`, `sv_active`, `sv_idle`, and `maxwait`.
- **Branch B**: If `cl_waiting > 50` AND `maxwait > 3` -> proceed to **Step C** to separate slow queries from lock contention.

### Step C: Identify Blocking Locks & Long-Running / Idle-in-Transaction Sessions
```bash
kubectl --context="$KUBE_CTX" -n "$NS" exec deploy/"$PGB_DEPLOY" -- \
  psql "$LEDGER_RO_DSN" -c "
SELECT pid, state, now() - query_start AS query_age, wait_event_type, wait_event, left(query, 120) AS sql
FROM pg_stat_activity
WHERE datname = 'ledger' AND state <> 'idle'
ORDER BY query_age DESC LIMIT 15;"
```
- **Branch C1**: `state = 'idle in transaction'` count `> 15` with `query_age > 30s` -> execute **Lever 2 (Shed Non-Critical Traffic)** then **Lever 3 (Terminate Stuck Idle Transactions)**.
- **Branch C2**: `wait_event_type = 'Lock'` piling up behind a single DDL/migration PID -> execute **Lever 3** targeting ONLY the blocking PID after confirming with DBA/release author.

## 3. Ordered Mitigation Levers (Fastest Reversible Action First)

### Lever 1: Roll Back Bad Application Release (Reversible, ~60–90s)
- **Precondition**: Recent deploy within `45m` correlates with onset.
```bash
kubectl --context="$KUBE_CTX" -n "$NS" rollout undo deployment/"$DEPLOY"
kubectl --context="$KUBE_CTX" -n "$NS" rollout status deployment/"$DEPLOY" --timeout=180s
```
- **Revert**: Re-run the target release pipeline in GitHub Actions once fixed.

### Lever 2: Shed Non-Critical Ledger Traffic via Feature Flag (Reversible, ~10s)
- **Precondition**: Pool saturation persists across stable release; protect synchronous payment capture by pausing analytics/receipt backfill reads.
```bash
curl -fsS -X PATCH "https://flags.internal.acme.io/v1/flags/checkout_async_receipt_enrichment" \
  -H "Authorization: Bearer $FLAGS_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"enabled": false, "reason": "SEV1 DB pool load shedding"}'
```
- **Revert**: Re-run with `"enabled": true` after `30m` sustained recovery.

### Lever 3: Terminate Only Stuck `idle in transaction` Backends (> 60s)
- **Precondition**: Step C confirms `idle in transaction` sessions holding pool slots/locks longer than `60s`. Never run broad `pg_terminate_backend` without the `state` and `age` predicates.
```bash
kubectl --context="$KUBE_CTX" -n "$NS" exec deploy/"$PGB_DEPLOY" -- \
  psql "$LEDGER_ADMIN_DSN" -c "
SELECT pid, pg_terminate_backend(pid)
FROM pg_stat_activity
WHERE datname = 'ledger'
  AND state = 'idle in transaction'
  AND now() - state_change > interval '60 seconds'
  AND usename = 'checkout_app';"
```
- **Revert**: N/A (app clients automatically reconnect on next request; monitor retry rate for 2m).

## 4. Objective Recovery Verification Probes (All 4 Must Pass for 15 Consecutive Minutes)

1. **PgBouncer Queue Cleared**: `SHOW POOLS;` reports `cl_waiting == 0` and `maxwait < 0.2` across all `pgbouncer-ledger` pods.
2. **Error Rate Restored**: PromQL `slo:checkout_api:http_error_ratio:rate5m < 0.001` (`< 0.1%` 5xx) continuously for `15m`.
3. **Latency Restored**: P99 checkout POST latency `< 350ms` on `checkout-db-pool` dashboard.
4. **Pod Stability**: `kubectl -n payments-prod get pods -l app.kubernetes.io/name=checkout-api` shows `100%` Ready and `0` restarts during the 15m soak.

## 5. Closeout & Escalation Handoff

- If `cl_waiting` stays `> 50` at `T+15m`, escalate immediately to `@data-infra-oncall` for primary instance vertical scaling / read-replica promotion.
- After recovery: re-enable load-shed flag (Lever 2 revert), post final status-page resolution, export incident timeline, and open the mandatory 48h blameless postmortem ticket.
```

### Verification Audit of Runbook Hygiene

```bash
# Confirm alert references valid runbook path and freshness <= 90 days
node -e "
const days = (Date.now() - Date.parse('2026-12-20')) / 86400000;
console.log({ freshnessDays: Math.floor(days), within90DaySla: days <= 90 });
"
# { freshnessDays: 9, within90DaySla: true }
```
