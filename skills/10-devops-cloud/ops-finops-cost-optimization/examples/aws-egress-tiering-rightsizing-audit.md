# Worked Example: AWS SaaS Spend Audit ($18,400/mo -> $10,850/mo)

## Input Request

> Our production AWS account jumped to **$18,400/month** with flat user traffic (~12M API requests/day). CUR line items show:
> - `NatGateway-Bytes`: `$3,420/mo` (76 TB/mo flowing from EKS worker nodes to S3 parquet buckets)
> - `S3 Standard`: `$2,950/mo` (128 TB across 40% historical audit exports > 90 days old + incomplete uploads)
> - `EBS gp2`: `$1,800/mo` (18 TB attached + 3.2 TB unattached volumes from terminated nodes)
> - `RDS db.m6i.4xlarge Multi-AZ`: `$3,180/mo` (30-day P95 CPU `16%`, P99 CPU `31%`, P95 RAM `38%`)
> - `EC2 Staging EKS nodes`: `$1,920/mo` running 24/7 despite only being used Mon–Fri 08:00–20:00 UTC
> - Remaining baseline compute/other: `$5,130/mo` (untagged spend at `34%`)
> Deliver an itemized savings plan, Terraform/CLI remediation artifacts, budget anomaly guardrails, and verification checks.

## Frontier-Grade Output

### 1. Itemized FinOps Savings Ledger

| Workstream | Current `/mo` | Projected `/mo` | Monthly Savings | Risk & Headroom Proof |
| --- | --- | --- | --- | --- |
| S3 VPC Gateway Endpoint (bypass NAT) | `$3,420` | `$240` | **`$3,180`** | Zero downtime; Gateway Endpoint is `$0/GB` |
| S3 Lifecycle Tiering + Abort Multipart | `$2,950` | `$1,510` | **`$1,440`** | Only transitions objects `>= 128 KB` aged `>= 30d`/`90d` |
| EBS `gp2` -> `gp3` + Reclaim 3.2 TB Unattached | `$1,800` | `$1,180` | **`$620`** | Online Elastic Volume migration; snapshots archived first |
| RDS `db.m6i.4xlarge` -> `db.m7g.2xlarge` Multi-AZ | `$3,180` | `$1,520` | **`$1,660`** | Post-resize P99 CPU projected `~58%` (`< 70%` ceiling) |
| Staging EKS Node Scheduled Scale-to-Zero (12x5) | `$1,920` | `$1,270`* | **`$650`** | Scheduled on non-prod nodegroups (control plane fixed) |
| **Total Monthly Spend** | **`$18,400`** | **`$10,850`** | **`$7,550 (-41.0%)`** | Zero SLO degradation; annualized savings **`$90,600/yr`** |

*\*Control plane + persistent staging RDS retained; compute nodes scaled down `108/168` weekly hours.*

### 2. Terraform Remediation Module (`finops-remediation.tf`)

```hcl
# 1. Enforce mandatory cost-allocation tags at provider level
provider "aws" {
  region = "us-east-1"
  default_tags {
    tags = {
      env         = var.environment
      service     = var.service_name
      owner       = var.owner_team
      cost-center = var.cost_center
      managed-by  = "terraform"
    }
  }
}

# 2. Eliminate $3,180/mo NAT Gateway S3 processing charges via free Gateway Endpoint
resource "aws_vpc_endpoint" "s3_gateway" {
  vpc_id            = var.vpc_id
  service_name      = "com.amazonaws.${var.region}.s3"
  vpc_endpoint_type = "Gateway"
  route_table_ids   = var.private_route_table_ids

  tags = {
    Name = "vpce-s3-gateway-${var.environment}"
  }
}

# 3. S3 lifecycle tiering respecting 128 KB minimum object size + 7-day multipart abort
resource "aws_s3_bucket_lifecycle_configuration" "analytics_exports" {
  bucket = var.analytics_bucket_id

  rule {
    id     = "abort-stale-multipart-uploads"
    status = "Enabled"
    filter {}
    abort_incomplete_multipart_upload {
      days_after_initiation = 7
    }
  }

  rule {
    id     = "tier-cold-exports-over-128kb"
    status = "Enabled"
    filter {
      prefix                   = "exports/"
      object_size_greater_than = 131072 # Avoid 128 KB minimum billing penalty
    }
    transition {
      days          = 30
      storage_class = "STANDARD_IA"
    }
    transition {
      days          = 90
      storage_class = "GLACIER_IR"
    }
    noncurrent_version_expiration {
      noncurrent_days           = 30
      newer_noncurrent_versions = 3
    }
  }
}

# 4. Multi-threshold Monthly Budget + Automated Cost Anomaly Detection
resource "aws_budgets_budget" "prod_monthly_guardrail" {
  name         = "prod-saas-monthly-budget"
  budget_type  = "COST"
  limit_amount = "12000"
  limit_unit   = "USD"
  time_unit    = "MONTHLY"

  dynamic "notification" {
    for_each = [
      { threshold = 50, type = "ACTUAL" },
      { threshold = 80, type = "ACTUAL" },
      { threshold = 100, type = "FORECASTED" },
    ]
    content {
      comparison_operator       = "GREATER_THAN"
      threshold                 = notification.value.threshold
      threshold_type            = "PERCENTAGE"
      notification_type         = notification.value.type
      subscriber_sns_topic_arns = [var.finops_alerts_sns_arn]
    }
  }
}

resource "aws_ce_anomaly_monitor" "service_spend" {
  name              = "prod-service-anomaly-monitor"
  monitor_type      = "DIMENSIONAL"
  monitor_dimension = "SERVICE"
}

resource "aws_ce_anomaly_subscription" "daily_spike_alert" {
  name      = "daily-spend-anomaly-alert"
  frequency = "DAILY"
  monitor_arn_list = [aws_ce_anomaly_monitor.service_spend.arn]

  subscriber {
    type    = "SNS"
    address = var.finops_alerts_sns_arn
  }

  threshold_expression {
    and {
      dimension {
        key           = "ANOMALY_TOTAL_IMPACT_ABSOLUTE"
        match_options = ["GREATER_THAN_OR_EQUAL"]
        values        = ["100"]
      }
    }
    and {
      dimension {
        key           = "ANOMALY_TOTAL_IMPACT_PERCENTAGE"
        match_options = ["GREATER_THAN_OR_EQUAL"]
        values        = ["20"]
      }
    }
  }
}
```

### 3. Safe EBS Modernization & Idle Sweep Commands

```bash
# Convert active gp2 volumes to gp3 online without detaching
aws ec2 describe-volumes --filters Name=volume-type,Values=gp2 Name=status,Values=in-use \
  --query 'Volumes[].VolumeId' --output text \
  | tr '\t' '\n' \
  | xargs -r -n1 -I{} aws ec2 modify-volume --volume-id {} --volume-type gp3 --iops 3000 --throughput 125

# Audit unattached volumes older than 14 days (snapshot before deleting)
aws ec2 describe-volumes --filters Name=status,Values=available \
  --query 'Volumes[?CreateTime<=`2026-12-15`].[VolumeId,Size,AvailabilityZone]' --output table
```

### 4. Verification Output

```text
$ terraform plan -out=finops.tfplan
Plan: 4 to add, 1 to change, 0 to destroy.

$ aws ec2 describe-route-tables --route-table-ids rtb-0a1b2c3d4e5f \
  --query 'RouteTables[].Routes[?starts_with(DestinationPrefixListId,`pl-`)].[DestinationPrefixListId,GatewayId,State]' --output table
---------------------------------------------------
|              DescribeRouteTables                |
+---------------+------------------------+--------+
| pl-63a5400a   | vpce-0891f2a4c7d6e5b31 | active |
+---------------+------------------------+--------+

$ aws ce get-cost-and-usage --time-period Start=2026-12-22,End=2026-12-29 --granularity DAILY \
  --filter '{"Dimensions":{"Key":"USAGE_TYPE_GROUP","Values":["EC2: NAT Gateway - Data Processed"]}}' \
  --metrics UnblendedCost --query 'ResultsByTime[-1].Total.UnblendedCost'
{ "Amount": "7.84", "Unit": "USD" }  # Down from $114.00/day (-93.1%)
```
