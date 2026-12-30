---
name: ui-dashboard-info-arch
category: 03-web-design-uiux
tags: [dashboard-ux, information-architecture, kpi-cards, data-tables, progressive-disclosure]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Designs scannable SaaS and operational analytics dashboards using three-tier progressive
  disclosure, high-signal KPI cards with deltas and sparklines, sticky-header data tables with
  inline filtering, and zero chart-junk clutter.
  Use when architecting logged-in analytics dashboards, organizing KPI summary hierarchy with
  period deltas and sparklines, designing dense operational data tables with sticky headers and
  faceted inline filters, structuring drill-down slide-over drawers, or removing chart-junk clutter.
  Do not use when designing public marketing landing pages or pricing grids (use
  ui-landing-page-conversion), building generic CSS Grid shell breakpoints (use
  ui-responsive-grid-layout), authoring skeleton shimmer placeholders (use ui-async-states-skeletons),
  calibrating modular webfont loading (use ui-typography-hierarchy), or conducting subjective visual
  critiques (use ui-visual-design-critique).
---

# UI Dashboard Information Architecture

## Pre-Flight Inspection Gate

Before laying out metrics, charts, or operational grids, inspect the decision workflow the dashboard supports:

1. **Identify Primary Operator Persona & Cadence**: Establish whether the view serves a real-time incident responder (1-minute scan cadence), a daily operations lead (triage queue), or a weekly executive review (trend deltas). Never merge all three cadences into one crowded canvas.
2. **Audit Current Visual Noise & Widget Count**: Count distinct cards, charts, filters, and table columns currently rendered above the fold. Flag decorative 3D pie charts, rainbow palettes, redundant legends, and multi-axis overlays.
3. **Verify Numeric Precision & Unit Contracts**: Confirm currency formatting, compact notation rules (`$1.42M` vs `$1,421,880.12`), time-zone disclosure (`UTC` vs local), and freshness timestamp metadata (`Updated 14s ago`).
4. **Trace Drill-Down Paths**: Map how an operator moves from an anomalous KPI spike to the filtered underlying rows and individual record inspector without losing active filter state.

## Deterministic Execution Protocol

Organize every dashboard strictly into **Three-Tier Progressive Disclosure** (Overview -> Breakdown -> Record Inspector):

1. **Tier 1 — Global Context Header & KPI Strip (`3–5` Cards Max)**:
   - Anchor one unified global filter bar at the top (Date Range, Environment/Tenant, Freshness badge + Refresh trigger) that synchronizes every widget below via URL query parameters so views are shareable.
   - Give every KPI card a strict 4-part anatomy:
     1. Scannable metric label (`12–13px` muted secondary text + optional definition tooltip).
     2. Dominant numeral (`28–36px` bold, `font-variant-numeric: tabular-nums`).
     3. Polarity-aware period delta badge (`+14.2% vs prior 30d` — green/red paired with directional chevron `▲`/`▼` so polarity never relies on hue alone; invert polarity for cost/latency metrics where *down is good*).
     4. Optional compact baseline sparkline (`<= 36px` tall, zero axes/gridlines) purely to convey trajectory shape.
2. **Tier 2 — Focused Trend Canvas (`1–2` Primary Visualizations)**:
   - Match chart type strictly to analytical question: time series -> line/area chart; ranked categories -> horizontal bar chart; part-of-whole (`<= 5` slices) -> stacked horizontal bar (avoid pie/donut charts with `> 4` slices).
   - Maximize data-ink ratio: subtle horizontal hairline gridlines (`<= 4` ticks), direct inline series labeling or compact top legend, clean hover crosshair showing synchronized exact values, and explicit units on axis labels.
3. **Tier 3 — Scannable Dense Operational Data Table & Slide-Over Inspector**:
   - Structure tables for horizontal scan speed: sticky header (`position: sticky; inset-block-start: 0`), left-aligned text columns, **right-aligned `tabular-nums` numeric columns**, compact row height (`40–48px`), visible inline facet chips + instant search input, and explicit column sort indicators (`aria-sort`).
   - Cap default visible columns at `6–8` high-signal attributes; relegate secondary metadata (JSON payloads, audit logs, full trace IDs) into a row-triggered slide-over drawer (`Tier 3 Inspector`) that preserves table scroll position and URL filters.
   - Expose contextual bulk-action bars only when `>= 1` row checkbox is selected, plus explicit `CSV` export respecting active filters.

## Quantitative & Structural Guardrails

| Information Architecture Dimension | Mandatory Limit | Verification Check |
| --- | --- | --- |
| Above-the-Fold KPI Cards | `3` to `5` cards max in one horizontal band (`0` orphan wrapping on `1280px`) | DOM count on `.kpi-card` |
| Charts Per Viewport Fold | `<= 2` primary charts side-by-side (`<= 4` series lines per single chart) | Visual & series count audit |
| Default Visible Table Columns | `6–8` columns max without forced horizontal scroll at `1280px` | Viewport column visibility test |
| Numeric Column Alignment | `100%` of currency, count, and percent cells use `text-align: end` + `font-variant-numeric: tabular-nums` | Computed style assertion on `td[data-type="number"]` |
| Data-Ink Hue Budget | `<= 4` categorical data hues + neutral slate (`90%` chrome stays neutral) | Palette audit confirms status colors reserved for alerts/deltas |
| Filter URL Persistence | `100%` of global range, sort, and facet filters serialize into `URLSearchParams` | Reloading URL reproduces identical filtered state |

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Rainbow Gauge & 3D Donut Chart Junk**: Rendering multi-segment pie charts (`> 4` slices), radial speedometers, or 3D perspective bars distorts human area perception and burns space; use horizontal ranked bars or clean KPI numbers.
- **Unanchored Raw Numbers Without Baselines**: Displaying `Latency: 312ms` without a comparison period (`+48ms vs 7d avg`) or SLO target (`SLO: <= 250ms`) leaves operators guessing whether to act.
- **Left-Aligned Proportional Numerals in Tables**: Leaving currency or count columns left-aligned in proportional fonts prevents vertical decimal scanning; always right-align with `tabular-nums`.
- **16-Column Horizontal-Scroll Wall Tables**: Dumping every database column into the main table forces tedious sideways panning; surface 6–8 decision columns and push deep attributes into a slide-over inspector.
- **Dual Y-Axes with Arbitrary Scales**: Plotting two unrelated metrics on left and right Y-axes creates visual correlation illusions; stack aligned synchronized small-multiples sharing the same X-axis instead.
- **Ephemeral Filter State Lost on Row Navigation**: Navigating to a detail page and hitting Back only to wipe out 4 active filters ruins analyst triage workflows; persist filters in URL search parameters and inspect rows in a non-destructive drawer.

## Progressive References & Worked Example

- Read [references/operational-dashboard-ia-and-table-spec.md](references/operational-dashboard-ia-and-table-spec.md) for the chart selection matrix, KPI polarity contract, dense table density tiers, and progressive disclosure layout skeleton.
- Read [examples/cloud-finops-observability-dashboard.md](examples/cloud-finops-observability-dashboard.md) for a complete Cloud FinOps dashboard with inverted-polarity KPI cards + inline SVG sparklines, URL-synced facet filters, a sticky right-aligned `tabular-nums` data table, and slide-over cost breakdown drawer.
