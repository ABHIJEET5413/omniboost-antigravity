# Worked Example: OTel Collector Redaction Pipeline, Correlated Logger & SLO Burn-Rate Alerts

## Input Request

> Configure an OpenTelemetry Collector pipeline for `checkout-api` (512 MiB memory limit) that drops high-cardinality metric attributes (`user_id`, `raw_url`), scrubs emails and Bearer tokens from logs via OTTL before exporting, emits trace-correlated JSON logs in Node.js, and defines Prometheus multi-window SLO burn-rate alerts for a `99.9%` 30-day availability target.

## Frontier-Grade Output

### 1. OTel Collector Configuration (`deploy/otel/collector-config.yaml`)

```yaml
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317
      http:
        endpoint: 0.0.0.0:4318

processors:
  memory_limiter:
    check_interval: 1s
    limit_mib: 400
    spike_limit_mib: 80

  transform/scrub_logs:
    error_mode: ignore
    log_statements:
      - context: log
        statements:
          - replace_pattern(body, "(?i)(bearer\\s+)[A-Za-z0-9._~+/-]+=*", "$$1[REDACTED]")
          - replace_pattern(body, "[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}", "[REDACTED_EMAIL]")
          - set(attributes["http.request.header.authorization"], "[REDACTED]") where attributes["http.request.header.authorization"] != nil
          - set(attributes["http.request.header.cookie"], "[REDACTED]") where attributes["http.request.header.cookie"] != nil

  transform/bound_metric_cardinality:
    error_mode: ignore
    metric_statements:
      - context: datapoint
        statements:
          - delete_key(attributes, "user_id")
          - delete_key(attributes, "request_id")
          - delete_key(attributes, "raw_url")
          - delete_key(attributes, "client_ip")

  tail_sampling:
    decision_wait: 10s
    num_traces: 50000
    policies:
      - name: retain-errors
        type: status_code
        status_code: { status_codes: [ERROR] }
      - name: retain-slow-traces
        type: latency
        latency: { threshold_ms: 1500 }
      - name: sample-healthy-baseline
        type: probabilistic
        probabilistic: { sampling_percentage: 5 }

  batch:
    send_batch_size: 2048
    send_batch_max_size: 4096
    timeout: 5s

exporters:
  otlp/traces:
    endpoint: tempo-gateway.observability.svc:4317
    sending_queue: { enabled: true, num_consumers: 8, queue_size: 2000 }
    retry_on_failure: { enabled: true, initial_interval: 2s, max_interval: 30s, max_elapsed_time: 120s }
  otlphttp/logs:
    endpoint: http://loki-gateway.observability.svc:3100/otlp
  prometheusremotewrite:
    endpoint: http://mimir-gateway.observability.svc:9009/api/v1/push

service:
  pipelines:
    traces:
      receivers: [otlp]
      processors: [memory_limiter, tail_sampling, batch]
      exporters: [otlp/traces]
    metrics:
      receivers: [otlp]
      processors: [memory_limiter, transform/bound_metric_cardinality, batch]
      exporters: [prometheusremotewrite]
    logs:
      receivers: [otlp]
      processors: [memory_limiter, transform/scrub_logs, batch]
      exporters: [otlphttp/logs]
```

### 2. Trace-Correlated & Redacted JSON Logger (`src/telemetry/logger.ts`)

```ts
import pino from 'pino';
import { context, trace } from '@opentelemetry/api';

export const logger = pino({
  level: process.env.LOG_LEVEL ?? 'info',
  timestamp: pino.stdTimeFunctions.isoTime,
  base: {
    service: process.env.OTEL_SERVICE_NAME ?? 'checkout-api',
    env: process.env.DEPLOYMENT_ENV ?? 'prod',
  },
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'req.headers["x-api-key"]',
      '*.password',
      '*.secret',
      '*.token',
      'customer.email',
    ],
    censor: '[REDACTED]',
  },
  mixin() {
    const span = trace.getSpan(context.active());
    if (!span) return {};
    const { traceId, spanId, traceFlags } = span.spanContext();
    return { trace_id: traceId, span_id: spanId, trace_flags: traceFlags };
  },
});
```

### 3. Multi-Window SLO Burn-Rate Alert Rules (`deploy/prometheus/slo-burnrate-rules.yaml`)

```yaml
groups:
  - name: checkout-api-slo-recording
    interval: 30s
    rules:
      - record: slo:checkout_api:http_error_ratio:rate5m
        expr: |
          sum(rate(http_server_request_duration_seconds_count{service_name="checkout-api",http_response_status_code=~"5.."}[5m]))
          /
          clamp_min(sum(rate(http_server_request_duration_seconds_count{service_name="checkout-api"}[5m])), 1)
      - record: slo:checkout_api:http_error_ratio:rate1h
        expr: |
          sum(rate(http_server_request_duration_seconds_count{service_name="checkout-api",http_response_status_code=~"5.."}[1h]))
          /
          clamp_min(sum(rate(http_server_request_duration_seconds_count{service_name="checkout-api"}[1h])), 1)

  - name: checkout-api-slo-alerts
    rules:
      - alert: CheckoutApiFastErrorBudgetBurn
        expr: |
          slo:checkout_api:http_error_ratio:rate1h > (14.4 * 0.001)
          and
          slo:checkout_api:http_error_ratio:rate5m > (14.4 * 0.001)
        for: 2m
        labels:
          severity: sev1
          service: checkout-api
        annotations:
          summary: "checkout-api burning 99.9% SLO error budget at >14.4x rate (2% monthly budget in 1h)"
          runbook_url: "https://runbooks.internal.acme.io/checkout-api/high-5xx-burn"
```

### 4. Verification Commands & Expected Output

```bash
otelcol-contrib validate --config=deploy/otel/collector-config.yaml
# Config validation succeeded (0 errors)

promtool check rules deploy/prometheus/slo-burnrate-rules.yaml
# Checking deploy/prometheus/slo-burnrate-rules.yaml
#   SUCCESS: 3 rules found

# Redaction & trace correlation smoke check
node -e "import('./dist/telemetry/logger.js').then(({logger}) => logger.info({ req: { headers: { authorization: 'Bearer synthetic_demo_val' } }, customer: { email: 'alice@example.com' } }, 'checkout_authorized'))"
# {"level":30,"time":"2026-12-29T18:00:00.000Z","service":"checkout-api","env":"prod","req":{"headers":{"authorization":"[REDACTED]"}},"customer":{"email":"[REDACTED]"},"msg":"checkout_authorized"}
```
