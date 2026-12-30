---
name: fe-react-architecture
category: 04-frontend-web
tags: [react, hooks, composition, error-boundaries, rendering]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces modern React 18/19 component architecture eliminating redundant effect
  synchronization, unstable reconciliation keys, prop-drilling cascades, and unprofiled
  memoization.
  Use when structuring React 18/19 component trees, replacing cascading useEffect
  state mirroring with inline render-time derivations, designing slot or compound
  composition APIs, isolating crash zones with class Error Boundaries, wiring
  AbortController effect teardown, or profiling commit flamegraphs before applying
  React.memo, useMemo, or useCallback.
  Do not use when configuring Next.js App Router RSC or Server Actions (use
  fe-nextjs-app-router), writing Vue 3 or Nuxt reactivity (use fe-vue-nuxt),
  authoring Svelte 5 runes (use fe-svelte-sveltekit), designing external Zustand,
  Redux Toolkit, or Jotai client stores (use fe-state-management), tuning TanStack
  Query or SWR remote caches (use fe-server-state-caching), enforcing standalone
  strict TypeScript union schemas (use fe-typescript-strict-types), or auditing Core
  Web Vitals and Vite bundles (use fe-web-performance-cwv or fe-bundler-vite-tuning).
---

# React 18/19 Component Architecture

Design predictable, resilient React component trees that compute derived values inline during render, localize volatile state via composition, isolate failures with Error Boundaries, and tear down external subscriptions cleanly under React StrictMode.

## Pre-Flight Inspection Gate

Inspect the workspace before creating or refactoring any `.tsx` / `.jsx` component:

1. **Check React Runtime & Compiler**: Read `package.json` for `react` and `react-dom` major versions (`18.x` vs `19.x`) and check whether `babel-plugin-react-compiler` is active in Vite, Next, or Babel configs.
2. **Verify StrictMode & Error Boundary Topology**: Locate the application root (`main.tsx` or `layout.tsx`) to confirm `<React.StrictMode>` is enabled in development and map existing `ErrorBoundary` fallback scopes.
3. **Trace Re-Render & Effect Hotspots**: Audit target components for `useEffect` calls that invoke `setState` synchronously, prop chains deeper than two component hops, and list `.map()` calls keyed by array index.
4. **Confirm Test Harness**: Identify Vitest/Jest + `@testing-library/react` commands so every architectural refactor is verified against user-visible DOM behavior.

## Deterministic Execution Protocol

Follow this exact sequence when authoring or refactoring React components (see [references/react-18-19-component-playbook.md](references/react-18-19-component-playbook.md)):

1. **Eliminate Mirror State & Sync Effects**:
   - Compute filtered lists, totals, formatted labels, and validity flags directly in the render body from props or primary state.
   - When child state must reset upon switching an entity ID, pass `key={entityId}` from the parent rather than writing a prop-watching `useEffect`.
2. **Isolate High-Frequency State with Composition Slots**:
   - Push ephemeral state (hover tooltips, search input text, modal toggles) down into leaf components.
   - Lift expensive static subtrees out of stateful wrappers by accepting them via `children` or named ReactNode slot props so parent state commits skip re-rendering static subtrees.
3. **Lock Reconciliation Keys & Pure Render Paths**:
   - Assign deterministic entity IDs to every iterated element; never compute `Math.random()` or `crypto.randomUUID()` inside JSX render.
   - Keep component bodies idempotent under StrictMode's double-invocation: zero mutations to module globals, DOM nodes, or prop objects during render.
4. **Harden External Effects with Deterministic Teardown**:
   - Reserve `useEffect` strictly for synchronizing React with non-React systems (DOM listeners, timers, `IntersectionObserver`, manual fetch when a cache library is absent).
   - Attach an `AbortController` (or boolean `cancelled` closure guard) and return a cleanup function that aborts requests, clears timers, and unsubscribes listeners.
5. **Wrap Independent Panels in Class Error Boundaries**:
   - Place granular `<ErrorBoundary>` components around isolated widgets, tabs, and lazy routes with actionable retry callbacks (`resetKeys`) instead of letting one chart crash the entire viewport.
6. **Profile Before Memoizing**:
   - Measure actual commit duration using React DevTools Profiler or `<React.Profiler onRender={...}>`.
   - Apply `React.memo`, `useMemo`, or `useCallback` only when a measured render exceeds `16ms` (1 frame at 60fps), iterates over `>= 1,000` items, or stabilizes a prop passed to a profiled memoized child / external effect dependency.

## Quantitative & Structural Guardrails

- **Zero Sync-State `useEffect` Chains**: `0` instances of `useEffect(() => { setDerived(...); }, [source])` for values computable from props or existing state.
- **Prop-Drilling Ceiling**: Maximum **2 intermediate pass-through components** before switching to `children`/named slots or scoped React Context.
- **Component Scope Cap**: Keep individual presentation/container modules under **250 lines** and **<= 3** distinct stateful responsibilities; split independent domains into cohesive subcomponents.
- **Effect Cleanup Coverage**: `100%` of `useEffect` hooks registering listeners, timers, subscriptions, or raw `fetch()` calls must return an explicit teardown function verified under `<React.StrictMode>`.
- **Memoization Justification Threshold**: Require profiler evidence (`commitTime > 16ms`, `>= 1,000` derived rows, or referential stability for a verified effect/memoized child) before adding `useMemo`/`useCallback`/`React.memo`.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Using array indices (`key={index}`) on lists that support insertion, deletion, reordering, or inline form inputs.
- **Strictly Forbidden**: Declaring nested component functions (`function InnerRow() { ... }`) inside another component's render body, which forces full DOM unmount/remount on every parent commit.
- **Strictly Forbidden**: Calling `setState` conditionally inside render loops without a guarded previous-prop sentinel or triggering infinite `useEffect` feedback loops by omitting dependencies with `// eslint-disable-next-line react-hooks/exhaustive-deps`.
- **Strictly Forbidden**: Triggering user-initiated mutations (form submits, button clicks, checkout calls) inside `useEffect` instead of direct event handlers or React 19 `useActionState` transitions.
- **Strictly Forbidden**: Wrapping every trivial primitive calculation (`a + b`, string interpolation) in `useMemo` or wrapping unprofiled leaf components in `React.memo` while passing fresh inline object/array literals.

## Progressive References & Worked Example

- React 18/19 architecture matrix, hook decision tree & StrictMode audit checklist: [references/react-18-19-component-playbook.md](references/react-18-19-component-playbook.md)
- Complete worked refactor (eliminating effect cascades, prop drilling & unguarded crashes): [examples/refactored-order-workbench.md](examples/refactored-order-workbench.md)
