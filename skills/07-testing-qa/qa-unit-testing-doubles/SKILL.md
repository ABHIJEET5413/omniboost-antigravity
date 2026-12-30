---
name: qa-unit-testing-doubles
category: 07-testing-qa
tags: [unit-testing, test-doubles, vitest, pytest, go-testing]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces behavioral unit testing and disciplined test-double design across
  Vitest, Jest, Pytest, and Go testing. Use when authoring isolated in-memory
  unit suites, replacing brittle mock interaction assertions with stateful
  fakes or stubs, injecting deterministic clocks and seeded PRNGs, or writing
  table-driven boundary suites for pure domain logic. Do not use when booting
  ephemeral database containers or verifying HTTP/Pact schemas (use
  qa-integration-contract-tests), automating browser journeys (use
  qa-e2e-playwright-cypress), measuring RPS latency saturation (use
  qa-load-stress-benchmarking), generating shrunk property inputs or running
  mutation scores (use qa-property-mutation-testing), diagnosing intermittent
  CI flake causes (use qa-flaky-test-forensics), or designing anonymized seed
  factories (use qa-test-data-fixtures).
---

# Unit Testing & Test-Double Discipline

Test observable outputs and domain state transitions through public module entrypoints rather than locking tests to private helper calls. Keep every unit test deterministic, self-contained in memory, and fast enough to execute on every save.

## Pre-Flight Inspection Gate

Before authoring or refactoring any unit suite:

1. **Locate Public Seam & Side Effects**: Inspect the target module's exported signatures and enumerate every hidden source of nondeterminism (`Date.now()`, `time.Now()`, `Math.random()`, `uuid4()`, filesystem I/O, network sockets, process globals).
2. **Audit Existing Doubles**: Inspect current test files for chained mock verifications (`toHaveBeenCalledTimes`, `assert_called_with` on internal collaborators) and partial mocks (`vi.spyOn` on private methods of the subject under test).
3. **Verify Runner Configuration**: Check `vitest.config.*`, `jest.config.*`, `pyproject.toml`, or `go.mod` for coverage thresholds, automatic mock restoration (`restoreMocks: true`), and parallel execution flags (`t.Parallel()`, `pytest -n auto`).
4. **Extract Boundary Spec**: List every domain invariant, precision rule, empty/null edge case, and error type required by the caller before writing the first assertion.

## Deterministic Execution Protocol

Execute these six steps in sequence for every unit test module:

1. **Isolate Impure Dependencies via Narrow Ports**:
   - Define minimal collaborator interfaces (`Clock`, `EntropySource`, `LedgerRepo`) owning only the methods the unit calls.
   - Inject them through constructor or function parameters with production defaults so unit tests never monkey-patch global modules unnecessarily.
2. **Select the Lightest Valid Test Double**:
   - Consult [references/test-double-taxonomy-playbook.md](references/test-double-taxonomy-playbook.md) to pick among **Dummy**, **Stub**, **Fake**, **Spy**, and **Mock**.
   - Default to real value objects and in-memory **Fakes** implementing the full contract (e.g., `InMemoryInvoiceStore`) rather than per-test mock return stubs.
3. **Structure Tests Using Arrange-Act-Assert (AAA)**:
   - Keep each test focused on a single behavioral scenario with explicit visual separation between setup, one single `Act` call, and state/return assertions.
   - Name tests as falsifiable behavioral specifications: `<unit> <returns/rejects/transitions> when <condition>`.
4. **Drive Edge Cases Through Parameterized Tables**:
   - Group boundary inputs (zero, negative, `MAX_SAFE_INTEGER`, empty collections, DST transitions, Unicode grapheme clusters, rounding midpoints) in `test.each` / `@pytest.mark.parametrize` / Go `[]struct` tables.
   - Ensure every table row carries a descriptive case label so failures identify the exact boundary immediately.
5. **Lock Time, Locale & Entropy**:
   - Freeze clocks with explicit UTC ISO-8601 timestamps (`2026-03-08T01:59:59Z`) and verify timezone/leap-year math via injected `Clock` or `vi.useFakeTimers()` / `freezegun`.
   - Restore fake timers and spies unconditionally inside `afterEach` / `t.Cleanup` / pytest `yield` fixtures.
6. **Verify Mutation Sensitivity & Isolation**:
   - Run the suite twice in randomized order (`--sequence.shuffle`, `pytest --random-order`, `go test -shuffle=on -race`) and confirm identical pass counts with zero shared-state leakage.

## Quantitative & Structural Guardrails

- **Latency Budget**: Single unit test `<= 50 ms` p95; full module suite `<= 2 s` on local CPU with zero network or disk sockets opened.
- **Double Ceiling**: Maximum `2` mocked/stubbed external collaborators per test case; `>= 3` signals an overly coupled unit requiring extraction or integration-level testing.
- **Tautology Ban**: Zero assertions that re-compute the production formula inside the test (`expect(calc(x)).toBe(x * 1.08)`); assert explicit literal expected outputs (`expect(calc(1000)).toBe(1080)`).
- **Determinism Ratio**: `100%` pass rate across `5` consecutive shuffled executions (`-shuffle=on` / `--sequence.shuffle`) with `-race` enabled where supported.
- **Assertion Specificity**: Assert exact error classes/codes and structured payload fields (`toThrow(InsufficientFundsError)`, `errors.Is(err, ErrRateLimited)`) rather than loose `toBeTruthy()` or bare `toThrow()`.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Asserting internal call counts or call order on mocks when the behavior can be verified through returned data or fake repository state.
- **Strictly Forbidden**: Partially mocking methods of the Subject Under Test (`vi.spyOn(service, 'privateHelper')`) to bypass internal branches.
- **Strictly Forbidden**: Sharing mutable singleton state, package-level variables, or uncleaned `Date`/env mutations across test cases.
- **Strictly Forbidden**: Using real wall-clock `setTimeout` / `time.Sleep` inside unit tests instead of fake timers or injectable clocks.
- **Strictly Forbidden**: Writing mirror-code assertions that duplicate production expressions or accept weak checks (`expect(result).toBeDefined()`) without checking actual values.

## Progressive References & Worked Example

- Test-double decision matrix, clock/RNG patterns & boundary tables: [references/test-double-taxonomy-playbook.md](references/test-double-taxonomy-playbook.md)
- Multi-language refactoring walkthrough (Vitest, Pytest & Go): [examples/vitest-pytest-go-unit-refactor.md](examples/vitest-pytest-go-unit-refactor.md)
