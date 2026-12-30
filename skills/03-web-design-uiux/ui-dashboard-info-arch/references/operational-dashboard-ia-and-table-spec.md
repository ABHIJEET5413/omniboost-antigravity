# Operational Dashboard IA, Chart Selection & Dense Table Specification

## 1. Three-Tier Progressive Disclosure Blueprint

| Disclosure Tier | Screen Real Estate | Operator Question Answered | Interaction Trigger |
| --- | --- | --- | --- |
| **Tier 1: Executive Pulse** | Top KPI band (`3–5` cards) + Global Context Bar | *"Is anything off-target right now, and in which direction?"* | Click KPI card to cross-filter Tier 2 & Tier 3 |
| **Tier 2: Cohort & Trend Breakdown** | `1–2` clean charts + Faceted Dense Table (`6–8` cols) | *"Which service, customer, or region accounts for the anomaly?"* | Filter chips, column sort, instant search, row click |
| **Tier 3: Record Inspector** | Right slide-over drawer (`480–560px`) or dedicated deep route | *"What are the exact line items, JSON metadata, and remediation actions?"* | Opens over Tier 2 while preserving scroll & URL query state |

---

## 2. Analytical Chart Selection Matrix (Zero Chart-Junk Rules)

| Analytical Question | Mandatory Chart Type | Prohibited Substitute | Key Formatting Guardrail |
| --- | --- | --- | --- |
| Trend over continuous time | Line chart or subtle gradient Area chart | Vertical bar chart for `> 24` buckets | Max `4` series; label endpoints or compact top legend |
| Compare ranked categories (`5–15` items) | Horizontal Bar Chart (sorted descending) | Pie chart / Vertical bar with rotated 45° labels | Direct value labels at bar end; zero angled axis text |
| Part-of-whole composition | Stacked horizontal bar (`<= 5` segments + "Other") | 8-slice donut or 3D pie chart | Order segments largest-to-smallest; group tail into `Other` |
| Two correlated time metrics | Vertically stacked Small Multiples (shared X-axis) | Dual Y-axis single chart | Synchronize hover crosshair across both panels |
| Distribution & tail latency | Histogram or Box/Percentile band (`p50/p95/p99`) | Single average line | Never average skewed latency distributions without p95/p99 |

---

## 3. KPI Card Anatomy & Polarity Contract

Every KPI tile must encode **magnitude**, **comparison baseline**, and **semantic polarity** explicitly:

| Metric Type | Delta Polarity Rule | Positive Outcome Badge | Negative Outcome Badge |
| --- | --- | --- | --- |
| Revenue, Conversion, Cache Hit Rate | Higher is better (`polarity="up-good"`) | `▲ +12.4%` (green tint + up arrow) | `▼ -4.1%` (red tint + down arrow) |
| Cloud Spend, p99 Latency, Error Rate | Lower is better (`polarity="down-good"`) | `▼ -18.6%` (green tint + down arrow) | `▲ +22.0%` (red tint + up arrow) |
| Volume, Active Jobs (Neutral) | Context-dependent (`polarity="neutral"`) | `▲ +8.0%` (neutral slate badge) | `▼ -6.2%` (neutral slate badge) |

### Sparkline Guardrails
- Fixed lightweight `<svg viewBox="0 0 120 32" aria-hidden="true">` (`1.5px` stroke, zero axis labels, subtle terminal dot marking latest sample).
- Accompany every visual sparkline with a plain-text summary inside the card (e.g., `vs $41.2k prior 30d`) so screen-reader and low-vision users receive complete context.

---

## 4. Dense Data Table Engineering Spec

| Table Attribute | Compact Density (`40px` row) | Comfortable Density (`48px` row) | Implementation Rule |
| --- | --- | --- | --- |
| Text / Identifier Cells | `text-align: start` | `text-align: start` | Ellipsis truncation (`text-overflow: ellipsis`) + full value on hover/inspector |
| Numeric / Currency / % Cells | `text-align: end` | `text-align: end` | `font-variant-numeric: tabular-nums`; consistent decimal precision per column |
| Status Cells | Badge pill + icon/dot | Badge pill + icon/dot | Combine icon/shape + concise label (`Degraded`, `Healthy`, `Budget Cap`) |
| Sticky Header & First Column | `position: sticky; inset-block-start: 0` | `position: sticky; inset-block-start: 0` | Solid opaque background + `1px` bottom border so scrolling rows never bleed through |
| Active Sort Feedback | `<th aria-sort="ascending|descending|none">` | Same | Sort button inside `<th>`, never click handlers directly on bare `<th>` text |
| Empty Filtered State | Inline table message + `"Clear 3 active filters"` CTA | Same | Distinguish *zero matches for active filter* from *zero records in account* |

---

## 5. Dashboard Pre-Ship QA Checklist

- [ ] **URL State Round-Trip**: Selecting a date range, environment filter, and sort order updates `?range=30d&env=prod&sort=cost:desc` and restores identically after hard reload.
- [ ] **Data Freshness Disclosure**: Header displays exact last-sync timestamp + timezone (`Synced 14:22 UTC`) alongside a manual refresh trigger.
- [ ] **No Truncated Currency Values**: Test largest realistic numbers (`$12,480,910.00`, `99.998%`) to verify zero wrapping or overlap inside KPI cards and table cells.
- [ ] **Cross-Filter Visibility**: Active filters render as removable pill chips immediately above the table with a single-click `Reset all` escape hatch.
- [ ] **Colorblind Verification**: Polarity deltas and status pills remain unambiguous under monochrome / deuteranopia simulation via directional icons and labels.
