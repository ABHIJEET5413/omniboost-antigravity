# Worked Example: Replacing Brittle Mocks with Behavioral Fakes & Table Tests

## Input Request

> "Our subscription proration tests in Vitest break every time we rename internal helper methods because they spy on 4 mocked repository methods, and our Go token-bucket rate limiter tests flake on slow CI runners because they call `time.Sleep(110 * time.Millisecond)`. Refactor both into deterministic, behavior-driven unit suites."

## Frontier-Grade Output

### 1. TypeScript / Vitest — Stateful In-Memory Fake + Injected Clock

Replace brittle mock chains (`expect(repo.findPlan).toHaveBeenCalledBefore(repo.saveLineItem)`) with an in-memory `FakeBillingLedger`, deterministic `FixedClock`, and table-driven integer-cent boundary assertions.

```ts
// src/billing/proration.ts
export interface Clock {
  now(): Date;
}

export interface LedgerEntry {
  readonly accountId: string;
  readonly amountCents: number;
  readonly reason: 'proration_credit' | 'proration_charge';
  readonly recordedAt: string;
}

export interface BillingLedger {
  append(entry: LedgerEntry): void;
  entriesFor(accountId: string): readonly LedgerEntry[];
}

export interface PlanSwitchInput {
  accountId: string;
  oldMonthlyCents: number;
  newMonthlyCents: number;
  cycleStartIso: string;
  cycleEndIso: string;
}

export class InvalidCycleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidCycleError';
  }
}

export function applyPlanProration(
  input: PlanSwitchInput,
  deps: { ledger: BillingLedger; clock: Clock },
): number {
  const startMs = Date.parse(input.cycleStartIso);
  const endMs = Date.parse(input.cycleEndIso);
  const nowMs = deps.clock.now().getTime();

  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs <= startMs) {
    throw new InvalidCycleError('Cycle end must strictly follow cycle start');
  }
  if (nowMs < startMs || nowMs > endMs) {
    throw new InvalidCycleError('Switch timestamp falls outside active billing cycle');
  }
  if (input.oldMonthlyCents < 0 || input.newMonthlyCents < 0) {
    throw new RangeError('Plan prices in cents must be non-negative integers');
  }

  const totalMs = endMs - startMs;
  const remainingMs = endMs - nowMs;
  const deltaCents = input.newMonthlyCents - input.oldMonthlyCents;
  // Integer half-away-from-zero rounding avoids float drift across currencies
  const rawCents = (deltaCents * remainingMs) / totalMs;
  const netCents = rawCents >= 0 ? Math.round(rawCents) : -Math.round(Math.abs(rawCents));

  if (netCents !== 0) {
    deps.ledger.append({
      accountId: input.accountId,
      amountCents: netCents,
      reason: netCents > 0 ? 'proration_charge' : 'proration_credit',
      recordedAt: new Date(nowMs).toISOString(),
    });
  }
  return netCents;
}
```

```ts
// tests/billing/proration.test.ts
import { describe, expect, it } from 'vitest';
import {
  applyPlanProration,
  InvalidCycleError,
  type BillingLedger,
  type Clock,
  type LedgerEntry,
} from '../../src/billing/proration';

class FakeBillingLedger implements BillingLedger {
  private readonly rows: LedgerEntry[] = [];
  append(entry: LedgerEntry): void {
    this.rows.push({ ...entry });
  }
  entriesFor(accountId: string): readonly LedgerEntry[] {
    return this.rows.filter((r) => r.accountId === accountId);
  }
}

const fixedClock = (iso: string): Clock => ({ now: () => new Date(iso) });

describe('applyPlanProration', () => {
  const cycleStartIso = '2026-04-01T00:00:00.000Z';
  const cycleEndIso = '2026-05-01T00:00:00.000Z'; // 30-day cycle

  it.each([
    {
      label: 'mid-cycle upgrade charges exact half of price delta',
      oldMonthlyCents: 2000,
      newMonthlyCents: 5000,
      switchAt: '2026-04-16T00:00:00.000Z',
      expectedNet: 1500,
      expectedReason: 'proration_charge' as const,
    },
    {
      label: 'mid-cycle downgrade issues symmetric credit',
      oldMonthlyCents: 5000,
      newMonthlyCents: 2000,
      switchAt: '2026-04-16T00:00:00.000Z',
      expectedNet: -1500,
      expectedReason: 'proration_credit' as const,
    },
    {
      label: 'upgrade at exact cycle end records zero ledger entries',
      oldMonthlyCents: 2000,
      newMonthlyCents: 9900,
      switchAt: '2026-05-01T00:00:00.000Z',
      expectedNet: 0,
      expectedReason: null,
    },
    {
      label: 'odd-cent 1-day remaining upgrade rounds half-up deterministically',
      oldMonthlyCents: 1000,
      newMonthlyCents: 1015,
      switchAt: '2026-04-30T00:00:00.000Z',
      expectedNet: 1, // 15 * (1/30) = 0.5 -> rounds to 1 cent
      expectedReason: 'proration_charge' as const,
    },
  ])('$label', ({ oldMonthlyCents, newMonthlyCents, switchAt, expectedNet, expectedReason }) => {
    const ledger = new FakeBillingLedger();

    const net = applyPlanProration(
      { accountId: 'acct_42', oldMonthlyCents, newMonthlyCents, cycleStartIso, cycleEndIso },
      { ledger, clock: fixedClock(switchAt) },
    );

    expect(net).toBe(expectedNet);
    const entries = ledger.entriesFor('acct_42');
    if (expectedReason === null) {
      expect(entries).toHaveLength(0);
    } else {
      expect(entries).toEqual([
        {
          accountId: 'acct_42',
          amountCents: expectedNet,
          reason: expectedReason,
          recordedAt: switchAt,
        },
      ]);
    }
  });

  it('rejects switch timestamps strictly after cycle end without writing to ledger', () => {
    const ledger = new FakeBillingLedger();
    expect(() =>
      applyPlanProration(
        {
          accountId: 'acct_42',
          oldMonthlyCents: 2000,
          newMonthlyCents: 4000,
          cycleStartIso,
          cycleEndIso,
        },
        { ledger, clock: fixedClock('2026-05-01T00:00:00.001Z') },
      ),
    ).toThrow(InvalidCycleError);
    expect(ledger.entriesFor('acct_42')).toHaveLength(0);
  });
});
```

### 2. Go `testing` — Zero-Sleep Token Bucket with `FakeClock` & Parallel Subtests

```go
// ratelimit/bucket_test.go
package ratelimit_test

import (
	"testing"
	"time"
	"example.com/app/ratelimit"
)

type fakeClock struct{ current time.Time }

func (f *fakeClock) Now() time.Time          { return f.current }
func (f *fakeClock) Advance(d time.Duration) { f.current = f.current.Add(d) }

func TestTokenBucketRefillBoundaries(t *testing.T) {
	t.Parallel()
	cases := []struct {
		name        string
		burst       int
		refillEvery time.Duration
		steps       []struct {
			advance time.Duration
			wantOK  bool
		}
	}{
		{
			name:        "burst exhaustion then exact boundary refill",
			burst:       2,
			refillEvery: 100 * time.Millisecond,
			steps: []struct {
				advance time.Duration
				wantOK  bool
			}{
				{0, true},
				{0, true},
				{0, false},
				{99 * time.Millisecond, false},
				{1 * time.Millisecond, true},
			},
		},
		{
			name:        "idle period caps tokens at burst ceiling",
			burst:       2,
			refillEvery: 50 * time.Millisecond,
			steps: []struct {
				advance time.Duration
				wantOK  bool
			}{
				{5 * time.Second, true},
				{0, true},
				{0, false},
			},
		},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			t.Parallel()
			clk := &fakeClock{current: time.Date(2026, 4, 1, 0, 0, 0, 0, time.UTC)}
			b := ratelimit.NewBucket(tc.burst, tc.refillEvery, clk.Now)
			for i, step := range tc.steps {
				clk.Advance(step.advance)
				if got := b.Allow(); got != step.wantOK {
					t.Fatalf("step %d (+%v): got Allow()=%v, want %v", i, step.advance, got, step.wantOK)
				}
			}
		})
	}
}
```

### 3. Verification Output

```text
$ npx vitest run --sequence.shuffle tests/billing/proration.test.ts
 ✓ tests/billing/proration.test.ts (5 tests) 9ms
 Test Files  1 passed (1)
      Tests  5 passed (5)
   Duration  182ms

$ go test -race -count=3 -shuffle=on ./ratelimit/...
-test.shuffle 1775001604912837100
ok  	example.com/app/ratelimit	0.014s
```
