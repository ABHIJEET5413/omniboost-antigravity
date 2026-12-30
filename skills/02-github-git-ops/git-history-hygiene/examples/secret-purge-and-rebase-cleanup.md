# Worked Example: Rescuing a Dropped Commit, Purging `.env.prod` & Squashing a Feature Branch

## Input Request

> On my personal unmerged branch `feat/invoice-export` (6 commits ahead of `origin/main`):
> 1. I accidentally ran `git reset --hard HEAD~1`, dropping my latest unit-test commit (`test(invoice): add CSV escaping edge cases`).
> 2. Earlier in the branch, I accidentally committed `config/.env.prod` (containing a placeholder staging DB password) and an `85 MB` `dump.tar.gz` artifact, then removed them in a later commit (so they still live in the branch history!).
> 3. The branch has messy `WIP` and `oops typo` commits that need to be squashed into clean Conventional Commits before opening a PR.
>
> Execute the full recovery, purge, squash, and safe push protocol without losing work or touching `main`.

---

## Frontier-Grade Output

### Step 1: Mandatory Incident & Safety Pre-Flight

```bash
# 1. Confirm we are on personal feature branch (never main) and tree is clean
git branch --show-current
git status --porcelain

# 2. Rotate the leaked staging DB credential in the cloud vault FIRST before Git cleanup!
#    (Documented credential rotation ticket: SEC-2025-114)

# 3. Create an immutable local safety snapshot before any rewrite
git branch backup/feat-invoice-export-20250512
```

### Step 2: Rescue the Dropped Test Commit via `git reflog`

```bash
# Inspect HEAD movement log to locate the dropped commit SHA
git reflog show -n 8 --date=iso HEAD
```

Observed reflog output:
```text
d4a102f HEAD@{2025-05-12 09:14:02 +0000}: reset: moving to HEAD~1
9c8e71a HEAD@{2025-05-12 09:11:44 +0000}: commit: test(invoice): add CSV escaping edge cases
d4a102f HEAD@{2025-05-12 09:05:19 +0000}: commit: oops typo in header
```

```bash
# Inspect the recovered commit non-destructively, then cherry-pick it cleanly back onto branch
git show --stat 9c8e71a
git cherry-pick 9c8e71a
```

### Step 3: Purge `config/.env.prod` and `dump.tar.gz` from Branch History via `git filter-repo`

Perform the purge safely inside an isolated clone limited to the unmerged branch commits (never rewriting `main`'s commit SHAs!):

```bash
# Clone locally to avoid touching primary working directory during filter-repo
git clone --no-local . /tmp/invoice-clean-clone
cd /tmp/invoice-clean-clone
git checkout feat/invoice-export

# Write redaction rule for any string remnants (uses non-real synthetic placeholder)
cat <<'EOF' > /tmp/redact-rules.txt
literal:EXAMPLE_STAGING_DB_PASSWORD_VALUE==>REDACTED_CREDENTIAL
EOF

# Rewrite ONLY unmerged branch commits (origin/main..feat/invoice-export) so main SHAs stay untouched
git filter-repo \
  --refs origin/main..feat/invoice-export \
  --invert-paths --path config/.env.prod --path dump.tar.gz \
  --replace-text /tmp/redact-rules.txt \
  --force

# Verify 0 traces of config/.env.prod, dump.tar.gz, or the leaked string exist in branch history
git log origin/main..feat/invoice-export --all --stat -- config/.env.prod dump.tar.gz
git log origin/main..feat/invoice-export -S "EXAMPLE_STAGING_DB_PASSWORD_VALUE" --oneline
```

### Step 4: Compact WIP Commits into Atomic Conventional Commits & Verify Every Commit

```bash
# Inspect remaining branch commits
git log --oneline origin/main..HEAD
```

```text
71b4c2d test(invoice): add CSV escaping edge cases
52e9f10 oops typo in header
3a10d8c WIP csv serializer
1f98a2b feat(invoice): add streaming CSV invoice exporter
```

Compact into 2 atomic, independently passing Conventional Commits using interactive rebase (`squash` `3a10d8c` and `52e9f10` into `1f98a2b`, keep `71b4c2d`), then verify every single commit builds and passes tests:

```bash
# Verify every commit in the rewritten branch passes typecheck and tests
git rebase --exec "npm run typecheck && npm test" origin/main

# Inspect final commit headers against Conventional Commits 1.0.0 grammar
git log --format="%h %s" origin/main..HEAD
```

### Step 5: Safe Lease-Protected Push & Verification Output

```bash
# Fetch cleaned branch back and push strictly with --force-with-lease --force-if-includes
git remote add origin git@github.com:acme/billing-service.git
git fetch origin
git push --force-with-lease --force-if-includes origin feat/invoice-export

# Clean up temporary redaction file and scratch clone
rm -rf /tmp/redact-rules.txt /tmp/invoice-clean-clone
```

```text
$ git log --format="%h %s" origin/main..HEAD
8f41c09 test(invoice): add CSV escaping edge cases
4b27e13 feat(invoice): add streaming CSV invoice exporter

$ git rev-list --objects origin/main..HEAD | grep -E '(env\.prod|dump\.tar\.gz)' || echo "CLEAN: 0 leaked paths"
CLEAN: 0 leaked paths

$ git rebase --exec "npm run typecheck && npm test" origin/main
Executing: npm run typecheck && npm test (4b27e13) -> PASS (exit 0)
Executing: npm run typecheck && npm test (8f41c09) -> PASS (exit 0)
Successfully rebased and updated refs/heads/feat/invoice-export.

$ git push --force-with-lease --force-if-includes origin feat/invoice-export
 + d4a102f...8f41c09 feat/invoice-export -> feat/invoice-export (forced update)
Exit code: 0
```
