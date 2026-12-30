# Terraform & OpenTofu State, Locking, Pinning & Drift Playbook

## 1. Remote Backend Security & Locking Matrix

| Cloud Backend | Encryption at Rest | Locking Mechanism | Versioning / Recovery | Minimum Hardening Flags |
| --- | --- | --- | --- | --- |
| AWS S3 (`s3`) | SSE-KMS CMK (`kms_key_id`, `encrypt = true`) | S3 native `use_lockfile = true` (TF/Tofu >= 1.10) or `dynamodb_table` (`LockID` S) | S3 bucket versioning + 90d noncurrent expiration | `block_public_acls = true`, TLS-only bucket policy (`aws:SecureTransport`) |
| GCP GCS (`gcs`) | CMEK (`encryption_key` / bucket KMS) | Built-in GCS object generation precondition locks | Object versioning + soft delete (`>= 14d`) | Uniform bucket-level access, PAP enforced |
| Azure Storage (`azurerm`) | CMK via Key Vault + HTTPS only | Built-in Azure Blob Lease locking | Blob soft delete + container versioning | `use_oidc = true`, `min_tls_version = "TLS1_2"` |
| OpenTofu State Encryption | Client-side AES-GCM via AWS KMS / GCP KMS / OpenBao `encryption {}` block | Combined with backend lock | Encrypted prior to backend upload | Protects sensitive attributes even from bucket read-only admins |

## 2. Blast-Radius Directory Layout (Preferred Over CLI Workspaces)

```text
infra/
├── modules/                        # Pure reusable modules (zero backend blocks)
│   ├── vpc-baseline/
│   └── postgres-cluster/
└── envs/
    ├── staging/
    │   ├── 10-network/             # state key: staging/10-network/terraform.tfstate
    │   └── 20-data/                # state key: staging/20-data/terraform.tfstate
    └── prod/
        ├── 10-network/             # state key: prod/10-network/terraform.tfstate
        ├── 20-data/                # state key: prod/20-data/terraform.tfstate
        └── 30-eks-workloads/       # state key: prod/30-eks-workloads/terraform.tfstate
```

### Why Separate Directories Beat Shared Workspaces for Prod/Dev
1. **IAM Isolation**: Production CI role grants `s3:GetObject`/`PutObject` strictly on prefix `prod/*`; staging role cannot read or lock prod state.
2. **Version Promotion**: Staging upgrades provider or module versions first; prod upgrades only after staging passes soak testing.
3. **Failure Containment**: A bad change in `30-eks-workloads` cannot accidentally plan destructive diffs on `20-data` RDS clusters.

## 3. Declarative State Refactoring Blocks (TF >= 1.5 / OpenTofu >= 1.6)

| Operation | Legacy Imperative CLI (Fragile) | Declarative HCL Block (Code-Reviewed & Repeatable) |
| --- | --- | --- |
| Rename resource/module | `terraform state mv a b` | `moved { from = aws_s3_bucket.logs  to = module.audit.aws_s3_bucket.logs }` |
| Adopt existing cloud object | `terraform import aws_kms_key.k id` | `import { to = aws_kms_key.state  id = "arn:aws:kms:us-east-1:123456789012:key/..." }` |
| Detach without deleting cloud object | `terraform state rm aws_iam_role.legacy` | `removed { from = aws_iam_role.legacy  lifecycle { destroy = false } }` |
| Validate preconditions pre-apply | Manual review | `lifecycle { precondition { condition = var.backup_retention_days >= 14  error_message = "..." } }` |

## 4. Plan-Out Inspection & Automated Policy Gate

| Command / Check | Purpose | Pass Condition |
| --- | --- | --- |
| `tofu fmt -check -recursive -diff` | Canonical formatting | Exit `0` |
| `tofu init -backend=false && tofu validate` | Syntax & type checking without credentials | Exit `0` |
| `tflint --recursive` | Provider-aware lint (invalid instance types, missing pins) | Exit `0` |
| `trivy config --severity HIGH,CRITICAL --exit-code 1 .` | IaC misconfiguration scan (public S3, unencrypted EBS/RDS) | Exit `0` |
| `tofu plan -input=false -lock-timeout=5m -out=tfplan.bin` | Freeze exact diff against locked remote state | Exit `0` |
| `tofu show -json tfplan.bin \| jq '[.resource_changes[] \| select(.change.actions \| index("delete")) \| .address]'` | Enumerate every destructive replacement/deletion before human approval | `[]` or explicitly approved ticket |

## 5. Drift Detection Exit-Code Semantics

Run `tofu plan -refresh-only -detailed-exitcode -input=false -lock-timeout=3m`:
- **Exit `0`**: Real cloud configuration matches state cleanly; no drift.
- **Exit `1`**: Execution error (auth expiry, lock timeout, provider API error) — alert platform engineering.
- **Exit `2`**: Out-of-band drift detected — serialize JSON diff, open high-priority drift issue, and reconcile via PR (either codify the emergency console fix in HCL or re-apply desired HCL state). Never silently overwrite undocumented console fixes without confirming incident context.
