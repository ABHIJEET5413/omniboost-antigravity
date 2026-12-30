---
name: fe-typescript-strict-types
category: 04-frontend-web
tags: [typescript, type-safety, discriminated-unions, branded-types, narrowing]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces strict TypeScript domain modeling with hardened compiler flags, impossible-state-free
  discriminated unions, nominal branded IDs, satisfies validation, and runtime narrowing at
  untrusted JSON boundaries.
  Use when hardening tsconfig.json flags (strict, noUncheckedIndexedAccess,
  exactOptionalPropertyTypes, noImplicitOverride), modeling discriminated union state
  machines with never exhaustiveness guards, designing nominal branded IDs, applying
  satisfies for literal-preserving config checks, or replacing any and unsafe as casts
  with unknown plus Zod, Valibot, or user-defined type predicates.
  Do not use when refactoring React hook lifecycles or JSX trees (use
  fe-react-architecture), building Next.js App Router RSC routes (use
  fe-nextjs-app-router), authoring Vue/Nuxt or SvelteKit loaders (use fe-vue-nuxt or
  fe-svelte-sveltekit), structuring Zustand/Redux slices (use fe-state-management),
  configuring TanStack Query caches (use fe-server-state-caching), or designing backend
  OpenAPI specifications (use be-rest-openapi-contracts).
---

# Strict TypeScript Modeling & Boundary Narrowing

Eliminate runtime `undefined` crashes, cross-entity ID mix-ups, and silent schema drift by encoding domain invariants directly in TypeScript's type system and validating every external `unknown` payload at runtime.

## Pre-Flight Inspection Gate

Audit compiler configuration and escape-hatch density before modifying TypeScript modules:

1. **Inspect `tsconfig.json` Compiler Flags**: Check `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noFallthroughCasesInSwitch`, `verbatimModuleSyntax`, and `target`/`moduleResolution`.
2. **Count Existing Escape Hatches**: Search the target module directory for `: any`, `as any`, `as unknown as`, `@ts-ignore`, `@ts-expect-error`, and non-null `!` assertions to establish a strict reduction baseline.
3. **Identify Untrusted I/O Boundaries**: Locate every `fetch().json()`, `JSON.parse()`, `localStorage.getItem()`, URL search param read, and `postMessage` listener—each must enter as `unknown` and exit parsed through a runtime schema or type predicate.
4. **Verify Typecheck Command**: Confirm `npx tsc --noEmit` (or project references `tsc -b`) executes cleanly.

## Deterministic Execution Protocol

Follow this six-step modeling protocol for all domain models and boundary modules (see [references/strict-tsconfig-type-patterns.md](references/strict-tsconfig-type-patterns.md)):

1. **Lock Compiler Strictness Flags**:
   - Enable `strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitOverride: true`, `noFallthroughCasesInSwitch: true`, and `verbatimModuleSyntax: true` in `tsconfig.json` (plus `exactOptionalPropertyTypes: true` on new packages).
   - Handle `T | undefined` explicitly on every array/record index access (`items[0]`, `map[key]`) rather than suppressing with `!`.
2. **Replace Boolean Flag Bags with Discriminated Unions**:
   - Never model lifecycle state as `{ isLoading: boolean; isError: boolean; data?: T; error?: string }`.
   - Model disjoint variants sharing a literal discriminant (`kind` or `status`) so impossible combinations (e.g., `loading` + `error` + `data`) fail to compile.
   - Terminate every `switch (state.status)` with an `assertNever(state): never` exhaustiveness guard.
3. **Brand Nominal Identifiers & Units**:
   - Wrap primitive IDs and physical/currency units in nominal brands (`type CustomerId = string & { readonly [brand]: 'CustomerId' }`, `type Cents = number & { readonly [brand]: 'Cents' }`) constructed exclusively via validated factory helpers (`parseCustomerId`).
   - Prevent accidental argument transposition (`transfer(accountId, invoiceId)`) at compile time.
4. **Use `satisfies` to Validate Without Widening**:
   - Annotate lookup tables, route registries, and theme configs with `as const satisfies Record<RouteKey, RouteConfig>` so TypeScript validates every entry structurally while preserving narrow literal keys and tuple types.
5. **Narrow Every External Boundary From `unknown`**:
   - Type `JSON.parse` wrappers, `response.json()`, and `catch (err: unknown)` strictly as `unknown`.
   - Narrow via Zod/Valibot `.safeParse()` for complex payloads or explicit user-defined type predicates (`function isEventEnvelope(x: unknown): x is EventEnvelope`) checking every runtime property before returning `true`.
6. **Separate Public DTOs From Internal Types with Utility Precision**:
   - Prefer `readonly` properties and `ReadonlyArray<T>` on shared domain models; use `Pick`/`Omit` intentionally on stable interfaces and prefer `import type` (enforced by `verbatimModuleSyntax`) for type-only imports.

## Quantitative & Structural Guardrails

- **Zero `any` Policy**: `0` explicit `any` annotations or implicit `any` diagnostics in authored or modified files (`@typescript-eslint/no-explicit-any: "error"`).
- **Zero Unchecked Index Dereferences**: `noUncheckedIndexedAccess: true` enforced; `0` blind `arr[i]!` non-null assertions without a preceding bounds or existence check.
- **100% Switch Exhaustiveness**: Every `switch` over a discriminated union includes a compile-time `never` exhaustiveness check (`assertNever`).
- **100% Runtime Boundary Validation**: Every `fetch().json()`, `JSON.parse()`, `localStorage`, and `window.postMessage` ingress passes through a runtime validator or verified type predicate before entering typed domain code.
- **Zero Double-Cast Escape Hatches**: `0` occurrences of `as unknown as Target` or `@ts-ignore` in production source modules.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Casting raw `await res.json() as UserProfile` without runtime schema verification, which lies to the compiler whenever backend fields drift or return error payloads.
- **Strictly Forbidden**: Using `@ts-ignore` to silence compiler errors (if a third-party `.d.ts` bug is genuinely unavoidable, only `@ts-expect-error` with an upstream issue link is acceptable).
- **Strictly Forbidden**: Modeling multi-state workflows with 3+ orthogonal booleans (`isLoading`, `isSubmitting`, `isSuccess`, `hasError`) instead of a single tagged discriminated union.
- **Strictly Forbidden**: Using `enum` when a `as const` union object (`const Role = { Admin: 'admin' } as const`) provides zero runtime bloat, better tree-shaking, and full `erasableSyntaxOnly` (Node 22+ native TS strip-types) compatibility.
- **Strictly Forbidden**: Writing unsound type predicates (`function isFoo(x: unknown): x is Foo { return Boolean(x); }`) that claim narrow types without checking required discriminant and property shapes.

## Progressive References & Worked Example

- Hardened `tsconfig.json` flags, discriminated union catalog, branding & `satisfies` guide: [references/strict-tsconfig-type-patterns.md](references/strict-tsconfig-type-patterns.md)
- Complete worked example (strict payment state machine + branded IDs + boundary narrowing): [examples/typed-payment-state-machine.md](examples/typed-payment-state-machine.md)
