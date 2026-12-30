# Algebraic Invariant Catalog & Mutation Operator Triage Reference

## 1. Eight Universal Property-Based Invariant Archetypes

Choose invariants that verify fundamental mathematical or business laws without duplicating production code:

| Archetype | Formal Law | Ideal Target Domains | Concrete Example |
| --- | --- | --- | --- |
| **1. Round-Trip (Codec Inversion)** | `decode(encode(x)) == x` | Serializers, compression, URL/query codecs, AST printers, Base64/CBOR | `parseCron(formatCron(ast))` equals normalized `ast` |
| **2. Idempotency** | `f(f(x)) == f(x)` | Deduplication, canonicalization, upsert pipelines, interval merging, retry handlers | Applying `mergeIntervals` twice produces identical output |
| **3. Conservation / Zero-Sum** | `sum(outputs) == inputTotal` | Money splitters, tax allocators, inventory transfers, load-balancer weights | Penny-split across `N` weighted recipients sums exactly to `totalCents` |
| **4. Monotonicity / Ordering** | `a <= b => f(a) <= f(b)` | Pricing tiers, rate limits, priority queues, pagination sorting | Higher purchase subtotal never yields strictly lower loyalty points |
| **5. Commutativity / Permutation Invariance** | `f(xs) == f(shuffle(xs))` | Set aggregators, union-find, interval mergers, parallel reducers | Shuffling overlapping booking ranges yields identical merged schedule |
| **6. Reference Oracle Equivalence** | `fastImpl(x) == simpleSlowOracle(x)` | Optimized DP, B-trees, spatial indexes, vectorized SIMD/bitmask math | Bitset RBAC matcher equals naive linear permission scan |
| **7. Metamorphic Relation** | Transforming input predicts output transform: `f(k * x) == k * f(x)` | Search ranking, ML scoring, geometry transforms, scaling calculators | Filtering a search query never increases total result count |
| **8. Stateful Model Checking** | Sequence of random commands matches simplified in-memory state model | Caches (LRU/TTL), transactional queues, connection pools, distributed locks | `fc.commands` / Hypothesis `RuleBasedStateMachine` vs `dict` model |

## 2. Constructive Generator Shaping (Zero Filter Starvation)

| Bad Pattern (High Rejection Rate) | Constructive Replacement (0% Rejection) |
| --- | --- |
| `fc.tuple(fc.integer(), fc.integer()).filter(([a, b]) => a <= b)` | `fc.tuple(fc.integer(), fc.nat()).map(([a, delta]) => [a, a + delta])` |
| `st.lists(st.integers()).filter(lambda xs: len(set(xs)) == len(xs))` | `st.lists(st.integers(), unique=True)` |
| `fc.string().filter(s => /^[\w.-]+@[\w.-]+\.\w+$/.test(s))` | `fc.emailAddress()` or `fc.tuple(userArb, domainArb).map(...)` |
| `st.datetimes().filter(lambda d: d.tzinfo is not None)` | `st.datetimes(timezones=st.timezones())` |

## 3. Mutation Score Formula & Operator Triage Priority

$$\text{Mutation Score} = \frac{\text{Killed} + \text{TimedOut}}{\text{Total Mutants} - \text{Equivalent} - \text{CompileError}} \times 100\%$$

| Mutation Operator Category | Example AST Mutation | Risk Severity | Action When Mutant Survives |
| --- | --- | --- | --- |
| **Conditional Boundary** | `amount >= limit` -> `amount > limit` | **P0 Critical** | Add exact boundary case (`amount === limit`) immediately |
| **Equality / Negation** | `role === 'admin'` -> `role !== 'admin'` or `true` | **P0 Critical** | Missing negative authorization / error branch test |
| **Arithmetic Operator** | `a + b` -> `a - b`, `a * b` -> `a / b` | **P1 High** | Assert with non-zero, non-identity inputs (avoid `0`, `1`, `2+2 == 2*2`) |
| **Logical Connector** | `isPaid && !isExpired` -> `isPaid \|\| !isExpired` | **P1 High** | Add MC/DC matrix cases toggling each boolean clause independently |
| **Block Statement / Removal** | `{ auditLog(x); }` -> `{}` | **P1 High** | Assert observable side effect (e.g., spy/fake audit sink) or delete dead code |
| **String / Array Literal** | `'USD'` -> `""`, `[1, 2]` -> `[]` | **P2 Medium** | Assert concrete values rather than loose `.toBeDefined()` |
| **Equivalent Mutant** | `for (let i = 0; i < n; i++)` vs `i != n` when `n >= 0` | **Ignore (Verified)** | Verify semantic equivalence; refactor for clarity or mark narrow inline exclusion |

## 4. Fast Incremental CI Commands

- **StrykerJS (TypeScript / Vitest)**:
  `npx stryker run --incremental --since=origin/main` (mutates only git-changed files while reusing prior mutant verdicts from `reports/stryker-incremental.json`).
- **Hypothesis (Python)**:
  `pytest --hypothesis-show-statistics --hypothesis-seed=0 tests/property/` (inspects example timing, shrink counts, and filter rejection health).
- **mutmut (Python)**:
  `mutmut run --paths-to-mutate=src/domain/scheduler.py --tests-dir=tests/ && mutmut results` followed by `mutmut show <id>` to inspect exact surviving diff hunks.
- **Rust `proptest` + `cargo-mutants`**:
  `PROPTEST_CASES=500 cargo test` and `cargo mutants --in-diff git.diff --timeout 20` to run diff-scoped mutation checks on Rust crates in CI.

## 5. Stateful Model-Checking Checklist

When verifying stateful systems (caches, queues, connection pools, ledger state machines):

1. **Define a Minimal Reference Model**: Implement a trivial, obviously-correct in-memory dictionary/list model in `<= 30` lines alongside the real optimized implementation.
2. **Enumerate Atomic Commands**: Create command objects for every public state transition (`Put`, `Get`, `Delete`, `ExpireClock`, `Compact`) with explicit `check(model)` preconditions so invalid sequences never spam rejections.
3. **Assert Post-Step Invariants After Every Single Command**: Compare return values AND observable state (`size()`, `keys()`, `balance()`) after each transition, not just at sequence end, so the shrinker isolates the shortest 2-to-4-step reproducer.
4. **Pin Shrunk Command Traces**: Convert any discovered failing command sequence (e.g., `[Put(k, 1), Expire(60s), Put(k, 2), Get(k)]`) into a permanent named deterministic unit test with the original seed documented in comments.
