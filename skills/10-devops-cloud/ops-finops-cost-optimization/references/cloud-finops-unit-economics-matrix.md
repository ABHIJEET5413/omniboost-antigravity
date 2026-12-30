# Cloud FinOps Unit-Economics & Optimization Decision Matrix

## 1. FinOps Prioritization Order (Risk-Adjusted ROI)

| Priority | Lever | Typical Monthly Savings | Risk Profile | Verification Signal |
| --- | --- | --- | --- | --- |
| **P1** | Idle sweeps (unattached EBS, orphaned EIPs, zombie LBs, stale snapshots) | `5%–15%` | Very Low | Zero attachment/request telemetry for `>= 14 days` |
| **P2** | Storage modernization (`gp2` -> `gp3`, abort multipart uploads, log retention caps) | `15%–40%` of storage bill | Very Low | Elastic Volume modification online; zero downtime |
| **P3** | VPC Gateway Endpoints (S3/DynamoDB) + NAT/cross-AZ traffic localization | `30%–85%` of data transfer bill | Low | `NatGateway-Bytes` & `DataTransfer-Regional-Bytes` drop in CUR |
| **P4** | Non-prod scheduling (`12h x 5d` vs `24h x 7d`) | `~64%` on dev/staging compute | Low | Staging clusters scale to `0` nightly & weekends |
| **P5** | Telemetry-backed right-sizing + ARM64 Graviton (`m7g`/`c7g`/`db.r7g`) | `20%–45%` of compute/DB bill | Medium | Load-tested ARM64 image + 30-day P99 headroom `>= 30%` |
| **P6** | 1-Year Compute Savings Plans / CUDs (`70%–80%` steady trough) | `25%–35%` on residual compute | Medium | Applied strictly **after** P1–P5 complete |

## 2. Object Storage Tiering Break-Even & Minimum Object Size Rules (AWS S3 Reference)

| Storage Class | Approx. `/GB-mo` | Min Billable Object Size | Min Storage Duration | Best Fit & Trap Warning |
| --- | --- | --- | --- | --- |
| **S3 Standard** | `$0.023` | None | None | Hot objects (`< 30 days`) or tiny files (`< 128 KB`) |
| **S3 Intelligent-Tiering** | `$0.023` -> `$0.0125` -> `$0.004` + `$0.0025/1k objs` | Objects `< 128 KB` stay in Frequent Access (no monitoring fee) | None | Unknown/unpredictable access patterns; zero retrieval fees |
| **S3 Standard-IA** | `$0.0125` | `128 KB` | `30 days` | Predictably cold backups/exports read `< 1x/mo`; **trap**: small objects billed at `128 KB` each |
| **Glacier Instant Retrieval** | `$0.004` | `128 KB` | `90 days` | Quarterly compliance archives needing millisecond reads |
| **Glacier Deep Archive** | `$0.00099` | `40 KB` metadata overhead | `180 days` | Multi-year regulatory retention (`12–48 h` restore SLA) |

### Critical Lifecycle Rules Every Bucket Needs
1. **Multipart Abort**: `AbortIncompleteMultipartUpload` after `7 days` (failed uploads silently accrue Standard storage forever and are invisible in normal object listings).
2. **Noncurrent Versions**: Versioned buckets must set `NoncurrentVersionExpiration` (e.g., `30–90 days`) and `NewerNoncurrentVersions` cap (e.g., keep `3` prior versions).
3. **Log Retention**: CloudWatch Logs / Cloud Logging defaults to *Never Expire* — set explicit retention (`14 days` non-prod, `30–90 days` prod hot logs, export long-term audit logs to compressed Parquet/S3 Glacier).

## 3. Data Transfer & Egress Cost Traps

| Traffic Path | Approximate Unit Cost | Remediation Lever |
| --- | --- | --- |
| Private subnet -> S3/DynamoDB via **NAT Gateway** | `$0.045/GB` + `$32/mo` per NAT | Add **VPC Gateway Endpoint** (`$0/GB`, `$0/hr`) |
| Private subnet -> ECR/SSM/Logs via NAT Gateway | `$0.045/GB` | Break-even for VPC Interface Endpoint (`~$7.20/mo/AZ` + `$0.01/GB`) is `> 206 GB/mo/AZ` |
| Cross-AZ pod/DB replication/cache traffic | `$0.01/GB` out + `$0.01/GB` in = `$0.02/GB` | K8s `trafficDistribution: PreferClose`, AZ-pinned Kafka consumers/Redis read replicas |
| Direct S3/EC2 egress to public internet | `$0.09/GB` | Front with CloudFront (free S3-to-CF origin transfer + lower edge tier pricing) |

## 4. Compute & Database Right-Sizing Thresholds (30-Day Telemetry Window)

| Metric Signal (30-Day Window) | Action | Safety Gate |
| --- | --- | --- |
| `P95 CPU < 20%` AND `P95 Memory < 40%` | Step down 1 size (`2xlarge` -> `xlarge`) | Post-change `P99` peak must remain `<= 70%` |
| `P95 CPU < 5%` AND `NetworkIn+Out < 5 MB/day` | Candidate for decommissioning or serverless/Lambda | Confirm with service `owner` tag + `7-day` stop test before terminate |
| `x86_64` stateless app / Postgres / Redis | Benchmark & migrate to Graviton (`c7g`/`m7g`/`db.r7g`) | Multi-arch container manifest (`linux/amd64,linux/arm64`) validated in staging |
| RDS Storage `io1`/`io2` with `< 3,000 P99 IOPS` | Migrate to `gp3` (`3,000` free baseline IOPS) | Check `ReadIOPS + WriteIOPS` P99 and latency SLO |

## 5. Mandatory Tagging Taxonomy & FOCUS Alignment

| Tag Key | Allowed Pattern / Example | Purpose |
| --- | --- | --- |
| `env` | `prod`, `staging`, `dev`, `sandbox` | Separates production COGS from R&D spend & enables auto-shutdown policies |
| `service` | `checkout-api`, `ingest-worker`, `search-index` | Maps cost to exact unit-economics denominator (`$/1k checkouts`) |
| `owner` | `team-payments` (group alias, never individual email) | Routes anomaly alerts & idle-sweep notifications durably |
| `cost-center` | `cc-4200-platform` | Finance ledger & showback/chargeback reconciliation |
| `managed-by` | `terraform`, `helm`, `cdk` | Flags manual ClickOps drift during weekly audits |
