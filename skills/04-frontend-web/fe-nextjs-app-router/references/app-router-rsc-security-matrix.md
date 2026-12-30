# Next.js App Router RSC, Caching & Security Matrix

Reference guide for Next.js 14/15/16 App Router boundary design, cache policy selection, streaming layout structure, and Server Action hardening.

## 1. Server Component vs `'use client'` Boundary Decision Table

| Capability Needed | Placement | Why |
| --- | --- | --- |
| Database queries, secrets, SDKs (`pg`, `stripe`, Prisma) | Server Component + `import 'server-only'` | Zero bytes shipped to browser; secrets stay on server |
| Heavy Markdown/syntax highlighting, date/currency formatters | Server Component | Avoids shipping multi-hundred-KB parser bundles to client |
| Event listeners (`onClick`, `onChange`), `useState`, `useActionState`, `useEffect` | `'use client'` leaf component | Requires browser hydration and DOM lifecycle |
| Browser-only APIs (`ResizeObserver`, `localStorage`, Canvas) | `'use client'` leaf guarded inside `useEffect` | Prevents SSR `ReferenceError` and hydration mismatches |
| Layout wrapper with toggleable sidebar wrapping RSC pages | `'use client'` wrapper accepting `{children: ReactNode}` | Keeps `children` rendered as pure RSCs without clientizing them |

## 2. Explicit Fetch & Segment Caching Matrix (Next.js 15/16 Safe)

Always write explicit caching flags instead of relying on implicit defaults that changed between Next.js 14 and 15+:

| Data Volatility Profile | Recommended Policy | Invalidation Mechanism |
| --- | --- | --- |
| User-private transactional data (billing, balances, sessions) | `fetch(url, { cache: 'no-store' })` or direct uncached DAL query | Always fresh per request; never cached in shared Data Cache |
| Shared catalog / docs updated by CMS or admin actions | `fetch(url, { next: { tags: ['catalog', 'item:42'], revalidate: 3600 } })` | Call `revalidateTag('item:42')` inside the mutating Server Action or webhook handler |
| Semi-static reference data (currencies, countries) | `fetch(url, { next: { revalidate: 86400 } })` | Time-based ISR revalidation every 24 hours |
| Request-level deduplication of DB reads (non-`fetch`) | Wrap DAL getter in React `cache(async (id) => ...)` | Deduplicates duplicate reads across `generateMetadata`, `layout.tsx`, and `page.tsx` within a single HTTP request |

## 3. Server Action Security Checklist (Mandatory 6-Point Audit)

Every `'use server'` function compiles into a reachable HTTP `POST` endpoint with an action ID:

1. **Authenticate First**: Call `const session = await requireSession()` inside the action body. Never assume `middleware.ts` blocked unauthenticated callers (defense-in-depth against header/routing bypasses).
2. **Authorize Ownership**: Scope every `UPDATE` / `DELETE` SQL clause with `WHERE id = $1 AND organization_id = $2` using `session.organizationId`.
3. **Validate Untrusted Input**: Parse raw arguments or `Object.fromEntries(formData)` through `zod.safeParse()`. Reject unexpected types, negative cents, or oversize strings with structured `fieldErrors`.
4. **Prevent Serialization Leakage**: Never pass secrets, API clients, or sensitive tokens as `.bind()` arguments or closures captured by a Server Action (bound closure state is serialized and encrypted, yet minimizing surface prevents accidental exposure).
5. **Respect Control-Flow Errors**: Call `redirect()` **after** `try/catch` finishes—never catch and swallow Next.js's `NEXT_REDIRECT` error digest.
6. **Invalidate Targeted Tags**: Invoke `revalidateTag(...)` or `revalidatePath(...)` strictly for affected scopes so stale RSC payloads update immediately.

## 4. Streaming & Waterfall Elimination Rules

- **Static Shell + Dynamic Islands**: Keep static header/navigation outside dynamic `cookies()`/`headers()` calls when possible, and wrap dynamic user-specific subcomponents in `<Suspense fallback={<PanelSkeleton />}>`.
- **No Parent-Blocks-Child Waterfalls**: If `page.tsx` renders `<InvoiceHeader />` (50ms) and `<InvoiceActivityLog />` (450ms), render both inside independent `<Suspense>` boundaries rather than awaiting both in `page.tsx` before returning JSX.
- **Next.js 15+ Async Request APIs**: Always `await params`, `await searchParams`, `await cookies()`, and `await headers()`—synchronous property access is deprecated/removed in Next.js 15+.

## 5. `next/image` & Route Handler Checklist

- **Remote Images**: Restrict `next.config.ts` `images.remotePatterns` to exact `protocol`, `hostname`, and `pathname` prefixes—never wildcard `hostname: '**'`.
- **Responsive `sizes` Prop**: When using `fill` or responsive layouts, provide accurate `sizes="(max-width: 768px) 100vw, 50vw"` so Next.js generates properly scaled `srcset` candidates instead of serving 3840px assets to phones.
- **Route Handlers (`route.ts`)**:
  - Use Route Handlers for third-party webhooks (Stripe/GitHub HMAC verification), binary downloads, and external API consumers; prefer Server Actions for in-app form mutations.
  - Set `Cache-Control: private, no-store` on authenticated JSON responses to prevent CDN cross-user caching.
  - Enforce explicit `Content-Type` validation and return `415` / `400` / `401` / `403` / `422` with consistent `{ error: { code, message } }` JSON envelopes.

## 6. Route Segment Options & Error Boundary Contract

| Route File / Export | Purpose | Exact Constraint |
| --- | --- | --- |
| `export const dynamic = 'force-dynamic'` | Opts segment out of Full Route Cache | Use only on user-private or real-time pages when `cookies()`/`headers()` is not already invoked |
| `export const revalidate = 300` | Segment-level ISR revalidation window (seconds) | Combine with `revalidateTag()` for immediate publish propagation |
| `export const maxDuration = 30` | Caps serverless execution wall-clock timeout | Keep standard SSR/action routes `<= 15s`; offload long jobs to queues |
| `error.tsx` (`'use client'`) | Segment crash fallback with `reset()` retry | Cannot catch errors thrown inside sibling `layout.tsx`—use `global-error.tsx` for root layout |
| `not-found.tsx` | Renders HTTP `404` UI triggered by `notFound()` | Always call `notFound()` rather than returning HTTP `200` empty placeholder markup |

## 7. Pre-Merge App Router Audit Commands

- Run `npx next typegen && npx tsc --noEmit` to validate typed routes, async `params`/`searchParams`, and Server Action return shapes.
- Inspect `next build` output table: confirm **First Load JS** for content/dashboard pages stays lean (`<= 140 kB` gzipped baseline) and verify zero database drivers or secret helpers appear in client chunk manifests.
- Verify `curl -i -X POST` against any mutating `route.ts` without a valid session cookie returns HTTP `401` with `Cache-Control: private, no-store`.
