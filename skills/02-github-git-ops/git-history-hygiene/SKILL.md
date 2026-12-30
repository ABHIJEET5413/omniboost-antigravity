---
name: git-history-hygiene
category: 02-github-git-ops
tags: [git-rebase, git-reflog, filter-repo, conventional-commits, history-hygiene]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Executes safe Git history cleanup, Conventional Commits squashing, git reflog
  commit recovery, git filter-repo secret or bloat purging, and
  --force-with-lease push protection without ever rewriting shared main.
  Use when squashing or fixup-rebasing messy branch commits, standardizing
  Conventional Commit messages, rescuing dropped commits with git reflog,
  purging leaked secrets or large blobs via git filter-repo, or pushing
  rewritten feature branches safely.
  Do not use when resolving 3-way merge or rebase code conflicts (use
  git-conflict-resolver), hunting historical regressions via binary search (use
  git-bisect-forensics), generating tagged releases and changelogs (use
  gh-release-changelog), configuring GitHub branch protection rulesets (use
  gh-branch-protection-codeowners), or authoring PR descriptions (use
  gh-pr-author).
---

# Git History Hygiene, Recovery & Secret Purging

Maintain an atomic, bisectable, leak-free commit graph through pre-backed interactive rebases, deterministic reflog recovery, `git filter-repo` scrubbing, and zero-clobber lease pushes.

## Pre-Flight Inspection Gate

Protect repository integrity before issuing any history-rewriting or recovery command:

1. **Check Branch Sharing & Protection**: Verify the active branch (`git branch --show-current`) and upstream tracking (`git rev-parse --abbrev-ref @{u}`). Confirm the branch is a personal feature branch—never rewrite shared `main`, `master`, or `release/*`.
2. **Create a Pre-Rewrite Safety Ref**: Snapshot the current tip before any rebase, reset, or filter operation (`git branch backup/$(git branch --show-current)-$(date +%Y%m%d%H%M%S)`). Never rely solely on memory if a rewrite goes wrong.
3. **Verify Working Tree Cleanliness**: Check `git status --porcelain`; stash or commit untracked/unstaged edits before interactive rebase or reflog resets so unstaged files cannot be permanently lost by `git reset --hard`.
4. **Incident Triage for Leaked Secrets**: If a credential was pushed to any remote (even briefly or inside a closed PR), **revoke and rotate the credential FIRST**—GitHub caches pushed commits and PR refs even after force-pushing.

## Deterministic Execution Protocol

Apply the matching workflow from [history-rewrite-and-recovery.md](references/history-rewrite-and-recovery.md):

1. **Interactive Squash & Fixup Cleanup (Local / Personal Feature Branch)**:
   - Use `git commit --fixup <target-sha>` for review tweaks, then compact automatically via `GIT_SEQUENCE_EDITOR=: git rebase -i --autosquash origin/main`.
   - Enforce **Conventional Commits 1.0.0** (`<type>(<scope>): <imperative summary>`, <= 72 chars) across every retained commit so every commit compiles and passes tests independently.
2. **Reflog & Dangling Object Rescue**:
   - Inspect branch history transitions via `git reflog show --date=iso HEAD` (or `git reflog show <branch>`).
   - Inspect candidate SHAs non-destructively (`git show --stat <sha>` or `git log -n 5 --oneline <sha>`).
   - Restore safely by creating a recovery branch (`git switch -c rescue/<topic> <sha>`) or cherry-picking recovered commits rather than blind `git reset --hard`.
3. **Secret & Binary Bloat Purge via `git filter-repo`**:
   - Operate strictly on a **fresh mirror clone** (`git clone --mirror <url>`) rather than a dirty working checkout.
   - Strip leaked files (`git filter-repo --invert-paths --path .env.prod`), scrub literal token strings (`--replace-text expressions.txt`), or strip oversized binaries (`--strip-blobs-bigger-than 10M`).
   - Audit the scrubbed mirror with `git log --all --stat` and `git rev-list --objects --all | git cat-file --batch-check` to confirm `0` residual sensitive blobs remain.
4. **Zero-Clobber Remote Update**:
   - Push rewritten feature branches exclusively with `git push --force-with-lease --force-if-includes origin <branch>` so concurrent remote commits from teammates or bots are never silently overwritten.
   - Remove temporary local `backup/*` branches only after CI passes and rewritten history is verified.

## Quantitative & Structural Guardrails

- **Immutable Shared Branches**: `0` force-pushes or commit rewrites on `main`, `master`, or `release/*` during routine engineering (emergency secret purges require explicit repository owner break-glass + credential rotation + GitHub Support cache purge).
- **Mandatory Backup Ref**: 100% of multi-commit interactive rebases and `filter-repo` runs must create a named backup branch or mirror copy prior to mutation.
- **Lease-Protected Force Push Only**: Bare `git push --force` (`-f`) is forbidden; every rewritten push must include `--force-with-lease` (and `--force-if-includes` on Git >= 2.30).
- **Conventional Commit Format**: Every final PR commit header must match `^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\([a-z0-9-]+\))?!?: .{3,68}$` with zero `WIP`, `fixup!`, or `oops` commits remaining.
- **Revoke-Before-Rewrite Rule**: For any pushed secret leak, credential revocation timestamp must strictly precede `git filter-repo` execution.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Running `git push --force` (`-f`) without `--force-with-lease`, risking silent erasure of commits pushed by collaborators or CI automation.
- **Strictly Forbidden**: Rewriting commit history on shared `main` or published release tags, breaking every collaborator's local clone and downstream build digests.
- **Strictly Forbidden**: Using deprecated `git filter-branch` or slow, error-prone manual rebase scripts when `git filter-repo` handles rewrites cleanly and orders of magnitude faster.
- **Strictly Forbidden**: Treating `git filter-repo` alone as remediation for a pushed API key without revoking the exposed secret and requesting remote object/PR-ref garbage collection.
- **Strictly Forbidden**: Running `git reset --hard` to fix a botched rebase while uncommitted work sits in the working tree or before locating the exact target SHA in `git reflog`.

## Progressive References & Worked Example

- Rewrite safety matrix, reflog forensics & `git filter-repo` recipes: [references/history-rewrite-and-recovery.md](references/history-rewrite-and-recovery.md)
- Complete WIP squash, reflog commit rescue & `.env.prod` blob purge walkthrough: [examples/secret-purge-and-rebase-cleanup.md](examples/secret-purge-and-rebase-cleanup.md)
