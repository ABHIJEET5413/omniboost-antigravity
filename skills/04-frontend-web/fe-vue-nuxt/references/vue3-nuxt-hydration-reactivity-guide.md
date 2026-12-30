# Vue 3.5+ Reactivity & Nuxt 3/4 Hydration Reference

Engineering reference for Vue 3 Composition API ergonomics, Pinia SSR safety, Nuxt data-fetching semantics, and Nitro server handler boundaries.

## 1. Vue 3 Reactivity Primitive Decision Table

| Primitive | Best Fit | Reactivity Hazard & Mitigation |
| --- | --- | --- |
| `ref<T>(val)` | Primitives, nullable objects, replaceable arrays | Always read/write `.value` in `<script setup>`; auto-unwrapped in `<template>` |
| `shallowRef<T>(val)` | Large immutable arrays (`>= 500` rows), Three.js/Map instances, Chart objects | Avoids deep recursive Proxy overhead; replace the whole reference (`list.value = next`) or call `triggerRef()` |
| `computed(() => ...)` | Synchronous derived data cached until dependencies change | Zero async calls, zero network side-effects, zero mutations to external refs |
| `reactive(obj)` | Cohesive form state objects never reassigned wholesale | Never reassign (`state = newObj`) and never destructure without `toRefs(state)` |
| `watch(source, cb)` | Explicit reaction to specific ref/getter changes (old vs new value) | Register `onWatcherCleanup(() => controller.abort())` for async fetches |
| `watchEffect(fn)` | Synchronizing reactive state with imperative DOM/canvas APIs | Only tracks dependencies read synchronously before the first `await` |

## 2. Destructuring Safety Rules (Vue 3.4 vs Vue 3.5+)

- **Pinia Stores**: Always separate state/getters from actions:
  - `const { items, totalCents } = storeToRefs(cartStore);`
  - `const { addItem, clearCart } = cartStore;`
- **Component Props**:
  - Vue `>= 3.5`: Compiler-transformed reactive destructuring (`const { title = 'Default', count } = defineProps<Props>()`) stays reactive when referenced in templates and `computed`, but pass `() => count` (getter) if forwarding to a composable or `watch()`.
  - Vue `<= 3.4`: Never destructure `defineProps()` directly; access `props.count` or wrap with `toRefs(props)`.
- **Composable Returns**: Always return an object of `ref`/`computed` values (`return { data, pending, refresh }`), never a plain `reactive()` object, so callers can safely destructure without losing reactivity.

## 3. Nuxt 3/4 Data Fetching & Hydration Comparison

| API | Runs On | Deduplicates SSR -> Client? | Use For |
| --- | --- | --- | --- |
| `useFetch('/api/...')` | SSR + Client (reuses payload) | Yes (auto-keyed by URL + options) | Direct API reads inside `<script setup>` or page components |
| `useAsyncData('key', fn)` | SSR + Client (reuses payload) | Yes (explicit unique key) | Multi-call compositions, SDK queries, or Pinia store hydration |
| `$fetch('/api/...')` | Wherever invoked | **No** (fetches twice if placed at setup root) | Click/submit mutations, Nitro server-to-server calls, event handlers |
| `callOnce('key', fn)` | Once per SSR load (or client nav) | Yes (tracks execution key) | One-time Pinia store seeding during app/route boot |

## 4. Common Nuxt Hydration Mismatch Sources & Exact Fixes

1. **Timezone / Locale Divergence**: `new Date(iso).toLocaleString()` formats UTC on the Node server and local timezone in the browser. Fix: format with explicit `timeZone: 'UTC'` during SSR or wrap local-time formatting in `<NuxtTime>` / `<ClientOnly>`.
2. **Invalid HTML Nesting**: Placing `<div>` inside `<p>` or `<tr>` directly inside `<table>` without `<tbody>` causes the browser HTML parser to restructure DOM nodes before Vue hydrates. Fix: validate strict HTML5 nesting.
3. **Random IDs / Math.random()**: Generates different values on server vs browser. Fix: use Vue 3.5 `useId()` or store server-generated seed inside `useState('seed', () => ...)`.
4. **Auth Cookie Visibility**: Reading `localStorage` tokens during SSR yields `null`, mismatching client initial render. Fix: use `HttpOnly` cookies parsed in Nitro `server/middleware` and hydrated via `useState('auth-user')`.

## 5. Nitro Server Route & Middleware Hardening Checklist

- **Request Validation**: Use `readValidatedBody(event, (body) => Schema.parse(body))` and `getValidatedRouterParams(event, ...)` from `h3` (auto-imported in Nitro).
- **Middleware Discipline**: `server/middleware/*.ts` runs on **every** request (including static assets and SSR HTML); never return a body from middleware unless intentionally short-circuiting—instead attach verified principal context to `event.context.auth` and enforce route guards explicitly inside `server/api/` handlers.
- **Error Hygiene**: Throw `createError({ statusCode: 403, statusMessage: 'Forbidden' })` without attaching stack traces or raw SQL driver messages to `data`.
- **Caching & Headers**: Use `defineCachedEventHandler` only for non-personalized public endpoints; set `setResponseHeader(event, 'Cache-Control', 'private, no-store')` on authenticated endpoints.

## 6. Nuxt Hybrid Rendering (`routeRules`) Decision Table

| Route Pattern | Recommended `routeRules` Setting | Rationale |
| --- | --- | --- |
| `/marketing/**`, `/docs/**` | `{ prerender: true }` | Static build-time HTML with zero origin compute |
| `/catalog/**`, `/blog/**` | `{ isr: 300 }` or `{ swr: 300 }` | Fast edge cache with background freshness revalidation |
| `/app/**`, `/account/**` | `{ ssr: true, headers: { 'Cache-Control': 'private, no-store' } }` | Per-request authenticated SSR without shared CDN leakage |
| `/studio/**` (canvas/WebGL tool) | `{ ssr: false }` | Browser-only interactive editor avoiding pointless SSR pass |
| `/api/public/**` | `{ cors: false, cache: { maxAge: 60 } }` | Short public edge caching with strict origin posture |

## 7. Vue & Nuxt Pre-Ship Verification Checks

- Execute `npx nuxi typecheck` (or `npx vue-tsc --noEmit`) and verify exit code `0`.
- Inspect SSR HTML (`curl -s http://localhost:3000/route`) to confirm `<script id="__NUXT_DATA__">` contains only trimmed public DTOs and zero secret fields or unhydrated `undefined` placeholders.
- Load the route in browser DevTools with console warnings visible and verify **0** `[Vue warn]: Hydration node mismatch` or `[Vue warn]: Hydration text content mismatch` messages.
