---
name: ops-terraform-opentofu-iac
category: 10-devops-cloud
tags: [terraform, opentofu, iac, state-locking, drift-detection]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces blast-radius-isolated Terraform and OpenTofu Infrastructure-as-Code
  with encrypted locked remote state, pinned provider and module version
  constraints, saved plan-out review gates, and scheduled drift reconciliation.
  Use when authoring Terraform or OpenTofu HCL root stacks and reusable modules,
  configuring encrypted remote state backends with locking, pinning semver
  provider constraints, isolating environment state boundaries, executing
  plan-out apply workflows, or running drift detection. Do not use when authoring
  Kubernetes workload manifests (use ops-kubernetes-probes-manifests), designing
  granular AWS/GCP/Azure IAM permission sets or OIDC trust policies (use
  ops-cloud-iam-least-privilege), tuning cloud cost FinOps budgets (use
  ops-finops-cost-optimization), building Dockerfiles (use
  ops-docker-multistage-hardening), rotating credentials in Vault (use
  ops-secrets-rotation-vault), or orchestrating canary rollouts (use
  ops-zero-downtime-deployments).
---

# Safe Terraform & OpenTofu Infrastructure-as-Code

Deliver reproducible, auditable cloud infrastructure where concurrent runs cannot corrupt state, provider upgrades cannot silently mutate resources, and production blast radii stay cleanly segmented.

## Pre-Flight Inspection Gate

Audit repository state and backend topology prior to modifying HCL:

1. **Inventory State Topology & Lock Mechanism**: Inspect `backend` blocks (`s3` with native `use_lockfile = true` / DynamoDB, `gcs`, `azurerm`), KMS encryption keys, bucket versioning, and whether prod/staging/shared networking live in isolated state files.
2. **Audit Constraints & Lockfile Integrity**: Verify `required_version`, `required_providers`, `.terraform.lock.hcl` presence in Git, and every `module` source pin (immutable Git commit SHA or exact registry version).
3. **Inspect Lifecycle & Stateful Resources**: Identify databases, KMS keys, S3 buckets, and VPCs requiring `prevent_destroy = true`, `create_before_destroy = true`, or explicit `moved`/`import` blocks before refactoring resource addresses.

## Deterministic Execution Protocol

Execute changes through this locked pipeline (reference [references/terraform-state-locking-drift-playbook.md](references/terraform-state-locking-drift-playbook.md)):

1. **Isolate Blast Radius by Directory & State File**:
   - Separate environments (`dev`, `staging`, `prod`) and change frequencies (`00-bootstrap`, `10-network`, `20-data`, `30-compute`) into distinct root directories with independent remote state keys—avoid overloading mutable CLI workspaces (`terraform workspace`) as the sole boundary between dev and prod.
   - Exchange cross-stack values via `terraform_remote_state` (read-only IAM role) or SSM/Secret/Data lookups rather than merging unrelated tiers into a monolithic state.
2. **Harden Remote State & Provider Pinning**:
   - Enforce server-side encryption (`encrypt = true` + KMS CMK), bucket versioning, public-access block, and active state locking (`use_lockfile = true` on Terraform >= 1.10 / OpenTofu >= 1.10 or DynamoDB lock table on earlier engines).
   - Pin `required_version` and every provider using pessimistic minor constraints (`~> 5.82.0`) and commit `.terraform.lock.hcl` with multi-platform hashes (`providers lock -platform=linux_amd64 -platform=darwin_arm64`).
   - Pin remote modules to exact versions (`version = "5.16.0"`) or full 40-character Git commit SHAs—never `?ref=main` or open `>=` ranges.
3. **Enforce Two-Stage Saved Plan (`plan -out`) Gates**:
   - Format, validate, and lint locally/CI (`fmt -check -recursive`, `validate`, `tflint`, `checkov`/`trivy config`).
   - Generate an immutable binary plan artifact: `tofu plan -input=false -lock-timeout=5m -out=tfplan.bin`.
   - Inspect summary counts (`to add`, `to change`, `to destroy`) and JSON diff (`tofu show -json tfplan.bin`); fail CI automatically if unexpected `delete` or `replace` actions hit stateful resources.
   - Apply **only** the reviewed plan artifact: `tofu apply -input=false -lock-timeout=5m tfplan.bin`—never run blind `apply -auto-approve` against an unreviewed working tree.
4. **Refactor Safely & Detect Out-of-Band Drift**:
   - Use declarative `moved {}`, `import {}`, and `removed {}` blocks instead of manual `state mv`/`state rm` CLI mutations so refactors are code-reviewed and repeatable across environments.
   - Run scheduled read-only drift checks (`tofu plan -detailed-exitcode -refresh-only`) on a cron schedule; exit code `2` pages/opens a drift ticket before the next deployment compounds manual console edits.

## Quantitative & Structural Guardrails

- **Zero Local State**: 0 `.tfstate` or `.tfstate.backup` files committed to Git; `.gitignore` blocks `*.tfstate*` and `*.tfvars` holding sensitive inputs.
- **100% Pinned Versions**: Every root stack pins engine `required_version`, every provider uses `~> X.Y` (with `.terraform.lock.hcl` tracked), and every module pins an exact version or 40-char commit SHA.
- **Mandatory Lock & Encryption**: Remote backend enforces TLS + at-rest KMS encryption, object versioning (`>= 30` day retention), and lock timeout `>= 3m`.
- **Stateful Deletion Shield**: 100% of RDS/CloudSQL instances, KMS keys, and durable object buckets declare `lifecycle { prevent_destroy = true }`.
- **Saved Plan Fidelity**: 100% of CI/CD production applies consume a signed/artifacted `plan -out` file generated from the exact approved commit SHA.
- **Bounded Stack Size**: Keep single state files under `<= 250` managed resources so `plan` refreshes finish in `< 90s` and failure blast radius remains narrow.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Running `terraform apply -auto-approve` in production without an inspected `plan -out` file from the same commit.
- **Strictly Forbidden**: Referencing mutable Git branches (`?ref=main` or `?ref=master`) in `module.source` or leaving provider versions unconstrained.
- **Strictly Forbidden**: Storing secrets, DB passwords, or TLS private keys in plaintext `.tfvars` files or unmasked `output` blocks (omit `sensitive = true` or better: generate/fetch via cloud secret manager ephemeral/data references).
- **Strictly Forbidden**: Sharing one remote state file across `prod` and `staging` or bypassing state locks with `-lock=false` during concurrent incidents.
- **Strictly Forbidden**: Editing state JSON by hand or running destructive `terraform destroy` against shared network/data roots without a documented state backup snapshot.

## Progressive References & Worked Example

- State backend security matrix, lockfile mechanics, `moved`/`import` blocks & drift exit codes: [references/terraform-state-locking-drift-playbook.md](references/terraform-state-locking-drift-playbook.md)
- Complete blast-radius-isolated OpenTofu RDS/VPC root stack, CI plan-out workflow & drift check: [examples/isolated-vpc-rds-opentofu-stack.md](examples/isolated-vpc-rds-opentofu-stack.md)
