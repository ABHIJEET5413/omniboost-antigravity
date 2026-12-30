# Worked Example: Hardened `checkout-api` Kubernetes Manifests

## Input Request

> Harden our `checkout-api` Kubernetes workload for production EKS (`v1.30`). Currently it runs 1 replica as root with `:latest`, no probes, no memory limits, and drops HTTP requests whenever nodes drain. Cold start takes up to 18s due to TLS bundle + schema cache warm-up; normal requests finish in < 4s, peak drain needs 20s; the Node.js process writes transient uploads to `/tmp/uploads`.

## Frontier-Grade Output

### 1. ServiceAccount, Deployment, Service, PDB & HPA (`deploy/k8s/checkout-api.yaml`)

```yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: checkout-api
  namespace: payments-prod
automountServiceAccountToken: false
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: checkout-api
  namespace: payments-prod
  labels:
    app.kubernetes.io/name: checkout-api
    app.kubernetes.io/component: api
    app.kubernetes.io/part-of: commerce
spec:
  replicas: 3
  revisionHistoryLimit: 5
  selector:
    matchLabels:
      app.kubernetes.io/name: checkout-api
  template:
    metadata:
      labels:
        app.kubernetes.io/name: checkout-api
        app.kubernetes.io/component: api
    spec:
      serviceAccountName: checkout-api
      automountServiceAccountToken: false
      terminationGracePeriodSeconds: 50
      securityContext:
        runAsNonRoot: true
        runAsUser: 10001
        runAsGroup: 10001
        fsGroup: 10001
        seccompProfile:
          type: RuntimeDefault
      topologySpreadConstraints:
        - maxSkew: 1
          topologyKey: topology.kubernetes.io/zone
          whenUnsatisfiable: DoNotSchedule
          labelSelector:
            matchLabels:
              app.kubernetes.io/name: checkout-api
        - maxSkew: 1
          topologyKey: kubernetes.io/hostname
          whenUnsatisfiable: ScheduleAnyway
          labelSelector:
            matchLabels:
              app.kubernetes.io/name: checkout-api
      containers:
        - name: checkout-api
          image: ghcr.io/acme/checkout-api:2.14.3@sha256:9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08
          imagePullPolicy: IfNotPresent
          ports:
            - name: http
              containerPort: 8080
              protocol: TCP
          env:
            - name: NODE_ENV
              value: production
            - name: NODE_OPTIONS
              value: "--max-old-space-size=384"
            - name: SHUTDOWN_DRAIN_MS
              value: "25000"
          resources:
            requests:
              cpu: "250m"
              memory: "512Mi"
              ephemeral-storage: "128Mi"
            limits:
              memory: "512Mi"
              ephemeral-storage: "256Mi"
          securityContext:
            allowPrivilegeEscalation: false
            readOnlyRootFilesystem: true
            capabilities:
              drop: ["ALL"]
          startupProbe:
            httpGet:
              path: /healthz
              port: http
            periodSeconds: 5
            timeoutSeconds: 2
            failureThreshold: 10
          livenessProbe:
            httpGet:
              path: /healthz
              port: http
            periodSeconds: 10
            timeoutSeconds: 2
            failureThreshold: 3
          readinessProbe:
            httpGet:
              path: /readyz
              port: http
            periodSeconds: 5
            timeoutSeconds: 2
            failureThreshold: 2
            successThreshold: 1
          lifecycle:
            preStop:
              exec:
                command: ["/bin/sh", "-c", "sleep 10"]
          volumeMounts:
            - name: tmp-uploads
              mountPath: /tmp/uploads
      volumes:
        - name: tmp-uploads
          emptyDir:
            sizeLimit: "128Mi"
---
apiVersion: v1
kind: Service
metadata:
  name: checkout-api
  namespace: payments-prod
spec:
  type: ClusterIP
  selector:
    app.kubernetes.io/name: checkout-api
  ports:
    - name: http
      port: 80
      targetPort: http
---
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: checkout-api-pdb
  namespace: payments-prod
spec:
  minAvailable: 2
  selector:
    matchLabels:
      app.kubernetes.io/name: checkout-api
---
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: checkout-api-hpa
  namespace: payments-prod
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: checkout-api
  minReplicas: 3
  maxReplicas: 12
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 65
  behavior:
    scaleUp:
      stabilizationWindowSeconds: 15
      policies:
        - type: Pods
          value: 3
          periodSeconds: 60
    scaleDown:
      stabilizationWindowSeconds: 300
      policies:
        - type: Percent
          value: 20
          periodSeconds: 60
```

### 2. Design Verification Rationale

- **Cold-start budget**: `startupProbe` allows `10 * 5s = 50s` (`> 2 * 18s` P99 boot) before `livenessProbe` engages.
- **Drain math**: `terminationGracePeriodSeconds (50s) >= preStop (10s) + SHUTDOWN_DRAIN_MS (25s) + buffer (15s)`.
- **Heap vs OOM alignment**: `--max-old-space-size=384` (75% of `512Mi`) lets V8 GC reclaim memory before kernel OOM-killer fires.
- **Node upgrade safety**: `minReplicas: 3` paired with `PDB minAvailable: 2` guarantees 1 voluntary eviction at a time while keeping 2 replicas spread across availability zones.

### 3. Mechanical Verification Commands & Expected Output

```bash
kubeconform -strict -kubernetes-version 1.30.0 -summary deploy/k8s/checkout-api.yaml
# Summary: 5 resources found in 1 file - Valid: 5, Invalid: 0, Errors: 0, Skipped: 0

trivy config --severity HIGH,CRITICAL --exit-code 1 deploy/k8s/checkout-api.yaml
# deploy/k8s/checkout-api.yaml (kubernetes) — Tests: 42 (SUCCESSES: 42, FAILURES: 0)

kubectl apply --dry-run=server -f deploy/k8s/checkout-api.yaml
# serviceaccount/checkout-api configured (server dry run)
# deployment.apps/checkout-api configured (server dry run)
# service/checkout-api configured (server dry run)
# poddisruptionbudget.policy/checkout-api-pdb configured (server dry run)
# horizontalpodautoscaler.autoscaling/checkout-api-hpa configured (server dry run)
```
