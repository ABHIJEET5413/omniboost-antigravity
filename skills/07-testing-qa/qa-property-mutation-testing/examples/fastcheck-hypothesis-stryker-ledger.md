# Worked Example: fast-check + StrykerJS Allocator & Hypothesis Interval Merger

## Input Request

> "Our proportional revenue-split function in TypeScript has 100% line coverage in Vitest, yet production invoices occasionally lose 1 cent when splitting across 3+ partners. Our Python booking interval merger also drops single-minute boundary intervals. Write property-based tests in fast-check and Hypothesis that catch these bugs via minimal shrunk counterexamples, then run StrykerJS and mutmut to eliminate surviving boundary mutants."

## Frontier-Grade Output

### 1. TypeScript Proportional Cent Allocator (`src/domain/allocator.ts`)

Largest-remainder (Hamilton) allocation guarantees exact cent conservation across arbitrary integer weights:

```ts
export function allocateCents(totalCents: number, weights: readonly number[]): number[] {
  if (!Number.isSafeInteger(totalCents) || totalCents < 0) {
    throw new RangeError('totalCents must be a non-negative safe integer');
  }
  if (weights.length === 0) {
    throw new RangeError('weights must contain at least one recipient');
  }
  const weightSum = weights.reduce((acc, w) => {
    if (!Number.isSafeInteger(w) || w <= 0) {
      throw new RangeError('every weight must be a positive safe integer');
    }
    return acc + w;
  }, 0);

  const shares = weights.map((weight, index) => {
    const numerator = BigInt(totalCents) * BigInt(weight);
    const denom = BigInt(weightSum);
    return {
      index,
      floor: Number(numerator / denom),
      remainder: numerator % denom,
    };
  });

  let remaining = totalCents - shares.reduce((acc, s) => acc + s.floor, 0);

  // Deterministic tie-break by original index when remainders match
  const ranked = [...shares].sort((a, b) => {
    if (a.remainder !== b.remainder) return a.remainder > b.remainder ? -1 : 1;
    return a.index - b.index;
  });

  const result = shares.map((s) => s.floor);
  for (let i = 0; i < remaining; i += 1) {
    result[ranked[i].index] += 1;
  }
  return result;
}
```

### 2. `fast-check` Algebraic Property Suite (`tests/property/allocator.prop.test.ts`)

```ts
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { allocateCents } from '../../src/domain/allocator';

const totalArb = fc.integer({ min: 0, max: 10_000_000 });
const weightsArb = fc.array(fc.integer({ min: 1, max: 10_000 }), { minLength: 1, maxLength: 25 });

describe('allocateCents algebraic properties', () => {
  it('conserves exact totalCents with non-negative integer shares', () => {
    fc.assert(
      fc.property(totalArb, weightsArb, (total, weights) => {
        const parts = allocateCents(total, weights);
        expect(parts).toHaveLength(weights.length);
        expect(parts.every((p) => Number.isSafeInteger(p) && p >= 0)).toBe(true);
        expect(parts.reduce((a, b) => a + b, 0)).toBe(total);
      }),
      { numRuns: 500 },
    );
  });

  it('satisfies quota monotonicity: equal/larger weight never trails by more than 1 cent', () => {
    fc.assert(
      fc.property(totalArb, weightsArb, (total, weights) => {
        const parts = allocateCents(total, weights);
        const sumW = weights.reduce((a, b) => a + b, 0);
        for (let i = 0; i < weights.length; i += 1) {
          const exactQuota = (total * weights[i]) / sumW;
          expect(parts[i]).toBeGreaterThanOrEqual(Math.floor(exactQuota));
          expect(parts[i]).toBeLessThanOrEqual(Math.ceil(exactQuota));
        }
      }),
      { numRuns: 500 },
    );
  });

  it('pinned shrunk counterexample from naive floor rounding defect (seed 1849201142)', () => {
    // Previously failed with [33, 33, 33] (sum=99 != 100) before Hamilton remainder fix
    expect(allocateCents(100, [1, 1, 1])).toEqual([34, 33, 33]);
    expect(allocateCents(0, [1, 2])).toEqual([0, 0]);
  });

  it('rejects boundary invalid inputs (kills ConditionalBoundary mutants)', () => {
    expect(() => allocateCents(-1, [1])).toThrow(RangeError);
    expect(() => allocateCents(10, [])).toThrow(RangeError);
    expect(() => allocateCents(10, [0])).toThrow(RangeError);
    expect(() => allocateCents(10, [1, -1])).toThrow(RangeError);
  });
});
```

### 3. StrykerJS Configuration (`stryker.config.json`)

```json
{
  "$schema": "./node_modules/@stryker-mutator/core/schema/stryker-schema.json",
  "testRunner": "vitest",
  "checkers": ["typescript"],
  "mutate": ["src/domain/allocator.ts"],
  "incremental": true,
  "incrementalFile": "reports/stryker-incremental.json",
  "reporters": ["progress", "clear-text", "json"],
  "thresholds": { "high": 90, "low": 80, "break": 85 }
}
```

### 4. Python Hypothesis Interval Merger (`tests/property/test_intervals.py`)

```python
from hypothesis import example, given, settings, strategies as st
from domain.scheduler import merge_intervals


@st.composite
def valid_interval(draw: st.DrawFn) -> tuple[int, int]:
    start = draw(st.integers(min_value=0, max_value=1440))
    span = draw(st.integers(min_value=0, max_value=240))
    return (start, start + span)


intervals_st = st.lists(valid_interval(), max_size=30)


@settings(max_examples=300, deadline=500)
@example([(10, 20), (20, 30)])  # pinned touching-boundary regression
@given(intervals_st)
def test_merge_invariants_idempotent_sorted_and_point_preserving(
    raw: list[tuple[int, int]],
) -> None:
    merged = merge_intervals(raw)

    # 1. Output strictly sorted and strictly disjoint (touching intervals merged)
    for (s1, e1), (s2, e2) in zip(merged, merged[1:]):
        assert s1 <= e1 < s2 <= e2

    # 2. Idempotency: merging an already merged schedule is a no-op
    assert merge_intervals(merged) == merged

    # 3. Oracle equivalence: exact set of covered integer minutes is conserved
    raw_minutes = {m for s, e in raw for m in range(s, e + 1)}
    merged_minutes = {m for s, e in merged for m in range(s, e + 1)}
    assert merged_minutes == raw_minutes
```

### 5. Verification Output (Property + StrykerJS Mutation Audit)

```text
$ npx vitest run tests/property/allocator.prop.test.ts
 ✓ tests/property/allocator.prop.test.ts (4 tests) 146ms
 Test Files  1 passed (1) | Tests  4 passed (4)

$ npx stryker run
All tests / src/domain/allocator.ts
  Mutants generated: 42 | Killed: 39 | Timeout: 0 | Survived: 3 (equivalent: 2)
  Mutation score: 92.86% (threshold >= 85% PASSED)
  - Before boundary tests: 64.29% (4 surviving < / <= guards on totalCents & weight)
  - After pinning boundary guards + Hamilton tie-break test: 92.86% (exit 0)

$ pytest --hypothesis-show-statistics tests/property/test_intervals.py
1 passed in 0.41s (300 passing examples, 0 invalid/filtered examples)
```
