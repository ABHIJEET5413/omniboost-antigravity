---
name: qa-property-mutation-testing
category: 07-testing-qa
tags: [property-testing, mutation-testing, fast-check, hypothesis, stryker]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Proves algebraic domain invariants via randomized shrinking generators
  (fast-check, Hypothesis, proptest) and audits assertion strength through AST
  mutation campaigns (Stryker, mutmut). Use when encoding round-trip,
  idempotency, commutativity, conservation, or stateful model invariants,
  replaying shrunk minimal counterexample seeds, or executing Stryker/mutmut
  runs to kill surviving mutants in critical algorithms and business rules. Do
  not use when writing standard example-based unit suites with mocks or fakes
  (use qa-unit-testing-doubles), testing containerized HTTP or Pact boundaries
  (use qa-integration-contract-tests), automating browser journeys (use
  qa-e2e-playwright-cypress), running arrival-rate load or soak benchmarks (use
  qa-load-stress-benchmarking), diagnosing intermittent CI flakes (use
  qa-flaky-test-forensics), or conducting holistic pre-merge code audits (use
  core-05-adversarial-qa).
---

# Property-Based & Mutation Testing

Replace hand-picked happy-path inputs with falsifiable algebraic laws explored across thousands of generated edge cases, and audit whether tests truly catch code defects using automated AST mutation operators.

## Pre-Flight Inspection Gate

Before encoding properties or launching a mutation campaign:

1. **Select High-Leverage Critical Modules**: Target pure algorithms, parsers, codecs, pricing/ledger engines, access-control evaluators, schedulers, and state machines where subtle boundary defects carry high blast radius. Avoid mutating boilerplate DTOs, generated ORM schemas, or logging glue.
2. **Audit Existing Unit Suite Speed**: Verify the targeted unit suite executes in `< 5 s` before running Stryker or `mutmut`; slow I/O-bound tests multiply mutation wall time by the mutant count.
3. **Derive Algebraic Invariants From Requirements**: Identify at least 2 domain laws independent of implementation details (e.g., round-trip `decode(encode(x)) == x`, sum conservation, idempotency, monotonicity, or simple brute-force reference oracle equivalence).
4. **Check Generator Constraints**: Inspect valid input domains (currency codes, non-overlapping timestamps, bounded graph sizes) to construct valid values constructively via `map`/`composite` rather than rejecting 90% of samples with `.filter()`.

## Deterministic Execution Protocol

Execute these six steps across property generation and mutation hardening:

1. **Craft Constructive Shrinking Generators**:
   - Build domain arbitraries (`fc.record`, `fc.integer`, `st.composite`, `st.integers`) that emit valid, rich edge-case distributions (empty slices, duplicate elements, negative zeros, boundary integers, adversarial Unicode) while preserving automatic shrinking.
   - Cap collection/recursion depth (`maxLength: 40`, `maxDepth: 4`) so generator execution stays bounded and counterexamples shrink in `< 2 s`.
2. **Encode Independent Algebraic Laws**:
   - Pick applicable patterns from [references/invariant-catalog-mutation-operators.md](references/invariant-catalog-mutation-operators.md): **Round-Trip**, **Idempotency**, **Conservation**, **Monotonicity**, **Oracle Equivalence**, or **Stateful Command Model** (`fc.commands` / Hypothesis `RuleBasedStateMachine`).
   - Never restate the production implementation inside the property assertion; assert structural properties observable from outputs alone.
3. **Shrink & Pin Every Discovered Counterexample**:
   - When a property fails, let the shrinker minimize the failing input, record the exact failing seed (`{ seed, path }` in fast-check or `@example(...)` in Hypothesis), and commit a permanent pinned regression case alongside the bug fix.
4. **Scope Mutation Runs to Critical & Changed Files**:
   - Configure `stryker.config.json` (`mutate: ['src/domain/**/*.ts', '!src/**/*.test.ts']`, `incremental: true`) or `mutmut` (`paths_to_mutate`) so CI mutates changed/critical logic fast without wasting cycles on glue code.
5. **Triage Surviving Mutants Systematically**:
   - Inspect every `Survived` and `NoCoverage` mutant in the HTML/JSON report, prioritizing **Conditional Boundary** (`<` -> `<=`), **Arithmetic** (`+` -> `-`), **Boolean Negation**, and **Return Value** survivors.
   - Either add a focused behavioral assertion / property law that kills the mutant, simplify dead code that spawned it, or document proven **Equivalent Mutants** explicitly.
6. **Enforce Incremental CI Mutation Thresholds**:
   - Lock `thresholds: { high: 85, low: 75, break: 80 }` in Stryker (or equivalent `mutmut` score check) on critical modules and verify zero `TimedOut` infinite-loop runaway configs.

## Quantitative & Structural Guardrails

- **Property Sample Depth**: Minimum `numRuns: 200` (`max_examples=200` in Hypothesis) locally and `500–1,000` in nightly CI; deterministic seed logged on every failure.
- **Filter Rejection Cap**: Generator `.filter()` / `assume()` rejection rate `< 10%`; replace high-rejection filters with constructive transformations (`fc.map`, `st.composite`).
- **Mutation Score Floor**: Critical domain modules (billing, authz, parsers, schedulers) must achieve `>= 80%` mutation score (`killed / (total - equivalent)`), with `0` surviving conditional-boundary (`<` / `<=`) mutants on financial or permission guards.
- **Per-Property Time Budget**: Each property test completes within `<= 2 s` on standard CI CPUs (`deadline=500` ms per example in Hypothesis).
- **Zero-Regression Seed Pinning**: `100%` of bugs surfaced by property fuzzing are captured as explicit `@example(...)` or named unit cases so they never rely on random RNG luck again.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Writing tautological properties that copy the production algorithm into the test (`expect(sort(xs)).toEqual(myCopyOfSort(xs))`).
- **Strictly Forbidden**: Chaining heavy `.filter()` predicates (`fc.string().filter(isValidUuid)`) that starve the generator and trigger `TooManyRejections` or skip edge cases.
- **Strictly Forbidden**: Running Stryker or `mutmut` blindly across the entire monorepo including UI templates, migrations, and logger lines, creating 45-minute CI bottlenecks.
- **Strictly Forbidden**: Suppressing surviving mutants with broad `// Stryker disable all` comments instead of fixing missing boundary assertions or removing dead code.
- **Strictly Forbidden**: Relying solely on line coverage (`95%` lines covered) as proof of test quality when mutation score sits below `60%`.

## Progressive References & Worked Example

- Eight algebraic property patterns, generator shaping & mutation operator triage: [references/invariant-catalog-mutation-operators.md](references/invariant-catalog-mutation-operators.md)
- TypeScript `fast-check` + StrykerJS ledger allocator & Python Hypothesis + `mutmut` interval merger: [examples/fastcheck-hypothesis-stryker-ledger.md](examples/fastcheck-hypothesis-stryker-ledger.md)
