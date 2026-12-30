# Breaking-Change Audit Matrix & Upgrade Guide Template

## 1. Comprehensive Breaking-Change Surface Checklist
Audit all 7 surfaces before declaring a migration guide complete:
| Surface | Examples of Breaking Changes | Required Documentation Element |
| --- | --- | --- |
| Runtime & Toolchain | Node 18 -> 20, Python 3.9 -> 3.11, ESM-only build | Prerequisite version box + exact error message on old runtimes |
| Package Exports | Renamed imports, removed default export, subpath changes | Exact `Before` / `After` import lines + `rg` pattern |
| Function Signatures | Required arg added, options object restructured, async shift | Type diff + edge-case behavior when old arg omitted |
| Wire / HTTP Contract | Status code changed (`400` -> `422`), field renamed, strict enum | Old vs. new JSON payloads + client parser impact |
| Config & Env Vars | Renamed `ENV_KEY`, YAML schema bump, changed default timeout | Config diff + validation error thrown on legacy keys |
| CLI Flags & Exit Codes | Removed short flag, changed JSON stdout shape, new exit code | Old vs. new CLI invocations + CI script impact |
| Persistent State | Token format shift, cache key collision, DB column drop | Dual-read window instructions + rollback boundary warning |

## 2. Severity Classification Tags
Prefix every breaking-change card with an unambiguous severity tag:
- `[COMPILE-TIME]`: TypeScript/compiler/linter catches every call site automatically before deploy.
- `[RUNTIME-HARD]`: Fails loudly at startup or first invocation (e.g., thrown `ConfigError` or HTTP `400`).
- `[RUNTIME-SILENT]`: Runs without throwing, but produces altered outputs or defaults — ALWAYS place at the top of the guide with a warning banner.

## 3. Deprecation Lifecycle Standard
| Stage | Timeline | Runtime Behavior | Docs Requirement |
| --- | --- | --- | --- |
| `Soft Deprecation` | `v1.x` minor | JSDoc `@deprecated` + optional warning log | Replacement linked in docs |
| `Hard Deprecation` | `v1.final` | One-time stderr/header `Deprecation` + `Sunset` date | Upgrade guide published + codemod available |
| `Removal` | `v2.0.0` | Symbol removed or explicit error pointing to guide | Listed in `v2` Migration Guide with Before/After diff |

## 4. Consumer Upgrade Verification Sequence
1. **Inventory**: Run provided `rg` commands to count affected files and estimate PR scope.
2. **Automate**: Run codemod or find-and-replace on clean git branch; commit mechanical transform separately.
3. **Compile & Lint**: Run typechecker/compiler to resolve `[COMPILE-TIME]` deltas.
4. **Verify Runtime Semantics**: Run targeted unit/contract tests specifically exercising `[RUNTIME-SILENT]` behavior changes.
5. **Canary & Rollback Check**: Verify rollback procedure works cleanly if canary alerts fire within 30 minutes.

## 5. Multi-Version Compatibility & Support Window Matrix
| Release Line | Security Patches | Bug Fixes | Migration Guide Status |
| --- | --- | --- | --- |
| `v2.x` (Current GA) | Active | Active | Primary target version |
| `v1.x` (Maintenance LTS) | 12 months post-v2 GA | Critical regressions only | Linked directly from v1 startup warning |
| `v0.x` (End of Life) | None | None | Upgrade sequentially via archived `v0 -> v1` guide first |
