# Worked Example — Credential Leak Triage, `git filter-repo` Scrub & Preventive CI Guardrails

## Input Request

> A developer accidentally committed `.env.staging` containing a cloud IAM access key ID/secret and a PostgreSQL password to branch `feat/billing-sync` and pushed to GitHub. A CI workflow also echoed the environment during debug output. Walk through exact revoke-before-purge containment commands, blast-radius log queries, `git filter-repo` history cleanup, and permanent `gitleaks` + CI log-masking guardrails.

## Frontier-Grade Output

### 1. Phase 1 & 2 — Revoke First, Then Audit Blast Radius

```bash
# 1) Deploy rotated credential to runtime secret store FIRST, verify health,
#    then immediately disable and delete the exposed cloud IAM key.
EXPOSED_KEY_ID="${INCIDENT_EXPOSED_KEY_ID:?Set exposed key identifier}"
IAM_USER="svc-billing-sync"

aws iam update-access-key --user-name "${IAM_USER}" --access-key-id "${EXPOSED_KEY_ID}" --status Inactive
aws iam delete-access-key --user-name "${IAM_USER}" --access-key-id "${EXPOSED_KEY_ID}"

# 2) Rotate PostgreSQL credential and terminate existing sessions using the old password
psql "${ADMIN_DATABASE_URL}" -v ON_ERROR_STOP=1 <<'SQL'
ALTER ROLE svc_billing_sync WITH PASSWORD :'NEW_DB_PASSWORD';
SELECT pg_terminate_backend(pid)
  FROM pg_stat_activity
 WHERE usename = 'svc_billing_sync'
   AND pid <> pg_backend_pid();
SQL

# 3) Query CloudTrail blast radius from [first_commit_utc - 1h .. revocation_utc + 15m]
aws cloudtrail lookup-events \
  --lookup-attributes "AttributeKey=AccessKeyId,AttributeValue=${EXPOSED_KEY_ID}" \
  --start-time "2026-04-12T08:00:00Z" \
  --end-time "2026-04-12T10:30:00Z" \
  --query 'Events[].{Time:EventTime,Event:EventName,IP:SourceIPAddress,UserAgent:UserAgent}' \
  --output table

# 4) Delete the CI run whose debug logs printed environment variables
gh run delete "${LEAKED_WORKFLOW_RUN_ID:?Set leaked run id}"
```

### 2. Phase 3 — Scrub Git History via Fresh Bare Mirror (`git filter-repo`)

```bash
# Freeze pushes on default/feature branches before rewriting history
WORK_DIR="$(mktemp -d)"
trap 'rm -rf "${WORK_DIR}"' EXIT

git clone --mirror "git@github.com:acme-corp/billing-service.git" "${WORK_DIR}/mirror.git"
cd "${WORK_DIR}/mirror.git"

# Remove .env.staging across every commit, branch, and tag
git filter-repo --invert-paths --path .env.staging --force

# Also scrub any inline credential literals pasted into config files
cat <<'EOF' > "${WORK_DIR}/replacements.txt"
regex:postgres://svc_billing_sync:[^@\s]+@==>postgres://svc_billing_sync:<REDACTED_DB_PASS>@
EOF
git filter-repo --replace-text "${WORK_DIR}/replacements.txt" --force
shred -u "${WORK_DIR}/replacements.txt" 2>/dev/null || rm -f "${WORK_DIR}/replacements.txt"

# Verify zero historical matches remain before force-pushing
git log --all --full-history -- .env.staging

# Re-add origin (stripped by filter-repo) and push rewritten refs
git remote add origin "git@github.com:acme-corp/billing-service.git"
git push origin --force --all
git push origin --force --tags
```

### 3. Phase 5 — Permanent Preventive Controls

#### `.gitleaks.toml`

```toml
title = "Acme Billing Service Gitleaks Policy"

[extend]
useDefault = true

[[rules]]
id = "acme-postgres-uri-with-password"
description = "PostgreSQL connection URI containing embedded non-placeholder password"
regex = '''postgres(?:ql)?://[A-Za-z0-9_.-]+:([^@\s<]{8,})@'''
secretGroup = 1
keywords = ["postgres://", "postgresql://"]

[allowlist]
description = "Allow synthetic localhost test fixture URIs only"
paths = ['''^tests/fixtures/sanitized_env\.example$''']
regexes = ['''<REDACTED_[A-Z0-9_]+>''']
```

#### `.pre-commit-config.yaml`

```yaml
repos:
  - repo: https://github.com/gitleaks/gitleaks
    rev: v8.24.2
    hooks:
      - id: gitleaks
        args: ["protect", "--staged", "--redact", "--verbose", "--config", ".gitleaks.toml"]
```

#### `.github/workflows/secret-guard.yml`

```yaml
name: Secret Hygiene & Log Masking Gate

on:
  pull_request:
    branches: [main]
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  gitleaks-scan:
    runs-on: ubuntu-24.04
    steps:
      - name: Checkout full commit range
        uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683 # v4.2.2
        with:
          fetch-depth: 0

      - name: Run gitleaks with strict redaction
        run: |
          set -euo pipefail
          gitleaks detect --source . --config .gitleaks.toml --redact --exit-code 1

      - name: Safe runtime token exchange with explicit masking
        env:
          VAULT_OIDC_AUDIENCE: "billing-ci"
        run: |
          set -euo pipefail
          set +x
          EPHEMERAL_TOKEN="$(./scripts/exchange-oidc-token.sh "${VAULT_OIDC_AUDIENCE}")"
          echo "::add-mask::${EPHEMERAL_TOKEN}"
          ./scripts/smoke-check.sh <<< "${EPHEMERAL_TOKEN}"
```

### 4. Verification Output

```text
$ git log --all --full-history -- .env.staging
(0 lines returned)

$ gitleaks detect --source . --config .gitleaks.toml --redact --exit-code 1
    ○
    │╲
    │ ○
    ○ ░
    ░    gitleaks

INF 184 commits scanned.
INF scan completed in 92ms
INF no leaks found
$ echo "exit_code=$?"
exit_code=0

$ aws sts get-caller-identity --profile revoked-key-check
An error occurred (InvalidClientTokenId) when calling the GetCallerIdentity operation: The security token included in the request is invalid.
```
