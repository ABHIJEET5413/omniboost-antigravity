---
name: fe-vue-nuxt
category: 04-frontend-web
tags: [vue3, nuxt, composition-api, pinia, ssr]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Establishes Vue 3 Composition API and Nuxt 3/4 SSR engineering discipline covering
  typed script-setup blocks, proxy-safe reactivity, request-isolated Pinia stores,
  hydration-safe data loaders, and Nitro server middleware.
  Use when authoring Vue 3 Single File Components with script setup lang ts, preserving
  ref, reactive, and computed tracking via storeToRefs or toRefs, structuring Pinia
  setup stores, eliminating Nuxt 3/4 hydration mismatches across useAsyncData and
  useFetch, or implementing Nitro server/api handlers and server/middleware guards.
  Do not use when building React 18/19 component trees (use fe-react-architecture),
  configuring Next.js App Router RSC routes (use fe-nextjs-app-router), writing Svelte 5
  runes or SvelteKit actions (use fe-svelte-sveltekit), tuning Zustand or Redux client
  stores (use fe-state-management), managing TanStack Query or SWR caches (use
  fe-server-state-caching), or tuning standalone Vite chunks (use fe-bundler-vite-tuning).
---

# Vue 3 Composition API & Nuxt 3/4 Engineering

Author type-safe Vue 3 SFCs and Nuxt 3/4 full-stack routes that preserve reactive proxy tracking, prevent cross-request SSR state leaks, trim hydrated payloads, and enforce server-side Nitro boundary validation.

## Pre-Flight Inspection Gate

Inspect the project configuration before editing `.vue`, composable, store, or Nitro files:

1. **Detect Vue & Nuxt Minor Releases**: Check `package.json` for `vue` (`>= 3.5` enables native reactive props destructuring and `onWatcherCleanup`), `nuxt` (`3.x` vs `4.x` `app/` directory layout), and `@pinia/nuxt`.
2. **Audit `nuxt.config.ts` Runtime Config**: Verify secrets sit strictly under `runtimeConfig` (server-only) and never under `runtimeConfig.public`, and confirm `typescript.strict: true` is enabled.
3. **Locate SSR Leak & Hydration Vectors**: Scan composables and stores for top-level module `ref()` singletons, bare `$fetch()` calls inside `<script setup>`, and non-deterministic `Date.now()` / `Math.random()` expressions rendered during SSR.
4. **Confirm Typecheck Command**: Locate `vue-tsc --noEmit` or `nuxt typecheck` and Vitest (`@nuxt/test-utils`) scripts.

## Deterministic Execution Protocol

Execute these six steps whenever creating or revising Vue/Nuxt modules (see [references/vue3-nuxt-hydration-reactivity-guide.md](references/vue3-nuxt-hydration-reactivity-guide.md)):

1. **Author Strictly Typed `<script setup lang="ts">` Contracts**:
   - Declare component APIs with generic `defineProps<{ ... }>()` (with `withDefaults` on Vue `< 3.5` or destructured defaults on Vue `>= 3.5`), `defineEmits<{ ... }>()`, and `defineModel<T>()` for two-way bindings.
   - Keep `<template>` expressions shallow; move non-trivial formatting or filtering into pure `computed()` getters.
2. **Preserve Reactivity Across Destructuring & Watchers**:
   - Prefer `ref()` (or `shallowRef()` for large immutable arrays/maps) as the default reactive primitive.
   - Wrap Pinia stores with `storeToRefs(store)` and `reactive()` objects with `toRefs(obj)` whenever extracting reactive properties; destructure actions directly from the store instance.
   - Keep `computed()` 100% side-effect-free; register abort/timer teardown in `watch`/`watchEffect` via `onWatcherCleanup()` (Vue 3.5+) or the `onCleanup` callback.
3. **Enforce SSR Request Isolation for Shared State**:
   - Store shared client/SSR state strictly inside Pinia stores (`defineStore('id', () => { ... })`) or Nuxt `useState('unique-key', () => initial)`—never inside module-scoped mutable `ref()` variables that persist across Node.js SSR requests.
4. **Use Deterministic Nuxt `useAsyncData` / `useFetch` Loaders**:
   - Fetch page/component SSR data with `useFetch` or `useAsyncData` using stable explicit keys (`key: () => \`product-\${route.params.id}\``) so server-rendered responses serialize into `__NUXT_DATA__` and hydrate once without duplicate client calls.
   - Apply `pick` or `transform` to strip unused server fields from the serialized hydration payload.
   - Reserve raw `$fetch()` strictly for user-triggered mutations (click/submit handlers) or server-side Nitro code.
5. **Prevent Hydration Mismatches Explicitly**:
   - Isolate browser-only DOM APIs (`window`, `localStorage`, `Intl` locale defaults) inside `onMounted()`, `import.meta.client` guards, or `<ClientOnly>` with a matching height fallback skeleton.
6. **Harden Nitro `server/api/` & `server/middleware/` Routes**:
   - Validate request bodies and query params with `readValidatedBody(event, schema.parse)` and `getValidatedQuery(event, schema.parse)`.
   - Enforce auth inside explicit server helpers (`requireUserSession(event)`) or `server/middleware/` attached to `event.context.auth`, throwing structured `createError({ statusCode, statusMessage })` responses.

## Quantitative & Structural Guardrails

- **Zero Cross-Request Singletons**: `0` mutable `ref()` or `reactive()` variables declared at module top level outside a Pinia store factory or `useState()` initializer.
- **Zero Double-Fetch Hydration Loops**: `0` bare `$fetch()` calls executed synchronously inside `<script setup>` bodies; every initial SSR load uses `useAsyncData` or `useFetch`.
- **Hydration Payload Discipline**: Every `useFetch` / `useAsyncData` call returning records with `> 10` fields or sensitive columns applies `pick` or `transform` to cap serialized `__NUXT_DATA__` size under `100 KB` per route.
- **100% Template Key & Reactivity Integrity**: `0` destructured `reactive()` or Pinia state properties without `toRefs()`/`storeToRefs()`; `100%` of `v-for` blocks bind a unique entity `:key`.
- **Strict Typecheck Gate**: `npx nuxi typecheck` (or `npx vue-tsc --noEmit`) exits `0` with zero implicit `any` template props.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Destructuring `const { count, user } = useCartStore()` directly from Pinia without `storeToRefs()`, silently severing Vue reactivity.
- **Strictly Forbidden**: Mutating props inside child components (`props.item.qty++`) or writing to other `ref`s inside a `computed()` getter.
- **Strictly Forbidden**: Declaring `const currentUser = ref(null)` at module top level in a Nuxt composable, leaking one visitor's SSR session state into concurrent requests.
- **Strictly Forbidden**: Calling `useRuntimeConfig()` private keys inside client-executed components or leaking server secrets under `runtimeConfig.public`.
- **Strictly Forbidden**: Using `v-if` and `v-for` on the same HTML element (Vue 3 gives `v-if` higher precedence, breaking loop variable scoping).

## Progressive References & Worked Example

- Vue 3.5+ reactivity matrix, Pinia SSR isolation & Nuxt payload/Nitro guide: [references/vue3-nuxt-hydration-reactivity-guide.md](references/vue3-nuxt-hydration-reactivity-guide.md)
- Complete worked example (Nuxt SSR catalog + Pinia store + Nitro validated route): [examples/nuxt-catalog-pinia-nitro-feature.md](examples/nuxt-catalog-pinia-nitro-feature.md)
