# OpenTelemetry Signals, Cardinality Governance & SLO Burn-Rate Reference

## 1. W3C Trace Context Header Contract (W3C Recommendation)

```text
traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01
             ^^ ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^ ^^^^^^^^^^^^^^^^ ^^
             |  |                                |                +-- trace-flags (01 = sampled)
             |  |                                +------------------- parent-id (16 hex chars / 8 bytes)
             |  +---------------------------------------------------- trace-id (32 hex chars / 16 bytes, non-zero)
             +------------------------------------------------------- version (00)
```

- **Async Queue Propagation**: Serialize `traceparent` and `tracestate` into Kafka headers, SQS `MessageAttributes`, or RabbitMQ AMQP headers on publish; extract with `propagation.extract()` and create a `SpanKind.CONSUMER` span linked (or childed) on consume.
- **Exemplars**: Attach `trace_id` to Prometheus/OpenMetrics histogram buckets as **exemplars** (not labels!) so p99 latency spikes link straight to representative traces with zero series explosion.

## 2. RED vs. USE Instrumentation Blueprint

| Methodology | Target Layer | Signals | Mandatory Bounded Attributes |
| --- | --- | --- | --- |
| **RED** (Rate, Errors, Duration) | Request-driven APIs, gRPC services, workers | `http.server.request.duration` (histogram), `rpc.server.duration`, error counter (`http.response.status_code >= 500`) | `http.request.method`, `http.route` (template), `http.response.status_code` (or class `2xx`/`5xx`) |
| **USE** (Utilization, Saturation, Errors) | Nodes, DB pools, disks, queues, caches | `db.client.connections.usage`, `process.cpu.utilization`, queue consumer lag, `container_cpu_cfs_throttled_periods_total` | `db.system`, `pool.name`, `state` (`used`/`idle`), `queue.name` |

### Label Cardinality Budget Rules

| Attribute Example | Expected Cardinality | Allowed on Metrics? | Correct Signal Destination |
| --- | --- | --- | --- |
| `http.request.method` (`GET`, `POST`, ...) | `<= 8` | Yes | Metrics, Spans, Logs |
| `http.route` (`/v1/orders/:id`) | `<= 150` | Yes (route template only) | Metrics, Spans, Logs |
| `http.response.status_code` | `<= 25` | Yes | Metrics, Spans, Logs |
| `user_id`, `order_id`, `email`, `client_ip` | `10^5 – 10^8` (unbounded) | **NO (Banned)** | Span attributes & Logs (redacted if PII) |
| `error.message` (free-form string) | Unbounded | **NO (Banned)** | Span exception event & JSON log `error_msg` |

## 3. Multi-Window, Multi-Burn-Rate SLO Alerting Matrix (30-Day Window)

For an availability SLO of `99.9%` (`error_budget = 1 - 0.999 = 0.001`, i.e., `43.2` minutes/month):

| Severity | Budget Consumed | Burn Rate | Long Window | Short Window (`1/12` Long) | Notification Channel |
| --- | --- | --- | --- | --- | --- |
| **Page (Fast Burn)** | `2%` in `1h` | `14.4x` | `1h` | `5m` | Immediate PagerDuty / Opsgenie SEV1-2 |
| **Page (Medium Burn)** | `5%` in `6h` | `6x` | `6h` | `30m` | Immediate PagerDuty SEV2 |
| **Ticket (Slow Burn)** | `10%` in `3d` | `1x` | `3d` | `6h` | Async issue tracker / Slack engineering triage |

### Why Both Long AND Short Windows Must Fire (`AND` Condition)
- Requiring the **short window** to also exceed the burn-rate threshold achieves fast alert auto-resolution (~5 minutes after mitigation instead of staying stuck firing for 1–6 hours after recovery).
- Requiring the **long window** filters brief 30-second transient spikes that do not materially burn monthly error budget.

## 4. OTel Collector Processor Ordering Contract

Always assemble pipeline processors in this strict order:
1. `memory_limiter`: Rejects/drops gracefully before container OOM (`check_interval: 1s`, `limit_mib`, `spike_limit_mib`).
2. `k8sattributes` / `resourcedetection`: Enriches pod/node/cloud metadata cleanly.
3. `transform` / `redaction`: Masks PII, emails, JWTs, auth headers, and drops disallowed high-cardinality metric attributes.
4. `tail_sampling` (gateway tier traces only): Keeps 100% of error spans, 100% of slow spans (`> 1500ms`), and probabilistic sample of healthy spans.
5. `batch`: Groups telemetry into compressed OTLP batches (`send_batch_size: 2048`, `timeout: 5s`).

## 5. Verification & Lint Commands

```bash
# Validate OTel Collector YAML schema without starting exporters
otelcol-contrib validate --config=deploy/otel/collector-config.yaml

# Validate Prometheus recording + burn-rate alerting rules & unit tests
promtool check rules deploy/prometheus/slo-burnrate-rules.yaml
promtool test rules deploy/prometheus/slo-burnrate-tests.yaml
```
