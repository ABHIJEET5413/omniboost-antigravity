---
name: ops-finops-cost-optimization
category: 10-devops-cloud
tags: [finops, cloud-cost, rightsizing, storage-tiering, egress-optimization]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Executes quantitative cloud FinOps engineering across cost-allocation tagging,
  telemetry-backed compute and database right-sizing, object storage lifecycle
  tiering, NAT and cross-AZ egress elimination, idle sweeps, and anomaly budgets.
  Use when auditing cloud spend anomalies, enforcing FinOps cost-allocation tags,
  right-sizing underutilized compute or RDS tiers, configuring S3 storage
  lifecycle tiering, reducing NAT Gateway and cross-AZ egress charges, or
  sweeping idle cloud volumes.
  Do not use when provisioning greenfield Terraform state modules (use
  ops-terraform-opentofu-iac), designing serverless edge cold-start or cache
  architecture (use ops-serverless-edge-workers), writing least-privilege IAM
  trust policies (use ops-cloud-iam-least-privilege), tuning Kubernetes readiness
  probes (use ops-kubernetes-probes-manifests), or debugging TLS and DNS latency
  (use ops-networking-dns-tls-debug).
---

# Cloud FinOps & Infrastructure Cost Engineering

Reduce unit infrastructure spend (`$/1k requests`, `$/tenant`, `$/TB stored`) without degrading SLOs by grounding every change in 14–30 day utilization percentiles, data-transfer topology, storage access histograms, and automated spend guardrails.

## Pre-Flight Inspection Gate

Before recommending instance downgrades, commitment purchases, or lifecycle deletions:

1. **Pull 30-Day Billing & Usage Baseline**: Inspect Cost & Usage Reports (AWS CUR / FOCUS export, GCP BigQuery billing, Azure Cost Management) segmented by service, account/project, usage type (`NatGateway-Bytes`, `DataTransfer-Regional-Bytes`, `BoxUsage`), and cost-allocation tags.
2. **Capture Peak & P95/P99 Utilization Telemetry**: Read >= 14 days (prefer 30 days to cover month-end batch jobs) of CPU, memory, disk IOPS, network throughput, and DB connection counts before resizing any tier.
3. **Verify Contractual Commitments & DR Constraints**: Check active Savings Plans, Reserved Instances, Committed Use Discounts, compliance retention windows, and Multi-AZ HA requirements so optimizations do not strand existing commitments or violate RPO/RTO SLAs.

## Deterministic Execution Protocol

Work in priority order from highest risk-free ROI to architectural redesign (consult [references/cloud-finops-unit-economics-matrix.md](references/cloud-finops-unit-economics-matrix.md)):

1. **Enforce Mandatory Cost-Allocation Tagging Hygiene**:
   - Standardize five required keys (`env`, `service`, `owner`, `cost-center`, `managed-by`) via IaC `default_tags` and organization tag policies/SCPs, then activate them as billing allocation tags.
   - Attribute shared cluster/database costs proportionally using Kubernetes pod CPU/memory requests or tenant query volume rather than dumping spend into an unallocated bucket.
2. **Sweep Idle & Orphaned Resources**:
   - Identify and reclaim `available` (unattached) EBS/Persistent Disk volumes, unassociated Elastic IPs, obsolete snapshots beyond retention policy, zero-request load balancers, and non-production clusters running 24/7 (schedule 12x5 start/stop for ~64% non-prod savings).
3. **Eliminate Avoidable NAT Gateway & Cross-AZ Egress Charges**:
   - Attach **VPC Gateway Endpoints** (`$0/GB`) for S3 and DynamoDB so private-subnet object traffic bypasses NAT Gateways (`$0.045/GB` processing fee).
   - Enable topology-aware routing (Kubernetes `TrafficDistribution: PreferClose`, AZ-local read replicas) to cut cross-AZ east-west transfer (`$0.02/GB` round-trip) and place a CDN/Origin Shield in front of public object buckets (`$0.09/GB` direct egress).
4. **Apply Storage Lifecycle Tiering & Volume Modernization**:
   - Migrate legacy EBS `gp2` volumes to `gp3` (~20% flat per-GB savings with independent baseline `3,000 IOPS` and `125 MB/s` throughput).
   - Enforce S3/GCS lifecycle policies on every bucket: `AbortIncompleteMultipartUpload` at `7 days`, noncurrent version expiration (`30–90 days`), and transitions to Intelligent-Tiering or Standard-IA (`>= 128 KB`, `>= 30 days`) -> Glacier Instant/Deep Archive matching actual read frequency.
5. **Right-Size Compute/DB Tiers & Layer Commitments Safely**:
   - Downsize instances with 30-day `P95 CPU < 20%` and `P95 RAM < 40%`; migrate stateless x86 workloads and RDS instances to ARM64 Graviton (`m7g`/`c7g`/`db.r7g`) for ~18–22% direct price-performance gain.
   - Purchase 1-year Compute Savings Plans / CUDs **only after** right-sizing, targeting `70%–80%` of steady trough baseline so scaling down never creates unused commitment waste.
6. **Deploy Multi-Threshold Budgets & Anomaly Alerts**:
   - Configure forecasted + actual budget alerts at `50%`, `80%`, and `100%` of monthly ceiling alongside automated daily Cost Anomaly Detection (`> 20%` or `> $100` daily delta routed to SNS/Slack/PagerDuty).

## Quantitative & Structural Guardrails

- **Tagging Coverage >= 95%**: At least `95%` of monthly taggable cloud spend carries valid `env`, `service`, `owner`, and `cost-center` labels; untagged resources fail CI IaC policy checks.
- **Evidence-Backed Right-Sizing**: Every compute/RDS resize cites 14–30 day `P95` and `P99` CPU/memory/IOPS headroom (`>= 30%` post-resize peak safety buffer) and estimated monthly delta in USD.
- **Zero NAT-Routed S3/DynamoDB Traffic**: Every private VPC routing table accessing S3 or DynamoDB includes free VPC Gateway Endpoints; NAT processing charges represent `< 5%` of total network bill.
- **Mandatory Bucket Lifecycle Hygiene**: 100% of object buckets define `AbortIncompleteMultipartUpload <= 7 days` and explicit retention/transition rules for noncurrent versions and cold logs.
- **Commitment Utilization Ceiling**: Savings Plans / RIs cover `70%–80%` of post-rightsizing trough spend (never `> 90%`) and maintain `>= 95%` monthly utilization.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Purchasing 3-year All-Upfront Reserved Instances or Savings Plans before completing right-sizing and architecture stabilization.
- **Strictly Forbidden**: Resizing stateful production databases using 24-hour average CPU while ignoring month-end batch spikes, connection ceilings, or disk IOPS bursts.
- **Strictly Forbidden**: Transitioning millions of tiny objects (`< 128 KB`) to S3 Standard-IA or Glacier (per-object transition fees and 128 KB minimum billable size increase total spend).
- **Strictly Forbidden**: Routing high-volume S3/ECR/container-image pulls through paid NAT Gateways instead of VPC Gateway/Interface Endpoints or pull-through caches.
- **Strictly Forbidden**: Deleting unattached volumes or snapshots without first checking snapshot lineage, DR compliance retention tags, and taking a final safety snapshot.

## Progressive References & Worked Example

- Unit-economics formulas, storage tiering break-even math & right-sizing decision matrix: [references/cloud-finops-unit-economics-matrix.md](references/cloud-finops-unit-economics-matrix.md)
- Complete worked example (AWS SaaS $18.4k -> $10.9k/mo FinOps audit, Terraform fixes & verification): [examples/aws-egress-tiering-rightsizing-audit.md](examples/aws-egress-tiering-rightsizing-audit.md)
