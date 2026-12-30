---
name: git-conflict-resolver
category: 02-github-git-ops
tags: [git-merge, git-rebase, diff3, conflict-resolution, invariants]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Resolves Git merge, rebase, and cherry-pick conflicts deterministically by
  reading diff3/zdiff3 common-ancestor markers, preserving both branches'
  behavioral invariants, handling lockfile and rename collisions safely, and
  verifying post-resolution semantics.
  Use when resolving conflicted hunks during git merge, git rebase, or git
  cherry-pick, inspecting 3-way diff3 conflict markers, reconciling dual-branch
  logic changes, or handling modify/delete and lockfile conflicts.
  Do not use when binary-searching commit history for regressions (use
  git-bisect-forensics), squashing WIP commits or purging secrets from history
  (use git-history-hygiene), reviewing clean pull request code (use
  gh-pr-reviewer), or triaging Renovate dependency bumps (use
  gh-dependency-update-triage).
---

# Deterministic Git Conflict Resolver

Synthesize conflicted merges, rebases, and cherry-picks by reconstructing the exact 3-way intent from the common ancestor (`base`), target branch, and incoming commit—never gambling with blind `--ours` or `--theirs` wipes.

## Pre-Flight Inspection Gate

Establish full 3-way visibility before editing a single conflicted hunk:

1. **Enable `zdiff3` Conflict Markers**: Verify `git config merge.conflictStyle` is set to `zdiff3` (or `diff3`). If unset, re-checkout conflicted paths with `git checkout --conflict=zdiff3 <file>` so the `|||||||` common-ancestor block is visible.
2. **Identify Operation Direction (`merge` vs `rebase`)**: Check `.git/MERGE_HEAD`, `.git/rebase-merge`, or `.git/CHERRY_PICK_HEAD`:
   - During **`git merge feature`** on `main`: `<<<<<<< HEAD` = `main` (`ours`), `>>>>>>> feature` = feature branch (`theirs`).
   - During **`git rebase main`** from `feature`: **`<<<<<<< HEAD` = `main` (`ours`)**, while `>>>>>>> <commit>` = your own replaying feature commit (`theirs`)! Never invert these labels.
3. **Inspect Unmerged Paths & Both Commit Intents**: Run `git status --short` and read commit messages + diffs on both sides (`git log --oneline --left-right MERGE_HEAD...HEAD` or `git show REBASE_HEAD`) before deciding how hunks combine.
4. **Separate Generated Files from Source Code**: Identify lockfiles (`pnpm-lock.yaml`, `package-lock.json`, `Cargo.lock`) and auto-generated schemas (`schema.graphql`, protobufs) that must be regenerated from reconciled manifests rather than hand-edited.

## Deterministic Execution Protocol

Resolve every conflicted file systematically using [diff3-resolution-playbook.md](references/diff3-resolution-playbook.md):

1. **Extract Both Branches' Independent Deltas**:
   - Compare `||||||| base` -> `<<<<<<< HEAD` to isolate **Delta A** (what target changed relative to base).
   - Compare `||||||| base` -> `>>>>>>> incoming` to isolate **Delta B** (what incoming changed relative to base).
   - State the non-negotiable behavioral invariant of **Delta A** and **Delta B** explicitly before writing the merged code.
2. **Synthesize Merged Logic Without Silent Drops**:
   - Apply both Delta A and Delta B when orthogonal (e.g., side A added auth tenant check while side B added structured telemetry).
   - When Delta A and Delta B intentionally alter the same contract (e.g., renamed parameter or altered return type), adapt the secondary branch's call sites across the entire file—not only inside the marker lines.
3. **Handle Structural & Generated Conflicts Safely**:
   - **Modify/Delete (`DU`/`UD`)**: Check `git log -n 2 --stat -- <file>` to confirm whether the deletion was a deliberate refactor/rename (`git mv`) before choosing `git rm` vs relocating the modification into the renamed file.
   - **Lockfiles**: Reconcile `package.json`/`Cargo.toml` first, accept one side's lockfile baseline (`git checkout --ours pnpm-lock.yaml`), then run the package manager (`pnpm install` / `cargo update --workspace`) to regenerate valid checksums.
4. **Run Post-Resolution Integrity & Semantic Verification**:
   - Scan for stray markers and whitespace corruption: `git diff --check` and `rg -n '^(<{7}|={7}|>{7}|\|{7})'`.
   - Execute full build/typecheck and targeted tests proving **BOTH** Delta A's invariant and Delta B's invariant hold simultaneously.
5. **Stage & Complete Operation**:
   - Stage verified files (`git add <files>`) and run `git merge --continue` / `git rebase --continue` / `git cherry-pick --continue`.

## Quantitative & Structural Guardrails

- **100% `zdiff3` Visibility**: Zero non-trivial source conflicts may be resolved using 2-way markers lacking the common ancestor (`|||||||`) block.
- **Zero Blind Side Wipes**: `git checkout --ours .` or `git checkout --theirs .` across source directories is banned; any single-side selection requires a file-specific justification proving the discarded delta was superseded.
- **Zero Residual Conflict Markers**: `git diff --check` must exit `0` and `rg '^(<{7}|={7}|>{7}|\|{7})'` must return `0` matches across all staged files before running `--continue`.
- **Dual-Invariant Test Coverage**: Post-resolution test execution must explicitly exercise at least one assertion covering **Delta A** and one assertion covering **Delta B**.
- **Single-Operation Recovery Readiness**: Before starting complex multi-commit rebases, capture the original tip hash (`git rev-parse HEAD`) so `git rebase --abort` or `git reset --hard <orig>` cleanly restores pre-conflict state if assumptions fail.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Running `git checkout --theirs` or `git checkout --ours` blindly on source files to "make the red markers disappear", silently reverting security fixes or features shipped on `main`.
- **Strictly Forbidden**: Assuming `HEAD` (`--ours`) always means "my feature branch"—during `git rebase`, `HEAD` is the upstream base branch and `--ours` wipes your own commit!
- **Strictly Forbidden**: Hand-editing `sha512` hashes or dependency graph blocks inside `package-lock.json` or `pnpm-lock.yaml` instead of regenerating via the package manager.
- **Strictly Forbidden**: Resolving conflict markers inside a function body without checking whether a renamed helper or altered signature broke callers elsewhere in the file.
- **Strictly Forbidden**: Committing merge resolutions without running typecheck/compiler and unit tests first.

## Progressive References & Worked Example

- `zdiff3` anatomy, merge-vs-rebase polarity & conflict taxonomy: [references/diff3-resolution-playbook.md](references/diff3-resolution-playbook.md)
- Complete 3-way TypeScript rebase conflict synthesis & dual-invariant test proof: [examples/three-way-rebase-conflict-resolution.md](examples/three-way-rebase-conflict-resolution.md)
