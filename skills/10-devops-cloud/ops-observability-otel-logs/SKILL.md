---
name: ops-observability-otel-logs
category: 10-devops-cloud
tags: [opentelemetry, structured-logs, slo-burn-rate, cardinality, prometheus]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Establishes end-to-end OpenTelemetry tracing, RED and USE metrics, SLO
  error-budget burn-rate alerting, and PII-scrubbed structured JSON logging with
  strict metric label cardinality governance.
  Use when instrumenting services with OpenTelemetry SDKs or OTel Collector
  pipelines, propagating W3C traceparent headers, bounding Prometheus/OTel
  metric label cardinality, crafting RED/USE queries, authoring multi-window
  SLO burn-rate alert rules, or redacting PII and credentials from JSON logs.
  Do not use when writing step-by-step on-call triage runbooks (use
  ops-incident-response-runbooks), building Dockerfiles (use
  ops-docker-multistage-hardening), configuring Kubernetes probe YAML (use
  ops-kubernetes-probes-manifests), debugging raw DNS or TLS handshakes (use
  ops-networking-dns-tls-debug), or configuring canary deployment traffic
  gates (use ops-zero-downtime-deployments).
---

# OpenTelemetry Tracing, Bounded Metrics & Redacted Structured Logging

Build correlated telemetry across traces, metrics, and JSON logs so engineers diagnose latency and error spikes in seconds without triggering Prometheus TSDB cardinality explosions, alert fatigue, or credential leaks.

## Pre-Flight Inspection Gate

Inspect the telemetry pipeline and cost boundaries before writing instrumentation or alert configs:

1. **Map Signal Topology & Resource Attributes**: Confirm OTLP gRPC/HTTP Collector endpoints, semantic resource attributes (`service.name`, `service.version`, `deployment.environment.name`), and whether tail-based sampling runs at a gateway Collector.
2. **Audit Label Cardinality & Retention**: Inventory every metric attribute candidate and compute its upper bound (`distinct_values = product of label cardinalities`) against TSDB active-series budgets (`<= 50,000` series per service).
3. **Verify Compliance & Redaction Scope**: Identify regulated fields (emails, PANs, SSNs, JWTs, OAuth tokens, session cookies, API keys) that must be scrubbed at both the application logger and the centralized OTel Collector `transform`/`redaction` processor.

## Deterministic Execution Protocol

Apply this 5-stage telemetry architecture (consult [references/otel-telemetry-cardinality-slo-guide.md](references/otel-telemetry-cardinality-slo-guide.md) for W3C header specs, RED/USE tables, and Google SRE multi-window burn-rate math):

1. **Propagate W3C Trace Context Across Every Boundary**:
   - Configure `W3CTraceContextPropagator` (`traceparent`, `tracestate`) and `W3CBaggagePropagator` on all HTTP servers/clients, gRPC interceptors, and message queue producers/consumers.
   - Inject `trace_id` and `span_id` automatically into every structured JSON log record so log queries pivot directly to distributed flame graphs.
2. **Enforce Strict Cardinality Bounds on Metrics**:
   - Instrument request-driven services with **RED** metrics (`http.server.request.duration` histogram + status/route attributes) and infrastructure saturation with **USE** metrics (Utilization, Saturation, Errors on CPU, memory, DB pool, queue lag).
   - Normalize HTTP paths to parameterized route templates (`http.route="/v1/orders/:id"`, never raw `/v1/orders/9842123`); attach high-cardinality IDs (`user_id`, `order_id`, `request_id`, `ip_address`) **exclusively** to span attributes and structured logs—never metric labels.
3. **Configure Collector Memory Safety & Tail Sampling**:
   - Place `memory_limiter` as the **first** processor in every OTel Collector pipeline, followed by `batch` (`send_batch_size`, `timeout`), to prevent OOM crashes during traffic storms.
   - Apply head/tail sampling so 100% of error spans (`status == ERROR`) and slow outlier traces (`latency > P99`) are retained while healthy baseline traffic samples at `1%–10%`.
4. **Replace Static Threshold Pages with Multi-Window SLO Burn-Rate Alerts**:
   - Define user-facing SLIs (`good_requests / total_requests` within latency/status threshold) and alert on **multi-window, multi-burn-rate** consumption (e.g., `14.4x` burn over `5m` AND `1h` pages immediately; `6x` burn over `30m` AND `6h` pages; `1x` over `3d` creates a ticket) instead of noisy raw CPU > 80% pages.
   - Attach `runbook_url`, `severity`, and `service` annotations to every paging alert rule.
5. **Enforce Defense-in-Depth PII & Credential Redaction**:
   - Emit single-line JSON logs with canonical keys (`timestamp`, `severity`, `service`, `trace_id`, `span_id`, `event`, `duration_ms`, `error_code`).
   - Scrub sensitive headers (`authorization`, `cookie`, `x-api-key`) and sensitive JSON fields in both the application logger serializer AND an OTel Collector OTTL `transform` processor before exporting to external log backends.

## Quantitative & Structural Guardrails

- **Bounded Series Cap**: Every custom metric limits total label combinations to `<= 1,000` per metric name; 0 unbounded IDs (`user_id`, `session_id`, `email`, raw URL path, UUID) in metric labels.
- **100% Trace-Log Correlation**: Every JSON log line emitted inside a request or worker context includes valid 32-hex-char `trace_id` and 16-hex-char `span_id`.
- **Collector Backpressure Protection**: 100% of OTel Collector pipelines start with `memory_limiter` (`limit_mib` set to `<= 80%` of container memory limit) and finish with `batch` + bounded `sending_queue`.
- **Actionable Paging Ratio**: Every paging alert satisfies a multi-window burn-rate condition (`short_window == 1/12 * long_window`) AND embeds an explicit `runbook_url` annotation.
- **Zero Secret/PII Leakage**: Unit/integration assertions verify `Authorization`, `Cookie`, password, email, and bearer credentials appear as `[REDACTED]` in emitted log streams.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Placing `user_id`, `tenant_uuid`, `trace_id`, raw URLs with path parameters, or client IP addresses into Prometheus/OTel metric labels (causes TSDB OOM and astronomical cardinality bills).
- **Strictly Forbidden**: Logging full HTTP request/response bodies, `Authorization` headers, cookies, connection strings, or raw PII fields without explicit allowlist/redaction filters.
- **Strictly Forbidden**: Paging on-call engineers for raw symptom-free utilization spikes (`CPU > 75%` for 5m) or single-window transient error blips instead of multi-window SLO burn rates.
- **Strictly Forbidden**: Running an OTel Collector pipeline without `memory_limiter` or with `100%` unsampled trace ingestion on high-RPS services.
- **Strictly Forbidden**: Emitting multi-line free-text `printf`/`console.log` blobs or breaking W3C `traceparent` continuity across async message queues.

## Progressive References & Worked Example

- W3C Trace Context spec, RED/USE formulas, cardinality ceiling math & Google SRE burn-rate table: [references/otel-telemetry-cardinality-slo-guide.md](references/otel-telemetry-cardinality-slo-guide.md)
- Complete OTel Collector config with OTTL PII redaction, Prometheus burn-rate alerts & correlated logger verification: [examples/otel-collector-burnrate-logging-setup.md](examples/otel-collector-burnrate-logging-setup.md)
