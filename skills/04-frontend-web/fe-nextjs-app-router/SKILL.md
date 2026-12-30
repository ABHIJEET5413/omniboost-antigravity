---
name: fe-nextjs-app-router
category: 04-frontend-web
tags: [nextjs, app-router, rsc, server-actions, caching]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Engineers production Next.js App Router architectures with strict Server Component
  boundaries, authenticated Zod-validated Server Actions, Suspense streaming, explicit
  fetch revalidation, and hardened Route Handlers.
  Use when architecting Next.js App Router (app/) Server Components versus 'use client'
  leaf islands, securing 'use server' Server Actions with session checks and Zod schema
  parsing, streaming nested Suspense fallbacks, configuring fetch cache tags or
  revalidateTag policies, optimizing next/image LCP assets, or hardening route.ts
  Route Handlers and server-only data access modules.
  Do not use when refactoring framework-agnostic React hook lifecycles or client
  composition (use fe-react-architecture), authoring Vue 3 or Nuxt SSR routes (use
  fe-vue-nuxt), implementing SvelteKit +page.server.ts loaders (use
  fe-svelte-sveltekit), managing browser TanStack Query or SWR caches (use
  fe-server-state-caching), building standalone Zustand or Redux UI stores (use
  fe-state-management), or authoring standalone backend REST APIs outside Next.js (use
  be-rest-openapi-contracts).
---

# Next.js App Router Engineering

Maximize Server Component execution, isolate `'use client'` exclusively to interactive leaves, enforce authentication and Zod schema validation inside every Server Action and Route Handler, and eliminate data waterfalls with parallel reads and `<Suspense>` streaming.

## Pre-Flight Inspection Gate

Verify the Next.js project configuration before authoring routes, layouts, or actions:

1. **Check Next.js Version & Caching Defaults**: Read `package.json` (`next` 14 vs 15 vs 16) and `next.config.*` (`images.remotePatterns`, `experimental.ppr` / `cacheComponents`, `serverActions.bodySizeLimit`). Note that Next.js 15+ defaults `fetch()` and `GET` Route Handlers to uncached (`no-store`) unless opted in explicitly.
2. **Audit `server-only` & Auth DAL**: Verify `server-only` is installed and locate the central session helper (e.g., `src/lib/dal.ts`) so every server read/mutation enforces session + tenant authorization rather than relying solely on `middleware.ts`.
3. **Inspect Route Segment Hierarchy**: Map `layout.tsx`, `page.tsx`, `loading.tsx`, `error.tsx`, and `route.ts` to identify dynamic cookies/headers calls that opt segments into dynamic rendering.
4. **Verify Build & Typecheck Commands**: Confirm `next typegen` / `tsc --noEmit` and `next build` run cleanly.

## Deterministic Execution Protocol

Apply this sequence across every App Router feature (see [references/app-router-rsc-security-matrix.md](references/app-router-rsc-security-matrix.md)):

1. **Default to Server Components & Push `'use client'` to Leaves**:
   - Keep `layout.tsx`, `page.tsx`, and data-loading wrappers as React Server Components (RSCs).
   - Mark only interactive controls (forms, dropdowns, modals, charts) with `'use client'`.
   - Pass RSC output into Client layout shells via `children` or named props rather than importing server-heavy modules into client files.
2. **Isolate Server Secrets Through a Typed DAL**:
   - Place `import 'server-only';` at line 1 of every database, secret, or internal service module.
   - Return explicit Data Transfer Objects (DTOs) containing only fields the client needs—never serialize raw ORM user records, password hashes, or internal flags across the RSC wire boundary.
3. **Stream Independently & Eliminate Sequential Waterfalls**:
   - Initiate independent server queries concurrently with `Promise.all([...])`, or split slow panels into separate async Server Components wrapped in granular `<Suspense fallback={<Skeleton />}>` boundaries.
   - Pair every route segment with `error.tsx` (`'use client'`) and `not-found.tsx` for deterministic recovery.
4. **Harden Every Server Action as a Public POST Endpoint**:
   - Inside every `'use server'` function: (a) call `verifySession()` and check resource ownership/RBAC, (b) validate raw `FormData` or arguments with Zod `safeParse`, (c) perform the atomic write, (d) call `revalidateTag` / `revalidatePath`, and (e) return structured `{ ok: true, data } | { ok: false, fieldErrors }` objects instead of throwing raw exceptions for validation errors.
5. **Declare Explicit Cache & Revalidation Semantics**:
   - Tag cacheable server reads with `next: { revalidate: <seconds>, tags: ['entity:<id>'] }` or explicit `cache: 'no-store'` for user-private mutable reads.
   - Never rely on implicit framework defaults across Next.js major versions.
6. **Configure `next/image` & Hardened `route.ts` Handlers**:
   - Always supply explicit `width`/`height` (or `fill` with `sizes` on a positioned container) and set `priority` strictly on the single above-the-fold LCP image.
   - In `route.ts`, validate request payloads with Zod, enforce `Origin`/auth checks on mutating verbs (`POST`, `PUT`, `PATCH`, `DELETE`), and return explicit HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `422`).

## Quantitative & Structural Guardrails

- **100% Action Auth + Schema Gate**: Every `'use server'` export and mutating `route.ts` handler must invoke both an authentication/ownership check and a Zod `safeParse` before touching the database.
- **Zero Secret Leak Surface**: Every DB client and private key loader must declare `import 'server-only'` and never appear in client bundle chunks (`next build` route size audit).
- **Single-Image LCP Priority Cap**: At most **1** `<Image priority>` element per route above the fold; all remote hostnames strictly allowlisted in `next.config.*` `images.remotePatterns`.
- **Zero Unnecessary Sequential Awaits**: Independent server queries within a page or RSC must execute via `Promise.all` or parallel `<Suspense>` boundaries (`0` serialized independent `await` chains).
- **Structured Mutation Results**: Expected validation or authorization failures in Server Actions return typed state objects; reserve `redirect()` (invoked **outside** `try/catch`) for successful transitions.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Relying solely on `middleware.ts` for authorization without re-verifying session and tenant ownership inside Server Components, Server Actions, and Route Handlers.
- **Strictly Forbidden**: Adding `'use client'` at the top of `app/layout.tsx` or root `page.tsx`, converting the entire route tree into a client bundle.
- **Strictly Forbidden**: Trusting hidden `<input type="hidden" name="userId" />` or client-supplied role/price fields inside Server Actions instead of deriving identity from the verified server session.
- **Strictly Forbidden**: Calling `redirect()` or `notFound()` inside a `try { ... } catch` block that swallows Next.js internal control-flow digest errors.
- **Strictly Forbidden**: Calling your own Next.js `app/api/**` HTTP route via `fetch('http://localhost:3000/api/...')` from a Server Component when the shared DAL function can be invoked directly on the server.

## Progressive References & Worked Example

- RSC boundary matrix, Next.js 15/16 cache semantics & Server Action security checklist: [references/app-router-rsc-security-matrix.md](references/app-router-rsc-security-matrix.md)
- Complete worked example (streaming RSC page + Zod-hardened Server Action + DAL): [examples/streaming-invoice-mutation-route.md](examples/streaming-invoice-mutation-route.md)
