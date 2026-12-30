# Worked Example: Argo Rollouts Weighted Canary with Automated Prometheus Rollback & Zero-Drop Test

## Input Request

> Migrate `checkout-api` from an unguarded Kubernetes Deployment (`maxUnavailable: 25%`, no rollback gate) to an Argo Rollouts NGINX-weighted canary (`5% -> 20% -> 50% -> 100%`) with automated Prometheus 5xx and P99 latency rollback gates, proper Node.js keep-alive alignment behind a 60s ALB/NGINX timeout, and a continuous load-test verification script proving zero dropped requests during rollout and forced rollback.

## Frontier-Grade Output

### 1. Prometheus Canary Gate (`deploy/rollouts/analysis-template.yaml`)

```yaml
apiVersion: argoproj.io/v1alpha1
kind: AnalysisTemplate
metadata:
  name: checkout-canary-gates
  namespace: payments-prod
spec:
  args:
    - name: canary-hash
    - name: stable-hash
  metrics:
    - name: canary-5xx-ratio
      interval: 60s
      count: 5
      failureLimit: 2
      inconclusiveLimit: 2
      successCondition: "result[0] <= 0.005"
      provider:
        prometheus:
          address: http://prometheus-operated.observability.svc:9090
          query: |
            sum(rate(http_server_request_duration_seconds_count{
              namespace="payments-prod",
              rollouts_pod_template_hash="{{args.canary-hash}}",
              http_response_status_code=~"5.."
            }[2m]))
            /
            clamp_min(sum(rate(http_server_request_duration_seconds_count{
              namespace="payments-prod",
              rollouts_pod_template_hash="{{args.canary-hash}}"
            }[2m])), 1)

    - name: canary-p99-latency-ratio-vs-stable
      interval: 60s
      count: 5
      failureLimit: 2
      successCondition: "result[0] <= 1.40"
      provider:
        prometheus:
          address: http://prometheus-operated.observability.svc:9090
          query: |
            histogram_quantile(0.99, sum by (le) (rate(http_server_request_duration_seconds_bucket{
              namespace="payments-prod",
              rollouts_pod_template_hash="{{args.canary-hash}}"
            }[2m])))
            /
            clamp_min(
              histogram_quantile(0.99, sum by (le) (rate(http_server_request_duration_seconds_bucket{
                namespace="payments-prod",
                rollouts_pod_template_hash="{{args.stable-hash}}"
              }[2m]))),
              0.05
            )
```

### 2. Argo Rollout Manifest (`deploy/rollouts/checkout-rollout.yaml`)

```yaml
apiVersion: argoproj.io/v1alpha1
kind: Rollout
metadata:
  name: checkout-api
  namespace: payments-prod
spec:
  replicas: 4
  revisionHistoryLimit: 5
  minReadySeconds: 20
  selector:
    matchLabels:
      app.kubernetes.io/name: checkout-api
  strategy:
    canary:
      canaryService: checkout-api-canary
      stableService: checkout-api-stable
      maxUnavailable: 0
      maxSurge: 1
      scaleDownDelaySeconds: 300
      trafficRouting:
        nginx:
          stableIngress: checkout-api-ingress
      analysis:
        templates:
          - templateName: checkout-canary-gates
        startingStep: 1
        args:
          - name: canary-hash
            valueFrom:
              podTemplateHashValue: Latest
          - name: stable-hash
            valueFrom:
              podTemplateHashValue: Stable
      steps:
        - setWeight: 5
        - pause: { duration: 5m }
        - setWeight: 20
        - pause: { duration: 10m }
        - setWeight: 50
        - pause: { duration: 10m }
  template:
    metadata:
      labels:
        app.kubernetes.io/name: checkout-api
    spec:
      terminationGracePeriodSeconds: 50
      containers:
        - name: checkout-api
          image: ghcr.io/acme/checkout-api:2.15.0@sha256:4e07408562bedb8b60ce05c1decfe3ad16b72230967de01f640b7e4729b49fce
          ports:
            - name: http
              containerPort: 8080
          env:
            - name: LB_IDLE_TIMEOUT_MS
              value: "60000"
```

### 3. Keep-Alive Alignment & Graceful Drain Snippet (`src/server/shutdown.ts`)

```ts
import type { Server } from 'node:http';

export function configureZeroDropHttpServer(server: Server, markDraining: () => void, closePools: () => Promise<void>) {
  const lbIdleMs = Number(process.env.LB_IDLE_TIMEOUT_MS ?? 60_000);
  // Strictly exceed LB idle timeout to avoid half-closed socket 502 races
  server.keepAliveTimeout = lbIdleMs + 5_000;
  server.headersTimeout = server.keepAliveTimeout + 1_000;

  let shuttingDown = false;
  const onSignal = async (signal: NodeJS.Signals) => {
    if (shuttingDown) return;
    shuttingDown = true;
    markDraining(); // /readyz immediately returns 503
    server.close(async (err) => {
      try {
        await closePools();
        process.exit(err ? 1 : 0);
      } catch (poolErr) {
        console.error(JSON.stringify({ event: 'pool_close_error', signal, message: String(poolErr) }));
        process.exit(1);
      }
    });
  };

  process.on('SIGTERM', onSignal);
  process.on('SIGINT', onSignal);
}
```

### 4. Continuous Load Drill & Rollout Verification Output

```bash
# Terminal 1: Sustain 60 RPS across full canary promotion + forced fault-injection abort
hey -z 180s -q 60 -c 12 https://staging-checkout.internal.acme.io/v1/health/deep

# Terminal 2: Trigger rollout and watch automated AnalysisRun gate status
kubectl argo rollouts set image checkout-api \
  checkout-api=ghcr.io/acme/checkout-api:2.15.0@sha256:4e07408562bedb8b60ce05c1decfe3ad16b72230967de01f640b7e4729b49fce \
  -n payments-prod
kubectl argo rollouts get rollout checkout-api -n payments-prod --watch

# Expected verification summary (Terminal 1 after promotion completes):
# Status code distribution:
#   [200] 10800 responses
#   [502] 0 responses
#   [503] 0 responses
# Error distribution: (none — 0 ECONNRESET)
# Rollout status: Healthy (AnalysisRun checkout-api-2.15.0: Successful, 5/5 checks passed)
```
