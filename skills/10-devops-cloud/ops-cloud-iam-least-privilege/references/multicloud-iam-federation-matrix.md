# Multi-Cloud IAM Federation, Escalation Defense & Verification Matrix

## 1. Cross-Cloud Workload Identity Comparison

| Dimension | AWS IAM | GCP IAM | Azure RBAC / Entra ID |
| --- | --- | --- | --- |
| Compute Workload Identity | EKS Pod Identity / IRSA / EC2 IMDSv2 Instance Profile | GKE Workload Identity Federation / Compute Service Account | User-Assigned Managed Identity (UAMI) |
| CI/CD Keyless Auth | IAM OIDC Identity Provider (`sts:AssumeRoleWithWebIdentity`) | Workload Identity Pool + OIDC Provider (`sts.googleapis.com`) | App Registration Federated Identity Credential |
| Required Exact Subject Claim | `token.actions.githubusercontent.com:sub = repo:org/app:environment:prod` | `assertion.sub == 'repo:org/app:environment:prod'` + `attribute_condition` | `subject = repo:org/app:environment:prod` + `audience = api://AzureADTokenExchange` |
| Max Guardrail Ceiling | AWS Organizations SCP + IAM Permission Boundary | Organization Policy + IAM Deny Policy (`v2`) | Management Group Azure Policy + Deny Assignments |
| Automated Policy Verifier | `aws accessanalyzer validate-policy` + `aws iam simulate-custom-policy` | `gcloud policy-troubleshoot iam` + IAM Recommender | `az rest` Check Access API + Privileged Identity Management |

## 2. High-Risk Privilege-Escalation Primitives to Block

| Cloud | Dangerous Action / Role | Escalation Path | Mandatory Mitigation |
| --- | --- | --- | --- |
| AWS | `iam:PassRole` + `ecs:RunTask` / `lambda:CreateFunction` | Pass a higher-privilege execution role to a new container/function | Pin exact target role ARN + `Condition: { StringEquals: { "iam:PassedToService": "ecs-tasks.amazonaws.com" } }` |
| AWS | `iam:CreatePolicyVersion` / `iam:PutRolePolicy` | Overwrite own inline policy with `*:*` | Deny `iam:*` mutators in Permission Boundary unless target role carries boundary |
| AWS | `iam:UpdateAssumeRolePolicy` | Alter an admin role's trust policy to allow self-assumption | Restrict exclusively to dedicated identity-governance pipeline |
| GCP | `iam.serviceAccounts.getAccessToken` / `actAs` at project level | Mint OAuth token for privileged default Compute/Editor SA | Grant `roles/iam.serviceAccountTokenCreator` only on single target SA resource |
| Azure | `Microsoft.Authorization/roleAssignments/write` | Assign `Owner` to self on subscription | Scope custom role via ABAC `Condition` limiting assignable role definition GUIDs |

## 3. AWS Policy Evaluation Precedence (Mental Model)

Effective decision for any non-root API call evaluates strictly in order:
1. **Explicit Deny** anywhere (SCP, Resource Policy, Permission Boundary, Session Policy, Identity Policy) -> **DENY** (wins unconditionally).
2. **Organizations SCP** must allow (for member accounts).
3. **Resource-Based Policy** (for same-account S3/KMS/SQS, explicit Allow can satisfy identity check; cross-account requires BOTH identity Allow and resource Allow).
4. **IAM Permission Boundary** (if attached) must allow.
5. **Session Policy** (if passed during `AssumeRole`) must allow.
6. **Identity-Based Policy** must explicitly allow -> otherwise **Implicit DENY**.

## 4. Mandatory Condition Keys Checklist

- **Transport Security**: `"Bool": { "aws:SecureTransport": "true" }` on all S3 bucket policies and SQS/SNS resource policies.
- **Region Guardrail**: `"StringEquals": { "aws:RequestedRegion": ["us-east-1", "us-west-2"] }` to block shadow crypto-mining or exfiltration buckets in unmonitored regions.
- **Confused Deputy Prevention**: Include `"aws:SourceAccount"` and `"aws:SourceArn"` on every service-principal trust policy (CloudTrail, SNS, EventBridge, Lambda triggers).
- **KMS ViaService Lock**: Pair `"kms:Decrypt"` / `"kms:GenerateDataKey"` with `"StringEquals": { "kms:ViaService": "s3.us-east-1.amazonaws.com" }` so compromised credentials cannot decrypt arbitrary ciphertexts outside the intended AWS service.

## 5. Verification CLI Playbook

```bash
# 1. Lint & security-check IAM JSON document via IAM Access Analyzer
aws accessanalyzer validate-policy \
  --policy-type IDENTITY_POLICY \
  --policy-document file://iam/deploy-policy.json \
  --query 'findings[?findingType==`ERROR` || findingType==`SECURITY_WARNING`]'

# 2. Positive & negative simulation against custom policy + boundary
aws iam simulate-custom-policy \
  --policy-input-list file://iam/deploy-policy.json \
  --permissions-boundary-policy-input-list file://iam/ci-boundary.json \
  --action-names ecs:UpdateService iam:PassRole s3:DeleteBucket iam:CreateAccessKey \
  --resource-arns arn:aws:ecs:us-east-1:111122223333:service/prod-cluster/checkout-api \
  --query 'EvaluationResults[].{Action:EvalActionName,Decision:EvalDecision}' \
  --output table
```
