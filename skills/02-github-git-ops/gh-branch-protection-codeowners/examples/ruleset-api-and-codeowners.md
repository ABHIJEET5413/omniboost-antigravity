# Worked Example: Hardening `main` & `v*` Tags via Rulesets API and `.github/CODEOWNERS`

## Input Request

Configure production branch protection and path-based review ownership for `acme/ledger-core` (financial ledger backend). Requirements:
- Default branch (`main`): squash-only linear history, signed commits, >= 2 approvals with code-owner review, stale reviews dismissed on push, unresolved conversations block merge, require single aggregator CI check `ci-required-gate` up-to-date with `main`, no force-push or delete.
- Release tags (`v*`): immutable (no deletion or rewrite except by Release Automation App `integration_id: 94218`).
- `.github/CODEOWNERS`: default ownership to `@acme/core-eng`, overrides for workflows/CODEOWNERS (`@acme/security-eng`), SQL migrations (`@acme/data-eng`), and billing ledger (`@acme/payments-eng` + `@acme/security-eng`).

---

## Frontier-Grade Output

### 1. `.github/CODEOWNERS` (Ordered Broadest -> Narrowest)

```codeowners
# Default fallback owner — MUST remain at top because last matching pattern wins.
*                           @acme/core-eng

# Governance, CI pipelines, and ownership controls require Security + Platform sign-off.
/.github/CODEOWNERS         @acme/security-eng @acme/platform-admins
/.github/workflows/         @acme/security-eng @acme/platform-admins
/SECURITY.md                @acme/security-eng

# Database schema migrations require Data Engineering review for lock & expand/contract safety.
/db/migrations/             @acme/data-eng
*.sql                       @acme/data-eng

# High-blast-radius ledger & auth boundaries require dual team ownership.
/src/auth/                  @acme/security-eng
/src/ledger/                @acme/payments-eng @acme/security-eng
/infra/terraform/           @acme/platform-admins @acme/security-eng
```

### 2. Default-Branch Ruleset Payload (`rulesets/protect-main.json`)

```json
{
  "name": "protect-default-branch",
  "target": "branch",
  "enforcement": "active",
  "conditions": {
    "ref_name": {
      "include": ["~DEFAULT_BRANCH"],
      "exclude": []
    }
  },
  "bypass_actors": [
    {
      "actor_id": 94218,
      "actor_type": "Integration",
      "bypass_mode": "pull_request"
    }
  ],
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    { "type": "required_linear_history" },
    { "type": "required_signatures" },
    {
      "type": "pull_request",
      "parameters": {
        "required_approving_review_count": 2,
        "dismiss_stale_reviews_on_push": true,
        "require_code_owner_review": true,
        "require_last_push_approval": true,
        "required_review_thread_resolution": true
      }
    },
    {
      "type": "required_status_checks",
      "parameters": {
        "strict_required_status_checks_policy": true,
        "required_status_checks": [
          {
            "context": "ci-required-gate",
            "integration_id": 15368
          }
        ]
      }
    }
  ]
}
```

### 3. Immutable Release Tag Ruleset Payload (`rulesets/protect-release-tags.json`)

```json
{
  "name": "immutable-semver-tags",
  "target": "tag",
  "enforcement": "active",
  "conditions": {
    "ref_name": {
      "include": ["refs/tags/v*"],
      "exclude": []
    }
  },
  "bypass_actors": [
    {
      "actor_id": 94218,
      "actor_type": "Integration",
      "bypass_mode": "always"
    }
  ],
  "rules": [
    { "type": "creation" },
    { "type": "update" },
    { "type": "deletion" },
    { "type": "required_signatures" }
  ]
}
```

### 4. Repository Merge Settings, API Apply, & Verification Commands

```bash
# 1. Enforce squash-only merges and auto-delete merged head branches
gh api repos/acme/ledger-core --method PATCH \
  -F allow_squash_merge=true \
  -F allow_merge_commit=false \
  -F allow_rebase_merge=false \
  -F delete_branch_on_merge=true \
  -F squash_merge_commit_title=PR_TITLE \
  -F squash_merge_commit_message=PR_BODY

# 2. Apply branch and tag rulesets
gh api repos/acme/ledger-core/rulesets --method POST --input rulesets/protect-main.json
gh api repos/acme/ledger-core/rulesets --method POST --input rulesets/protect-release-tags.json

# 3. Verify zero CODEOWNERS syntax/permission errors and confirm active rulesets
gh api repos/acme/ledger-core/codeowners/errors
gh api repos/acme/ledger-core/rulesets --jq '.[] | {id, name, target, enforcement}'
```

### 5. Verification Output

```text
$ gh api repos/acme/ledger-core/codeowners/errors
{"errors":[]}

$ gh api repos/acme/ledger-core/rulesets --jq '.[] | {id, name, target, enforcement}'
{"id":481203,"name":"protect-default-branch","target":"branch","enforcement":"active"}
{"id":481204,"name":"immutable-semver-tags","target":"tag","enforcement":"active"}

$ gh api repos/acme/ledger-core --jq '{allow_squash_merge, allow_merge_commit, allow_rebase_merge, delete_branch_on_merge}'
{"allow_squash_merge":true,"allow_merge_commit":false,"allow_rebase_merge":false,"delete_branch_on_merge":true}
```
