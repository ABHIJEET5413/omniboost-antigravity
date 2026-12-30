# Safe Legacy Refactoring & Strangler Fig Playbook

## 1. Characterization Test (Golden Master) Protocol
When legacy code has zero tests and messy logic:
1. Identify the narrowest callable boundary (`function`, HTTP handler, CLI subcommand).
2. Feed a diverse matrix of `15–30` inputs (normal cases, null/empty, negative numbers, boundary dates, error cases).
3. Assert the **exact current observed output** (even quirky rounding or legacy formatting) without assuming it is "right".
4. Once green, treat this characterization suite as an ironclad regression lock throughout structural extraction.

## 2. Five Minimal Dependency-Breaking Seam Techniques
| Legacy Coupling Blocker | Minimal Safe Seam | Backward-Compatible Default |
| --- | --- | --- |
| Direct `new Date()` / `time.time()` | Add optional `clock = () => new Date()` parameter | Existing callers pass nothing and behave identically |
| Direct `fetch()` / HTTP client call | Extract tiny `httpGet` collaborator argument | Default points to real `fetch` |
| Static DB singleton (`db.query(...)`) | Pass optional `repo = defaultRepo` object | Unit tests inject in-memory map fake; prod uses real DB |
| Hard-coded `process.env.FOO` scattered everywhere | Parse once into a passed `config` struct at module edge | Default reads `process.env` at top-level wrapper |
| 600-line God function mixing I/O + pure math | Extract pure calculation helpers first (`Extract Function`) | Keep original outer function orchestrating I/O + calling pure helpers |

## 3. Strangler Fig vs. Branch-by-Abstraction Decision Matrix
| Pattern | Best When | Rollout Mechanism | Final Cleanup Gate |
| --- | --- | --- | --- |
| **Strangler Fig** | Replacing whole routes, endpoints, or legacy services | Edge router / facade redirects 1 route at a time to new service | Decommission old service when legacy hits `0` requests/14d |
| **Branch by Abstraction** | Swapping an internal library/ORM/algorithm in a monolith | Define thin interface -> wrap old -> build new -> flip flag | Delete interface wrapper & old impl once new holds 100% cleanly |
| **Scientist Shadow Diff** | High-stakes billing, pricing, tax, or auth logic | Run old (authoritative) + new (shadow async), log diffs | Promote new only after `>= 7` days with `0` unexplained diffs |

## 4. Commit Hygiene & Reviewability Budget
Split multi-step refactors into independently reviewable commits in this strict order:
1. `test(legacy): add characterization tests locking current pricing behavior` (0 prod lines touched)
2. `refactor(legacy): inject clock & repository seams with default fallbacks` (behavior identical)
3. `refactor(legacy): extract pure discount & tax calculators from processOrder` (behavior identical)
4. `feat/fix(pricing): fix rounding edge case on split coupons` (isolated behavior delta + explicit unit test!)
5. `chore(legacy): remove deprecated compat shim after 100% migration`

## 5. Pre-Merge Legacy Refactor Gate Checklist
- [ ] Baseline characterization tests existed and passed BEFORE any structural edit.
- [ ] Zero behavior changes mixed into structural refactor commits.
- [ ] All public exports, serialized JSON keys, and error codes verified unchanged.
- [ ] Every introduced feature flag or compat shim has a linked removal ticket and date.
- [ ] Full existing suite + linter + typechecker pass with exit code `0`.
