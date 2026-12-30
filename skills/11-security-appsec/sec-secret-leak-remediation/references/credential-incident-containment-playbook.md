# Credential Incident Containment, Forensics & Prevention Playbook

Use this reference during active credential exposure incidents and when deploying permanent secret-prevention gates across developer workstations and CI pipelines.

## 1. Mandatory Revoke-Before-Purge Sequence

```mermaid
sequenceDiagram
    participant Dev as Responder
    participant Vault as Secret Manager / Provider
    participant Logs as Cloud Audit Logs
    participant Git as Remote Git Host
    participant CI as CI & Artifact Caches

    Dev->>Vault: 1. Issue replacement credential & deploy to runtime
    Vault-->>Dev: Runtime health check 200 OK
    Dev->>Vault: 2. Revoke / delete exposed credential immediately
    Vault-->>Dev: Old credential returns 401/403
    Dev->>Logs: 3. Query [exposure_utc - 1h .. revocation_utc + 15m]
    Logs-->>Dev: Blast-radius report (zero or confirmed abuse)
    Dev->>Git: 4. Scrub bare mirror via git filter-repo & force-push
    Dev->>Git: 5. Delete PR refs & request cache purge (if public)
    Dev->>CI: 6. Delete leaked CI logs, caches & container digests
    Dev->>Git: 7. Enable gitleaks pre-commit, CI gate & Push Protection
```

## 2. Provider-Specific Revocation & Blast-Radius Forensics

| Provider / Secret Type | Immediate Revocation Action | Forensic Log Query Window | Secondary Persistence Check |
| --- | --- | --- | --- |
| **AWS IAM Access Key** | `aws iam update-access-key --status Inactive`, then `delete-access-key` | CloudTrail `lookup-events --lookup-attributes AttributeKey=AccessKeyId,AttributeValue=<KEY_ID>` | Check `CreateAccessKey`, `CreateUser`, `AttachRolePolicy`, `AssumeRole` STS sessions |
| **GCP Service Account Key** | `gcloud iam service-accounts keys delete <KEY_ID> --iam-account=<SA>` | Cloud Logging filter `protoPayload.authenticationInfo.serviceAccountKeyName` | Inspect newly minted OAuth tokens (valid up to 60m) and IAM policy bindings |
| **GitHub PAT / Fine-Grained Token** | Revoke in GitHub Settings or Organization PAT Admin API | GitHub Org Audit Log (`actor` + `action:git.*` / `oauth_access.*`) | Check added SSH keys, deploy keys, workflow edits, and repository secrets |
| **PostgreSQL / RDS Credentials** | Create dual-user new role or rotate password, terminate old sessions via `pg_terminate_backend()` | RDS/CloudSQL audit logs (`pgaudit`) for `CONNECT`, `COPY`, `pg_dump` | Inspect newly created DB roles, `ALTER ROLE` grants, and logical replication slots |
| **Payment / Webhook Secret** | Roll API key with 0h expiry window (or immediate revoke after deploy); roll webhook signing secret | Provider request logs filtered by API key ID / webhook delivery failures | Audit payouts, refund calls, new webhook endpoints, and customer exports |
| **TLS / SSH Signing Key** | Revoke certificate via CA CRL/OCSP; remove public key from `authorized_keys` / GitHub | Bastion `sshd` auth logs, TLS termination logs, code-signing transparency logs | Re-issue leaf certificates and pin new public key fingerprints |

## 3. Git History Scrubbing Tool Comparison & Exact Flags

| Operation | Recommended Command (`git filter-repo`) | Critical Operational Caveat |
| --- | --- | --- |
| Remove an entire leaked file across all history | `git filter-repo --invert-paths --path .env.production --force` | Requires fresh bare mirror clone (`git clone --mirror`); strips `origin` remote by safety design |
| Replace specific leaked strings in all blobs | `git filter-repo --replace-text replacements.txt --force` | Format each line in `replacements.txt` as `literal:<EXPOSED_VALUE>==>REDACTED_SECRET`; shred `replacements.txt` locally afterward |
| Remove orphaned refs and unreachable objects locally | `git reflog expire --expire=now --all && git gc --prune=now --aggressive` | Local GC does NOT purge remote GitHub PR refs (`refs/pull/*/head`) or cached commit URLs |
| Verify zero remaining matches across all refs | `git log --all -S "<UNIQUE_FINGERPRINT>" --oneline` | Must output `0` lines before unlocking repository pushes |

### Remote Platform Cleanup Checklist
1. **GitHub Pull Request Refs**: GitHub stores immutable read-only `refs/pull/<N>/head` refs that survive branch force-pushes. For public repos, contact GitHub Support with exact commit SHAs to purge cached objects and views.
2. **Forks & Clones**: Force-pushing cannot rewrite existing third-party forks; revocation (Step 1) is the sole cryptographic boundary.
3. **CI/CD Logs & Artifacts**: Delete affected GitHub Actions workflow runs (`gh run delete <run-id>`) and purge build caches (`gh cache delete`).
4. **Container Registries**: Removing a secret in a later Dockerfile `RUN rm` layer leaves it inside the earlier OCI layer tarball; delete the leaked image digest from ECR/GHCR/Artifact Registry.

## 4. Preventive Guardrails & CI Log Masking

| Defense Layer | Mechanism | Enforcement Flag / Directive |
| --- | --- | --- |
| **Developer Pre-Commit** | `gitleaks` via `pre-commit` framework | `gitleaks protect --staged --redact --verbose` |
| **CI Pull Request Gate** | `gitleaks` GitHub Action / CLI on commit range | `gitleaks detect --source . --log-opts="${BASE_SHA}..${HEAD_SHA}" --redact --exit-code 1` |
| **Git Host Push Protection** | GitHub Secret Scanning Push Protection | Blocks `git push` server-side before blobs enter the repository graph |
| **CI Runtime Masking** | GitHub Actions / GitLab CI masking | `echo "::add-mask::${DERIVED_TOKEN}"` immediately upon token minting; never enable `set -x` |
| **False-Positive Hygiene** | `.gitleaksignore` | Pin exact `<commit>:<file>:<rule-id>:<line>` fingerprints; never ignore entire directories |
