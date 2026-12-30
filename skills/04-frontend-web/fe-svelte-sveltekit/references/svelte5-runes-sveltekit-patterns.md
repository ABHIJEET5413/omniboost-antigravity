# Svelte 5 Runes & SvelteKit Full-Stack Patterns

Reference manual for Svelte 5 fine-grained reactivity, SvelteKit server/client file boundaries, form action status semantics, and transition scoping.

## 1. Svelte 5 Rune Selection Matrix

| Rune | Semantics | When to Choose | Strict Misuse Boundary |
| --- | --- | --- | --- |
| `$state(init)` | Deeply reactive proxy for objects/arrays and reactive signal for primitives | Small-to-medium mutable UI state, form fields, toggles | Do not place per-user mutable `$state` at module top level in SSR apps |
| `$state.raw(init)` | Reactive only on reassignment, zero deep proxy traversal | Large immutable API lists (`>= 500` items), GeoJSON, parsed ASTs | Mutating `items.push()` will not trigger updates; always reassign `items = [...items, x]` |
| `$derived(expr)` | Lazy, memoized pure derivation recomputed only when read and dirty | Filtered rows, totals, validation errors, formatted badges | Zero side-effects or state writes inside expression |
| `$derived.by(fn)` | Multi-statement pure derivation block | Multi-step aggregations, map/group reductions | Keep deterministic and synchronous |
| `$effect(fn)` | Post-DOM-update side-effect with returned cleanup | Canvas sync, `ResizeObserver`, third-party map widgets, focus sync | Never use to copy prop/state A into state B |
| `$props()` | Typed component input destructuring | Every Svelte 5 component API | Never mutate incoming props unless declared `$bindable()` |
| `$state.snapshot(x)` | Strips reactive Proxy wrapper into plain clone | Logging, `structuredClone`, `postMessage`, third-party libs expecting plain objects | Avoid calling inside hot animation frames unnecessarily |

## 2. SvelteKit File Boundary Matrix

| File Pattern | Execution Environment | Allowed Imports | Serialization Rule |
| --- | --- | --- | --- |
| `+page.server.ts` / `+layout.server.ts` | Server only | `$lib/server/*`, `$env/*/private`, DB drivers | Must return devalue-serializable values (plain objects, Dates, Maps, Sets, Promises for streaming) |
| `+page.ts` / `+layout.ts` | Server (SSR) **and** Browser | Public APIs, `$env/*/public`, component constructors | Never import secrets or Node-only modules; use injected `fetch` |
| `+server.ts` | Server only (REST/webhook endpoint) | `$lib/server/*`, `$env/*/private` | Return standard Web `Response` (`json()`, `error()`) with explicit status codes |
| `hooks.server.ts` | Server only (per-request pipeline) | Auth/session verifiers, tracing, DB pool | Populate `event.locals`; never store request data in outer module scope |
| `.svelte.ts` modules | Context-dependent | Rune-powered classes/factories | Instantiate per request via `setContext` in `+layout.svelte`, never export global user singletons |

## 3. SvelteKit Control-Flow & Error Semantics

| Helper | HTTP Status | Intended Use | Try/Catch Caveat |
| --- | --- | --- | --- |
| `fail(400 \| 422, data)` | `400` / `422` | Expected form validation failure returning field errors to `form` prop | Returned value (not thrown); safe inside `try/catch` |
| `redirect(303, '/path')` | `303 See Other` | Post-Redirect-Get after successful `POST` form action | **Thrown** internal object; call outside `try/catch` or rethrow `if (isRedirect(err)) throw err;` |
| `error(404 \| 403, msg)` | `4xx` / `5xx` | Missing entity or unauthorized page access triggering `+error.svelte` | **Thrown** internal object; rethrow `if (isHttpError(err)) throw err;` |

## 4. Progressive Enhancement (`use:enhance`) Lifecycle

1. **No-JS Baseline**: Standard `<form method="POST" action="?/submit">` posts `multipart/form-data` or `application/x-www-form-urlencoded`, runs `+page.server.ts` action, and re-renders HTML with `form` prop populated.
2. **JS-Enhanced Path**: Attach `use:enhance={customSubmit}`:
   - Before submission: set local `submitting = true` `$state` flag (disable duplicate clicks).
   - After response (`async ({ result, update }) => { ... }`):
     - Reset `submitting = false`.
     - On `result.type === 'failure'`, call `await update({ reset: false })` so user inputs remain intact alongside validation errors.
     - On `result.type === 'redirect'`, call `await applyAction(result)` to navigate smoothly without full reload.
3. **CSRF Origin Check**: Keep SvelteKit's built-in `csrf.checkOrigin: true` enabled in `svelte.config.js` so cross-origin `POST` submissions to actions are rejected with `403`.

## 5. Scoped Transitions & Motion Hygiene

- In Svelte 5, `transition:`, `in:`, and `out:` directives are **local by default** (they animate only when their own `{#if}` / `{#each}` block toggles, not when an ancestor route switches).
- Avoid adding `|global` unless explicitly orchestrating a page-wide reveal.
- Compute transition duration dynamically from a `prefers-reduced-motion` media query listener (`const duration = reducedMotion ? 0 : 180;`) so vestibular-sensitive users experience zero forced animation.
