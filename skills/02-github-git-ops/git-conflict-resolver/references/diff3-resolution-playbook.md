# Deterministic 3-Way (`zdiff3`) Conflict Resolution Playbook

## 1. Merge vs Rebase Polarity Trap (Read Before Every Resolution)

Misreading which side is `ours` vs `theirs` causes the highest rate of silent regressions during rebases and cherry-picks:

| Git Operation | Current `HEAD` (`<<<<<<<`, `--ours`, stage `:2:`) | Incoming (`>>>>>>>`, `--theirs`, stage `:3:`) | Common Ancestor (`|||||||`, stage `:1:`) |
| --- | --- | --- | --- |
| `git merge feature` (while on `main`) | `main` branch | `feature` branch | Merge-base of `main` & `feature` |
| `git merge main` (while on `feature`) | `feature` branch | `main` branch | Merge-base of `feature` & `main` |
| `git rebase main` (started from `feature`) | **`main` (upstream target!)** | **Your replaying `feature` commit!** | Parent of the replaying `feature` commit |
| `git cherry-pick <sha>` | Current checked-out branch | Picked commit `<sha>` | Parent `<sha>^` |

Enable `zdiff3` globally (Git >= 2.35) so every future conflict displays minimized common-ancestor context automatically:

```bash
git config --global merge.conflictStyle zdiff3
```

Inspect any three stages of a conflicted file directly without modifying the working tree:

```bash
git show :1:src/path/file.ts   # Common ancestor (base)
git show :2:src/path/file.ts   # HEAD / --ours
git show :3:src/path/file.ts   # Incoming / --theirs
```

## 2. Conflict Taxonomy & Deterministic Playbooks

| `git status -s` Code | Conflict Type | Deterministic Resolution Procedure |
| --- | --- | --- |
| `UU` | Both modified same lines | Re-checkout with `--conflict=zdiff3`, extract Delta A (`base -> HEAD`) and Delta B (`base -> incoming`), synthesize both invariants, run tests. |
| `AA` | Both added same filename | Compare `git show :2:<f>` vs `:3:<f>`. Merge contents if same concept (e.g., index export), or rename one file if unrelated modules collided. |
| `UD` / `DU` | Modify vs Delete | Run `git log -n 3 --summary -- <file>` to detect whether deletion was actually a rename/refactor (`R100`). Port the live branch's edits to the new path, then `git rm` the obsolete path. |
| `DD` | Both deleted | Confirm deletion intent (`git rm <file>`) after verifying zero remaining imports reference the deleted module. |
| Lockfile `UU` | `pnpm-lock.yaml`, `package-lock.json`, `Cargo.lock` | 1) Resolve `package.json`/`Cargo.toml` cleanly. 2) `git checkout --ours <lockfile>`. 3) Run `pnpm install` / `npm install --package-lock-only` / `cargo update --workspace`. 4) Verify frozen install passes. |
| DB Migration `AA` / timestamp collision | Duplicate sequence number | Never overwrite an already-deployed migration; re-number the unmerged branch's migration timestamp strictly after the latest `main` migration and re-run migration tests. |

## 3. Synthesizing Semantic Conflicts Outside Marker Lines

Git reports textual conflicts only when overlapping or adjacent lines differ. Always audit **semantic (silent) conflicts** in the same files:

1. **Duplicate Declarations**: Both branches added an identical import, helper, or route registration at different line numbers—the merge succeeds textually but fails compilation or double-registers middleware.
2. **Signature Drift**: Branch A added a required 3rd parameter (`tenantId: string`) to `chargeCustomer()`; Branch B added a new call site with 2 arguments in a different file. Always run full compiler/typecheck (`tsc --noEmit`, `cargo check`, `go test ./...`)—never test only the conflicted file.
3. **Behavioral Contradiction**: Branch A switched default auth behavior to fail-closed while Branch B added a bypass flag for tests. Explicitly reconcile against security specs before staging.

## 4. Mandatory Post-Resolution Verification Sequence

Run these four mechanical gates before every `git merge --continue` or `git rebase --continue`:

```bash
# Gate 1: Zero residual conflict markers or trailing whitespace artifacts
git diff --check
! grep -rnE '^(<{7}|={7}|>{7}|\|{7})' -- . ':!*.md'

# Gate 2: Inspect the combined resolution diff against BOTH parents
git diff --cc   # Combined diff (merge) or git diff HEAD (rebase)

# Gate 3: Full compilation / static typecheck across entire repo
# Gate 4: Unit + integration tests asserting BOTH Delta A and Delta B invariants
```

## 5. `git rerere` Safety Rules

- Enable `git config rerere.enabled true` when rebasing long-lived stacks to avoid re-solving identical hunks repeatedly.
- If a recorded resolution was wrong, immediately clear it with `git rerere forget <path>` so Git does not silently replay a buggy conflict resolution on future rebases.
