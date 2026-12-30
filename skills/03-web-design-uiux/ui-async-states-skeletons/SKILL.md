---
name: ui-async-states-skeletons
category: 03-web-design-uiux
tags: [skeletons, cls, empty-states, optimistic-ui, aria-live]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Architects resilient four-state asynchronous UI surfaces with geometry-matched zero-CLS skeletons, actionable empty states, retryable error banners, optimistic rollbacks, and ARIA live announcements.
  Use when engineering four-state asynchronous UI surfaces covering zero-CLS geometry-matched shimmer skeletons, zero-data empty states with recovery CTAs, retryable error banners, optimistic mutation rollbacks, or aria-live polite/assertive status regions.
  Do not use when designing HTML input validation timing or error summaries (use ui-forms-validation-ux), choreographing general CSS transitions or spring physics (use ui-motion-microinteractions), planning KPI dashboard information architecture (use ui-dashboard-info-arch), auditing full WCAG conformance (use ui-accessibility-wcag), or implementing dark/light theme toggles (use ui-dark-light-theming).
---

# UI Async States & Skeletons

Guarantee every asynchronous surface explicitly implements all four UI states—Loading, Empty, Error, and Populated—with geometry-locked skeletons (`CLS <= 0.01`), rollback-safe optimistic mutations, and assistive `aria-live` feedback.

## Pre-Flight Inspection Gate

Audit every asynchronous view before coding spinners, skeletons, or mutation handlers:

1. **Map All Async Boundaries**: Identify every data-fetching component (lists, tables, detail panes, filter bars, mutation controls) and verify whether each currently handles `pending`, `empty`, `error`, `revalidating`, and `populated` states.
2. **Measure Populated Row Geometry**: Record exact rendered height, padding, font line-height, border width, and avatar/media `aspect-ratio` of loaded items so skeletons replicate identical box dimensions.
3. **Classify Empty-State Subtypes**: Distinguish *First-Time Zero Data* (onboarding CTA) from *Filtered/Search Zero Matches* ("Clear filters" CTA) and *Cleared Inbox/Success Zero* (confirmation message).
4. **Verify Request Latency & Cancellation**: Check whether requests pass `AbortSignal` on filter change and whether stale cached data can remain visible during background refreshes instead of flashing skeletons again.

## Deterministic Execution Protocol

Execute these six steps across every asynchronous UI region:

1. **Build Geometry-Matched Zero-CLS Skeletons**:
   - Mirror the loaded component's outer grid, border, padding, and exact row height (`height: 68px` loaded -> `height: 68px` skeleton) using `aspect-ratio` placeholders for media.
   - Delay skeleton appearance by `150–200 ms` on fast cached transitions (`< 150 ms` responses render directly without jitter), and once shown, hold for a minimum `250 ms` floor to eliminate strobe flashes.
   - Animate shimmer strictly via GPU-composited `transform: translateX(...)` or subtle `opacity` pulse, disabling motion automatically under `@media (prefers-reduced-motion: reduce)`.
2. **Render Stale-While-Revalidating Subtly**:
   - Never destroy populated tables or lists with a full-screen skeleton during pagination, sorting, or background refetch; preserve visible rows with a slim `2px` top progress indicator or `opacity: 0.72` + `aria-busy="true"`.
3. **Craft Informative, Actionable Empty States**:
   - Include a concise headline stating *why* the region is empty, a 1-sentence explanation, and **1 primary recovery CTA** (e.g., `"Create first invoice"` for first-time empty vs. `"Reset 3 active filters"` for filtered empty).
4. **Build Scoped, Recoverable Error States**:
   - Contain failures to the failing widget/panel rather than crashing the entire page shell.
   - Pair human-readable cause + concrete retry button (`onClick={refetch}` with retry count / backoff feedback) + support reference ID when available.
5. **Implement Optimistic Mutations with Deterministic Rollback**:
   - Snapshot prior immutable state before applying optimistic UI updates (toggle bookmark, archive item, reorder row), mark the affected row subtly as pending, and on server rejection restore the exact snapshot plus announce the rollback error in an `aria-live="assertive"` toast/banner.
6. **Wire Persistent `aria-live` Regions Correctly**:
   - Mount empty `<div role="status" aria-live="polite" aria-atomic="true">` and `<div role="alert" aria-live="assertive">` containers in the DOM **before** async updates occur (never conditionally mount the live region simultaneously with its message, which NVDA/VoiceOver often ignore).

## Quantitative & Structural Guardrails

- **Zero Layout Shift (CLS)**: Skeleton-to-loaded transition produces `CLS <= 0.01` (`<= 2px` vertical height delta per row/card).
- **4-State Completeness**: 100% of data-fetching surfaces render dedicated `loading`, `empty`, `error`, and `data` branches; `0` views return `null` or a blank white box while loading.
- **Anti-Flash Timing Window**: Loading skeletons respect a `150 ms` onset delay (skipping fast cache hits) and `>= 250 ms` minimum display hold once triggered.
- **Reduced-Motion Compliance**: Shimmer animations halt under `@media (prefers-reduced-motion: reduce)` and degrade to a static low-contrast tonal fill (`>= 1.2:1` against card surface).
- **Live-Region Discipline**: `aria-live="polite"` handles loading completion ("Loaded 12 invoices") and optimistic confirmations; `aria-live="assertive"` is reserved strictly for failed mutations and blocking error alerts.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Rendering a generic centered `32px` spinning circle in an empty `40px` container that later jumps open to `900px` when data arrives, causing severe CLS.
- **Strictly Forbidden**: Wiping already-loaded data back to a blank skeleton screen whenever the user types a search character or triggers a background refetch.
- **Strictly Forbidden**: Showing a raw `"No data"` string or empty table headers without explaining whether the workspace is new or filtered, and without a recovery CTA.
- **Strictly Forbidden**: Performing optimistic UI mutations without snapshotting prior state and rolling back cleanly with visible error feedback when the server returns `4xx`/`5xx`.
- **Strictly Forbidden**: Mounting an `aria-live` node conditionally inside `{error && <div role="alert">{error}</div>}` without a persistent live container or explicit focus handoff, causing dropped screen-reader announcements.

## Progressive References & Worked Example

- Four-state UI anatomy, CLS geometry matching, optimistic rollback & `aria-live` timing table: [references/four-state-async-ui-patterns.md](references/four-state-async-ui-patterns.md)
- Complete zero-CLS invoice feed component covering all 4 states, optimistic archive rollback & Playwright CLS verification: [examples/zero-cls-invoice-feed-states.md](examples/zero-cls-invoice-feed-states.md)
