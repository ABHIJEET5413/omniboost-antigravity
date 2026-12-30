---
name: fe-svelte-sveltekit
category: 04-frontend-web
tags: [svelte5, runes, sveltekit, progressive-enhancement, ssr]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Architects Svelte 5 rune-based reactivity and SvelteKit full-stack routes with
  server-only load functions, progressively enhanced form actions, strict SSR/CSR
  boundaries, and scoped transitions.
  Use when writing Svelte 5 runes ($state, $state.raw, $derived, $effect, $props,
  $bindable, snippets), building SvelteKit +page.server.ts and +layout.server.ts load
  functions, wiring progressively enhanced form actions with use:enhance, isolating
  $env/static/private secrets across SSR/CSR boundaries, or configuring scoped Svelte
  transitions.
  Do not use when refactoring React 18/19 hooks or JSX trees (use
  fe-react-architecture), configuring Next.js App Router RSC routes (use
  fe-nextjs-app-router), writing Vue 3 Composition API or Nuxt Nitro handlers (use
  fe-vue-nuxt), tuning Zustand or Redux client stores (use fe-state-management),
  managing TanStack Query or SWR caches (use fe-server-state-caching), or auditing
  standalone TypeScript union libraries (use fe-typescript-strict-types).
---

# Svelte 5 Runes & SvelteKit Architecture

Build fine-grained Svelte 5 interfaces using `$state` and `$derived` runes while keeping SvelteKit data loading, mutation validation, and secrets strictly inside server boundaries with zero-JS-capable progressive enhancement.

## Pre-Flight Inspection Gate

Inspect the SvelteKit workspace before editing `.svelte`, `.svelte.ts`, or route files:

1. **Verify Svelte 5 Runes Mode**: Read `package.json` (`svelte >= 5.0.0`, `@sveltejs/kit >= 2.x`) and `svelte.config.js` (`compilerOptions.runes`, configured adapter such as `adapter-node`, `adapter-vercel`, or `adapter-cloudflare`).
2. **Audit Env & Server Module Boundaries**: Confirm private credentials import solely from `$env/static/private` or `$env/dynamic/private` inside `*.server.ts` files and `$lib/server/*`.
3. **Check `hooks.server.ts` & `app.d.ts`**: Inspect `App.Locals` and `handle` hooks to see how authenticated sessions and CSRF origin protection are propagated.
4. **Locate Verification Commands**: Confirm `npx svelte-kit sync && npx svelte-check --tsconfig ./tsconfig.json` runs cleanly.

## Deterministic Execution Protocol

Follow this six-step engineering flow across Svelte 5 and SvelteKit routes (see [references/svelte5-runes-sveltekit-patterns.md](references/svelte5-runes-sveltekit-patterns.md)):

1. **Default to `$derived` Over `$effect` State Synchronization**:
   - Declare primary reactive state with `$state()` (use `$state.raw()` for large immutable lists/API payloads to skip deep proxy wrapping).
   - Compute every derived value using `$derived(expr)` or `$derived.by(() => { ... })`—never mutate another `$state` variable inside `$effect`.
   - Reserve `$effect` strictly for DOM synchronization, canvas drawing, or external third-party widgets, always returning a deterministic teardown closure.
2. **Type Component Contracts with Runes & Snippets**:
   - Destructure typed props via `let { item, value = $bindable(''), header }: Props = $props();` and use `{#snippet}` + `{@render}` in place of legacy `<slot>` syntax.
   - Replace Svelte 4 `export let` and `$:` reactive statements when authoring or migrating Svelte 5 modules.
3. **Separate Server Loads (`+page.server.ts`) from Universal Loads (`+page.ts`)**:
   - Keep database reads, private API tokens, and session checks inside `+page.server.ts` or `+layout.server.ts`, returning minimal serializable plain objects.
   - Avoid waterfall chains from `await parent()` by starting independent server queries before awaiting `parent()` or using `Promise.all`.
   - Use SvelteKit's event `fetch` parameter inside load functions (never global `fetch`) so relative URLs resolve on SSR and responses inline into hydration data without double-fetching.
4. **Build Progressively Enhanced Form Actions (`use:enhance`)**:
   - Define named actions (`export const actions = { create: async ({ request, locals }) => ... }`) in `+page.server.ts` so every mutation succeeds even before client hydration or with JavaScript disabled.
   - Verify `locals.user`, parse `await request.formData()` with Zod, return `fail(400 | 422, { fieldErrors, values })` on validation errors (never echoing password fields back!), and call `redirect(303, ...)` **outside** `try/catch` (or rethrow `isRedirect(err)`).
   - Enhance the `<form method="POST" action="?/create" use:enhance={...}>` on the client for pending indicators and selective `update({ reset: false })`.
5. **Isolate Request State on SSR**:
   - Never share mutable `$state` runes or writable stores across users at module top level during SSR; bind per-request client state via `setContext`/`getContext` inside root `+layout.svelte` or serialize read-only server data via `PageData`.
6. **Scope Transitions & Respect Reduced Motion**:
   - Keep Svelte transitions local (Svelte 5 default; avoid `|global` on frequently updated list rows) and guard transition durations against `prefers-reduced-motion: reduce`.

## Quantitative & Structural Guardrails

- **Zero `$effect` State Sync**: `0` `$effect` blocks whose primary purpose is assigning another `$state` variable derivable via `$derived` or an event handler.
- **100% Server Secret Isolation**: `0` imports of `$lib/server/*`, `$env/*/private`, or database clients inside `+page.ts`, `+layout.ts`, or `.svelte` files.
- **Zero-JS Mutation Parity**: `100%` of primary CRUD forms submit via native `<form method="POST">` wired to `+page.server.ts` actions before layering `use:enhance`.
- **Clean Control-Flow Propagation**: `0` `try/catch` blocks swallowing SvelteKit `redirect()` or `error()` throws without checking `isRedirect(err)` / `isHttpError(err)`.
- **Zero Compiler Diagnostics**: `npx svelte-check --threshold warning` exits `0` with zero rune or a11y warnings.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Exporting a module-level mutable `$state` rune (`export const session = $state({ user: null })`) from a shared `.svelte.ts` file rendered on SSR, causing cross-user session leakage across concurrent server requests.
- **Strictly Forbidden**: Mixing legacy Svelte 4 syntax (`export let`, `$:`, `createEventDispatcher`, `<slot>`) and Svelte 5 runes (`$props`, `$derived`) inside the same `.svelte` file.
- **Strictly Forbidden**: Catching `redirect(303, '/done')` inside a generic `catch (err) { return fail(500, ...); }` block, converting a valid redirect into an HTTP 500 error.
- **Strictly Forbidden**: Using `$state` deep proxies on 10,000-row immutable datasets instead of `$state.raw`, causing needless proxy allocation latency.
- **Strictly Forbidden**: Passing unvalidated `Object.fromEntries(await request.formData())` directly into ORM `.create()` / `.update()` calls without explicit schema validation and server-derived ownership fields.

## Progressive References & Worked Example

- Svelte 5 runes reference, SvelteKit load/action contract & SSR isolation rules: [references/svelte5-runes-sveltekit-patterns.md](references/svelte5-runes-sveltekit-patterns.md)
- Complete worked example (progressively enhanced checkout action + Svelte 5 runes): [examples/sveltekit-progressive-checkout-action.md](examples/sveltekit-progressive-checkout-action.md)
