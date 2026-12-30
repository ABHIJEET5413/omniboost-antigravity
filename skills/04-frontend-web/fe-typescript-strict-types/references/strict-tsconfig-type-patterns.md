# Strict TypeScript Compiler & Domain Modeling Reference

Concrete configuration baselines, type-level patterns, and boundary narrowing templates for TypeScript 5.5–5.8 frontend codebases.

## 1. Hardened `tsconfig.json` Flag Matrix

| Flag | Default Under `strict: true`? | Bug Class Eliminated |
| --- | --- | --- |
| `strict: true` | Master switch | Enables `strictNullChecks`, `noImplicitAny`, `strictFunctionTypes`, `strictBindCallApply`, `strictPropertyInitialization`, `useUnknownInCatchVariables` |
| `noUncheckedIndexedAccess: true` | **No** (must opt in) | Forces `T \| undefined` on `arr[i]` and `record[key]` lookups, stopping `TypeError: Cannot read properties of undefined` |
| `exactOptionalPropertyTypes: true` | **No** (must opt in) | Distinguishes omitted property `{}` from explicit `{ name: undefined }` during PATCH serialization |
| `noFallthroughCasesInSwitch: true` | **No** (must opt in) | Blocks accidental `switch` case fallthrough |
| `noImplicitOverride: true` | **No** (must opt in) | Forces `override` keyword when subclassing Error or custom classes |
| `verbatimModuleSyntax: true` | **No** (must opt in) | Enforces explicit `import type`, preventing accidental runtime imports of types or broken bundler tree-shaking |
| `noUncheckedSideEffectImports: true` | **No** (TS 5.6+) | Flags typos in side-effect imports (`import './nonexistent.css'`) |
| `erasableSyntaxOnly: true` | **No** (TS 5.8+) | Bans runtime-emitting TS-only syntax (`enum`, `namespace`, parameter properties) for native Node strip-types compatibility |

## 2. Modeling Patterns: Weak vs Strict Replacement

| Problem Domain | Fragile Pattern | Strict TypeScript Pattern |
| --- | --- | --- |
| Async fetch lifecycle | `{ loading: boolean; data?: T; error?: Error }` (8 states, 5 impossible) | `{ status: 'idle' } \| { status: 'loading' } \| { status: 'ready'; data: T } \| { status: 'error'; error: AppError }` |
| Multi-tenant IDs | `function assign(userId: string, orgId: string)` (easily swapped) | `declare const brand: unique symbol; type Brand<T, B extends string> = T & { readonly [brand]: B };` |
| Config / route maps | `const ROUTES: Record<string, RouteDef> = ...` (loses literal autocomplete) | `const ROUTES = { ... } as const satisfies Record<string, RouteDef>;` |
| Catch blocks | `catch (e: any) { log(e.message); }` | `catch (err: unknown) { const msg = err instanceof Error ? err.message : String(err); }` |
| Enum-like constants | `enum Status { Open, Closed }` (reverse mapping & nominal quirks) | `export const STATUSES = ['open', 'closed'] as const; export type Status = (typeof STATUSES)[number];` |

## 3. Exhaustiveness Guard Pattern

Place one shared utility in `src/lib/assert-never.ts`:

```ts
export function assertNever(value: never, context = 'Unexpected union variant'): never {
  throw new Error(`${context}: ${JSON.stringify(value)}`);
}
```

Whenever a new variant is added to a discriminated union (for example, `status: 'refunded'`), every `switch` statement ending in `default: return assertNever(state);` immediately fails `tsc --noEmit` until updated.

## 4. Boundary Narrowing Hierarchy

1. **Schema Parser (Preferred for API/JSON/Form Boundaries)**: Use Zod or Valibot `.safeParse(raw)` to produce a typed `Result<T, ValidationError>` directly from `unknown`. One source of truth generates both runtime checks and `z.infer<typeof Schema>`.
2. **Zero-Dependency Type Predicate (Preferred for Tiny Bundles / Libraries)**:
   - Check `typeof x === 'object' && x !== null`.
   - Verify discriminant literal (`'kind' in x && x.kind === 'payment.settled'`).
   - Verify every required field's runtime `typeof` or `Array.isArray` invariant.
3. **Inferred Type Predicates (TS 5.5+)**: Simple `.filter((item) => item !== undefined)` now automatically narrows `(T | undefined)[]` to `T[]` without manual type guards—verify `typescript >= 5.5` before relying on it.

## 5. Safe Record & Array Lookup Under `noUncheckedIndexedAccess`

- Prefer `for (const item of items)` or `.map()` / `.reduce()` over manual `for (let i = 0; i < items.length; i++)` indexing.
- When indexing a lookup dictionary by an arbitrary string key, wrap in a narrow guard:
  - `const entry = table[key]; if (!entry) return fallback;`
- For fixed finite key domains (`type Tier = 'free' | 'pro' | 'enterprise'`), check `Object.hasOwn(TIER_MAP, key)` or map via a `Record<Tier, Config>` typed strictly with `Tier` keys so valid accesses remain non-nullable when the key is already narrowed to `Tier`.
