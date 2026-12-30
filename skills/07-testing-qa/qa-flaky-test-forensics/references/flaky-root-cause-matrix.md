# Flaky Test Forensics — Root-Cause Matrix, Stress CLI Flags & Quarantine SLA

## 1. Six-Vector Flake Diagnostic Matrix

| Flake Vector | Typical CI Symptom | Isolation Probe | Permanent Fix Pattern |
| --- | --- | --- | --- |
| **Async Settle Race** | Passes on fast laptop; fails on throttled 2-vCPU CI runner with stale DOM or `404` | Throttle CPU (`--cpus=1`), add `150ms` network delay, inspect trace timeline | Await explicit state transition (`waitForResponse`, `expect.poll`, signal channel); ban fixed `sleep()` |
| **Shared Mutable State** | Passes 50/50 alone; fails randomly when run in parallel or shuffled order | Run with `--sequence.shuffle` / `pytest-randomly` and record preceding test | Isolate per-test DB transaction/schema, unique Redis key prefix (`test:${id}:*`), reset module singletons in `afterEach` |
| **Leaked Timers & Handles** | Runner hangs after tests complete or fails with `Cannot log after tests are done` | Run `jest --detectOpenHandles`, Node `why-is-node-running`, or Go goroutine dump | Track and `.clear()` every `setInterval`/`setTimeout`; close HTTP servers, DB pools, and WS clients in `afterEach`/`t.Cleanup` |
| **Port & Filesystem Collisions** | Intermittent `EADDRINUSE` or `ENOENT` under `--workers >= 2` | Run suite with `--workers=8` and log bound sockets/paths | Listen on `127.0.0.1:0` and read `server.address().port`; allocate per-test `fs.mkdtemp()` directories |
| **Wall-Clock & Timezone Drift** | Fails only near midnight UTC, month boundaries, DST shifts, or slow CI ticks | Run under `TZ=Pacific/Kiritimati` and mock `2026-12-31T23:59:59.950Z` | Inject `Clock` interface or freeze time (`vi.useFakeTimers()`, `freezegun`); compare monotonic `performance.now()` for durations |
| **Nondeterministic Ordering / RNG** | Occasional assertion mismatch on array order, pagination tie-breakers, or random emails | Seed PRNG explicitly and run SQL `EXPLAIN` for missing `ORDER BY` | Add deterministic tie-breaker `ORDER BY created_at, id`; seed Faker/RNG; sort unordered set comparisons |

## 2. Repeat-Until-Fail & Order-Randomization CLI Reference

| Ecosystem / Runner | Repeat-Until-Fail Stress Command | Order Randomization & Concurrency | Leak / Race Detector |
| --- | --- | --- | --- |
| **Playwright** | `npx playwright test spec.ts --repeat-each=50 --retries=0 --workers=4` | `--fully-parallel --shard=1/4` | `--trace=on-first-retry` (or `--trace=retain-on-failure`) |
| **Vitest** | `for i in $(seq 1 50); do npx vitest run spec.ts --bail=1 \|\| break; done` | `--sequence.shuffle --pool=threads` | `--no-file-parallelism` (for bisection) + `wtfnode` |
| **Jest** | `for i in $(seq 1 50); do npx jest spec.ts --runInBand \|\| break; done` | `jest-circus` custom sequencer with logged seed | `--detectOpenHandles --logHeapUsage` (ban `--forceExit`) |
| **Pytest** | `pytest tests/test_order.py --count=50 -x` (`pytest-repeat`) | `--randomly-seed=last` (`pytest-randomly`) + `-n auto` | `-W error::ResourceWarning` + `faulthandler` timeout |
| **Go `testing`** | `go test -race -count=50 -failfast ./pkg/checkout/...` | `-shuffle=on -parallel=8` | `-race` + `go.uber.org/goleak` (`goleak.VerifyTestMain`) |
| **Rust `cargo`** | `cargo nextest run --count 50 --no-fail-fast` | `--test-threads=8` | `MIRIFLAGS` / Tokio `current_thread` paused clock |

## 3. Binary-Search Pollution Bisector Protocol

When test `T` passes 50/50 in isolation (`--workers=1`) yet fails inside a 40-file suite:

1. Capture the exact worker execution order from the failing CI job log (list `S = [A1, A2, ..., Ak, T]`).
2. Verify `[A1..Ak, T]` reproduces the failure in single-worker sequential mode (`--workers=1`).
3. Split `A1..Ak` in half: run `[A1..A(k/2), T]` and `[A(k/2+1)..Ak, T]`.
4. Recurse in `O(log k)` runs (at most 6 runs for 64 files) until the exact culprit pair `[Culprit, T]` reproduces deterministically.
5. Diff globals, environment variables (`process.env`), database tables, Redis keys, and singleton registries before and after `Culprit`.

## 4. Time-Boxed Quarantine SLA Governance

Quarantine is a short-lived circuit breaker for CI throughput—never a permanent graveyard:

- **Entry Criteria**: Flake rate `>= 2%` over the trailing 72 hours AND confirmed root-cause fix requires > 4 hours or depends on an external service upgrade.
- **Mandatory Metadata Annotation**: Every quarantined spec must declare `owner`, `issue`, and `expires` (`YYYY-MM-DD`, strictly `<= 7` days from quarantine date).
- **CI Execution Split**:
  - PR merge gate excludes `@quarantine` tests so unrelated merges are unblocked.
  - Main-branch scheduled workflow executes `@quarantine` tests every 4 hours with `--repeat-each=10` and publishes pass-rate telemetry.
- **Automated Expiry Enforcement**: A CI lint check fails main if `today > expires` on any quarantined annotation, forcing either (a) verified root-cause fix + promotion back to blocking gate, or (b) explicit test deletion with engineering lead sign-off.
- **Portfolio Ceiling**: Total quarantined specs must remain `< 2%` of the test suite (or `<= 5` tests for suites under 250 specs). Exceeding the ceiling triggers a mandatory stabilization freeze on new feature merges.

## 5. Async Settle Replacement Reference

| Flaky Pattern (Ban) | Why It Races Under CI Load | Deterministic Replacement |
| --- | --- | --- |
| `await page.waitForTimeout(1000)` | Arbitrary wall-clock guess; fails whenever GC or CI vCPU stalls > 1000ms | `await expect(locator).toBeVisible()` or `await page.waitForResponse(r => r.url().includes('/api/orders') && r.status() === 200)` |
| `setTimeout(resolve, 200)` in Node unit tests | Event-loop tick jitter breaks timer ordering under thread pools | `vi.useFakeTimers()` + `await vi.advanceTimersByTimeAsync(200)` or explicit `EventEmitter` / `Promise` barrier |
| `time.sleep(0.5)` in Python async tests | Slow containers miss background coroutine completion | `asyncio.wait_for(event.wait(), timeout=2.0)` or polling helper with bounded deadline |
| `time.Sleep(100 * time.Millisecond)` in Go | Goroutine scheduler does not guarantee wake order on 2-core CI | Buffered channel synchronization (`select { case <-done: case <-time.After(2 * time.Second): t.Fatal("timeout") }`) |
| `expect(rows).toEqual(expected)` on SQL query without `ORDER BY` | Parallel index scans or heap VACUUM reorder returned tuples | Add deterministic SQL tie-breaker (`ORDER BY created_at ASC, id ASC`) or sort both sides explicitly |

## 6. Weekly CI Flake Telemetry & Escalation Thresholds

Track every test outcome (`pass`, `fail`, `flaky_pass_on_retry`) by `(test_id, git_sha, runner_os, worker_count)` in CI JSON/JUnit reports:

- **Flake Rate Formula**: `flake_rate = (runs_passing_only_on_retry + intermittent_same_sha_failures) / total_runs`
- **Green Zone (`< 0.5%`)**: Normal monitoring; zero retries needed on 99.5%+ of PR builds.
- **Yellow Zone (`0.5% – 1.9%`)**: Auto-open forensic ticket assigned to owning team with last 3 failure traces attached.
- **Red Zone (`>= 2.0%` or `>= 3` failures in 24h)**: Mandatory 50x local stress reproduction within 1 business day, or time-boxed quarantine entry (`<= 7` days).

