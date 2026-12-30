# Worked Example: Isolated Production RDS Root Stack in OpenTofu

## Input Request

> Provision a production PostgreSQL RDS instance in `us-east-1` using OpenTofu (`>= 1.10`) with encrypted remote S3 state + native state locking, client-side state encryption via KMS, pinned providers and modules, deletion protection, zero plaintext credentials in HCL/state, and a CI plan-out + drift detection pipeline.

## Frontier-Grade Output

### 1. Versions, Encrypted Backend & Client-Side State Encryption (`envs/prod/20-data/versions.tf`)

```hcl
terraform {
  required_version = ">= 1.10.0, < 1.11.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.84.0"
    }
  }

  backend "s3" {
    bucket       = "acme-tfstate-prod-us-east-1"
    key          = "prod/20-data/terraform.tfstate"
    region       = "us-east-1"
    encrypt      = true
    kms_key_id   = "arn:aws:kms:us-east-1:111122223333:alias/tfstate-prod"
    use_lockfile = true
  }

  encryption {
    key_provider "aws_kms" "state_key" {
      kms_key_id = "arn:aws:kms:us-east-1:111122223333:alias/tfstate-prod"
      region     = "us-east-1"
    }
    method "aes_gcm" "default" {
      keys = key_provider.aws_kms.state_key
    }
    state {
      method   = method.aes_gcm.default
      enforced = true
    }
    plan {
      method   = method.aes_gcm.default
      enforced = true
    }
  }
}

provider "aws" {
  region = "us-east-1"
  default_tags {
    tags = {
      Environment = "prod"
      Stack       = "20-data"
      ManagedBy   = "opentofu"
    }
  }
}
```

### 2. Blast-Radius-Isolated RDS Configuration (`envs/prod/20-data/main.tf`)

```hcl
data "terraform_remote_state" "network" {
  backend = "s3"
  config = {
    bucket = "acme-tfstate-prod-us-east-1"
    key    = "prod/10-network/terraform.tfstate"
    region = "us-east-1"
  }
}

module "ledger_postgres" {
  source  = "terraform-aws-modules/rds/aws"
  version = "6.10.0"

  identifier     = "acme-prod-ledger-pg"
  engine         = "postgres"
  engine_version = "16.6"
  family         = "postgres16"
  instance_class = "db.r6g.large"

  allocated_storage     = 100
  max_allocated_storage = 500
  storage_encrypted     = true
  kms_key_id            = data.terraform_remote_state.network.outputs.data_kms_key_arn

  db_name                     = "ledger"
  username                    = "ledger_admin"
  manage_master_user_password = true

  multi_az                = true
  publicly_accessible     = false
  deletion_protection     = true
  skip_final_snapshot     = false
  final_snapshot_identifier_prefix = "acme-prod-ledger-final"
  backup_retention_period = 35
  backup_window           = "03:00-04:00"
  maintenance_window      = "Sun:04:30-Sun:05:30"

  db_subnet_group_name   = data.terraform_remote_state.network.outputs.db_subnet_group_name
  vpc_security_group_ids = [data.terraform_remote_state.network.outputs.rds_sg_id]

  parameters = [
    { name = "rds.force_ssl", value = "1", apply_method = "pending-reboot" },
    { name = "log_min_duration_statement", value = "500", apply_method = "immediate" }
  ]
}

resource "aws_ssm_parameter" "ledger_endpoint" {
  name  = "/prod/ledger/db_endpoint"
  type  = "String"
  value = module.ledger_postgres.db_instance_endpoint

  lifecycle {
    prevent_destroy = true
  }
}
```

### 3. Plan-Out Verification, Destructive Guard & Drift Commands

```bash
# Multi-platform lockfile hygiene (run when upgrading providers)
tofu providers lock -platform=linux_amd64 -platform=darwin_arm64

# Stage 1: Static + security checks (no AWS creds needed)
tofu fmt -check -recursive -diff envs/prod/20-data
tofu validate
trivy config --severity HIGH,CRITICAL --exit-code 1 envs/prod/20-data

# Stage 2: Locked saved plan artifact
tofu plan -input=false -lock-timeout=5m -out=tfplan.bin
# Plan: 8 to add, 0 to change, 0 to destroy.
# Saved the plan to: tfplan.bin

# Stage 3: Inspect destructive actions mechanically before approval
tofu show -json tfplan.bin | jq -r '.resource_changes[] | select(.change.actions | index("delete")) | .address'
# (empty output — zero deletions)

# Stage 4: Apply exact reviewed artifact (never unreviewed auto-approve)
tofu apply -input=false -lock-timeout=5m tfplan.bin
# Apply complete! Resources: 8 added, 0 changed, 0 destroyed.

# Scheduled read-only drift audit (cron job)
tofu plan -refresh-only -detailed-exitcode -input=false -lock-timeout=3m
# Exit code 0 -> No drift | Exit code 2 -> Trigger drift alert issue
```
