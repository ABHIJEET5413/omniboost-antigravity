# OmniBoost v2.0 — Complete Skill Catalog

> **202 skills** across **20 engineering & productivity categories** and **25 curated role bundles** — zero external dependencies, 100% model-agnostic, compatible with Google Antigravity, Claude Code, Codex CLI, Cursor, GitHub Copilot, Windsurf, and ChatGPT Projects.

**Anti-Bloat Rule:** Never load all 200+ skills into one active agent context. Install a curated role bundle (8–18 active skills) or add individual skills surgically:

```bash
# Search the catalog from your terminal
node cli/install.mjs search postgres

# Install a curated role bundle (8-18 active skills)
node cli/install.mjs install --agent antigravity --workspace --bundle fullstack

# Add single surgical skills on demand
node cli/install.mjs add db-postgres-schema-indexing sec-owasp-top10-audit --agent claude --workspace
```

---

## Curated Role & Domain Bundles (8–18 Active Skills Each)

| Bundle | Skills | Quick Install Command | Focus |
| --- | ---: | --- | --- |
| `core` | 8 | `node cli/install.mjs install --workspace --bundle core` | Universal 8-skill cognitive backbone for planning, diagrams, atomic coding, debugging, QA & state. |
| `github-ops` | 16 | `node cli/install.mjs install --workspace --bundle github-ops` | PR reviews, issue triage, Actions CI/CD, releases, branch protection, conflicts & Git forensics. |
| `git-maintainer` | 14 | `node cli/install.mjs install --workspace --bundle git-maintainer` | Open-source repo stewardship, monorepo workflows, README landing pages, security advisories & Git hygiene. |
| `web-design` | 18 | `node cli/install.mjs install --workspace --bundle web-design` | Design tokens, responsive layouts, WCAG accessibility, typography, dark/light themes, forms & UI critiques. |
| `frontend` | 16 | `node cli/install.mjs install --workspace --bundle frontend` | React, Next.js, Vue/Svelte, strict TypeScript, state, server caching, CWV performance, PWA & Vite tuning. |
| `backend` | 17 | `node cli/install.mjs install --workspace --bundle backend` | REST/OpenAPI, GraphQL, gRPC/tRPC, RBAC, webhooks, queues, rate limits, billing, multi-tenancy & Redis. |
| `fullstack` | 18 | `node cli/install.mjs install --workspace --bundle fullstack` | Balanced 18-skill web engineering stack across UI/UX, React/Next.js/TS, APIs/RBAC & PostgreSQL. |
| `databases` | 16 | `node cli/install.mjs install --workspace --bundle databases` | PostgreSQL indexing, EXPLAIN plans, zero-downtime migrations, NoSQL, vectors, event sourcing, locking & DR. |
| `qa-testing` | 16 | `node cli/install.mjs install --workspace --bundle qa-testing` | Unit doubles, contract tests, Playwright/Cypress E2E, load/stress, property/mutation, chaos & flaky forensics. |
| `ml` | 16 | `node cli/install.mjs install --workspace --bundle ml` | Anti-leakage ML training, PyTorch/HF/LoRA VRAM budgets, feature engineering, CV, MLOps drift & LLM evals. |
| `ai-agents` | 15 | `node cli/install.mjs install --workspace --bundle ai-agents` | Production LLM apps: RAG retrieval, structured outputs, eval harnesses, agent orchestration, routing & guardrails. |
| `data` | 16 | `node cli/install.mjs install --workspace --bundle data` | Idempotent SQL ETL, dbt tests, Airflow/Dagster, Spark/Polars, data contracts, Kafka streaming & A/B stats. |
| `devops` | 18 | `node cli/install.mjs install --workspace --bundle devops` | Hardened multi-stage Docker, K8s probes, Terraform IaC, IAM, OTel, runbooks, zero-downtime deploys & FinOps. |
| `security` | 16 | `node cli/install.mjs install --workspace --bundle security` | OWASP Top 10, STRIDE threat modeling, SBOM audits, OAuth2/JWT, XSS/SSRF, API fuzzing, crypto & GDPR privacy. |
| `mobile` | 16 | `node cli/install.mjs install --workspace --bundle mobile` | React Native, Flutter, SwiftUI, Jetpack Compose, Electron IPC, Tauri Rust, offline sync, battery & store release. |
| `gamedev` | 16 | `node cli/install.mjs install --workspace --bundle gamedev` | Fixed-timestep physics, FSM/BT, object pooling, Unity, Godot, Unreal, Roblox Luau, Three.js, netcode & saves. |
| `systems-iot` | 14 | `node cli/install.mjs install --workspace --bundle systems-iot` | Rust ownership, modern C++, Go concurrency, zero-dep CLIs, embedded MCU/RTOS, binary parsing & flamegraphs. |
| `web3` | 12 | `node cli/install.mjs install --workspace --bundle web3` | Solidity CEI safety, Foundry invariant fuzzing, gas optimization, contract audits, RPC resilience & subgraphs. |
| `docs-arch` | 14 | `node cli/install.mjs install --workspace --bundle docs-arch` | RFCs/ADRs, OpenAPI SDK docs, Mermaid systems, codebase onboarding, migration guides, tutorials & capstones. |
| `product` | 14 | `node cli/install.mjs install --workspace --bundle product` | PRDs, MVP scope slicing, sprint risk registers, competitive teardowns, KPI trees, pricing & postmortems. |
| `growth-seo` | 14 | `node cli/install.mjs install --workspace --bundle growth-seo` | Technical SEO, conversion landing copy, DevRel launches, lifecycle email, repurposing, funnels, CRO & voice. |
| `algorithms` | 12 | `node cli/install.mjs install --workspace --bundle algorithms` | Complexity budgets, DP/graph modeling, brute-force stress oracles, SciPy stability, ReDoS & SQL windows. |
| `productivity` | 14 | `node cli/install.mjs install --workspace --bundle productivity` | Legacy refactoring, codebase archaeology, resumes/portfolios, tech interviews, automation, meetings & recall. |
| `indie-saas` | 18 | `node cli/install.mjs install --workspace --bundle indie-saas` | Solo founder / SaaS launcher stack: Next.js, RBAC, Stripe billing, Postgres, Docker, OWASP, SEO & MVP slicing. |
| `student-capstone` | 16 | `node cli/install.mjs install --workspace --bundle student-capstone` | Student project, hackathon & career stack: routing, Git PRs, capstone reports, Mermaid, resumes & algorithms. |

---

## Category Index

| # | Category | Skills | Overview |
| --- | --- | ---: | --- |
| `01` | [Cognitive Core](#01-cognitive-core-cognitive-core) | 8 | Universal planning, schematics, atomic coding, scientific debugging, adversarial QA, state, routing & prompting. |
| `02` | [GitHub & Git Operations](#02-github-git-ops-github-git-operations) | 14 | PR reviews, CI/CD Actions, releases, issue triage, monorepos, security advisories, merge conflicts & Git forensics. |
| `03` | [Web Design & UI/UX](#03-web-design-uiux-web-design-ui-ux) | 14 | Design tokens, responsive layouts, WCAG accessibility, motion, dashboards, typography, forms, themes & critiques. |
| `04` | [Frontend Web Engineering](#04-frontend-web-frontend-web-engineering) | 14 | React, Next.js, Vue, Svelte, strict TypeScript, state, server caching, Core Web Vitals, PWA, real-time & Vite. |
| `05` | [Backend & APIs](#05-backend-apis-backend-apis) | 14 | OpenAPI REST, GraphQL, tRPC/gRPC, RBAC/ABAC, webhooks, queues, rate limits, media, billing, tenancy & Redis. |
| `06` | [Databases & Storage](#06-databases-storage-databases-storage) | 10 | PostgreSQL indexing, EXPLAIN plans, zero-downtime migrations, NoSQL, vector search, event sourcing, locking & DR. |
| `07` | [Testing & Quality Assurance](#07-testing-qa-testing-quality-assurance) | 10 | Unit doubles, contract tests, Playwright/Cypress E2E, load/stress, mutation, flaky forensics, chaos & a11y audits. |
| `08` | [AI, ML & LLM Engineering](#08-ai-ml-llm-ai-ml-llm-engineering) | 14 | Anti-leakage ML, LoRA/VRAM, RAG retrieval, structured outputs, evals, agents, routing, CV, audio & guardrails. |
| `09` | [Data Engineering & Analytics](#09-data-engineering-data-engineering-analytics) | 10 | Idempotent SQL ETL, dbt, Airflow/Dagster, Spark/Polars, data contracts, Kafka streaming, BI metrics & A/B stats. |
| `10` | [DevOps & Cloud Infrastructure](#10-devops-cloud-devops-cloud-infrastructure) | 12 | Hardened Docker, Kubernetes probes, Terraform IaC, IAM, OTel, runbooks, zero-downtime deploys, Linux & FinOps. |
| `11` | [Security & AppSec](#11-security-appsec-security-appsec) | 10 | OWASP Top 10, STRIDE threat modeling, SBOM, OAuth2/JWT, XSS/SSRF defense, API fuzzing, crypto & GDPR privacy. |
| `12` | [Mobile & Desktop Clients](#12-mobile-desktop-mobile-desktop-clients) | 10 | React Native, Flutter, SwiftUI, Jetpack Compose, Electron IPC, Tauri Rust, offline sync, battery & store releases. |
| `13` | [GameDev & Real-Time 3D](#13-gamedev-3d-gamedev-real-time-3d) | 10 | Fixed-timestep physics, FSM/BT, object pooling, Unity, Godot, Unreal, Roblox Luau, Three.js, netcode & save integrity. |
| `14` | [Systems, CLI & Embedded IoT](#14-systems-cli-iot-systems-cli-embedded-iot) | 8 | Rust ownership, modern C++, Go concurrency, zero-dep CLIs, MCU/RTOS firmware, binary parsing & flamegraphs. |
| `15` | [Web3 & Smart Contracts](#15-web3-contracts-web3-smart-contracts) | 6 | Solidity CEI safety, Foundry invariant fuzzing, gas optimization, audits, wallet/RPC resilience & subgraphs. |
| `16` | [Docs & Technical Architecture](#16-docs-architecture-docs-technical-architecture) | 8 | RFCs/ADRs, OpenAPI SDK docs, Mermaid systems, onboarding, migration guides, tutorials, capstones & pitch decks. |
| `17` | [Product & Strategy](#17-product-strategy-product-strategy) | 8 | PRDs, MVP slicing, sprint risk registers, competitive teardowns, user synthesis, KPI trees, pricing & postmortems. |
| `18` | [Growth, SEO & Content](#18-growth-seo-content-growth-seo-content) | 8 | Technical SEO, landing copywriting, DevRel launches, lifecycle email, repurposing, funnels, CRO & brand voice. |
| `19` | [Algorithms & Applied Math](#19-algorithms-math-algorithms-applied-math) | 6 | Complexity budgets, DP/graph modeling, brute-force stress oracles, SciPy stability, ReDoS safety & SQL windows. |
| `20` | [Productivity & Career Craft](#20-productivity-career-productivity-career-craft) | 8 | Legacy refactoring, codebase archaeology, resumes/portfolios, tech interviews, automation, meetings & active recall. |

---

## 01-cognitive-core — Cognitive Core (8 Skills)

Universal planning, schematics, atomic coding, scientific debugging, adversarial QA, state, routing & prompting.

| Skill ID | Lines | Tags | Summary | Quick Add |
| --- | ---: | --- | --- | --- |
| [core-01-deep-architect](skills/01-cognitive-core/core-01-deep-architect/SKILL.md) | 76 | `architecture` `specification` `tradeoffs` `milestones` `scoping` | Decomposes complex engineering problems into explicit constraints, assumptions, non-goals, architectural alternatives with tradeoffs, failur | `node cli/install.mjs add core-01-deep-architect` |
| [core-02-schematics-logical](skills/01-cognitive-core/core-02-schematics-logical/SKILL.md) | 78 | `mermaid` `erd` `schematics` `srh` `architecture-diagrams` | Generates validated SRH/SRS blueprints, High-Level and Low-Level system schematics, normalized Logical Data Models (ERD), ML lineage graphs, | `node cli/install.mjs add core-02-schematics-logical` |
| [core-03-spec-builder](skills/01-cognitive-core/core-03-spec-builder/SKILL.md) | 75 | `implementation` `atomic-commits` `zero-stubs` `spec-driven` `unit-tests` | Executes atomic, zero-stub, spec-locked code implementation across any programming language or stack tied directly to approved milestones in | `node cli/install.mjs add core-03-spec-builder` |
| [core-04-root-debugger](skills/01-cognitive-core/core-04-root-debugger/SKILL.md) | 72 | `debugging` `root-cause` `reproduction` `regression-tests` `forensics` | Executes a strict scientific 5-step debugging loop (Reproduce, Hypothesize, Instrument/Isolate, Minimal Patch, Regression Test) to isolate a | `node cli/install.mjs add core-04-root-debugger` |
| [core-05-adversarial-qa](skills/01-cognitive-core/core-05-adversarial-qa/SKILL.md) | 74 | `adversarial-qa` `code-audit` `edge-cases` `verification` `security-review` | Conducts an independent pre-handoff adversarial audit covering edge cases, security boundaries, performance regressions, stub scanning, and  | `node cli/install.mjs add core-05-adversarial-qa` |
| [core-06-state-keeper](skills/01-cognitive-core/core-06-state-keeper/SKILL.md) | 69 | `session-state` `handoff` `anti-drift` `adr-log` `continuity` | Maintains a compact, high-signal PROJECT_STATE.md ledger strictly capped under 120 lines tracking completed milestones, active files, archit | `node cli/install.mjs add core-06-state-keeper` |
| [core-07-task-router](skills/01-cognitive-core/core-07-task-router/SKILL.md) | 67 | `routing` `context-budget` `bundle-selection` `triage` `anti-bloat` | Classifies incoming tasks by repository footprint and risk profile to select a minimal active skill set (<= 18 skills) and exact stage path  | `node cli/install.mjs add core-07-task-router` |
| [core-08-prompt-optimizer](skills/01-cognitive-core/core-08-prompt-optimizer/SKILL.md) | 62 | `prompt-engineering` `specification-clarity` `constraints` `acceptance-criteria` `decomposition` | Transforms vague, underspecified, or bloated user prompts into compact, falsifiable, constraint-rich task prompts with explicit inputs, non- | `node cli/install.mjs add core-08-prompt-optimizer` |

---

## 02-github-git-ops — GitHub & Git Operations (14 Skills)

PR reviews, CI/CD Actions, releases, issue triage, monorepos, security advisories, merge conflicts & Git forensics.

| Skill ID | Lines | Tags | Summary | Quick Add |
| --- | ---: | --- | --- | --- |
| [gh-actions-cicd](skills/02-github-git-ops/gh-actions-cicd/SKILL.md) | 73 | `github-actions` `cicd-security` `oidc-auth` `workflow-hardening` `matrix-builds` | Engineers hardened, fast GitHub Actions workflows with 40-character SHA-pinned actions, least-privilege GITHUB_TOKEN permissions, concurrenc | `node cli/install.mjs add gh-actions-cicd` |
| [gh-branch-protection-codeowners](skills/02-github-git-ops/gh-branch-protection-codeowners/SKILL.md) | 74 | `branch-protection` `github-rulesets` `codeowners` `signed-commits` `merge-policies` | Designs enforceable GitHub repository rulesets, required status checks, linear vs squash merge policies, last-match .github/CODEOWNERS path  | `node cli/install.mjs add gh-branch-protection-codeowners` |
| [gh-dependency-update-triage](skills/02-github-git-ops/gh-dependency-update-triage/SKILL.md) | 72 | `dependabot` `renovate` `lockfile` `semver` `dependency-triage` | Triages automated Dependabot and Renovate dependency pull requests using semver blast-radius grading, changelog breaking-change audits, lock | `node cli/install.mjs add gh-dependency-update-triage` |
| [gh-issue-triage](skills/02-github-git-ops/gh-issue-triage/SKILL.md) | 69 | `issue-triage` `bug-repro` `label-taxonomy` `backlog-grooming` `good-first-issue` | Triages incoming GitHub bug reports and feature requests with minimal reproducible example gates, duplicate detection, orthogonal priority/s | `node cli/install.mjs add gh-issue-triage` |
| [gh-monorepo-workflows](skills/02-github-git-ops/gh-monorepo-workflows/SKILL.md) | 73 | `monorepo` `turborepo` `nx` `pnpm-workspaces` `changesets` | Architects multi-package monorepo CI/CD and workspace orchestration across Turborepo, Nx, and pnpm/npm workspaces with affected-graph execut | `node cli/install.mjs add gh-monorepo-workflows` |
| [gh-oss-readme-landing](skills/02-github-git-ops/gh-oss-readme-landing/SKILL.md) | 74 | `readme` `open-source` `documentation` `benchmarks` `quickstart` | Engineers high-conversion open-source README.md landing pages featuring an above-the-fold one-sentence value proposition, scannable architec | `node cli/install.mjs add gh-oss-readme-landing` |
| [gh-pr-author](skills/02-github-git-ops/gh-pr-author/SKILL.md) | 71 | `pull-requests` `stacked-diffs` `pr-templates` `atomic-commits` `self-review` | Packages engineering changes into small, atomic, reviewer-friendly GitHub pull requests with structured Why/What/Risk/Rollback/Verification  | `node cli/install.mjs add gh-pr-author` |
| [gh-pr-reviewer](skills/02-github-git-ops/gh-pr-reviewer/SKILL.md) | 70 | `code-review` `pull-requests` `github-reviews` `diff-triage` `security-boundaries` | Executes structured GitHub pull request reviews with severity grading (P0/P1/P2/Nit), invariant and trust-boundary inspection, diff-scoped l | `node cli/install.mjs add gh-pr-reviewer` |
| [gh-release-changelog](skills/02-github-git-ops/gh-release-changelog/SKILL.md) | 73 | `semver` `changelog` `github-releases` `checksums` `release-engineering` | Executes SemVer 2.0.0 release cuts with Keep-a-Changelog formatting, breaking-change migration callouts, signed annotated git tags, SHA-256  | `node cli/install.mjs add gh-release-changelog` |
| [gh-repo-health-maintainer](skills/02-github-git-ops/gh-repo-health-maintainer/SKILL.md) | 74 | `oss-governance` `community-health` `issue-forms` `spdx-licensing` `security-policy` | Bootstraps and audits GitHub community health governance files including SECURITY.md, CODE_OF_CONDUCT.md, CONTRIBUTING.md, structured YAML i | `node cli/install.mjs add gh-repo-health-maintainer` |
| [gh-security-advisory-cve](skills/02-github-git-ops/gh-security-advisory-cve/SKILL.md) | 72 | `ghsa` `cve` `cvss` `epss` `reachability` | Executes GitHub Security Advisory (GHSA) triage, direct vs transitive CVE reachability proofs, CVSS/EPSS/KEV prioritization, coordinated pri | `node cli/install.mjs add gh-security-advisory-cve` |
| [git-bisect-forensics](skills/02-github-git-ops/git-bisect-forensics/SKILL.md) | 75 | `git-bisect` `regression-hunting` `forensics` `automation` `binary-search` | Automates Git regression forensics via git bisect run using deterministic exit-0/1/125/128 oracle scripts, O(log N) commit-range pruning, un | `node cli/install.mjs add git-bisect-forensics` |
| [git-conflict-resolver](skills/02-github-git-ops/git-conflict-resolver/SKILL.md) | 75 | `git-merge` `git-rebase` `diff3` `conflict-resolution` `invariants` | Resolves Git merge, rebase, and cherry-pick conflicts deterministically by reading diff3/zdiff3 common-ancestor markers, preserving both bra | `node cli/install.mjs add git-conflict-resolver` |
| [git-history-hygiene](skills/02-github-git-ops/git-history-hygiene/SKILL.md) | 73 | `git-rebase` `git-reflog` `filter-repo` `conventional-commits` `history-hygiene` | Executes safe Git history cleanup, Conventional Commits squashing, git reflog commit recovery, git filter-repo secret or bloat purging, and  | `node cli/install.mjs add git-history-hygiene` |

---

## 03-web-design-uiux — Web Design & UI/UX (14 Skills)

Design tokens, responsive layouts, WCAG accessibility, motion, dashboards, typography, forms, themes & critiques.

| Skill ID | Lines | Tags | Summary | Quick Add |
| --- | ---: | --- | --- | --- |
| [ui-accessibility-wcag](skills/03-web-design-uiux/ui-accessibility-wcag/SKILL.md) | 71 | `wcag-aa` `aria-patterns` `keyboard-navigation` `focus-management` `contrast` | Enforces WCAG 2.1/2.2 Level AA engineering compliance through semantic HTML landmarks, WAI-ARIA Authoring Practices widget contracts, roving | `node cli/install.mjs add ui-accessibility-wcag` |
| [ui-async-states-skeletons](skills/03-web-design-uiux/ui-async-states-skeletons/SKILL.md) | 64 | `skeletons` `cls` `empty-states` `optimistic-ui` `aria-live` | Architects resilient four-state asynchronous UI surfaces with geometry-matched zero-CLS skeletons, actionable empty states, retryable error  | `node cli/install.mjs add ui-async-states-skeletons` |
| [ui-css-tailwind-architecture](skills/03-web-design-uiux/ui-css-tailwind-architecture/SKILL.md) | 65 | `css-layers` `tailwind-v4` `cva` `specificity` `css-architecture` | Establishes predictable CSS cascade layers, Tailwind v4/v3 styling governance, type-safe cva variant composition, and dead-CSS elimination w | `node cli/install.mjs add ui-css-tailwind-architecture` |
| [ui-dark-light-theming](skills/03-web-design-uiux/ui-dark-light-theming/SKILL.md) | 67 | `theming` `dark-mode` `oklch` `fouc` `color-scheme` | Engineers FOUC-free dark, light, and system theme architectures with perceptually balanced OKLCH luminance ladders and persisted user overri | `node cli/install.mjs add ui-dark-light-theming` |
| [ui-dashboard-info-arch](skills/03-web-design-uiux/ui-dashboard-info-arch/SKILL.md) | 73 | `dashboard-ux` `information-architecture` `kpi-cards` `data-tables` `progressive-disclosure` | Designs scannable SaaS and operational analytics dashboards using three-tier progressive disclosure, high-signal KPI cards with deltas and s | `node cli/install.mjs add ui-dashboard-info-arch` |
| [ui-design-system-tokens](skills/03-web-design-uiux/ui-design-system-tokens/SKILL.md) | 71 | `design-tokens` `dtcg-json` `css-variables` `spacing-scale` `elevation` | Establishes semantic three-tier W3C DTCG design token architectures linking primitive palettes, semantic intent aliases, and component CSS c | `node cli/install.mjs add ui-design-system-tokens` |
| [ui-figma-to-code](skills/03-web-design-uiux/ui-figma-to-code/SKILL.md) | 64 | `figma` `design-handoff` `auto-layout` `visual-parity` `mockup` | Translates Figma frames, Auto Layout constraints, variables, and static mockups into resilient semantic HTML/CSS without pixel-brittle posit | `node cli/install.mjs add ui-figma-to-code` |
| [ui-forms-validation-ux](skills/03-web-design-uiux/ui-forms-validation-ux/SKILL.md) | 66 | `forms` `validation` `autocomplete` `aria-describedby` `submit-lock` | Designs low-friction, screen-reader-accessible web forms with reward-early/punish-late validation timing, programmatic labels, error summari | `node cli/install.mjs add ui-forms-validation-ux` |
| [ui-landing-page-conversion](skills/03-web-design-uiux/ui-landing-page-conversion/SKILL.md) | 74 | `conversion-ux` `landing-page` `above-the-fold` `social-proof` `pricing-table` | Architects high-converting SaaS and product marketing landing pages engineered for under-5-second above-the-fold comprehension, visual produ | `node cli/install.mjs add ui-landing-page-conversion` |
| [ui-motion-microinteractions](skills/03-web-design-uiux/ui-motion-microinteractions/SKILL.md) | 73 | `css-animation` `gpu-compositing` `spring-physics` `reduced-motion` `microinteractions` | Engineers jank-free 60/120fps UI motion and tactile micro-interactions strictly on the GPU compositor thread using transform and opacity, ca | `node cli/install.mjs add ui-motion-microinteractions` |
| [ui-responsive-grid-layout](skills/03-web-design-uiux/ui-responsive-grid-layout/SKILL.md) | 73 | `css-grid` `flexbox` `container-queries` `fluid-layout` `viewport-safety` | Architects mobile-first fluid CSS Grid and Flexbox layouts powered by container queries, subgrid alignment, clamp() gutters, safe-area inset | `node cli/install.mjs add ui-responsive-grid-layout` |
| [ui-svg-icon-systems](skills/03-web-design-uiux/ui-svg-icon-systems/SKILL.md) | 65 | `svg` `icons` `svgo` `sprites` `vector-accessibility` | Establishes razor-sharp, accessible, and bundle-lean SVG icon architectures across sprite sheets, inline vector primitives, and SVGO build p | `node cli/install.mjs add ui-svg-icon-systems` |
| [ui-typography-hierarchy](skills/03-web-design-uiux/ui-typography-hierarchy/SKILL.md) | 75 | `typography` `modular-scale` `webfont-loading` `tabular-nums` `readability` | Engineers web typography systems with fluid clamp() modular scales, 45-75ch optimal reading measures, optical display and body line-height r | `node cli/install.mjs add ui-typography-hierarchy` |
| [ui-visual-design-critique](skills/03-web-design-uiux/ui-visual-design-critique/SKILL.md) | 63 | `design-critique` `nielsen-heuristics` `visual-hierarchy` `ux-audit` `cognitive-load` | Conducts objective, rubric-scored visual design and UX heuristic audits that pinpoint hierarchy, alignment, whitespace, contrast, and cognit | `node cli/install.mjs add ui-visual-design-critique` |

---

## 04-frontend-web — Frontend Web Engineering (14 Skills)

React, Next.js, Vue, Svelte, strict TypeScript, state, server caching, Core Web Vitals, PWA, real-time & Vite.

| Skill ID | Lines | Tags | Summary | Quick Add |
| --- | ---: | --- | --- | --- |
| [fe-auth-session-ux](skills/04-frontend-web/fe-auth-session-ux/SKILL.md) | 75 | `authentication` `bff-cookies` `csrf` `broadcast-channel` `session-ux` | Designs hardened frontend authentication and session lifecycles backed by HttpOnly BFF cookies, single-flight 401 refresh deduplication, cro | `node cli/install.mjs add fe-auth-session-ux` |
| [fe-bundler-vite-tuning](skills/04-frontend-web/fe-bundler-vite-tuning/SKILL.md) | 73 | `vite` `rollup` `esbuild` `code-splitting` `tree-shaking` | Optimizes frontend build graphs in Vite, Rollup, esbuild, and Webpack through route-level code-splitting, strict ESM tree-shaking, vendor ch | `node cli/install.mjs add fe-bundler-vite-tuning` |
| [fe-data-viz-canvas](skills/04-frontend-web/fe-data-viz-canvas/SKILL.md) | 74 | `data-visualization` `canvas2d` `svg` `d3` `accessibility` | Engineers crisp, accessible browser charts and high-density plots across SVG, D3, Chart.js, Canvas2D, and WebGL with HiDPI scaling, Okabe-It | `node cli/install.mjs add fe-data-viz-canvas` |
| [fe-i18n-rtl-localization](skills/04-frontend-web/fe-i18n-rtl-localization/SKILL.md) | 74 | `i18n` `l10n` `rtl` `icu-messageformat` `intl-api` | Implements standards-compliant frontend internationalization and bidirectional RTL localization using ICU MessageFormat, native Intl formatt | `node cli/install.mjs add fe-i18n-rtl-localization` |
| [fe-nextjs-app-router](skills/04-frontend-web/fe-nextjs-app-router/SKILL.md) | 79 | `nextjs` `app-router` `rsc` `server-actions` `caching` | Engineers production Next.js App Router architectures with strict Server Component boundaries, authenticated Zod-validated Server Actions, S | `node cli/install.mjs add fe-nextjs-app-router` |
| [fe-pwa-offline-storage](skills/04-frontend-web/fe-pwa-offline-storage/SKILL.md) | 74 | `pwa` `service-worker` `workbox` `indexeddb` `offline-first` | Architects resilient Progressive Web Apps with Workbox caching policies, transactional IndexedDB mutation outboxes, Background Sync recovery | `node cli/install.mjs add fe-pwa-offline-storage` |
| [fe-react-architecture](skills/04-frontend-web/fe-react-architecture/SKILL.md) | 78 | `react` `hooks` `composition` `error-boundaries` `rendering` | Enforces modern React 18/19 component architecture eliminating redundant effect synchronization, unstable reconciliation keys, prop-drilling | `node cli/install.mjs add fe-react-architecture` |
| [fe-realtime-ws-sse](skills/04-frontend-web/fe-realtime-ws-sse/SKILL.md) | 73 | `websockets` `sse` `eventsource` `streaming` `reconnection` | Builds fault-tolerant browser real-time streaming clients over SSE and WebSockets with jittered exponential backoff, heartbeat liveness watc | `node cli/install.mjs add fe-realtime-ws-sse` |
| [fe-server-state-caching](skills/04-frontend-web/fe-server-state-caching/SKILL.md) | 80 | `tanstack-query` `swr` `server-state` `optimistic-ui` `caching` | Architects resilient client-side remote data fetching and cache synchronization using TanStack Query or SWR with hierarchical query-key fact | `node cli/install.mjs add fe-server-state-caching` |
| [fe-state-management](skills/04-frontend-web/fe-state-management/SKILL.md) | 77 | `state-management` `zustand` `redux-toolkit` `jotai` `url-state` | Architects disciplined client-side UI state topologies across URL search parameters, local controllers, Zustand, Redux Toolkit, and Jotai wi | `node cli/install.mjs add fe-state-management` |
| [fe-svelte-sveltekit](skills/04-frontend-web/fe-svelte-sveltekit/SKILL.md) | 79 | `svelte5` `runes` `sveltekit` `progressive-enhancement` `ssr` | Architects Svelte 5 rune-based reactivity and SvelteKit full-stack routes with server-only load functions, progressively enhanced form actio | `node cli/install.mjs add fe-svelte-sveltekit` |
| [fe-typescript-strict-types](skills/04-frontend-web/fe-typescript-strict-types/SKILL.md) | 77 | `typescript` `type-safety` `discriminated-unions` `branded-types` `narrowing` | Enforces strict TypeScript domain modeling with hardened compiler flags, impossible-state-free discriminated unions, nominal branded IDs, sa | `node cli/install.mjs add fe-typescript-strict-types` |
| [fe-vue-nuxt](skills/04-frontend-web/fe-vue-nuxt/SKILL.md) | 76 | `vue3` `nuxt` `composition-api` `pinia` `ssr` | Establishes Vue 3 Composition API and Nuxt 3/4 SSR engineering discipline covering typed script-setup blocks, proxy-safe reactivity, request | `node cli/install.mjs add fe-vue-nuxt` |
| [fe-web-performance-cwv](skills/04-frontend-web/fe-web-performance-cwv/SKILL.md) | 76 | `core-web-vitals` `lcp` `inp` `cls` `lighthouse-ci` | Engineers measurable Core Web Vitals remediation for LCP, INP, and CLS using priority hints, main-thread yielding, layout stability reservat | `node cli/install.mjs add fe-web-performance-cwv` |

---

## 05-backend-apis — Backend & APIs (14 Skills)

OpenAPI REST, GraphQL, tRPC/gRPC, RBAC/ABAC, webhooks, queues, rate limits, media, billing, tenancy & Redis.

| Skill ID | Lines | Tags | Summary | Quick Add |
| --- | ---: | --- | --- | --- |
| [be-auth-rbac-abac](skills/05-backend-apis/be-auth-rbac-abac/SKILL.md) | 71 | `rbac` `abac` `authorization` `tenant-isolation` `idor-defense` | Enforces server-verified authentication, default-deny RBAC/ABAC policy matrices, tenant-scoped object ownership checks, and idempotent mutat | `node cli/install.mjs add be-auth-rbac-abac` |
| [be-background-jobs-queues](skills/05-backend-apis/be-background-jobs-queues/SKILL.md) | 71 | `background-jobs` `bullmq` `sqs` `skip-locked` `dead-letter-queue` | Builds fault-tolerant asynchronous job and worker architectures across BullMQ, AWS SQS, and PostgreSQL FOR UPDATE SKIP LOCKED featuring idem | `node cli/install.mjs add be-background-jobs-queues` |
| [be-caching-redis-patterns](skills/05-backend-apis/be-caching-redis-patterns/SKILL.md) | 75 | `redis` `caching` `thundering-herd` `single-flight` | Designs resilient Redis caching layers using cache-aside and write-through topologies, TTL jitter, single-flight request coalescing, version | `node cli/install.mjs add be-caching-redis-patterns` |
| [be-file-upload-media](skills/05-backend-apis/be-file-upload-media/SKILL.md) | 73 | `file-uploads` `presigned-urls` `magic-bytes` `malware-scanning` `media-cdn` | Architects hardened file upload and media ingestion pipelines using direct-to-object-storage presigned uploads, binary magic-byte MIME inspe | `node cli/install.mjs add be-file-upload-media` |
| [be-graphql-schema-resolvers](skills/05-backend-apis/be-graphql-schema-resolvers/SKILL.md) | 69 | `graphql` `relay-connections` `dataloader` `query-complexity` `persisted-queries` | Architects production GraphQL APIs with Relay cursor connections, per-request DataLoader batching, AST depth and complexity budgets, persist | `node cli/install.mjs add be-graphql-schema-resolvers` |
| [be-multi-tenancy-isolation](skills/05-backend-apis/be-multi-tenancy-isolation/SKILL.md) | 71 | `multi-tenancy` `postgres-rls` `async-local-storage` `noisy-neighbor` | Enforces hard multi-tenant SaaS data and compute isolation using PostgreSQL Row-Level Security (RLS), request-scoped AsyncLocalStorage or co | `node cli/install.mjs add be-multi-tenancy-isolation` |
| [be-node-express-fastify](skills/05-backend-apis/be-node-express-fastify/SKILL.md) | 73 | `nodejs` `fastify` `express` `event-loop` | Hardens Node.js Express and Fastify backend services with event-loop lag budgets, JSON-Schema compiled Fastify serialization, redacted Pino  | `node cli/install.mjs add be-node-express-fastify` |
| [be-payments-billing-ledger](skills/05-backend-apis/be-payments-billing-ledger/SKILL.md) | 72 | `payments` `double-entry-ledger` `stripe-billing` `financial-reconciliation` | Architects financially sound SaaS billing and money-movement backends using integer minor-unit arithmetic, immutable double-entry ledgers, p | `node cli/install.mjs add be-payments-billing-ledger` |
| [be-python-fastapi-django](skills/05-backend-apis/be-python-fastapi-django/SKILL.md) | 73 | `python` `fastapi` `django` `pydantic-v2` | Engineers high-throughput Python FastAPI and Django backends with strict sync-vs-async route concurrency discipline, Pydantic v2 validation, | `node cli/install.mjs add be-python-fastapi-django` |
| [be-rate-limiting-abuse](skills/05-backend-apis/be-rate-limiting-abuse/SKILL.md) | 72 | `rate-limiting` `redis-lua` `token-bucket` `sliding-window` `abuse-mitigation` | Implements atomic distributed API rate limiting and abuse throttling with Redis Lua token-bucket and sliding-window scripts, per-tenant and  | `node cli/install.mjs add be-rate-limiting-abuse` |
| [be-realtime-websockets](skills/05-backend-apis/be-realtime-websockets/SKILL.md) | 73 | `websockets` `sse` `redis-pubsub` `backpressure` | Architects horizontally scalable backend WebSocket and Server-Sent Events (SSE) hubs with Redis Pub/Sub fan-out, upgrade-handshake authentic | `node cli/install.mjs add be-realtime-websockets` |
| [be-rest-openapi-contracts](skills/05-backend-apis/be-rest-openapi-contracts/SKILL.md) | 72 | `openapi-3-1` `rest-api` `rfc-9457` `cursor-pagination` `contract-diff` | Enforces schema-first OpenAPI 3.1 REST API contracts with RFC 9457 Problem Details error envelopes, opaque cursor pagination, explicit lifec | `node cli/install.mjs add be-rest-openapi-contracts` |
| [be-rpc-trpc-grpc](skills/05-backend-apis/be-rpc-trpc-grpc/SKILL.md) | 72 | `grpc` `protobuf` `trpc` `wire-compatibility` `streaming-backpressure` | Engineers wire-safe Protobuf/gRPC services and end-to-end typed tRPC routers covering field-number evolution, deadline propagation, streamin | `node cli/install.mjs add be-rpc-trpc-grpc` |
| [be-webhooks-idempotency](skills/05-backend-apis/be-webhooks-idempotency/SKILL.md) | 72 | `webhooks` `hmac-sha256` `transactional-outbox` `ssrf-guard` `replay-protection` | Hardens inbound and outbound HTTP webhook delivery pipelines using constant-time HMAC-SHA256 signature checks, replay timestamp tolerances,  | `node cli/install.mjs add be-webhooks-idempotency` |

---

## 06-databases-storage — Databases & Storage (10 Skills)

PostgreSQL indexing, EXPLAIN plans, zero-downtime migrations, NoSQL, vector search, event sourcing, locking & DR.

| Skill ID | Lines | Tags | Summary | Quick Add |
| --- | ---: | --- | --- | --- |
| [db-backup-restore-dr](skills/06-databases-storage/db-backup-restore-dr/SKILL.md) | 75 | `pitr` `pgbackrest` `wal-archiving` `disaster-recovery` `backups` | Engineers verifiable database backup, WAL-based point-in-time recovery (PITR), and automated disaster recovery drills with numeric RPO/RTO b | `node cli/install.mjs add db-backup-restore-dr` |
| [db-fulltext-search-tuning](skills/06-databases-storage/db-fulltext-search-tuning/SKILL.md) | 80 | `fulltext-search` `tsvector` `pg-trgm` `opensearch` `bm25-ndcg` | Engineers high-relevance lexical and typo-tolerant full-text search across PostgreSQL tsvector/pg_trgm, OpenSearch/Elasticsearch, and Meilis | `node cli/install.mjs add db-fulltext-search-tuning` |
| [db-nosql-document-modeling](skills/06-databases-storage/db-nosql-document-modeling/SKILL.md) | 76 | `mongodb` `dynamodb` `single-table` `document-modeling` `partitioning` | Designs access-pattern-first MongoDB document schemas and DynamoDB single-table partition architectures with bounded embedding, GSI projecti | `node cli/install.mjs add db-nosql-document-modeling` |
| [db-orm-hygiene-n-plus-one](skills/06-databases-storage/db-orm-hygiene-n-plus-one/SKILL.md) | 77 | `orm` `n-plus-one` `prisma` `sqlalchemy` `connection-pooling` | Enforces strict ORM query hygiene across Prisma, Drizzle, SQLAlchemy, TypeORM, and Django ORM via automated query-count spies, batched IN/AN | `node cli/install.mjs add db-orm-hygiene-n-plus-one` |
| [db-postgres-schema-indexing](skills/06-databases-storage/db-postgres-schema-indexing/SKILL.md) | 77 | `postgresql` `indexing` `schema-design` `constraints` `bloat` | Designs high-throughput PostgreSQL relational schemas, composite B-Tree and covering indexes, GIN/GiST operator classes, integrity constrain | `node cli/install.mjs add db-postgres-schema-indexing` |
| [db-query-plan-optimization](skills/06-databases-storage/db-query-plan-optimization/SKILL.md) | 78 | `explain-analyze` `query-planner` `sql-tuning` `sargable` `buffers` | Diagnoses slow SQL queries using EXPLAIN (ANALYZE, BUFFERS) execution plans, cardinality misestimates, join and sort memory spills, and sarg | `node cli/install.mjs add db-query-plan-optimization` |
| [db-timeseries-event-sourcing](skills/06-databases-storage/db-timeseries-event-sourcing/SKILL.md) | 78 | `timescaledb` `clickhouse` `event-sourcing` `hypertables` `projections` | Architects high-throughput time-series storage and append-only event stores across TimescaleDB, ClickHouse, PostgreSQL event logs, and Event | `node cli/install.mjs add db-timeseries-event-sourcing` |
| [db-transactions-locking](skills/06-databases-storage/db-transactions-locking/SKILL.md) | 80 | `acid` `isolation-levels` `locking` `skip-locked` `deadlocks` | Enforces ACID concurrency control across relational databases with calibrated isolation levels, SQLSTATE 40001/40P01 retry loops, SELECT FOR | `node cli/install.mjs add db-transactions-locking` |
| [db-vector-hybrid-search](skills/06-databases-storage/db-vector-hybrid-search/SKILL.md) | 75 | `pgvector` `qdrant` `hnsw` `hybrid-search` `rrf` | Architects and benchmarks vector and hybrid lexical-semantic retrieval engines across pgvector, Qdrant, and Milvus including HNSW/IVFFlat tu | `node cli/install.mjs add db-vector-hybrid-search` |
| [db-zero-downtime-migrations](skills/06-databases-storage/db-zero-downtime-migrations/SKILL.md) | 73 | `migrations` `expand-contract` `zero-downtime` `ddl-locks` `backfill` | Orchestrates lock-safe expand-and-contract online schema migrations with timeout guards, concurrent index builds, two-step constraint valida | `node cli/install.mjs add db-zero-downtime-migrations` |

---

## 07-testing-qa — Testing & Quality Assurance (10 Skills)

Unit doubles, contract tests, Playwright/Cypress E2E, load/stress, mutation, flaky forensics, chaos & a11y audits.

| Skill ID | Lines | Tags | Summary | Quick Add |
| --- | ---: | --- | --- | --- |
| [qa-a11y-automated-audits](skills/07-testing-qa/qa-a11y-automated-audits/SKILL.md) | 70 | `accessibility` `axe-core` `wcag-aa` `pa11y` | Establishes automated WCAG 2.1 AA accessibility CI gates using axe-core, @axe-core/playwright, Pa11y, and Lighthouse a11y alongside keyboard | `node cli/install.mjs add qa-a11y-automated-audits` |
| [qa-chaos-fault-injection](skills/07-testing-qa/qa-chaos-fault-injection/SKILL.md) | 71 | `chaos-engineering` `fault-injection` `toxiproxy` `resilience` | Designs and automates controlled fault-injection experiments using Toxiproxy, MSW failure handlers, and Kubernetes pod-kill manifests to ver | `node cli/install.mjs add qa-chaos-fault-injection` |
| [qa-e2e-playwright-cypress](skills/07-testing-qa/qa-e2e-playwright-cypress/SKILL.md) | 77 | `e2e-testing` `playwright` `cypress` `browser-automation` `sharding` | Authors deterministic end-to-end browser journeys in Playwright and Cypress using accessible semantic locators, API-seeded auth states, web- | `node cli/install.mjs add qa-e2e-playwright-cypress` |
| [qa-flaky-test-forensics](skills/07-testing-qa/qa-flaky-test-forensics/SKILL.md) | 75 | `flaky-tests` `determinism` `quarantine-sla` `ci-reliability` | Systematically isolates, reproduces, and eradicates nondeterministic CI test failures through repeat-until-fail stress loops, isolation of s | `node cli/install.mjs add qa-flaky-test-forensics` |
| [qa-integration-contract-tests](skills/07-testing-qa/qa-integration-contract-tests/SKILL.md) | 75 | `integration-testing` `testcontainers` `pact` `openapi` `rbac` | Verifies multi-component boundaries using real ephemeral containers, strict API schema assertions, consumer-driven Pact contracts, and RBAC  | `node cli/install.mjs add qa-integration-contract-tests` |
| [qa-load-stress-benchmarking](skills/07-testing-qa/qa-load-stress-benchmarking/SKILL.md) | 75 | `load-testing` `k6` `locust` `performance-slo` `bottleneck-profiling` | Designs realistic arrival-rate load, breakpoint stress, spike, and endurance soak benchmarks using k6, Locust, or Artillery with strict perc | `node cli/install.mjs add qa-load-stress-benchmarking` |
| [qa-property-mutation-testing](skills/07-testing-qa/qa-property-mutation-testing/SKILL.md) | 74 | `property-testing` `mutation-testing` `fast-check` `hypothesis` `stryker` | Proves algebraic domain invariants via randomized shrinking generators (fast-check, Hypothesis, proptest) and audits assertion strength thro | `node cli/install.mjs add qa-property-mutation-testing` |
| [qa-test-data-fixtures](skills/07-testing-qa/qa-test-data-fixtures/SKILL.md) | 70 | `test-data` `factories` `faker` `fixtures` | Architects maintainable, parallel-safe test data factories and anonymized synthetic fixtures using seeded Faker, Fishery, and Factory Boy so | `node cli/install.mjs add qa-test-data-fixtures` |
| [qa-unit-testing-doubles](skills/07-testing-qa/qa-unit-testing-doubles/SKILL.md) | 75 | `unit-testing` `test-doubles` `vitest` `pytest` `go-testing` | Enforces behavioral unit testing and disciplined test-double design across Vitest, Jest, Pytest, and Go testing. | `node cli/install.mjs add qa-unit-testing-doubles` |
| [qa-visual-regression-testing](skills/07-testing-qa/qa-visual-regression-testing/SKILL.md) | 71 | `visual-regression` `screenshot-diff` `chromatic` `percy` | Builds deterministic automated visual diff pipelines using Playwright toHaveScreenshot, Chromatic, or Percy with pinned Docker font renderin | `node cli/install.mjs add qa-visual-regression-testing` |

---

## 08-ai-ml-llm — AI, ML & LLM Engineering (14 Skills)

Anti-leakage ML, LoRA/VRAM, RAG retrieval, structured outputs, evals, agents, routing, CV, audio & guardrails.

| Skill ID | Lines | Tags | Summary | Quick Add |
| --- | ---: | --- | --- | --- |
| [ai-agentic-orchestration](skills/08-ai-ml-llm/ai-agentic-orchestration/SKILL.md) | 73 | `ai-agents` `state-graph` `hitl` `sandboxing` `observability` | Designs bounded, fault-tolerant multi-step agent state graphs with hard step/token/spend ceilings, isolated tool sandboxes, human-in-the-loo | `node cli/install.mjs add ai-agentic-orchestration` |
| [ai-audio-multimodal-workflows](skills/08-ai-ml-llm/ai-audio-multimodal-workflows/SKILL.md) | 73 | `audio-asr` `tts-streaming` `multimodal-video` `vad-chunking` `wer-eval` | Enforces deterministic audio/video multimodal engineering covering 16 kHz mono PCM normalization, VAD utterance segmentation, WER/CER accura | `node cli/install.mjs add ai-audio-multimodal-workflows` |
| [ai-guardrails-injection-defense](skills/08-ai-ml-llm/ai-guardrails-injection-defense/SKILL.md) | 70 | `prompt-injection` `llm-security` `tool-firewall` `pii-redaction` `red-teaming` | Hardens LLM applications against direct and indirect prompt injection, tool abuse, and data exfiltration via strict instruction-vs-data boun | `node cli/install.mjs add ai-guardrails-injection-defense` |
| [ai-llm-cost-latency-routing](skills/08-ai-ml-llm/ai-llm-cost-latency-routing/SKILL.md) | 75 | `model-routing` `prompt-caching` `ttft` `latency` `finops` | Optimizes LLM inference cost and tail latency through confidence-gated model cascades, static prefix and semantic caching, streaming TTFT tu | `node cli/install.mjs add ai-llm-cost-latency-routing` |
| [ai-local-quantization-inference](skills/08-ai-ml-llm/ai-local-quantization-inference/SKILL.md) | 71 | `quantization` `gguf-llamacpp` `vllm-serving` `kv-cache` `awq-gptq` | Governs local and self-hosted open-weight LLM quantization and serving across llama.cpp GGUF, vLLM, AWQ/GPTQ/EXL2, and Ollama with exact KV- | `node cli/install.mjs add ai-local-quantization-inference` |
| [ai-prompt-eval-harnesses](skills/08-ai-ml-llm/ai-prompt-eval-harnesses/SKILL.md) | 72 | `llm-evals` `golden-dataset` `llm-as-judge` `ci-gates` `statistics` | Builds reproducible CI evaluation harnesses for prompts and LLM pipelines using versioned golden datasets, calibrated judges, confidence int | `node cli/install.mjs add ai-prompt-eval-harnesses` |
| [ai-rag-chunking-retrieval](skills/08-ai-ml-llm/ai-rag-chunking-retrieval/SKILL.md) | 76 | `rag` `chunking` `hybrid-search` `reranking` `citations` | Architects grounded Retrieval-Augmented Generation pipelines combining structure-aware chunking, hybrid dense-BM25 retrieval, cross-encoder  | `node cli/install.mjs add ai-rag-chunking-retrieval` |
| [ai-structured-outputs-tools](skills/08-ai-ml-llm/ai-structured-outputs-tools/SKILL.md) | 72 | `structured-outputs` `json-schema` `tool-calling` `pydantic` `zod` | Enforces deterministic LLM JSON extraction and tool-calling contracts through strict schemas, constrained decoding, bounded repair loops, an | `node cli/install.mjs add ai-structured-outputs-tools` |
| [ai-synthetic-dataset-curation](skills/08-ai-ml-llm/ai-synthetic-dataset-curation/SKILL.md) | 72 | `synthetic-data` `minhash-dedup` `execution-verifier` `decontamination` `data-provenance` | Builds high-signal synthetic training and evaluation datasets via stratified seed sampling, SHA-256 and MinHash LSH near-deduplication, prog | `node cli/install.mjs add ai-synthetic-dataset-curation` |
| [ml-anti-leakage-training](skills/08-ai-ml-llm/ml-anti-leakage-training/SKILL.md) | 69 | `machine-learning` `anti-leakage` `stratified-split` `evaluation` `reproducibility` | Enforces split-before-fit anti-leakage boundaries, deterministic RNG seeding, baseline-first benchmarking, 1-batch overfit sanity tests, and | `node cli/install.mjs add ml-anti-leakage-training` |
| [ml-computer-vision-pipelines](skills/08-ai-ml-llm/ml-computer-vision-pipelines/SKILL.md) | 75 | `computer-vision` `albumentations` `object-detection` `coco-map` `onnx` | Engineers production computer vision training and export pipelines across PyTorch, timm, Ultralytics YOLO, and Albumentations with synchroni | `node cli/install.mjs add ml-computer-vision-pipelines` |
| [ml-feature-engineering](skills/08-ai-ml-llm/ml-feature-engineering/SKILL.md) | 72 | `feature-engineering` `time-series-lags` `target-encoding` `point-in-time` `serving-skew` | Enforces leak-free tabular and time-series feature engineering including shifted lag/rolling windows, point-in-time as-of joins, out-of-fold | `node cli/install.mjs add ml-feature-engineering` |
| [ml-mlops-registry-drift](skills/08-ai-ml-llm/ml-mlops-registry-drift/SKILL.md) | 71 | `mlops-registry` `model-lineage` `canary-rollout` `drift-monitoring` `rollback` | Standardizes production MLOps governance across MLflow, Weights & Biases, and Evidently: immutable 5-tuple artifact lineage, shadow and cana | `node cli/install.mjs add ml-mlops-registry-drift` |
| [ml-pytorch-hf-lora-vram](skills/08-ai-ml-llm/ml-pytorch-hf-lora-vram/SKILL.md) | 74 | `pytorch` `huggingface` `qlora` `vram-budget` `fine-tuning` | Budgets GPU VRAM and hardens PyTorch, Hugging Face PEFT, and 4-bit NF4 QLoRA/LoRA fine-tuning loops against OOM crashes, precision underflow | `node cli/install.mjs add ml-pytorch-hf-lora-vram` |

---

## 09-data-engineering — Data Engineering & Analytics (10 Skills)

Idempotent SQL ETL, dbt, Airflow/Dagster, Spark/Polars, data contracts, Kafka streaming, BI metrics & A/B stats.

| Skill ID | Lines | Tags | Summary | Quick Add |
| --- | ---: | --- | --- | --- |
| [data-ab-testing-statistics](skills/09-data-engineering/data-ab-testing-statistics/SKILL.md) | 64 | `ab-testing` `experimentation` `cuped` `srm` `statistics` | Enforces mathematically rigorous A/B experiment design, power sizing, Sample Ratio Mismatch gating, peeking-safe inference, CUPED variance r | `node cli/install.mjs add data-ab-testing-statistics` |
| [data-airflow-dagster-pipelines](skills/09-data-engineering/data-airflow-dagster-pipelines/SKILL.md) | 73 | `airflow` `dagster` `orchestration` `dag-scheduling` `asset-lineage` | Architects deterministic, partition-parameterized workflow orchestrators in Apache Airflow and Dagster with fast DAG parsing, reschedule/def | `node cli/install.mjs add data-airflow-dagster-pipelines` |
| [data-bi-metrics-layer](skills/09-data-engineering/data-bi-metrics-layer/SKILL.md) | 61 | `semantic-layer` `metricflow` `lookml` `powerbi-dax` `bi-governance` | Governs canonical BI semantic layers across MetricFlow, Cube, LookML, and Power BI DAX to eliminate metric drift, fan-out inflation, and cha | `node cli/install.mjs add data-bi-metrics-layer` |
| [data-dbt-modeling-tests](skills/09-data-engineering/data-dbt-modeling-tests/SKILL.md) | 72 | `dbt` `analytics-engineering` `incremental-models` `schema-tests` `slim-ci` | Enforces layered dbt analytics modeling across staging, intermediate, and mart tiers with safe incremental materializations, blocking schema | `node cli/install.mjs add data-dbt-modeling-tests` |
| [data-idempotent-sql-etl](skills/09-data-engineering/data-idempotent-sql-etl/SKILL.md) | 69 | `sql` `etl` `idempotency` `partitioning` `data-warehouse` | Enforces idempotent, partition-safe SQL/ETL loaders with transactional partition replaces, deterministic MERGE deduplication, explicit schem | `node cli/install.mjs add data-idempotent-sql-etl` |
| [data-quality-contracts](skills/09-data-engineering/data-quality-contracts/SKILL.md) | 75 | `data-contracts` `great-expectations` `soda` `pandera` `schema-evolution` | Enforces producer-consumer dataset contracts and automated validation gates using Pandera, SodaCL, Great Expectations, and JSON Schema/Avro  | `node cli/install.mjs add data-quality-contracts` |
| [data-spark-polars-scale](skills/09-data-engineering/data-spark-polars-scale/SKILL.md) | 73 | `pyspark` `polars` `parquet` `catalyst-optimizer` `skew-tuning` | Optimizes large-scale columnar dataframe pipelines in PySpark and Polars through lazy query planning, Parquet predicate pushdown, skew-safe  | `node cli/install.mjs add data-spark-polars-scale` |
| [data-spreadsheet-csv-automation](skills/09-data-engineering/data-spreadsheet-csv-automation/SKILL.md) | 63 | `csv` `excel` `parquet` `rfc-4180` `formula-injection` | Automates deterministic CSV, Excel XLSX, and Parquet batch pipelines with streaming bounded-memory parsers, RFC 4180 and UTF-8 BOM normaliza | `node cli/install.mjs add data-spreadsheet-csv-automation` |
| [data-streaming-kafka-events](skills/09-data-engineering/data-streaming-kafka-events/SKILL.md) | 74 | `kafka` `redpanda` `flink` `schema-registry` `event-streaming` | Designs fault-tolerant event-streaming pipelines on Kafka, Redpanda, Flink, and ksqlDB enforcing per-key partition ordering, Schema Registry | `node cli/install.mjs add data-streaming-kafka-events` |
| [data-web-scraping-resilience](skills/09-data-engineering/data-web-scraping-resilience/SKILL.md) | 65 | `web-scraping` `robots-txt` `json-ld` `http-caching` `extraction` | Builds polite, resilient HTTP web collectors and structured extractors with RFC 9309 robots.txt compliance, conditional ETag/Last-Modified c | `node cli/install.mjs add data-web-scraping-resilience` |

---

## 10-devops-cloud — DevOps & Cloud Infrastructure (12 Skills)

Hardened Docker, Kubernetes probes, Terraform IaC, IAM, OTel, runbooks, zero-downtime deploys, Linux & FinOps.

| Skill ID | Lines | Tags | Summary | Quick Add |
| --- | ---: | --- | --- | --- |
| [ops-cloud-iam-least-privilege](skills/10-devops-cloud/ops-cloud-iam-least-privilege/SKILL.md) | 71 | `iam` `least-privilege` `oidc-federation` `aws-iam` `azure-rbac` | Engineers least-privilege cloud identity policies across AWS IAM, GCP IAM, and Azure RBAC with exact action and resource ARN scoping, OIDC f | `node cli/install.mjs add ops-cloud-iam-least-privilege` |
| [ops-docker-multistage-hardening](skills/10-devops-cloud/ops-docker-multistage-hardening/SKILL.md) | 70 | `docker` `containers` `multistage` `non-root` `graceful-shutdown` | Enforces hardened multi-stage container builds with pinned base image tags, non-root runtime users, minimal build contexts, distinct livenes | `node cli/install.mjs add ops-docker-multistage-hardening` |
| [ops-finops-cost-optimization](skills/10-devops-cloud/ops-finops-cost-optimization/SKILL.md) | 74 | `finops` `cloud-cost` `rightsizing` `storage-tiering` `egress-optimization` | Executes quantitative cloud FinOps engineering across cost-allocation tagging, telemetry-backed compute and database right-sizing, object st | `node cli/install.mjs add ops-finops-cost-optimization` |
| [ops-incident-response-runbooks](skills/10-devops-cloud/ops-incident-response-runbooks/SKILL.md) | 72 | `incident-response` `runbooks` `on-call` `sev-matrix` `sre-operations` | Authors crisp, copy-paste-executable on-call incident runbooks linking alerts directly to SEV1-SEV4 triage criteria, symptom-to-command diag | `node cli/install.mjs add ops-incident-response-runbooks` |
| [ops-kubernetes-probes-manifests](skills/10-devops-cloud/ops-kubernetes-probes-manifests/SKILL.md) | 75 | `kubernetes` `k8s-probes` `pod-security` `hpa` `pdb` | Hardens production Kubernetes workload manifests with distinct startup, liveness, and readiness probes, explicit compute sizing, PodDisrupti | `node cli/install.mjs add ops-kubernetes-probes-manifests` |
| [ops-linux-shell-safety](skills/10-devops-cloud/ops-linux-shell-safety/SKILL.md) | 72 | `bash` `posix-shell` `shellcheck` `systemd` `linux-ops` | Enforces defensive Bash/POSIX shell scripting and hardened systemd service execution with strict error propagation, quoted expansion, tempor | `node cli/install.mjs add ops-linux-shell-safety` |
| [ops-networking-dns-tls-debug](skills/10-devops-cloud/ops-networking-dns-tls-debug/SKILL.md) | 70 | `networking` `dns` `tls` `reverse-proxy` `tcp-diagnostics` | Executes layered bottom-up network, DNS, TLS handshake, MTU, and reverse-proxy fault isolation using deterministic CLI probes instead of bli | `node cli/install.mjs add ops-networking-dns-tls-debug` |
| [ops-observability-otel-logs](skills/10-devops-cloud/ops-observability-otel-logs/SKILL.md) | 73 | `opentelemetry` `structured-logs` `slo-burn-rate` `cardinality` `prometheus` | Establishes end-to-end OpenTelemetry tracing, RED and USE metrics, SLO error-budget burn-rate alerting, and PII-scrubbed structured JSON log | `node cli/install.mjs add ops-observability-otel-logs` |
| [ops-secrets-rotation-vault](skills/10-devops-cloud/ops-secrets-rotation-vault/SKILL.md) | 71 | `secrets-management` `hashicorp-vault` `kms` `key-rotation` `sops` | Architects zero-downtime secrets lifecycles using dual-active rotation windows, short-TTL HashiCorp Vault dynamic credentials, KMS envelope  | `node cli/install.mjs add ops-secrets-rotation-vault` |
| [ops-serverless-edge-workers](skills/10-devops-cloud/ops-serverless-edge-workers/SKILL.md) | 73 | `serverless` `cloudflare-workers` `aws-lambda` `edge-runtime` `caching` | Engineers low-latency serverless and edge compute workloads with minimal cold starts, pooled database gateways, strict runtime resource ceil | `node cli/install.mjs add ops-serverless-edge-workers` |
| [ops-terraform-opentofu-iac](skills/10-devops-cloud/ops-terraform-opentofu-iac/SKILL.md) | 75 | `terraform` `opentofu` `iac` `state-locking` `drift-detection` | Enforces blast-radius-isolated Terraform and OpenTofu Infrastructure-as-Code with encrypted locked remote state, pinned provider and module  | `node cli/install.mjs add ops-terraform-opentofu-iac` |
| [ops-zero-downtime-deployments](skills/10-devops-cloud/ops-zero-downtime-deployments/SKILL.md) | 73 | `zero-downtime` `canary` `blue-green` `progressive-delivery` `argo-rollouts` | Architects zero-downtime progressive delivery pipelines using bounded rolling budgets, weighted canary and blue-green traffic shifting, auto | `node cli/install.mjs add ops-zero-downtime-deployments` |

---

## 11-security-appsec — Security & AppSec (10 Skills)

OWASP Top 10, STRIDE threat modeling, SBOM, OAuth2/JWT, XSS/SSRF defense, API fuzzing, crypto & GDPR privacy.

| Skill ID | Lines | Tags | Summary | Quick Add |
| --- | ---: | --- | --- | --- |
| [sec-api-fuzzing-abuse-cases](skills/11-security-appsec/sec-api-fuzzing-abuse-cases/SKILL.md) | 78 | `api-security` `fuzzing` `owasp-api` `bola-bfla` `schemathesis` | Executes adversarial API security testing and business-logic abuse modeling aligned to OWASP API Security Top 10:2023. | `node cli/install.mjs add sec-api-fuzzing-abuse-cases` |
| [sec-applied-cryptography](skills/11-security-appsec/sec-applied-cryptography/SKILL.md) | 77 | `cryptography` `aead` `argon2id` `ed25519` `hkdf` | Enforces misuse-resistant applied cryptography for password hashing, authenticated encryption, key derivation, and digital signatures. | `node cli/install.mjs add sec-applied-cryptography` |
| [sec-container-cloud-posture](skills/11-security-appsec/sec-container-cloud-posture/SKILL.md) | 80 | `cspm` `trivy` `kubernetes-pss` `cloud-security` `seccomp` | Hardens container images, Kubernetes workloads, and cloud infrastructure posture via CVE scanning, CSPM checks, and kernel confinement. | `node cli/install.mjs add sec-container-cloud-posture` |
| [sec-injection-xss-ssrf-defense](skills/11-security-appsec/sec-injection-xss-ssrf-defense/SKILL.md) | 77 | `injection` `xss` `ssrf` `csrf` `path-traversal` | Delivers tactical, sink-level defense and remediation against SQL/NoSQL/OS command injection, DOM and stored XSS, CSRF, path traversal, and  | `node cli/install.mjs add sec-injection-xss-ssrf-defense` |
| [sec-oauth2-jwt-hardening](skills/11-security-appsec/sec-oauth2-jwt-hardening/SKILL.md) | 77 | `oauth2` `oidc` `jwt` `pkce` `jwks` | Engineers hardened OAuth 2.1, OpenID Connect (OIDC), and JWT verification workflows with Authorization Code + PKCE (S256), cryptographic sta | `node cli/install.mjs add sec-oauth2-jwt-hardening` |
| [sec-owasp-top10-audit](skills/11-security-appsec/sec-owasp-top10-audit/SKILL.md) | 74 | `owasp` `asvs` `cvss` `access-control` `security-headers` | Conducts a systematic OWASP Top 10 (A01-A10) and OWASP ASVS code and architecture compliance audit with route-by-route access-control matric | `node cli/install.mjs add sec-owasp-top10-audit` |
| [sec-privacy-pii-gdpr](skills/11-security-appsec/sec-privacy-pii-gdpr/SKILL.md) | 74 | `privacy-engineering` `gdpr` `ccpa` `crypto-shredding` `pii-minimization` | Engineers GDPR and CCPA data privacy by design across PII inventories, minimization, tokenization, consent ledgers, and automated erasure pi | `node cli/install.mjs add sec-privacy-pii-gdpr` |
| [sec-secret-leak-remediation](skills/11-security-appsec/sec-secret-leak-remediation/SKILL.md) | 78 | `secret-scanning` `incident-response` `gitleaks` `git-filter-repo` `credential-rotation` | Executes credential leak incident containment, Git history scrubbing, blast-radius forensics, and preventive pre-commit and CI secret guardr | `node cli/install.mjs add sec-secret-leak-remediation` |
| [sec-stride-threat-modeling](skills/11-security-appsec/sec-stride-threat-modeling/SKILL.md) | 73 | `stride` `threat-modeling` `dfd` `trust-boundaries` `security-tests` | Performs pre-implementation Data Flow Diagram (DFD) and STRIDE threat modeling whenever introducing new trust boundaries, enumerating assets | `node cli/install.mjs add sec-stride-threat-modeling` |
| [sec-supply-chain-sbom-audit](skills/11-security-appsec/sec-supply-chain-sbom-audit/SKILL.md) | 76 | `sbom` `cyclonedx` `slsa` `cosign` `supply-chain` | Enforces software supply-chain integrity through CycloneDX/SPDX SBOM generation, cryptographic lockfile hash verification, transitive reacha | `node cli/install.mjs add sec-supply-chain-sbom-audit` |

---

## 12-mobile-desktop — Mobile & Desktop Clients (10 Skills)

React Native, Flutter, SwiftUI, Jetpack Compose, Electron IPC, Tauri Rust, offline sync, battery & store releases.

| Skill ID | Lines | Tags | Summary | Quick Add |
| --- | ---: | --- | --- | --- |
| [desk-electron-ipc-security](skills/12-mobile-desktop/desk-electron-ipc-security/SKILL.md) | 76 | `electron` `desktop` `ipc-security` `context-bridge` `sandbox` `csp` | Hardens Electron desktop applications against renderer-to-host RCE via sandboxed BrowserWindow webPreferences, minimal typed contextBridge p | `node cli/install.mjs add desk-electron-ipc-security` |
| [desk-tauri-rust-web](skills/12-mobile-desktop/desk-tauri-rust-web/SKILL.md) | 75 | `tauri-v2` `rust-ipc` `capability-acl` `stronghold` `desktop-updater` | Enforces Tauri v2 desktop architecture with least-privilege capability ACL files, non-blocking async Rust Tokio command handlers, typed IPC  | `node cli/install.mjs add desk-tauri-rust-web` |
| [mob-flutter-dart-arch](skills/12-mobile-desktop/mob-flutter-dart-arch/SKILL.md) | 76 | `flutter` `dart` `isolates` `riverpod` `slivers` `secure-storage` | Enforces production Flutter and Dart engineering with Isolate.run CPU offload, const widget trees, fine-grained Riverpod/Bloc selectors, laz | `node cli/install.mjs add mob-flutter-dart-arch` |
| [mob-kotlin-jetpack-compose](skills/12-mobile-desktop/mob-kotlin-jetpack-compose/SKILL.md) | 77 | `kotlin` `jetpack-compose` `android` `coroutines` `workmanager` `keystore` | Enforces modern Kotlin and Jetpack Compose Android architecture using unidirectional UDF StateFlow models with @Immutable stability, lifecyc | `node cli/install.mjs add mob-kotlin-jetpack-compose` |
| [mob-offline-first-sync](skills/12-mobile-desktop/mob-offline-first-sync/SKILL.md) | 69 | `offline-first` `local-db` `outbox-sync` `conflict-resolution` `keychain` | Enforces offline-first client persistence with durable local mutation outboxes, idempotent reconnect replay, HTTP 409 conflict preservation, | `node cli/install.mjs add mob-offline-first-sync` |
| [mob-perf-battery-memory](skills/12-mobile-desktop/mob-perf-battery-memory/SKILL.md) | 75 | `frame-profiling` `memory-leaks` `battery-drain` `image-downsampling` `bundle-budget` | Diagnoses and eliminates mobile and desktop frame drops, memory leaks, excessive battery drain, uncompressed bitmap bloat, and oversized bin | `node cli/install.mjs add mob-perf-battery-memory` |
| [mob-push-deeplinks](skills/12-mobile-desktop/mob-push-deeplinks/SKILL.md) | 75 | `apns-fcm` `universal-links` `app-links` `deep-link-routing` `token-rotation` | Engineers reliable push notification delivery and verified Universal/App Link routing across APNs, FCM, apple-app-site-association, and asse | `node cli/install.mjs add mob-push-deeplinks` |
| [mob-react-native-expo](skills/12-mobile-desktop/mob-react-native-expo/SKILL.md) | 77 | `react-native` `expo` `hermes` `reanimated` `flashlist` `eas` | Enforces production React Native and Expo architecture on the New Architecture (Fabric, TurboModules, JSI) with Hermes bytecode, UI-thread R | `node cli/install.mjs add mob-react-native-expo` |
| [mob-store-release-readiness](skills/12-mobile-desktop/mob-store-release-readiness/SKILL.md) | 74 | `app-store-review` `google-play-release` `privacy-manifest` `code-signing` `staged-rollout` | Automates App Store and Google Play release engineering with reproducible CI code signing, Apple PrivacyInfo.xcprivacy and Play Data Safety  | `node cli/install.mjs add mob-store-release-readiness` |
| [mob-swiftui-ios-native](skills/12-mobile-desktop/mob-swiftui-ios-native/SKILL.md) | 77 | `swift6` `swiftui` `ios` `actors` `swiftdata` `keychain` | Enforces modern Swift 6 and native SwiftUI iOS architecture with strict data-race concurrency, @MainActor UI isolation vs off-main actors, s | `node cli/install.mjs add mob-swiftui-ios-native` |

---

## 13-gamedev-3d — GameDev & Real-Time 3D (10 Skills)

Fixed-timestep physics, FSM/BT, object pooling, Unity, Godot, Unreal, Roblox Luau, Three.js, netcode & save integrity.

| Skill ID | Lines | Tags | Summary | Quick Add |
| --- | ---: | --- | --- | --- |
| [game-economy-save-integrity](skills/13-gamedev-3d/game-economy-save-integrity/SKILL.md) | 65 | `save-files` `atomic-writes` `schema-migration` `game-economy` `tamper-detection` | Protects player save files and virtual game economies against corruption, crash-truncation, schema breakage across patches, currency overflo | `node cli/install.mjs add game-economy-save-integrity` |
| [game-fixed-timestep-physics](skills/13-gamedev-3d/game-fixed-timestep-physics/SKILL.md) | 67 | `gamedev` `fixed-timestep` `physics` `deltatime` `interpolation` | Enforces frame-rate-independent game simulation via clamped fixed-timestep accumulators, deltaTime-scaled kinematics, render-state interpola | `node cli/install.mjs add game-fixed-timestep-physics` |
| [game-fsm-behavior-trees](skills/13-gamedev-3d/game-fsm-behavior-trees/SKILL.md) | 67 | `fsm` `behavior-trees` `game-ai` `state-machines` `combat-logic` | Designs explicit Finite State Machines, hierarchical state machines (HFSM), and blackboard-driven Behavior Trees to replace fragile boolean  | `node cli/install.mjs add game-fsm-behavior-trees` |
| [game-godot-gdscript](skills/13-gamedev-3d/game-godot-gdscript/SKILL.md) | 64 | `godot4` `gdscript` `signals` `characterbody` `scene-composition` | Enforces Godot 4 static-typed GDScript architecture: _physics_process vs _process separation, call-down/signal-up scene decoupling, custom R | `node cli/install.mjs add game-godot-gdscript` |
| [game-multiplayer-netcode](skills/13-gamedev-3d/game-multiplayer-netcode/SKILL.md) | 63 | `netcode` `client-prediction` `lag-compensation` `authoritative-server` `snapshots` | Architects server-authoritative real-time multiplayer netcode with timestamped input commands, client-side prediction, server reconciliation | `node cli/install.mjs add game-multiplayer-netcode` |
| [game-object-pooling-gc](skills/13-gamedev-3d/game-object-pooling-gc/SKILL.md) | 64 | `object-pooling` `gc-safety` `memory-arena` `frame-pacing` `zero-alloc` | Eliminates garbage-collection frame-time hitches in managed game runtimes (C#, JS/TS, Luau, Dart) via pre-allocated fixed-capacity pools, fr | `node cli/install.mjs add game-object-pooling-gc` |
| [game-roblox-luau-security](skills/13-gamedev-3d/game-roblox-luau-security/SKILL.md) | 63 | `roblox` `luau` `remoteevent` `anti-exploit` `datastore` | Enforces Roblox Luau client/server boundary security: strict RemoteEvent argument type and NaN validation, per-player rate limits, server-au | `node cli/install.mjs add game-roblox-luau-security` |
| [game-threejs-webgl-shaders](skills/13-gamedev-3d/game-threejs-webgl-shaders/SKILL.md) | 64 | `threejs` `webgl` `glsl-shaders` `instancedmesh` `gpu-disposal` | Enforces high-FPS Three.js, WebGL2, and GLSL shader engineering: draw-call batching via InstancedMesh, explicit GPU buffer/texture disposal, | `node cli/install.mjs add game-threejs-webgl-shaders` |
| [game-unity-csharp](skills/13-gamedev-3d/game-unity-csharp/SKILL.md) | 64 | `unity` `csharp` `monobehaviour` `scriptableobject` `non-alloc` | Enforces senior Unity C# engineering discipline: Update vs FixedUpdate physics separation, ScriptableObject data configs, Awake component ca | `node cli/install.mjs add game-unity-csharp` |
| [game-unreal-cpp-blueprints](skills/13-gamedev-3d/game-unreal-cpp-blueprints/SKILL.md) | 65 | `unreal-engine` `cpp` `uproperty` `replication` `blueprints` | Enforces Unreal Engine 5 C++ & Blueprint architecture discipline: UPROPERTY GC tracking, TObjectPtr/TWeakObjectPtr safety, tick minimization | `node cli/install.mjs add game-unreal-cpp-blueprints` |

---

## 14-systems-cli-iot — Systems, CLI & Embedded IoT (8 Skills)

Rust ownership, modern C++, Go concurrency, zero-dep CLIs, MCU/RTOS firmware, binary parsing & flamegraphs.

| Skill ID | Lines | Tags | Summary | Quick Add |
| --- | ---: | --- | --- | --- |
| [sys-binary-protocol-parsing](skills/14-systems-cli-iot/sys-binary-protocol-parsing/SKILL.md) | 65 | `binary-protocols` `endianness` `framing` `crc` `fuzz-safety` | Enforces safe binary packet, file-format, and wire-protocol parsing: explicit endianness decoding (never raw struct pointer casts), length-p | `node cli/install.mjs add sys-binary-protocol-parsing` |
| [sys-cli-ux-zero-dep](skills/14-systems-cli-iot/sys-cli-ux-zero-dep/SKILL.md) | 67 | `cli-design` `posix-flags` `zero-dependencies` `exit-codes` `stdin-stdout` | Designs crisp, composable, zero-dependency command-line tools adhering to POSIX/clig.dev conventions: stdout/stderr separation, machine-read | `node cli/install.mjs add sys-cli-ux-zero-dep` |
| [sys-cpp-memory-modernization](skills/14-systems-cli-iot/sys-cpp-memory-modernization/SKILL.md) | 63 | `cpp20` `raii` `smart-pointers` `sanitizers` `memory-safety` | Modernizes and hardens C++17/20/23 codebases with RAII ownership (unique_ptr, span, string_view), Rule-of-Zero/Five compliance, bounds-safe  | `node cli/install.mjs add sys-cpp-memory-modernization` |
| [sys-cross-platform-portability](skills/14-systems-cli-iot/sys-cross-platform-portability/SKILL.md) | 68 | `cross-platform` `windows-posix` `crlf` `path-normalization` `case-sensitivity` | Eliminates OS-specific breakage across Linux, macOS, and Windows: path separator/drive normalization, CRLF vs LF line-ending handling, case- | `node cli/install.mjs add sys-cross-platform-portability` |
| [sys-embedded-mcu-rtos](skills/14-systems-cli-iot/sys-embedded-mcu-rtos/SKILL.md) | 63 | `embedded` `rtos` `firmware` `isr-safety` `microcontroller` | Enforces deterministic microcontroller and RTOS firmware engineering (ESP32, STM32, RP2040, FreeRTOS, Zephyr): static memory allocation, min | `node cli/install.mjs add sys-embedded-mcu-rtos` |
| [sys-go-concurrency-profiling](skills/14-systems-cli-iot/sys-go-concurrency-profiling/SKILL.md) | 64 | `golang` `goroutines` `context` `race-detector` `pprof` | Enforces leak-free Go concurrency and profiling standards: context.Context cancellation propagation, bounded errgroup worker pools, channel  | `node cli/install.mjs add sys-go-concurrency-profiling` |
| [sys-perf-flamegraphs](skills/14-systems-cli-iot/sys-perf-flamegraphs/SKILL.md) | 65 | `profiling` `flamegraphs` `benchmarking` `cpu-cache` `latency` | Enforces evidence-driven CPU, memory, and I/O performance optimization using sampling flamegraphs (perf, py-spy, clinic/0x, cargo flamegraph | `node cli/install.mjs add sys-perf-flamegraphs` |
| [sys-rust-ownership-safety](skills/14-systems-cli-iot/sys-rust-ownership-safety/SKILL.md) | 63 | `rust` `ownership` `unsafe-audit` `error-handling` `tokio` | Enforces idiomatic, panic-free Rust systems engineering: borrowing over excessive cloning, typed Result error hierarchies (thiserror/anyhow) | `node cli/install.mjs add sys-rust-ownership-safety` |

---

## 15-web3-contracts — Web3 & Smart Contracts (6 Skills)

Solidity CEI safety, Foundry invariant fuzzing, gas optimization, audits, wallet/RPC resilience & subgraphs.

| Skill ID | Lines | Tags | Summary | Quick Add |
| --- | ---: | --- | --- | --- |
| [web3-contract-security-audit](skills/15-web3-contracts/web3-contract-security-audit/SKILL.md) | 64 | `smart-contract-audit` `slither` `oracle-manipulation` `flash-loans` `poc` | Conducts adversarial smart-contract security audits covering flash-loan price manipulation, oracle staleness, signature replay, proxy storag | `node cli/install.mjs add web3-contract-security-audit` |
| [web3-foundry-invariant-fuzzing](skills/15-web3-contracts/web3-foundry-invariant-fuzzing/SKILL.md) | 62 | `foundry` `invariant-testing` `fuzzing` `ghost-variables` `handler-testing` | Builds stateful Foundry invariant and stateless fuzz test suites using bounded Handler contracts, ghost accounting variables, multi-actor ro | `node cli/install.mjs add web3-foundry-invariant-fuzzing` |
| [web3-gas-optimization](skills/15-web3-contracts/web3-gas-optimization/SKILL.md) | 66 | `evm-gas` `storage-packing` `calldata` `custom-errors` `gas-snapshot` | Reduces EVM smart-contract execution and deployment gas through measured Foundry gas snapshots, 32-byte storage slot packing, calldata param | `node cli/install.mjs add web3-gas-optimization` |
| [web3-indexing-subgraphs](skills/15-web3-contracts/web3-indexing-subgraphs/SKILL.md) | 65 | `blockchain-indexing` `subgraphs` `event-logs` `reorg-safety` `checkpoints` | Designs deterministic, reorg-safe EVM event indexers and Graph/Ponder/Envio subgraphs: chunked eth_getLogs ranges, canonical (blockHash, log | `node cli/install.mjs add web3-indexing-subgraphs` |
| [web3-solidity-cei-safety](skills/15-web3-contracts/web3-solidity-cei-safety/SKILL.md) | 67 | `solidity` `smart-contracts` `reentrancy` `cei-pattern` `erc20-safety` | Enforces misuse-resistant Solidity 0.8+ smart-contract engineering: strict Checks-Effects-Interactions (CEI) ordering, ReentrancyGuard, Safe | `node cli/install.mjs add web3-solidity-cei-safety` |
| [web3-wallet-rpc-resilience](skills/15-web3-contracts/web3-wallet-rpc-resilience/SKILL.md) | 66 | `viem` `ethers` `rpc-fallback` `eip-1559` `nonce-management` | Hardens off-chain dApp wallets, relayers, and backend transaction submitters: multi-RPC fallback rotation, EIP-1559 dynamic fee/replacement  | `node cli/install.mjs add web3-wallet-rpc-resilience` |

---

## 16-docs-architecture — Docs & Technical Architecture (8 Skills)

RFCs/ADRs, OpenAPI SDK docs, Mermaid systems, onboarding, migration guides, tutorials, capstones & pitch decks.

| Skill ID | Lines | Tags | Summary | Quick Add |
| --- | ---: | --- | --- | --- |
| [doc-academic-capstone-reports](skills/16-docs-architecture/doc-academic-capstone-reports/SKILL.md) | 39 | `capstone` `thesis` `ieee-report` `academic-writing` `methodology` | Structures rigorous engineering capstone reports, thesis chapters, IEEE/ACM technical papers, and evaluation methodologies with falsifiable  | `node cli/install.mjs add doc-academic-capstone-reports` |
| [doc-codebase-onboarding](skills/16-docs-architecture/doc-codebase-onboarding/SKILL.md) | 39 | `onboarding` `developer-experience` `architecture-tour` `contributor-guide` `setup` | Creates high-signal repository onboarding guides (ONBOARDING.md, ARCHITECTURE.md tours, local dev setup runbooks, and first-PR maps) that ta | `node cli/install.mjs add doc-codebase-onboarding` |
| [doc-mermaid-system-diagrams](skills/16-docs-architecture/doc-mermaid-system-diagrams/SKILL.md) | 39 | `mermaid` `c4-model` `diagrams` `system-architecture` `visualization` | Authors clean, parser-validated Mermaid architecture diagrams (C4 context/container views, trust boundaries, sequence flows, state machines, | `node cli/install.mjs add doc-mermaid-system-diagrams` |
| [doc-migration-changelog-guides](skills/16-docs-architecture/doc-migration-changelog-guides/SKILL.md) | 39 | `migration-guide` `breaking-changes` `upgrade-path` `deprecation` `semver` | Authors breaking-change upgrade guides, codemod instructions, deprecation timelines, and consumer-facing migration checklists between major  | `node cli/install.mjs add doc-migration-changelog-guides` |
| [doc-openapi-sdk-reference](skills/16-docs-architecture/doc-openapi-sdk-reference/SKILL.md) | 39 | `openapi` `swagger` `sdk-docs` `api-reference` `developer-portal` | Authors developer-ready OpenAPI 3.1 reference specifications, SDK method guides, error catalogs, pagination rules, and runnable multi-langua | `node cli/install.mjs add doc-openapi-sdk-reference` |
| [doc-pitch-slide-narratives](skills/16-docs-architecture/doc-pitch-slide-narratives/SKILL.md) | 39 | `pitch-deck` `executive-narrative` `storytelling` `presentation` `slides` | Crafts crisp, executive-ready slide deck storyboards and speaker narratives (seed pitch decks, engineering roadmap reviews, demo-day present | `node cli/install.mjs add doc-pitch-slide-narratives` |
| [doc-rfc-adr-decisions](skills/16-docs-architecture/doc-rfc-adr-decisions/SKILL.md) | 39 | `rfc` `adr` `architecture-decision` `tradeoff-record` `governance` | Authors immutable Architecture Decision Records (ADRs) and Request-for-Comments (RFCs) with explicit context, rejected alternatives, cost/ri | `node cli/install.mjs add doc-rfc-adr-decisions` |
| [doc-technical-tutorials](skills/16-docs-architecture/doc-technical-tutorials/SKILL.md) | 39 | `tutorial` `walkthrough` `diataxis` `learning-guide` `developer-docs` | Authors progressive, runnable hands-on technical tutorials and how-to guides (Diataxis framework) with verified checkpoints, copy-paste code | `node cli/install.mjs add doc-technical-tutorials` |

---

## 17-product-strategy — Product & Strategy (8 Skills)

PRDs, MVP slicing, sprint risk registers, competitive teardowns, user synthesis, KPI trees, pricing & postmortems.

| Skill ID | Lines | Tags | Summary | Quick Add |
| --- | ---: | --- | --- | --- |
| [pm-blameless-postmortem](skills/17-product-strategy/pm-blameless-postmortem/SKILL.md) | 39 | `postmortem` `incident-review` `five-whys` `corrective-actions` `sre-culture` | Authors blameless incident postmortems with UTC minute-by-minute timelines, quantified customer impact, multi-factor contributing-cause anal | `node cli/install.mjs add pm-blameless-postmortem` |
| [pm-competitive-teardown](skills/17-product-strategy/pm-competitive-teardown/SKILL.md) | 39 | `competitive-analysis` `market-teardown` `positioning` `battlecard` `differentiation` | Conducts evidence-based competitive teardowns comparing product workflows, pricing models, technical moats, and verifiable user complaints t | `node cli/install.mjs add pm-competitive-teardown` |
| [pm-kpi-north-star-tree](skills/17-product-strategy/pm-kpi-north-star-tree/SKILL.md) | 39 | `kpi-tree` `north-star-metric` `okrs` `input-metrics` `product-metrics` | Designs causal North Star Metric (NSM) and KPI driver trees linking lagging revenue/retention outcomes to controllable team input metrics, e | `node cli/install.mjs add pm-kpi-north-star-tree` |
| [pm-mvp-scope-slicing](skills/17-product-strategy/pm-mvp-scope-slicing/SKILL.md) | 39 | `mvp` `scope-slicing` `prioritization` `rice` `roadmap` | Cuts bloated product ideas into disciplined vertical MVP slices using MoSCoW, RICE/ICE scoring, assumption-risk prioritization, and explicit | `node cli/install.mjs add pm-mvp-scope-slicing` |
| [pm-prd-user-stories](skills/17-product-strategy/pm-prd-user-stories/SKILL.md) | 39 | `prd` `user-stories` `acceptance-criteria` `product-spec` `gherkin` | Authors crisp Product Requirements Documents (PRDs), INVEST-compliant user stories, and testable Given/When/Then acceptance criteria coverin | `node cli/install.mjs add pm-prd-user-stories` |
| [pm-pricing-packaging](skills/17-product-strategy/pm-pricing-packaging/SKILL.md) | 39 | `pricing` `packaging` `saas-monetization` `value-metric` `unit-economics` | Designs SaaS pricing tiers, value metrics, Good-Better-Best packaging fences, freemium vs. trial boundaries, and gross-margin unit economics | `node cli/install.mjs add pm-pricing-packaging` |
| [pm-sprint-risk-register](skills/17-product-strategy/pm-sprint-risk-register/SKILL.md) | 39 | `risk-register` `sprint-planning` `dependencies` `critical-path` `mitigation` | Builds actionable sprint/project risk registers, critical-path dependency maps, and contingency playbooks scored by probability, impact, own | `node cli/install.mjs add pm-sprint-risk-register` |
| [pm-user-feedback-synthesis](skills/17-product-strategy/pm-user-feedback-synthesis/SKILL.md) | 39 | `user-research` `feedback-synthesis` `jtbd` `interview-coding` `voice-of-customer` | Synthesizes raw customer interviews, support tickets, NPS verbatims, and churn notes into evidence-weighted pain themes, Jobs-To-Be-Done (JT | `node cli/install.mjs add pm-user-feedback-synthesis` |

---

## 18-growth-seo-content — Growth, SEO & Content (8 Skills)

Technical SEO, landing copywriting, DevRel launches, lifecycle email, repurposing, funnels, CRO & brand voice.

| Skill ID | Lines | Tags | Summary | Quick Add |
| --- | ---: | --- | --- | --- |
| [growth-brand-voice-guide](skills/18-growth-seo-content/growth-brand-voice-guide/SKILL.md) | 39 | `brand-voice` `tone-matrix` `style-guide` `messaging-pillars` `editorial` | Establishes concrete brand voice and tone guidelines, vocabulary allow/deny lists, "We Are X, Not Y" calibration anchors, situational tone s | `node cli/install.mjs add growth-brand-voice-guide` |
| [growth-cro-audit](skills/18-growth-seo-content/growth-cro-audit/SKILL.md) | 39 | `cro` `conversion-rate` `ux-friction` `experimentation` `landing-audit` | Audits high-intent web pages (homepages, pricing tables, signup/checkout flows) for conversion friction, trust gaps, cognitive load, and mob | `node cli/install.mjs add growth-cro-audit` |
| [growth-devrel-launch-playbook](skills/18-growth-seo-content/growth-devrel-launch-playbook/SKILL.md) | 39 | `devrel` `launch-playbook` `show-hn` `product-hunt` `developer-marketing` | Plans technical developer-relations launches across Show HN, GitHub Trending, Reddit, X/LinkedIn, and Product Hunt with engineering-first st | `node cli/install.mjs add growth-devrel-launch-playbook` |
| [growth-email-lifecycle](skills/18-growth-seo-content/growth-email-lifecycle/SKILL.md) | 39 | `lifecycle-email` `onboarding-drip` `deliverability` `retention-email` `reactivation` | Designs behavior-triggered lifecycle email sequences (onboarding activation, trial-expiry conversion, expansion nudges, churn win-back) with | `node cli/install.mjs add growth-email-lifecycle` |
| [growth-funnel-analytics](skills/18-growth-seo-content/growth-funnel-analytics/SKILL.md) | 39 | `funnel-analytics` `cohort-retention` `attribution` `activation-sql` `drop-off` | Designs strict event tracking plans, SQL cohort retention and ordered-step funnel queries, attribution diagnostics, and drop-off root-cause  | `node cli/install.mjs add growth-funnel-analytics` |
| [growth-landing-copywriting](skills/18-growth-seo-content/growth-landing-copywriting/SKILL.md) | 39 | `copywriting` `landing-page` `value-proposition` `conversion-copy` `messaging` | Writes sharp, concrete landing-page copy (above-the-fold value propositions, proof blocks, objection-handling sections, and CTA microcopy) g | `node cli/install.mjs add growth-landing-copywriting` |
| [growth-social-content-repurpose](skills/18-growth-seo-content/growth-social-content-repurpose/SKILL.md) | 43 | `content-repurposing` `social-distribution` `linkedin` `x-threads` `short-video` | Transforms one anchor technical article, release post, benchmark, or video transcript into platform-native social assets (X/Bluesky threads, | `node cli/install.mjs add growth-social-content-repurpose` |
| [growth-technical-seo-metadata](skills/18-growth-seo-content/growth-technical-seo-metadata/SKILL.md) | 39 | `technical-seo` `json-ld` `canonical` `sitemap` `open-graph` | Audits and implements crawlable technical SEO infrastructure including canonical tags, robots.txt, XML sitemaps, schema.org JSON-LD, Open Gr | `node cli/install.mjs add growth-technical-seo-metadata` |

---

## 19-algorithms-math — Algorithms & Applied Math (6 Skills)

Complexity budgets, DP/graph modeling, brute-force stress oracles, SciPy stability, ReDoS safety & SQL windows.

| Skill ID | Lines | Tags | Summary | Quick Add |
| --- | ---: | --- | --- | --- |
| [algo-regex-redos-safety](skills/19-algorithms-math/algo-regex-redos-safety/SKILL.md) | 43 | `regex` `redos` `linear-time-matching` `backtracking` `input-validation` | Audits and refactors regular expressions to eliminate catastrophic exponential backtracking (ReDoS), enforcing linear-time engines (RE2/Rust | `node cli/install.mjs add algo-regex-redos-safety` |
| [dsa-complexity-algorithm-choice](skills/19-algorithms-math/dsa-complexity-algorithm-choice/SKILL.md) | 39 | `big-o` `complexity-budget` `data-structures` `algorithm-selection` `constraints` | Derives strict time, space, recursion-stack, and integer-width budgets from input constraints (`N`, `M`, `Q`, value bounds) BEFORE coding, s | `node cli/install.mjs add dsa-complexity-algorithm-choice` |
| [dsa-dp-graph-modeling](skills/19-algorithms-math/dsa-dp-graph-modeling/SKILL.md) | 48 | `dynamic-programming` `graph-algorithms` `shortest-path` `state-space` `topological-sort` | Formulates formal Dynamic Programming state definitions, base cases, transitions, and space compression alongside rigorous graph modeling (B | `node cli/install.mjs add dsa-dp-graph-modeling` |
| [dsa-stress-test-oracle](skills/19-algorithms-math/dsa-stress-test-oracle/SKILL.md) | 39 | `stress-testing` `differential-testing` `brute-force-oracle` `counterexample` `fuzzing` | Builds deterministic randomized differential stress-test harnesses pairing a fast optimal algorithm against a simple obviously-correct brute | `node cli/install.mjs add dsa-stress-test-oracle` |
| [math-numerical-stability-scipy](skills/19-algorithms-math/math-numerical-stability-scipy/SKILL.md) | 42 | `numerical-stability` `floating-point` `linear-algebra` `scipy` `numpy` | Prevents floating-point catastrophic cancellation, overflow/underflow, ill-conditioned matrix inversions, and unstable ODE/optimization conv | `node cli/install.mjs add math-numerical-stability-scipy` |
| [sql-window-analytics-mastery](skills/19-algorithms-math/sql-window-analytics-mastery/SKILL.md) | 44 | `sql-windows` `cte` `gaps-and-islands` `running-totals` `analytical-sql` | Authors exact, tie-deterministic analytical SQL using window functions (ROW_NUMBER/RANK/DENSE_RANK, LAG/LEAD, explicit ROWS vs RANGE frames, | `node cli/install.mjs add sql-window-analytics-mastery` |

---

## 20-productivity-career — Productivity & Career Craft (8 Skills)

Legacy refactoring, codebase archaeology, resumes/portfolios, tech interviews, automation, meetings & active recall.

| Skill ID | Lines | Tags | Summary | Quick Add |
| --- | ---: | --- | --- | --- |
| [career-resume-github-portfolio](skills/20-productivity-career/career-resume-github-portfolio/SKILL.md) | 39 | `resume` `ats-optimization` `github-portfolio` `engineering-career` `impact-bullets` | Crafts ATS-clean technical resumes, quantified XYZ/STAR impact bullets, and recruiter-ready GitHub portfolio profiles grounded strictly in t | `node cli/install.mjs add career-resume-github-portfolio` |
| [career-tech-interview-prep](skills/20-productivity-career/career-tech-interview-prep/SKILL.md) | 41 | `technical-interview` `system-design-interview` `behavioral-star` `coding-interview` `mock-rubric` | Coaches structured technical interview execution across DSA coding rounds (clarify -> brute -> optimize -> dry-run), 45-minute System Design | `node cli/install.mjs add career-tech-interview-prep` |
| [prod-codebase-archaeology](skills/20-productivity-career/prod-codebase-archaeology/SKILL.md) | 39 | `codebase-archaeology` `git-forensics` `hotspot-analysis` `dependency-map` `legacy-discovery` | Forensically maps unfamiliar, undocumented, or sprawling codebases using Git churn hotspots, entry-point tracing, module coupling graphs, an | `node cli/install.mjs add prod-codebase-archaeology` |
| [prod-decision-tradeoff-matrix](skills/20-productivity-career/prod-decision-tradeoff-matrix/SKILL.md) | 39 | `decision-matrix` `weighted-scoring` `sensitivity-analysis` `buy-vs-build` `tradeoffs` | Evaluates high-stakes multi-option decisions (vendor selection, build-vs-buy, cloud/stack picks, hiring/career tradeoffs) using explicit cri | `node cli/install.mjs add prod-decision-tradeoff-matrix` |
| [prod-legacy-code-refactoring](skills/20-productivity-career/prod-legacy-code-refactoring/SKILL.md) | 39 | `refactoring` `characterization-tests` `strangler-fig` `technical-debt` `legacy-code` | Executes behavior-preserving legacy code refactoring using characterization (golden-master) tests, seam extraction, Strangler Fig incrementa | `node cli/install.mjs add prod-legacy-code-refactoring` |
| [prod-meeting-to-spec-actions](skills/20-productivity-career/prod-meeting-to-spec-actions/SKILL.md) | 39 | `meeting-notes` `action-items` `decisions-log` `transcript-distillation` `follow-ups` | Distills messy meeting transcripts, voice memos, or Slack threads into structured Decisions Made, Single-Owner Action Items (with deadlines) | `node cli/install.mjs add prod-meeting-to-spec-actions` |
| [prod-study-active-recall](skills/20-productivity-career/prod-study-active-recall/SKILL.md) | 39 | `active-recall` `spaced-repetition` `feynman-technique` `flashcards` `deep-learning-study` | Converts dense textbooks, lecture slides, papers, or technical specs into evidence-based active-recall study packs: atomic cloze/Q&A spaced- | `node cli/install.mjs add prod-study-active-recall` |
| [prod-workflow-api-automation](skills/20-productivity-career/prod-workflow-api-automation/SKILL.md) | 39 | `workflow-automation` `webhooks` `n8n` `zapier` `api-glue` | Designs resilient personal, ops, and cross-SaaS workflow automations (Node/Python cron scripts, n8n/Make/Zapier/Apps Script bridges, webhook | `node cli/install.mjs add prod-workflow-api-automation` |

