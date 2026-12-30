# Background Jobs, Leases, DLQ Triage & Graceful Drain Reference

## 1. Queue Broker Selection Matrix

| Dimension | PostgreSQL `SKIP LOCKED` | BullMQ (Redis) | AWS SQS (Standard / FIFO) |
| --- | --- | --- | --- |
| Best throughput band | `10` – `2,000` jobs/sec | `1,000` – `50,000` jobs/sec | `100` – `100,000+` msgs/sec |
| Atomic enqueue with DB write | Native (same ACID txn) | Requires transactional outbox | Requires transactional outbox |
| Infrastructure overhead | Zero extra broker | Dedicated persistent Redis (`noeviction`) | Fully managed, zero ops |
| Visibility / lock model | `locked_until` column + reaper | `lockDuration` + `lockRenewTime` | `VisibilityTimeout` + heartbeat API |
| Exact deduplication window | Unlimited via unique index | `jobId` while job stays retained | FIFO: 5-minute dedup window only |
| Primary pitfall | Vacuum bloat under high churn (needs `fillfactor=70`) | Redis eviction policy `allkeys-lru` deletes active jobs | Duplicate delivery on Standard; 300 TPS/group on FIFO |

## 2. Redis Persistence Rules for BullMQ

Never share a cache Redis instance (`maxmemory-policy allkeys-lru`) with BullMQ:

- Set `maxmemory-policy noeviction` so Redis returns an error rather than silently evicting queued job hashes or lock keys.
- Enable `appendonly yes` with `appendfsync everysec` to bound crash data loss to `<= 1s`.
- Configure `removeOnComplete: { age: 3600, count: 1000 }` and `removeOnFail: { age: 1209600, count: 5000 }` so Redis RAM does not grow unboundedly.

## 3. Visibility Timeout & Heartbeat Math

Let `D_p99` be the 99th-percentile handler runtime and `H` be the heartbeat interval:

- **Short jobs (`D_p99 <= 10s`)**: Set `visibilityTimeout = 60s`, no heartbeat needed; set internal handler `AbortSignal.timeout(45_000)` strictly below the visibility timeout so the handler always aborts before another worker can reclaim the job.
- **Long jobs (`D_p99 > 10s`)**: Set `leaseDuration = 60s`, renew every `H = 20s` (`leaseDuration / 3`). If `2` consecutive renewals fail or the DB reports `0 rows updated` (lease stolen), immediately trigger `abortController.abort()`.
- **SQS Long Polling**: Always set `WaitTimeSeconds = 20` and `MaxNumberOfMessages = 10` to cut empty-receive API costs by >95%.

## 4. Error Classification & DLQ Redrive Protocol

| Error Category | Example | Action |
| --- | --- | --- |
| Transient Infrastructure | DB deadlock (`40P01`), Redis timeout, HTTP `429`/`503` | Retry with exponential backoff + full jitter |
| Poison Pill / Schema | Malformed payload JSON, missing required foreign key | Route immediately to `dead_letter` (0 retries) |
| Business Precondition | Tenant account deleted, subscription cancelled | Mark `cancelled` (not an operational failure) |
| Unhandled Bug | `TypeError`, `RangeError`, OOM crash | Retry up to `maxAttempts`, then quarantine in DLQ & page on-call |

### Safe DLQ Replay Steps

1. Inspect aggregated `error_code` distribution across DLQ entries before replaying.
2. Deploy and verify the root-cause fix (or scrub malformed poison rows).
3. Replay in throttled batches (`<= 50` jobs/min) into a dedicated `redrive` queue so backlog surges do not starve live traffic.
4. Preserve original `dedup_key` so already-partially-processed records remain idempotent.

## 5. SQS Partial Batch Failures & PostgreSQL Vacuum Tuning

- **AWS SQS `ReportBatchItemFailures`**: When processing a batch of 10 messages (Lambda ESM or custom poller), never abort the entire batch on one poison message. Return `{ "batchItemFailures": [{ "itemIdentifier": msg.MessageId }] }` (or delete each successful receipt individually) so the 9 succeeded messages are not reprocessed.
- **PostgreSQL High-Churn Table Maintenance**: Queue tables experience constant `INSERT`/`UPDATE`/`DELETE` cycles that create dead tuples rapidly. Configure per-table autovacuum aggressively:
  ```sql
  ALTER TABLE bg_jobs SET (
    fillfactor = 70,
    autovacuum_vacuum_scale_factor = 0.02,
    autovacuum_vacuum_threshold = 500,
    autovacuum_vacuum_cost_delay = 2
  );
  ```
- **Completed Job Pruning**: Archive or `DELETE` completed jobs older than `7 days` in bounded chunks (`LIMIT 5000`) to keep B-tree index depth flat (`<= 3` levels) and prevent table bloat.

## 6. Mandatory Queue Health Metrics & Alert Thresholds

- `queue_oldest_ready_job_age_seconds`: Page if `> 120s` on interactive queues (`> 900s` on batch queues).
- `queue_dlq_ingress_rate`: Alert on any non-zero spike (`> 5` jobs / 5 min) indicating poison pills or regression.
- `worker_lease_stolen_total`: Must remain `0`; any increment means handler timeout exceeded lease duration or event loop froze.
- `worker_graceful_drain_timeouts_total`: Must remain `0`; non-zero means `terminationGracePeriodSeconds` is shorter than p99 job runtime.
