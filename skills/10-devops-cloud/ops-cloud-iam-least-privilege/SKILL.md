---
name: ops-cloud-iam-least-privilege
category: 10-devops-cloud
tags: [iam, least-privilege, oidc-federation, aws-iam, azure-rbac]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Engineers least-privilege cloud identity policies across AWS IAM, GCP IAM,
  and Azure RBAC with exact action and resource ARN scoping, OIDC federated
  short-lived credentials, permission boundaries, and policy simulator checks.
  Use when authoring AWS IAM JSON policies, GCP custom roles, or Azure RBAC
  definitions, replacing static access keys with OIDC workload identity
  (IRSA, GitHub OIDC, Workload Identity Federation), enforcing permission
  boundaries or SCPs, or verifying access via IAM Policy Simulator. Do not use
  when designing Terraform remote state backends or module layouts (use
  ops-terraform-opentofu-iac), rotating application secrets in Vault or Secrets
  Manager (use ops-secrets-rotation-vault), hardening Kubernetes pod security
  contexts (use ops-kubernetes-probes-manifests), writing application-layer
  RBAC middleware (use be-auth-rbac-abac), or performing full-stack cloud
  posture scans (use sec-container-cloud-posture).
---

# Cloud IAM & RBAC Least-Privilege Engineering

Eliminate over-privileged identities, static cloud keys, and privilege-escalation paths across AWS IAM, GCP IAM, and Azure RBAC by binding every principal to exact actions, explicit resource identifiers, short-lived OIDC federation, and hard permission boundaries.

## Pre-Flight Inspection Gate

Audit identity topology and caller intent before drafting any policy document:

1. **Map Principal & Execution Context**: Identify who assumes the identity (CI pipeline, Kubernetes pod via IRSA/WIF, serverless function, human break-glass admin), target account/project/subscription IDs, and required session TTL (`<= 1h` for CI/workloads).
2. **Inventory Exact API Operations**: Collect the minimal API call list from CloudTrail, GCP Audit Logs, Azure Activity Logs, or SDK source calls—split read-only (`Get*`, `List*`) from mutating (`Put*`, `Create*`, `Delete*`) statements.
3. **Inspect Guardrail Hierarchy**: Verify active AWS Organizations SCPs, IAM Permission Boundaries, GCP Organization Policies, or Azure Management Group Deny Assignments that intersect with effective permissions.

## Deterministic Execution Protocol

Execute this 5-step policy workflow (consult [references/multicloud-iam-federation-matrix.md](references/multicloud-iam-federation-matrix.md) for cross-cloud OIDC claims and escalation traps):

1. **Replace Long-Lived Keys with OIDC Federated Workload Identity**:
   - Configure short-lived token exchange: AWS IAM OIDC Provider (`sts:AssumeRoleWithWebIdentity` / EKS Pod Identity), GCP Workload Identity Federation (WIF), or Azure Managed Identity / Federated Credentials.
   - Lock trust-policy conditions tightly: enforce exact `sub` claim matching (`repo:org/repo:environment:prod`, exact Kubernetes `namespace:serviceaccount`) and `aud` match—never wildcard `repo:org/*` for production roles.
2. **Scope Every Statement to Exact Actions & Resource Identifiers**:
   - Enumerate concrete actions (`s3:GetObject`, `s3:PutObject`, `kms:Decrypt`) and exact resource ARNs/URIs (`arn:aws:s3:::acme-artifacts-prod/releases/*`), avoiding `Action: "*"` and `Resource: "*"` except for cloud actions that physically do not support resource-level permissions (document each exception inline).
   - Separate bucket-level ARNs (`arn:aws:s3:::bucket`) from object-level ARNs (`arn:aws:s3:::bucket/*`) so policies neither fail silently nor over-grant.
3. **Attach Conditions & Escalation Guards**:
   - Bind `aws:ResourceTag`, `aws:RequestedRegion`, `aws:PrincipalOrgID`, `aws:SecureTransport: true`, and `iam:PassedToService` whenever granting `iam:PassRole`.
   - Apply IAM Permission Boundaries on all developer-created or CI-created roles so no automation can mint an administrator role or detach its own boundary.
4. **Block Known Privilege-Escalation Primitives**:
   - Never grant unconstrained `iam:PassRole`, `iam:PutRolePolicy`, `iam:AttachRolePolicy`, `iam:UpdateAssumeRolePolicy`, `sts:AssumeRole` on `*`, GCP `iam.serviceAccounts.actAs` at project scope, or Azure `Owner`/`User Access Administrator` to workload identities.
5. **Prove Policy Bounds Mechanically**:
   - Validate syntax and security warnings via `aws accessanalyzer validate-policy --policy-type IDENTITY_POLICY`, then execute positive AND negative assertions via `aws iam simulate-custom-policy` (or GCP Policy Troubleshooter / Azure `az role assignment list` + What-If tests).

## Quantitative & Structural Guardrails

- **Zero Wildcard Admin Statements**: 0 occurrences of `"Action": "*"` or `"Action": "*:*"` paired with `"Resource": "*"` across workload and CI policies.
- **Zero Static Workload Credentials**: 0 long-lived IAM User access keys, GCP JSON service account key files, or Azure Service Principal client secrets for CI/CD or compute workloads.
- **Short-Lived Session Ceiling**: OIDC assumed role `MaxSessionDuration <= 3600s` (1 hour) for CI/CD deploy roles; human elevated sessions `<= 4h` with MFA enforced.
- **Mandatory `PassRole` Scoping**: 100% of `iam:PassRole` statements restrict both explicit target role ARN(s) AND `Condition.StringEquals."iam:PassedToService"`.
- **Dual-Polarity Simulator Proof**: Every policy PR includes at least 2 positive (`allowed`) and 2 negative (`implicitDeny`/`explicitDeny`) simulator assertions proving least-privilege boundaries.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Issuing static AWS IAM User keys, GCP downloadable JSON keys, or Azure client secrets when OIDC federation or Managed Identity is available.
- **Strictly Forbidden**: Using wildcard OIDC trust subjects (`repo:org/*:*` or `system:serviceaccount:*:*`), which lets any branch or compromised dev namespace assume production roles.
- **Strictly Forbidden**: Attaching broad managed policies (`AdministratorAccess`, `PowerUserAccess`, GCP `roles/editor`, Azure `Contributor` at subscription root) to application services or CI pipelines.
- **Strictly Forbidden**: Granting `iam:PassRole` on `Resource: "*"` without `iam:PassedToService` restriction (enables instant lateral privilege escalation via Lambda/EC2/ECS task creation).
- **Strictly Forbidden**: Shipping IAM policy changes without running Access Analyzer validation and negative deny simulations.

## Progressive References & Worked Example

- Cross-cloud OIDC trust claims, privilege-escalation primitives & Policy Simulator playbook: [references/multicloud-iam-federation-matrix.md](references/multicloud-iam-federation-matrix.md)
- Complete GitHub OIDC -> AWS deploy role with permission boundary, trust policy & simulator output: [examples/oidc-ci-deploy-role-policy.md](examples/oidc-ci-deploy-role-policy.md)
