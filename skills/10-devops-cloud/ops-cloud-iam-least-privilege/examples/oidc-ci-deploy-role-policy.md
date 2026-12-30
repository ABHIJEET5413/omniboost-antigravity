# Worked Example: Keyless GitHub OIDC -> AWS ECS Deploy Role & Boundary

## Input Request

> Replace our static AWS CI access keys (currently attached to `AdministratorAccess`) with a keyless GitHub Actions OIDC role scoped strictly to deploying `checkout-api` to ECS cluster `prod-cluster` in `us-east-1` (`account 111122223333`) from the protected GitHub `prod` environment of `acme/checkout-service`. Include a permission boundary preventing IAM escalation and verify with positive/negative IAM Policy Simulator checks.

## Frontier-Grade Output

### 1. OIDC Trust Policy (`iam/trust-policy.json`)

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "AllowGitHubProdEnvironmentOIDC",
      "Effect": "Allow",
      "Principal": {
        "Federated": "arn:aws:iam::111122223333:oidc-provider/token.actions.githubusercontent.com"
      },
      "Action": "sts:AssumeRoleWithWebIdentity",
      "Condition": {
        "StringEquals": {
          "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
          "token.actions.githubusercontent.com:sub": "repo:acme/checkout-service:environment:prod"
        }
      }
    }
  ]
}
```

### 2. Least-Privilege Identity Policy (`iam/deploy-policy.json`)

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "EcrAuthTokenOnly",
      "Effect": "Allow",
      "Action": ["ecr:GetAuthorizationToken"],
      "Resource": "*",
      "Condition": {
        "StringEquals": { "aws:RequestedRegion": "us-east-1" }
      }
    },
    {
      "Sid": "PushCheckoutImageToSingleRepo",
      "Effect": "Allow",
      "Action": [
        "ecr:BatchCheckLayerAvailability",
        "ecr:CompleteLayerUpload",
        "ecr:InitiateLayerUpload",
        "ecr:PutImage",
        "ecr:UploadLayerPart",
        "ecr:BatchGetImage"
      ],
      "Resource": "arn:aws:ecr:us-east-1:111122223333:repository/acme/checkout-api"
    },
    {
      "Sid": "RegisterAndDeploySingleEcsService",
      "Effect": "Allow",
      "Action": [
        "ecs:DescribeServices",
        "ecs:UpdateService"
      ],
      "Resource": "arn:aws:ecs:us-east-1:111122223333:service/prod-cluster/checkout-api"
    },
    {
      "Sid": "RegisterCheckoutTaskDefinition",
      "Effect": "Allow",
      "Action": [
        "ecs:RegisterTaskDefinition",
        "ecs:DescribeTaskDefinition"
      ],
      "Resource": "arn:aws:ecs:us-east-1:111122223333:task-definition/checkout-api:*"
    },
    {
      "Sid": "PassOnlyCheckoutTaskRolesToEcs",
      "Effect": "Allow",
      "Action": ["iam:PassRole"],
      "Resource": [
        "arn:aws:iam::111122223333:role/checkout-api-ecs-exec-role",
        "arn:aws:iam::111122223333:role/checkout-api-ecs-task-role"
      ],
      "Condition": {
        "StringEquals": {
          "iam:PassedToService": "ecs-tasks.amazonaws.com"
        }
      }
    }
  ]
}
```

### 3. CI Permission Boundary (`iam/ci-boundary.json`)

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "AllowOnlyDeploySurfaceInUsEast1",
      "Effect": "Allow",
      "Action": ["ecr:*", "ecs:*", "iam:PassRole"],
      "Resource": "*",
      "Condition": {
        "StringEquals": { "aws:RequestedRegion": "us-east-1" }
      }
    },
    {
      "Sid": "DenyAllIamMutationsAndBoundaryTampering",
      "Effect": "Deny",
      "Action": [
        "iam:Create*",
        "iam:Put*",
        "iam:Attach*",
        "iam:Delete*",
        "iam:Update*"
      ],
      "Resource": "*"
    }
  ]
}
```

### 4. Role Creation (`MaxSessionDuration: 1800s`) & Simulator Verification

```bash
aws iam create-role \
  --role-name github-deploy-checkout-prod \
  --max-session-duration 1800 \
  --assume-role-policy-document file://iam/trust-policy.json \
  --permissions-boundary arn:aws:iam::111122223333:policy/ci-deploy-boundary

aws accessanalyzer validate-policy \
  --policy-type IDENTITY_POLICY \
  --policy-document file://iam/deploy-policy.json
# { "findings": [] }

# Positive checks (must be allowed)
aws iam simulate-custom-policy \
  --policy-input-list file://iam/deploy-policy.json \
  --permissions-boundary-policy-input-list file://iam/ci-boundary.json \
  --action-names ecs:UpdateService ecr:PutImage \
  --resource-arns arn:aws:ecs:us-east-1:111122223333:service/prod-cluster/checkout-api \
                  arn:aws:ecr:us-east-1:111122223333:repository/acme/checkout-api \
  --context-entries ContextKeyName=aws:RequestedRegion,ContextKeyValues=us-east-1,ContextKeyType=string \
  --query 'EvaluationResults[].{Action:EvalActionName,Resource:EvalResourceName,Decision:EvalDecision}' \
  --output table
# | Action            | Resource                                    | Decision |
# | ecs:UpdateService | ...:service/prod-cluster/checkout-api       | allowed  |
# | ecr:PutImage      | ...:repository/acme/checkout-api            | allowed  |

# Negative checks (must be denied — other service + IAM escalation)
aws iam simulate-custom-policy \
  --policy-input-list file://iam/deploy-policy.json \
  --permissions-boundary-policy-input-list file://iam/ci-boundary.json \
  --action-names ecs:UpdateService iam:CreateAccessKey iam:PassRole \
  --resource-arns arn:aws:ecs:us-east-1:111122223333:service/prod-cluster/billing-api \
                  arn:aws:iam::111122223333:role/AdminRole \
  --query 'EvaluationResults[].{Action:EvalActionName,Resource:EvalResourceName,Decision:EvalDecision}' \
  --output table
# | Action              | Resource                              | Decision     |
# | ecs:UpdateService   | ...:service/prod-cluster/billing-api  | implicitDeny |
# | iam:CreateAccessKey | ...:role/AdminRole                    | explicitDeny |
# | iam:PassRole        | ...:role/AdminRole                    | implicitDeny |
```
