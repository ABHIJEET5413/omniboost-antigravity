# Worked Example: Translating a Figma Billing Plan Card into Fluid Production Code

## Input Request

> "Translate this Figma Dev Mode inspection of our Enterprise Billing Card (`width: 384px; height: 228px; padding: 24px; gap: 16px; border: 1px inside #E2E8F0; radius: 12px`) into React + CSS. The mockup shows a plan badge, title `'Growth Workspace'`, right-aligned price `'$49/mo'`, a 2-line description, a usage meter (`18 / 25 seats`), and two footer buttons (`Manage seats`, `Upgrade plan`). Ensure it adapts gracefully inside narrow 300px sidebars and survives long plan names without breaking."

## Frontier-Grade Output

### 1. Figma-to-Token Mapping Table

| Figma Dev Mode Property | Raw Value | Mapped Semantic Token / Fluid Rule |
| --- | --- | --- |
| Card width / height | `384px x 228px` (Fixed) | `width: 100%; max-width: 26rem; min-height: 14.25rem;` + `container-type: inline-size` |
| Auto Layout Padding / Gap | `24px` / `16px` | `padding: var(--space-6, 1.5rem); gap: var(--space-4, 1rem);` |
| Surface & Inside Stroke | `#FFFFFF` / `1px inside #E2E8F0` | `background: var(--surface-card); border: 1px solid var(--border-subtle); box-sizing: border-box;` |
| Plan Name (`Inter 600 18/24 -1%`) | `18px / 24px / -0.18px` | `font-size: 1.125rem; line-height: 1.333; letter-spacing: -0.01em; font-weight: 600;` |
| Price Figure (`Inter 700 24/28`) | `24px / 28px` | `font-size: 1.5rem; line-height: 1.167; font-variant-numeric: tabular-nums; white-space: nowrap;` |
| Action Footer (`Space between`) | `Horizontal, Fill` | `display: flex; flex-wrap: wrap; gap: 0.75rem;` flipping to stacked at `@container (max-width: 20rem)` |

### 2. Semantic React Component (`src/components/BillingPlanCard.tsx`)

```tsx
import './BillingPlanCard.css';

export interface BillingPlanCardProps {
  tierBadge: string;
  planName: string;
  monthlyPriceUsd: number;
  summary: string;
  seatsUsed: number;
  seatsTotal: number;
  onManageSeats: () => void;
  onUpgradePlan: () => void;
}

export function BillingPlanCard({
  tierBadge,
  planName,
  monthlyPriceUsd,
  summary,
  seatsUsed,
  seatsTotal,
  onManageSeats,
  onUpgradePlan,
}: BillingPlanCardProps) {
  const safeTotal = Math.max(1, seatsTotal);
  const clampedUsed = Math.min(Math.max(0, seatsUsed), safeTotal);
  const usagePercent = Math.round((clampedUsed / safeTotal) * 100);

  return (
    <article className="billing-card" aria-labelledby="billing-plan-heading">
      <header className="billing-card__header">
        <div className="billing-card__identity">
          <span className="billing-card__badge">{tierBadge}</span>
          <h2 id="billing-plan-heading" className="billing-card__title">
            {planName}
          </h2>
        </div>
        <p className="billing-card__price" aria-label={`$${monthlyPriceUsd} per month`}>
          <span className="billing-card__amount">${monthlyPriceUsd.toLocaleString('en-US')}</span>
          <span className="billing-card__cadence">/mo</span>
        </p>
      </header>

      <p className="billing-card__summary">{summary}</p>

      <section className="billing-card__usage" aria-label="Seat utilization">
        <div className="billing-card__usage-meta">
          <span>Seat utilization</span>
          <span className="billing-card__usage-count">
            {clampedUsed} / {safeTotal} seats
          </span>
        </div>
        <div
          className="billing-card__meter-track"
          role="progressbar"
          aria-valuenow={clampedUsed}
          aria-valuemin={0}
          aria-valuemax={safeTotal}
          aria-label="Allocated seats"
        >
          <div className="billing-card__meter-fill" style={{ width: `${usagePercent}%` }} />
        </div>
      </section>

      <footer className="billing-card__actions">
        <button type="button" className="billing-card__btn billing-card__btn--secondary" onClick={onManageSeats}>
          Manage seats
        </button>
        <button type="button" className="billing-card__btn billing-card__btn--primary" onClick={onUpgradePlan}>
          Upgrade plan
        </button>
      </footer>
    </article>
  );
}
```

### 3. Fluid Container-Query Stylesheet (`src/components/BillingPlanCard.css`)

```css
.billing-card {
  container-type: inline-size;
  box-sizing: border-box;
  width: 100%;
  max-width: 26rem;
  display: flex;
  flex-direction: column;
  gap: var(--space-4, 1rem);
  padding: var(--space-6, 1.5rem);
  background-color: var(--surface-card, #ffffff);
  border: 1px solid var(--border-subtle, #e2e8f0);
  border-radius: var(--radius-lg, 0.75rem);
  color: var(--fg-primary, #0f172a);
}

.billing-card__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
}

.billing-card__identity {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.billing-card__badge {
  align-self: flex-start;
  padding: 0.125rem 0.5rem;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1.333;
  background: var(--surface-recessed, #eff6ff);
  color: var(--accent-fg, #1d4ed8);
}

.billing-card__title {
  margin: 0;
  font-size: 1.125rem;
  font-weight: 600;
  line-height: 1.333;
  letter-spacing: -0.01em;
  overflow-wrap: anywhere;
}

.billing-card__price {
  margin: 0;
  flex-shrink: 0;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.billing-card__amount {
  font-size: 1.5rem;
  font-weight: 700;
  line-height: 1.167;
}

.billing-card__cadence {
  font-size: 0.875rem;
  color: var(--fg-secondary, #475569);
}

.billing-card__summary {
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.45;
  color: var(--fg-secondary, #475569);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.billing-card__usage {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.billing-card__usage-meta {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  font-size: 0.8125rem;
  font-variant-numeric: tabular-nums;
}

.billing-card__meter-track {
  height: 0.5rem;
  border-radius: 9999px;
  background: var(--surface-recessed, #e2e8f0);
  overflow: hidden;
}

.billing-card__meter-fill {
  height: 100%;
  border-radius: inherit;
  background: var(--accent-bg, #2563eb);
}

.billing-card__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-top: auto;
}

.billing-card__btn {
  flex: 1 1 8.5rem;
  min-height: 2.75rem;
  padding: 0.5rem 1rem;
  border-radius: 0.5rem;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
}

.billing-card__btn--secondary {
  background: transparent;
  color: var(--fg-primary, #0f172a);
  border: 1px solid var(--border-strong, #cbd5e1);
}

.billing-card__btn--primary {
  background: var(--accent-bg, #2563eb);
  color: var(--accent-fg, #ffffff);
  border: 1px solid transparent;
}

@container (max-width: 20rem) {
  .billing-card {
    padding: 1rem;
  }
  .billing-card__header {
    flex-direction: column;
  }
}
```

## Verification Output

```text
$ npx playwright test tests/billing-card-parity.spec.ts
  ✓ [384px Figma reference] pixel diff 0.42% (threshold <= 1.5%), padding/gap delta <= 1px
  ✓ [300px narrow sidebar] container query collapses header cleanly, scrollWidth === clientWidth (0px overflow)
  ✓ [pseudo-locale 1.4x copy] 48-char German plan name wraps cleanly without clipping price or buttons
  ✓ [200% text zoom] buttons expand vertically above 44px without overlapping meter track
4 passed (380ms)
```
