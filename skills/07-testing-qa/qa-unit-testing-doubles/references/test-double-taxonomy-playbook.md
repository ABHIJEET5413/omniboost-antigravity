# Test-Double Taxonomy & Deterministic Unit Playbook

## 1. Meszaros Test-Double Selection Matrix

Choose the lowest-coupling double that satisfies the unit's boundary contract. Prefer real pure objects first, stateful Fakes second, and strict Mocks last.

| Double Type | Definition | Recommended Use Case | Failure Mode When Misused |
| --- | --- | --- | --- |
| **Real Collaborator** | Actual immutable value object or pure helper | Money types, parsers, validators, domain entities | Avoid only when I/O, network, or slow crypto is invoked |
| **Dummy** | Parameter passed to satisfy a type signature, never read | Required logger or trace context in unrelated calculation test | Hides missing null-guards if suddenly dereferenced |
| **Stub** | Returns canned deterministic values or errors for indirect inputs | `Clock.now()`, `FeatureFlags.isEnabled()`, `FxRateFeed.get()` | Branching stub logic turns into an untested shadow implementation |
| **Fake** | Working in-memory implementation with simplified storage | `InMemoryOrderRepo`, `FakeQueue`, `MemoryCache` | Contract drift if fake is not verified by the same contract suite as prod |
| **Spy** | Records indirect outbound side effects for post-hoc inspection | Auditing emitted domain events or outbound email envelopes | Over-specifying irrelevant fields (timestamps, trace IDs) causes churn |
| **Mock** | Pre-programmed expectation that fails on call-order/arg mismatch | Fire-and-forget external boundary (`BillingWebhookClient`) where no state exists | Couples tests to internal refactoring; passes even when real contract breaks |

## 2. Boundary Value & Equivalence Partitioning Checklist

Every table-driven unit suite for domain logic MUST explicitly test each applicable partition:

| Domain Dimension | Mandatory Probe Inputs | Common Defect Caught |
| --- | --- | --- |
| **Integers & Money (minor units)** | `0`, `1`, `-1`, `MAX_SAFE_INTEGER`, midpoint rounding (`0.5` cents), banker's vs half-up | Overflow, sign inversion, penny drift across splits |
| **Strings & Identifiers** | `""`, whitespace-only `"   "`, max length `N` and `N+1`, NUL byte `\u0000`, RTL/emoji grapheme clusters (`"👨‍👩‍👧‍👦"`) | UTF-16 `.length` truncation, trim inconsistencies |
| **Collections & Pagination** | `[]`, 1 element, exact page boundary (`limit`), `limit + 1`, duplicate keys, unsorted input | Off-by-one cursor skip, mutation of caller's input slice |
| **Time & Calendars** | UTC midnight rollover, Feb 29 leap day (`2024-02-29`), spring-forward DST gap (`2026-03-08T02:30` America/New_York), fall-back ambiguous hour, epoch `0` | Hardcoded `86400s` day math, local-TZ host dependency |
| **State Machines** | Valid transition, idempotent repeat transition, forbidden backward jump, terminal-state mutation | Missing guard clause allowing double-refund or state resurrection |
| **Floating Point / Rates** | `0.0`, `-0.0`, `NaN`, `Infinity`, `0.1 + 0.2`, sub-epsilon tolerance | `===` float comparisons failing silently or producing `NaN` totals |

## 3. Runner Hardening Flags by Ecosystem

| Ecosystem | Shuffle / Isolation Command | Race & Strict Mock Settings |
| --- | --- | --- |
| **Vitest** | `npx vitest run --sequence.shuffle --pool=threads` | `restoreMocks: true`, `unstubEnvs: true`, `unstubGlobals: true` in `vitest.config.ts` |
| **Jest** | `npx jest --randomize --detectOpenHandles` | `clearMocks: true`, `resetMocks: true`, `restoreMocks: true` in `jest.config.ts` |
| **Pytest** | `pytest --random-order -W error --strict-markers` | `autospec=True` on any `unittest.mock.create_autospec`; `monkeypatch` over manual `os.environ` edits |
| **Go `testing`** | `go test -race -count=1 -shuffle=on ./...` | Call `t.Parallel()` on pure subtests; register teardown via `t.Cleanup(...)`; use `t.Setenv` (non-parallel only) |

## 4. Clock & Entropy Injection Idioms

1. **TypeScript / Vitest**:
   - Accept `clock: { now(): number } = { now: () => Date.now() }` in domain services instead of calling `Date.now()` directly.
   - When third-party code reads system time internally, scope `vi.useFakeTimers({ now: new Date('2026-01-15T00:00:00Z') })` inside `beforeEach` and pair with `vi.useRealTimers()` in `afterEach`.
2. **Python / Pytest**:
   - Inject `clock: Callable[[], datetime] = lambda: datetime.now(timezone.utc)` or pass `rng: random.Random` seeded with `random.Random(42)`.
   - Never call `time.sleep` in retry unit tests; inject `sleep_fn: list[float].append` to assert exact backoff intervals in microseconds.
3. **Go**:
   - Pass `now func() time.Time` (or `clock.Clock` interface) to constructors; advance a `FakeClock` explicitly via `clk.Advance(1500 * time.Millisecond)` to verify TTL expiry and sliding windows instantaneously.

## 5. Assertion Anti-Tautology Review Gate

Before merging any unit test file, audit assertions against four questions:
- **Mutation Test**: If I flip `>=` to `>` or negate an `if` condition in the subject, does at least one test fail immediately?
- **Refactor Survival**: If I inline or split a private helper inside the subject without altering its public behavior, do all tests still pass?
- **Failure Readability**: Does a failed assertion print both expected and actual domain values (e.g., `assert got == want`, `expect(invoice).toMatchObject(...)`) rather than `AssertionError: False is not True`?
- **No Unwanted Side-Effect Masking**: If a Stub receives unexpected arguments outside its configured contract, does it throw explicitly instead of returning `undefined` / `None` silently?
