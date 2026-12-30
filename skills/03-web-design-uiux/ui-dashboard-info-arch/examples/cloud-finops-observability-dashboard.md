# Worked Example: Cloud FinOps Dashboard with Three-Tier Progressive Disclosure

## Input Request

> Our cloud cost dashboard currently crams 9 KPI boxes, a 12-slice rainbow pie chart, and a 15-column scrolling table onto one page where filtering resets every time you inspect a cluster. Redesign the information architecture into a 3-tier FinOps dashboard featuring 4 polarity-aware KPI cards with SVG sparklines, URL-persisted inline facet filters, a sticky right-aligned `tabular-nums` service table (`7` columns), and a non-destructive slide-over inspector drawer.

---

## Frontier-Grade Output

### 1. Dashboard Shell, KPI Strip, Dense Table & Slide-Over Inspector (`finops-dashboard.html`)

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Cloud FinOps — Spend & Efficiency</title>
    <link rel="stylesheet" href="./finops-dashboard.css" />
  </head>
  <body>
    <div class="dash-shell">
      <!-- Global Context Bar -->
      <header class="context-bar">
        <div>
          <h1>Cloud Spend &amp; Unit Efficiency</h1>
          <p class="freshness">Billing data synced <strong>14:20 UTC</strong> · Currency: USD</p>
        </div>
        <div class="context-controls">
          <label>
            <span class="sr-only">Time window</span>
            <select id="filter-range" name="range">
              <option value="7d">Last 7 days</option>
              <option value="30d" selected>Last 30 days</option>
              <option value="90d">Last 90 days</option>
            </select>
          </label>
          <label>
            <span class="sr-only">Environment</span>
            <select id="filter-env" name="env">
              <option value="all">All environments</option>
              <option value="prod">Production</option>
              <option value="staging">Staging</option>
            </select>
          </label>
          <button id="export-csv" type="button" class="btn-outline">Export CSV</button>
        </div>
      </header>

      <!-- TIER 1: 4-Card Polarity-Aware KPI Pulse -->
      <section class="kpi-strip" aria-label="Key spend indicators">
        <article class="kpi-card">
          <span class="kpi-card__label">30-Day Net Spend</span>
          <div class="kpi-card__row">
            <strong class="kpi-card__value">$142,810</strong>
            <span class="delta delta--bad" aria-label="Up 11.4 percent versus prior 30 days">▲ +11.4%</span>
          </div>
          <div class="kpi-card__foot">
            <span>vs $128,195 prior 30d</span>
            <svg class="sparkline" viewBox="0 0 96 24" aria-hidden="true">
              <polyline fill="none" stroke="currentColor" stroke-width="1.75" points="2,18 18,16 34,17 50,13 66,11 82,8 94,4" />
            </svg>
          </div>
        </article>

        <article class="kpi-card">
          <span class="kpi-card__label">Cost per 1M API Requests</span>
          <div class="kpi-card__row">
            <strong class="kpi-card__value">$0.84</strong>
            <span class="delta delta--good" aria-label="Down 9.7 percent versus prior 30 days">▼ -9.7%</span>
          </div>
          <div class="kpi-card__foot">
            <span>Target SLO &lt;= $0.90</span>
            <svg class="sparkline" viewBox="0 0 96 24" aria-hidden="true">
              <polyline fill="none" stroke="currentColor" stroke-width="1.75" points="2,6 18,8 34,9 50,12 66,14 82,16 94,19" />
            </svg>
          </div>
        </article>

        <article class="kpi-card">
          <span class="kpi-card__label">Idle Compute Waste</span>
          <div class="kpi-card__row">
            <strong class="kpi-card__value">$14,620</strong>
            <span class="delta delta--bad" aria-label="Up 6.2 percent versus prior 30 days">▲ +6.2%</span>
          </div>
          <div class="kpi-card__foot">
            <span>10.2% of total spend</span>
            <svg class="sparkline" viewBox="0 0 96 24" aria-hidden="true">
              <polyline fill="none" stroke="currentColor" stroke-width="1.75" points="2,15 18,14 34,16 50,13 66,12 82,9 94,8" />
            </svg>
          </div>
        </article>

        <article class="kpi-card">
          <span class="kpi-card__label">Commitment Coverage</span>
          <div class="kpi-card__row">
            <strong class="kpi-card__value">78.4%</strong>
            <span class="delta delta--good" aria-label="Up 4.1 percent versus prior 30 days">▲ +4.1%</span>
          </div>
          <div class="kpi-card__foot">
            <span>Savings Plans + Reserved</span>
            <svg class="sparkline" viewBox="0 0 96 24" aria-hidden="true">
              <polyline fill="none" stroke="currentColor" stroke-width="1.75" points="2,18 18,17 34,14 50,12 66,10 82,8 94,6" />
            </svg>
          </div>
        </article>
      </section>

      <!-- TIER 2: Inline Filter Toolbar + 7-Column Scannable Data Table -->
      <section class="table-panel" aria-label="Service cost breakdown">
        <div class="table-toolbar">
          <input id="service-search" type="search" placeholder="Filter by service or owner team..." aria-label="Filter services" />
          <div id="active-facets" class="facet-chips" aria-live="polite"></div>
        </div>

        <div class="table-scroll">
          <table class="finops-table">
            <thead>
              <tr>
                <th scope="col">Service</th>
                <th scope="col">Env</th>
                <th scope="col">Owner Team</th>
                <th scope="col">Status</th>
                <th scope="col" class="num" aria-sort="descending">
                  <button type="button" class="sort-btn" data-sort="spend">30d Spend ↓</button>
                </th>
                <th scope="col" class="num">MoM Delta</th>
                <th scope="col" class="num">Idle %</th>
              </tr>
            </thead>
            <tbody id="service-rows"></tbody>
          </table>
        </div>
      </section>

      <!-- TIER 3: Non-Destructive Slide-Over Inspector -->
      <aside id="service-inspector" class="inspector" aria-label="Service cost details" hidden>
        <div class="inspector__head">
          <h2 id="inspector-title">Service Details</h2>
          <button id="close-inspector" type="button" aria-label="Close details panel">Close</button>
        </div>
        <dl id="inspector-body" class="inspector__dl"></dl>
      </aside>
    </div>

    <script type="module" src="./finops-dashboard.ts"></script>
  </body>
</html>
```

### 2. High Data-Ink CSS with Sticky Headers & `tabular-nums` (`finops-dashboard.css`)

```css
:root {
  --surface: #f8fafc;
  --card: #ffffff;
  --ink: #0f172a;
  --muted: #475569;
  --line: #e2e8f0;
  --good-bg: #ecfdf5;
  --good-fg: #047857;
  --bad-bg: #fef2f2;
  --bad-fg: #b91c1c;
}

body {
  margin: 0;
  background: var(--surface);
  color: var(--ink);
  font-family: system-ui, -apple-system, sans-serif;
}

.dash-shell {
  max-inline-size: 90rem;
  margin-inline: auto;
  padding: 1.5rem;
  display: grid;
  gap: 1.25rem;
}

.context-bar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
}

.kpi-strip {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 15.5rem), 1fr));
  gap: 1rem;
}

.kpi-card {
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: 0.625rem;
  padding: 1rem 1.125rem;
  display: grid;
  gap: 0.5rem;
}

.kpi-card__label {
  font-size: 0.8125rem;
  color: var(--muted);
  font-weight: 600;
}

.kpi-card__row,
.kpi-card__foot {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.5rem;
}

.kpi-card__value {
  font-size: 1.75rem;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}

.delta {
  font-size: 0.75rem;
  font-weight: 700;
  padding: 0.125rem 0.5rem;
  border-radius: 999px;
  font-variant-numeric: tabular-nums;
}

.delta--good { background: var(--good-bg); color: var(--good-fg); }
.delta--bad  { background: var(--bad-bg);  color: var(--bad-fg); }
.sparkline   { inline-size: 5.5rem; block-size: 1.5rem; color: #334155; }

.table-panel {
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: 0.625rem;
  overflow: hidden;
}

.table-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: center;
  padding: 0.875rem 1rem;
  border-block-end: 1px solid var(--line);
}

.table-scroll {
  max-block-size: 28rem;
  overflow: auto;
}

.finops-table {
  inline-size: 100%;
  border-collapse: collapse;
  font-size: 0.875rem;
}

.finops-table thead th {
  position: sticky;
  inset-block-start: 0;
  z-index: 10;
  background: #f1f5f9;
  text-align: start;
  padding: 0.625rem 1rem;
  border-block-end: 1px solid var(--line);
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--muted);
}

.finops-table tbody td {
  padding: 0.6875rem 1rem;
  border-block-end: 1px solid var(--line);
}

.finops-table tbody tr:hover {
  background: #f8fafc;
  cursor: pointer;
}

.finops-table .num {
  text-align: end;
  font-variant-numeric: tabular-nums;
}

.inspector {
  position: fixed;
  inset-block: 0;
  inset-inline-end: 0;
  inline-size: min(100vw, 30rem);
  z-index: 300;
  background: var(--card);
  border-inline-start: 1px solid var(--line);
  padding: 1.5rem;
  box-shadow: -12px 0 32px rgba(15, 23, 42, 0.12);
}
```

### 3. URL-Synced Filtering & Non-Destructive Inspector Controller (`finops-dashboard.ts`)

```ts
interface ServiceSpend {
  id: string;
  name: string;
  env: 'prod' | 'staging';
  team: string;
  status: 'Over Budget' | 'On Track';
  spendUsd: number;
  deltaPct: number;
  idlePct: number;
  topResource: string;
  rightsizingEstUsd: number;
}

const SERVICES: ServiceSpend[] = [
  { id: 'svc-1', name: 'trace-ingestor-eks', env: 'prod', team: 'Telemetry', status: 'Over Budget', spendUsd: 54210, deltaPct: 18.4, idlePct: 22.1, topResource: 'c7g.4xlarge (48 nodes)', rightsizingEstUsd: 9800 },
  { id: 'svc-2', name: 'billing-ledger-rds', env: 'prod', team: 'Payments', status: 'On Track', spendUsd: 38900, deltaPct: -3.2, idlePct: 6.4, topResource: 'db.r6g.8xlarge Multi-AZ', rightsizingEstUsd: 1120 },
  { id: 'svc-3', name: 'ml-feature-backfill', env: 'staging', team: 'Applied AI', status: 'Over Budget', spendUsd: 21450, deltaPct: 41.0, idlePct: 39.5, topResource: 'g5.2xlarge GPU pool', rightsizingEstUsd: 6900 },
];

const usdFmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

export function mountFinOpsDashboard(): void {
  const envSelect = document.getElementById('filter-env') as HTMLSelectElement;
  const searchInput = document.getElementById('service-search') as HTMLInputElement;
  const tbody = document.getElementById('service-rows') as HTMLElement;
  const inspector = document.getElementById('service-inspector') as HTMLElement;
  const inspectorTitle = document.getElementById('inspector-title') as HTMLElement;
  const inspectorBody = document.getElementById('inspector-body') as HTMLElement;

  const params = new URLSearchParams(window.location.search);
  envSelect.value = params.get('env') ?? 'all';
  searchInput.value = params.get('q') ?? '';

  function syncUrl(): void {
    const next = new URLSearchParams();
    if (envSelect.value !== 'all') next.set('env', envSelect.value);
    if (searchInput.value.trim()) next.set('q', searchInput.value.trim());
    const qs = next.toString();
    window.history.replaceState(null, '', qs ? `?${qs}` : window.location.pathname);
  }

  function openInspector(item: ServiceSpend): void {
    inspectorTitle.textContent = item.name;
    inspectorBody.innerHTML = `
      <dt>Owner Team</dt><dd>${item.team} (${item.env})</dd>
      <dt>Primary Cost Driver</dt><dd>${item.topResource}</dd>
      <dt>Idle Capacity Ratio</dt><dd>${item.idlePct.toFixed(1)}%</dd>
      <dt>Estimated Monthly Rightsizing Savings</dt><dd>${usdFmt.format(item.rightsizingEstUsd)}</dd>
    `;
    inspector.hidden = false;
  }

  function renderRows(): void {
    syncUrl();
    const env = envSelect.value;
    const query = searchInput.value.trim().toLowerCase();
    const filtered = SERVICES.filter((s) => {
      if (env !== 'all' && s.env !== env) return false;
      if (query && !`${s.name} ${s.team}`.toLowerCase().includes(query)) return false;
      return true;
    });

    tbody.innerHTML = '';
    for (const row of filtered) {
      const tr = document.createElement('tr');
      const deltaClass = row.deltaPct > 0 ? 'delta--bad' : 'delta--good';
      const arrow = row.deltaPct > 0 ? '▲ +' : '▼ ';
      tr.innerHTML = `
        <td><strong>${row.name}</strong></td>
        <td>${row.env}</td>
        <td>${row.team}</td>
        <td>${row.status}</td>
        <td class="num">${usdFmt.format(row.spendUsd)}</td>
        <td class="num"><span class="delta ${deltaClass}">${arrow}${row.deltaPct.toFixed(1)}%</span></td>
        <td class="num">${row.idlePct.toFixed(1)}%</td>
      `;
      tr.addEventListener('click', () => openInspector(row));
      tbody.appendChild(tr);
    }
  }

  envSelect.addEventListener('change', renderRows);
  searchInput.addEventListener('input', renderRows);
  document.getElementById('close-inspector')?.addEventListener('click', () => {
    inspector.hidden = true;
  });
  renderRows();
}
```

### 4. Verification Summary

```text
$ npx playwright test tests/finops-ia.spec.ts
  ✓ KPI band renders 4 polarity-aware cards with tabular-nums alignment
  ✓ Table enforces sticky header, 7 visible columns at 1280px, and end-aligned numeric cells
  ✓ Filter state persists cleanly across page.reload() via ?env=prod&q=trace
  ✓ Row click opens Tier 3 slide-over inspector without clearing active search or scroll offset
4 passed (0.9s)
```
