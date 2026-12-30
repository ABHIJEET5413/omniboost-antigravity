# Git History Rewrite, Reflog Recovery & `filter-repo` Reference

## 1. Branch Rewrite Safety Boundary Matrix

| Branch Visibility | Interactive Rebase / Squash Allowed? | Required Push Flag | Mandatory Pre-Condition |
| --- | --- | --- | --- |
| **Local unpushed branch** | Yes (unrestricted) | Standard `git push -u` | Create backup tag/branch for > 5 commits |
| **Personal PR branch (1 author)** | Yes (clean before review/merge) | `--force-with-lease --force-if-includes` | Confirm zero unpulled collaborator commits |
| **Shared feature branch (2+ authors)** | Avoid; coordinate freeze window first | `--force-with-lease` (never bare `-f`) | Explicit team lock + re-sync instructions |
| **`main` / `master` / `release/*`** | **Strictly Forbidden** | Blocked by branch ruleset | Break-glass incident only: rotate secrets, mirror purge, team fresh clone |

## 2. Interactive Rebase & `--autosquash` Reference

Streamline PR review cleanup without hand-editing todo lists:

```bash
# 1. Attach review fixes directly to the logical commit they belong to
git commit --fixup=a1b2c3d

# 2. Preview commit graph and create a safety snapshot
git branch backup/feat-payments-pre-squash
git log --oneline origin/main..HEAD

# 3. Auto-fold all fixup!/squash! commits cleanly against origin/main
git rebase -i --autosquash origin/main

# 4. Verify zero fixup! leftovers and every commit builds independently
git rebase --exec "npm run typecheck && npm test" origin/main
```

## 3. Conventional Commits 1.0.0 Grammar

| Type | SemVer Signal | Valid Scope Examples |
| --- | --- | --- |
| `feat` | `MINOR` (or `MAJOR` with `!` / `BREAKING CHANGE:`) | `feat(billing): support prorated seat upgrades` |
| `fix` | `PATCH` | `fix(auth): reject expired refresh tokens on clock skew` |
| `refactor` | None | `refactor(parser): extract streaming tokenizer state machine` |
| `perf` | `PATCH` (optional) | `perf(cache): avoid cloning buffer slices on cache hit` |
| `test`, `docs`, `ci`, `build`, `chore` | None | `ci(monorepo): restrict fork PR remote cache to read-only` |

## 4. `git reflog` & Dangling Object Forensics

Git retains unreachable commits locally for `gc.reflogExpire` (default `90 days` for reachable, `30 days` for unreachable):

| Failure Scenario | Recovery Commands |
| --- | --- |
| **Botched `git rebase`** | `git reflog show <branch> -n 15` -> find `branch@{N}` just before `rebase (start)` -> `git switch -c rescue-pre-rebase <sha>` |
| **Accidental `git reset --hard HEAD~3`** | `git reflog -n 10` -> locate original tip SHA -> `git reset --merge <orig-sha>` (preserves unrelated working edits safely) |
| **Deleted unmerged branch** | `git reflog \| grep "checkout: moving from <branch>"` -> `git branch <branch> <last-sha>` |
| **Dropped `git stash drop`** | `git fsck --no-reflog \| awk '/dangling commit/ {print $3}' \| xargs git log -n 1 --oneline` -> `git stash apply <sha>` |

## 5. `git filter-repo` Secret & Bloat Purging Protocol

Never use legacy `git filter-branch` (officially deprecated by Git upstream due to safety and performance hazards). Use `git-filter-repo`:

1. **Rotate Compromised Credentials First**: Invalidate keys/tokens in the identity provider before touching Git history.
2. **Clone Bare Mirror**: `git clone --mirror git@github.com:org/repo.git repo-purge.git && cd repo-purge.git`.
3. **Inspect Largest Blobs Before Filtering**:
   ```bash
   git filter-repo --analyze
   head -n 20 .git/filter-repo/analysis/blob-shas-and-paths.txt
   ```
4. **Execute Targeted Purge**:
   - Remove sensitive file across all history: `git filter-repo --invert-paths --path config/.env.prod`
   - Redact literal leaked strings without deleting source files: `git filter-repo --replace-text /tmp/redact-rules.txt` (each line formatted `literal:EXPOSED_VALUE==>REDACTED_CREDENTIAL`)
   - Strip accidental binary dumps: `git filter-repo --strip-blobs-bigger-than 10M`
5. **Post-Purge Remote Hygiene**:
   - Re-add origin remote (`git filter-repo` strips `origin` intentionally as a safety guard), push cleaned refs, and contact GitHub Support to purge cached PR refs (`refs/pull/*/head`) and unreachable objects if secrets reached a public or shared remote.
