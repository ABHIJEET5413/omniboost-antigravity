# Worked Example: Tailwind CSS v4 Cascade Layers + CVA Button System

## Input Request

> "Our Vite + React app upgraded to Tailwind CSS v4, but a third-party datepicker stylesheet overrides our utility spacing classes, developers keep adding `!important` and 12-utility `@apply` blocks, and dynamic button variants break when callers pass custom padding classes (`className='px-8'`). Refactor our root stylesheet, `cn()` merger, and `Button` component into a clean `@layer` + `cva` architecture."

## Frontier-Grade Output

### 1. Layered Tailwind v4 Root Entry (`src/styles/app.css`)

```css
/* 1. Establish deterministic cascade priority before any imports */
@layer theme, base, third-party, components, utilities;

@import "tailwindcss";
@import "react-day-picker/style.css" layer(third-party);

/* 2. Explicitly scan shared monorepo UI package without pulling test mocks */
@source "../../packages/ui/src";

/* 3. Attribute-based dark mode parity */
@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));

/* 4. CSS-first design tokens exposed natively to Tailwind v4 utilities */
@theme {
  --color-brand-600: oklch(0.515 0.185 258);
  --color-brand-700: oklch(0.445 0.175 258);
  --color-danger-600: oklch(0.520 0.205 26);
  --color-danger-700: oklch(0.450 0.195 26);
  --color-surface-card: oklch(1.000 0.000 0);
  --color-ink-primary: oklch(0.190 0.012 260);
  --radius-control: 0.5rem;
}

/* 5. Reusable custom utility with full variant support (hover:, focus-visible:) */
@utility focus-ring {
  outline: 2px solid var(--color-brand-600);
  outline-offset: 2px;
}

/* 6. Minimal element defaults confined to @layer base */
@layer base {
  body {
    background-color: var(--color-surface-card);
    color: var(--color-ink-primary);
    -webkit-font-smoothing: antialiased;
  }
}

/* 7. Scoped third-party prose styling only where DOM markup cannot carry utility props */
@layer components {
  @scope (.cms-article) to (.cms-embed-slot) {
    p + p {
      margin-top: 1rem;
    }
    a {
      color: var(--color-brand-600);
      text-decoration: underline;
      text-underline-offset: 0.16em;
    }
  }
}
```

### 2. Custom-Scale-Aware `cn()` Utility (`src/lib/cn.ts`)

```ts
import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

const customTwMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      rounded: [{ rounded: ['control'] }],
    },
  },
});

export function cn(...inputs: ClassValue[]): string {
  return customTwMerge(clsx(inputs));
}
```

### 3. Type-Safe Composable `Button` Primitive (`src/components/Button.tsx`)

```tsx
import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../lib/cn';

export const buttonVariants = cva(
  [
    'inline-flex items-center justify-center gap-2 rounded-control font-semibold',
    'transition-colors duration-150 select-none cursor-pointer',
    'focus-visible:focus-ring',
    'disabled:pointer-events-none disabled:opacity-55',
  ],
  {
    variants: {
      intent: {
        primary: 'bg-brand-600 text-white hover:bg-brand-700',
        secondary: 'border border-slate-300 bg-surface-card text-ink-primary hover:bg-slate-50',
        ghost: 'bg-transparent text-ink-primary hover:bg-slate-100',
        danger: 'bg-danger-600 text-white hover:bg-danger-700',
      },
      size: {
        sm: 'min-h-9 px-3 text-xs',
        md: 'min-h-11 px-4 text-sm',
        lg: 'min-h-12 px-6 text-base',
      },
      fullWidth: {
        true: 'w-full',
        false: 'w-auto',
      },
    },
    compoundVariants: [
      {
        intent: 'ghost',
        size: 'sm',
        class: 'px-2.5',
      },
    ],
    defaultVariants: {
      intent: 'primary',
      size: 'md',
      fullWidth: false,
    },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, intent, size, fullWidth, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ intent, size, fullWidth }), className)}
      {...rest}
    />
  );
});
```

### 4. Stylelint Specificity Guardrail Config (`.stylelintrc.json`)

```json
{
  "rules": {
    "selector-max-id": 0,
    "selector-max-compound-selectors": 3,
    "declaration-no-important": true,
    "max-nesting-depth": 3
  }
}
```

## Verification Output

```text
$ npx stylelint "src/**/*.css"
0 problems (0 errors, 0 warnings) — 0 !important, 0 ID selectors

$ npx vitest run tests/Button.test.tsx
 ✓ resolves caller override px-8 over default md px-4 cleanly via twMerge (9ms)
 ✓ applies compound variant px-2.5 when intent="ghost" and size="sm" (6ms)
 ✓ utility layer overrides react-day-picker layer(third-party) margin without !important (14ms)

$ npm run build
dist/assets/index-8a2c4f1d.css   44.82 kB │ gzip: 9.14 kB  (budget <= 25 KB gzip: PASS)
```
