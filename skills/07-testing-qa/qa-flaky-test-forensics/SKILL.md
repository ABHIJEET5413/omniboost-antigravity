---
name: qa-flaky-test-forensics
category: 07-testing-qa
tags: [flaky-tests, determinism, quarantine-sla, ci-reliability]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Systematically isolates, reproduces, and eradicates nondeterministic CI test failures
  through repeat-until-fail stress loops, isolation of shared state, clock/timer/port
  hermeticity, async settle assertions, and time-boxed quarantine SLAs.
  Use when investigating intermittent CI test failures that pass locally or on retry,
  executing repeat-until-fail stress loops (--repeat-each=50, pytest-repeat, go test -count=50),
  eliminating shared global state, leaked timers or ephemeral port collisions,
  wall-clock/timezone rollovers, or enforcing time-boxed test quarantine SLAs.
  Do not use when diagnosing deterministic production crashes or application bugs
  (use core-04-root-debugger), authoring brand-new Playwright or Cypress user journeys
  (use qa-e2e-playwright-cypress), writing isolated unit mocks and stubs
  (use qa-unit-testing-doubles), injecting deliberate network or pod faults
  (use qa-chaos-fault-injection), or building seeded test data factories
  (use qa-test-data-fixtures).
---

# QA — Flaky Test Forensics

Treat every intermittent test failure as an engineering defect that erodes CI signal. Never hide nondeterminism behind higher retry ceilings or arbitrary sleep delays; capture the exact failure rate, prove the race or leak mechanism, enforce hermetic test isolation, and prove stability under stress repetition.

## Pre-Flight Inspection Gate

Before changing test code or runner configuration:

1. **Quantify the Failure Signal**: Collect CI failure logs, failing test IDs, runner version, shard/worker count, OS/TZ settings, and the observed pass/fail ratio across the last 20–50 pipeline executions.
2. **Capture Artifact Telemetry**: Inspect stack traces, Playwright traces, open handle dumps (`--detectOpenHandles`), CPU/memory throttling metrics, and neighboring tests executed on the same worker immediately prior to failure.
3. **Map Suspected Flake Vector**: Match symptoms against [references/flaky-root-cause-matrix.md](references/flaky-root-cause-matrix.md) across six canonical vectors: async settle races, shared mutable state, leaked timers/handles, hardcoded ports/temp paths, wall-clock/timezone boundaries, and uncontrolled RNG/ordering.

## Deterministic Execution Protocol

Execute these five forensic phases sequentially without skipping verification:

1. **Phase 1 — Force High-Frequency Reproduction**:
   - Run the suspect test in isolation and alongside its sibling suite under load using runner stress flags (`npx playwright test --repeat-each=50 --workers=4`, `npx vitest run --sequence.shuffle`, `pytest --count=50 --random-order`, or `go test -race -count=50`).
   - Reproduce CI CPU contention when needed (e.g., `taskset -c 0-1` or Docker `--cpus=1.0`) and test boundary clocks (`TZ=Pacific/Kiritimati`, `23:59:59.950Z`) until failure reproduces reliably.
2. **Phase 2 — Bisect Isolation vs. Order Dependency**:
   - Compare pass rates in single-test execution (`1 worker`) versus shuffled multi-file execution (`>= 4 workers`).
   - If the test passes 50/50 alone but fails in shuffled runs, isolate cross-test state pollution (singleton caches, env mutation, shared DB rows, Redis prefixes, uncleaned `localStorage`).
   - If the test fails alone, isolate internal races (unawaited promises, animation frames, polling timeouts, open handles, or real-time clock drift).
3. **Phase 3 — Eradicate the Nondeterministic Mechanism**:
   - **Async Settle**: Replace fixed sleeps (`waitForTimeout`, `time.sleep`) with explicit condition polling (`expect.poll`, `waitForResponse`, `waitForLoadState`, event barriers, or channel signals).
   - **State & Resource Hermeticity**: Namespace DB schemas/rows, Redis keys, and temp directories per test worker (`mkdtemp`, unique prefixes); bind ephemeral ports (`port: 0`) instead of hardcoded ports.
   - **Clock & Handle Hygiene**: Freeze system time via fake timers or injected clocks (`vi.useFakeTimers`, `freezegun`, `clockwork`) and tear down every `setInterval`, WebSocket, DB pool, and child process inside `afterEach` / `t.Cleanup`.
4. **Phase 4 — Prove Stability Under Stress**:
   - Re-run the patched test at `>= 50` consecutive repetitions under randomized order and parallel worker pressure (plus `-race` for Go or `--detectOpenHandles` for Jest).
   - Require `50/50` passes (`0%` failure rate) and `0` open handle warnings before closing the forensic ticket.
5. **Phase 5 — Govern Unresolved Flakes with a Hard Quarantine SLA**:
   - When an external upstream dependency blocks an immediate fix, move the test to a dedicated non-blocking quarantine suite tagged with owner, issue URL, and strict expiry date (`<= 7` calendar days).
   - Run quarantined tests on every main-branch build to track flake telemetry; escalate or delete stale tests automatically when the SLA expires.

## Quantitative & Structural Guardrails

- **Stress-Proof Bar**: A flake fix is NOT accepted until the target spec passes `>= 50` consecutive executions (`--repeat-each=50` / `-count=50`) with `0` failures and `0` retries enabled (`--retries=0`).
- **Retry Ceiling**: Production CI suites MUST cap runner retries at `<= 1` on pull requests and log every "pass-on-retry" event as a tracked flake metric (`flake_rate < 1.0%` weekly budget).
- **Zero Open Handles**: Test processes MUST exit cleanly with code `0` without `--forceExit`; leaked timers, sockets, or child processes fail the check.
- **Quarantine SLA Limit**: Quarantined tests MUST carry an owner + ticket ID + expiration timestamp `<= 7` days; aggregate quarantined tests MUST stay `< 2%` of total suite count.
- **Deterministic Ordering**: Unit and integration suites MUST pass under randomized execution seeds (`--sequence.shuffle`, `--random-order`) and non-UTC timezones (`TZ=America/Los_Angeles` and `TZ=UTC`).

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Raising `retries: 3` or `retries: 5` in CI configs to mask a flaky test without opening a root-cause investigation.
- **Strictly Forbidden**: Inserting unconditional delays (`await page.waitForTimeout(3000)`, `setTimeout`, `Thread.sleep`) to "stabilize" async UI or network races.
- **Strictly Forbidden**: Adding `.skip`, `@pytest.mark.skip`, or `t.Skip()` indefinitely without an owner, linked issue, and enforced 7-day expiry gate.
- **Strictly Forbidden**: Binding tests to static TCP ports (`3000`, `4100`, `8080`) or shared `/tmp/test-output.json` paths across parallel workers.
- **Strictly Forbidden**: Using `--forceExit` in Jest/Vitest to silence leaked interval timers or unclosed database connection pools.

## Progressive References & Worked Example

- Forensic classification matrix, runner stress flags & quarantine SLA spec: [references/flaky-root-cause-matrix.md](references/flaky-root-cause-matrix.md)
- Complete worked example (eradicating midnight clock rollover, leaked interval, port collision & shared Redis flake): [examples/flaky-checkout-timer-eradication.md](examples/flaky-checkout-timer-eradication.md)
