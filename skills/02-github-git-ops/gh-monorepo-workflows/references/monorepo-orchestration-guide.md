# Monorepo Orchestration, Remote Caching & Changesets Guide

## 1. Affected-Graph vs Naive Path Filtering

| Mechanism | Handles Transitive Dependents? | Safe for Required Status Checks? | Handles Root Config Changes? | Verdict |
| --- | --- | --- | --- | --- |
| GitHub `on.pull_request.paths` | No (misses `apps/web` when `packages/ui` edits) | **No** (hangs PR in `Pending` forever) | Only if manually duplicated | Avoid for monorepo CI |
| `dorny/paths-filter` job + conditional steps | Only if manual matrix maintained | Yes (summary gate job always runs) | Manual list | Acceptable for small 2–3 service repos |
| `turbo run ... --filter=...[origin/main]` | **Yes** (exact `workspace:*` DAG) | **Yes** (single job runs, exits 0 fast if empty) | **Yes** (`globalDependencies`) | Preferred for JS/TS workspaces |
| `nx affected -t build,test --base=origin/main` | **Yes** (project + implicit graph) | **Yes** (always reports check status) | **Yes** (`namedInputs.sharedGlobals`) | Preferred for polyglot / large monorepos |

## 2. Turborepo & Nx Affected Base-Ref Formula

Merge queues, PRs, and push-to-main events require different git diff bases. Compute `BASE_REF` explicitly:

```bash
if [ "$GITHUB_EVENT_NAME" = "pull_request" ]; then
  BASE_REF="origin/${GITHUB_BASE_REF}"
elif [ "$GITHUB_EVENT_NAME" = "merge_group" ]; then
  BASE_REF="${GITHUB_EVENT_BEFORE}"
else
  BASE_REF="HEAD~1"
fi
```

### Turborepo Filter Syntax Cheat Sheet
- `--filter=...[origin/main]` — run tasks for every changed package **and all downstream dependents** that consume them.
- `--filter=[origin/main]...` — run tasks for changed packages and their upstream dependencies (useful for isolated builds).
- `--dry=json` — output the exact resolved task hashes, cache status (`HIT`/`MISS`), and env vars without executing commands.

## 3. Remote Cache Security & Determinism Matrix

| Event Trigger | Cache Access Mode | Secret Exposure | Rationale |
| --- | --- | --- | --- |
| `pull_request` (from fork) | **Disabled or Read-Only** | Never expose write tokens | Prevents untrusted PR code from pushing trojanized `dist/` bundles into shared cache |
| `pull_request` (internal branch) | **Read-Only** (recommended) | Scoped RO token | Accelerates PRs using `main` artifacts without polluting cache with speculative WIP branches |
| `merge_group` / `push` to `main` | **Read-Write** | Scoped RW token (protected env) | Warms remote cache exclusively from reviewed, policy-compliant commits |

### Cache Key Hygiene Checklist
1. Every build output (`dist/**`, `.next/**`, `!.next/cache/**`, `coverage/**`) is explicitly listed in `outputs`.
2. Exclude volatile metadata (`.next/cache/**`, `*.tsbuildinfo` if non-deterministic across machines, log timestamps) from `outputs`.
3. Declare `globalDependencies: [".env.*local", "tsconfig.base.json", "pnpm-lock.yaml"]` so global compiler upgrades bust stale artifacts cleanly.
4. Keep `NODE_ENV`, `PUBLIC_*`, and target architecture flags inside `env`; never pass ambient runner secrets into cache hashes.

## 4. Workspace Dependency & Boundary Rules

- **Strict Protocol**: Enforce `"@org/core": "workspace:*"` in `pnpm` so local packages never accidentally resolve stale published npm copies.
- **Single-Version Policy**: Audit shared external dependencies (`react`, `typescript`, `vitest`, `zod`) with `pnpm dedupe --check` or `syncpack list-mismatches` in CI to eliminate duplicate runtime singletons.
- **Acyclic DAG Enforcement**: Verify zero workspace cycles (`pnpm -r ls --depth 0` / `nx graph --file=graph.json`).

## 5. Changesets Release Coordination Patterns

| Scenario | `.changeset/config.json` Setting | Resulting Release Behavior |
| --- | --- | --- |
| Independent libraries (`@org/a`, `@org/b`) | Default (`fixed: []`, `linked: []`) | Only modified packages and dependents bump versions |
| Lockstep framework suite (`@org/core`, `@org/cli`) | `"fixed": [["@org/core", "@org/cli"]]` | All group members always share identical SemVer version |
| Private deployable apps (`apps/web`, `apps/api`) | `"ignore": ["@org/web", "@org/api"]` | Excluded from npm publish while consuming internal bumped libs |
| Pre-release canary testing | `pnpm changeset pre enter next` | Publishes `x.y.z-next.N` tags without advancing `latest` dist-tag |
