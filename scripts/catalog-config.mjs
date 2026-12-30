/**
 * OmniBoost v2.0 Canonical Catalog, Category & Curated Bundle Configuration
 * Pure Node.js 20+ ESM — zero external npm dependencies.
 */

import fs from 'node:fs';
import path from 'node:path';

export const OMNIBOOST_VERSION = '2.0.0';

export const REQUIRED_COMPATIBLE_AGENTS = [
  'antigravity',
  'claude',
  'codex',
  'chatgpt',
  'cursor',
  'copilot',
  'universal',
];

export const CATEGORIES = [
  { id: '01-cognitive-core', title: 'Cognitive Core', expected: 8, summary: 'Universal planning, schematics, atomic coding, scientific debugging, adversarial QA, state, routing & prompting.' },
  { id: '02-github-git-ops', title: 'GitHub & Git Operations', expected: 14, summary: 'PR reviews, CI/CD Actions, releases, issue triage, monorepos, security advisories, merge conflicts & Git forensics.' },
  { id: '03-web-design-uiux', title: 'Web Design & UI/UX', expected: 14, summary: 'Design tokens, responsive layouts, WCAG accessibility, motion, dashboards, typography, forms, themes & critiques.' },
  { id: '04-frontend-web', title: 'Frontend Web Engineering', expected: 14, summary: 'React, Next.js, Vue, Svelte, strict TypeScript, state, server caching, Core Web Vitals, PWA, real-time & Vite.' },
  { id: '05-backend-apis', title: 'Backend & APIs', expected: 14, summary: 'OpenAPI REST, GraphQL, tRPC/gRPC, RBAC/ABAC, webhooks, queues, rate limits, media, billing, tenancy & Redis.' },
  { id: '06-databases-storage', title: 'Databases & Storage', expected: 10, summary: 'PostgreSQL indexing, EXPLAIN plans, zero-downtime migrations, NoSQL, vector search, event sourcing, locking & DR.' },
  { id: '07-testing-qa', title: 'Testing & Quality Assurance', expected: 10, summary: 'Unit doubles, contract tests, Playwright/Cypress E2E, load/stress, mutation, flaky forensics, chaos & a11y audits.' },
  { id: '08-ai-ml-llm', title: 'AI, ML & LLM Engineering', expected: 14, summary: 'Anti-leakage ML, LoRA/VRAM, RAG retrieval, structured outputs, evals, agents, routing, CV, audio & guardrails.' },
  { id: '09-data-engineering', title: 'Data Engineering & Analytics', expected: 10, summary: 'Idempotent SQL ETL, dbt, Airflow/Dagster, Spark/Polars, data contracts, Kafka streaming, BI metrics & A/B stats.' },
  { id: '10-devops-cloud', title: 'DevOps & Cloud Infrastructure', expected: 12, summary: 'Hardened Docker, Kubernetes probes, Terraform IaC, IAM, OTel, runbooks, zero-downtime deploys, Linux & FinOps.' },
  { id: '11-security-appsec', title: 'Security & AppSec', expected: 10, summary: 'OWASP Top 10, STRIDE threat modeling, SBOM, OAuth2/JWT, XSS/SSRF defense, API fuzzing, crypto & GDPR privacy.' },
  { id: '12-mobile-desktop', title: 'Mobile & Desktop Clients', expected: 10, summary: 'React Native, Flutter, SwiftUI, Jetpack Compose, Electron IPC, Tauri Rust, offline sync, battery & store releases.' },
  { id: '13-gamedev-3d', title: 'GameDev & Real-Time 3D', expected: 10, summary: 'Fixed-timestep physics, FSM/BT, object pooling, Unity, Godot, Unreal, Roblox Luau, Three.js, netcode & save integrity.' },
  { id: '14-systems-cli-iot', title: 'Systems, CLI & Embedded IoT', expected: 8, summary: 'Rust ownership, modern C++, Go concurrency, zero-dep CLIs, MCU/RTOS firmware, binary parsing & flamegraphs.' },
  { id: '15-web3-contracts', title: 'Web3 & Smart Contracts', expected: 6, summary: 'Solidity CEI safety, Foundry invariant fuzzing, gas optimization, audits, wallet/RPC resilience & subgraphs.' },
  { id: '16-docs-architecture', title: 'Docs & Technical Architecture', expected: 8, summary: 'RFCs/ADRs, OpenAPI SDK docs, Mermaid systems, onboarding, migration guides, tutorials, capstones & pitch decks.' },
  { id: '17-product-strategy', title: 'Product & Strategy', expected: 8, summary: 'PRDs, MVP slicing, sprint risk registers, competitive teardowns, user synthesis, KPI trees, pricing & postmortems.' },
  { id: '18-growth-seo-content', title: 'Growth, SEO & Content', expected: 8, summary: 'Technical SEO, landing copywriting, DevRel launches, lifecycle email, repurposing, funnels, CRO & brand voice.' },
  { id: '19-algorithms-math', title: 'Algorithms & Applied Math', expected: 6, summary: 'Complexity budgets, DP/graph modeling, brute-force stress oracles, SciPy stability, ReDoS safety & SQL windows.' },
  { id: '20-productivity-career', title: 'Productivity & Career Craft', expected: 8, summary: 'Legacy refactoring, codebase archaeology, resumes/portfolios, tech interviews, automation, meetings & active recall.' },
];

export const CORE_BASE_6 = [
  'core-01-deep-architect',
  'core-02-schematics-logical',
  'core-03-spec-builder',
  'core-04-root-debugger',
  'core-05-adversarial-qa',
  'core-06-state-keeper',
];

export const CORE_ALL_8 = [
  ...CORE_BASE_6,
  'core-07-task-router',
  'core-08-prompt-optimizer',
];

/**
 * 25 Curated Role & Domain Bundles — strictly 8 to 18 active skills each
 * to maximize everyday model discipline without context bloat.
 */
export const CURATED_BUNDLES = {
  core: {
    description: 'Universal 8-skill cognitive backbone for planning, diagrams, atomic coding, debugging, QA & state.',
    skills: [...CORE_ALL_8],
  },
  'github-ops': {
    description: 'PR reviews, issue triage, Actions CI/CD, releases, branch protection, conflicts & Git forensics.',
    skills: [
      ...CORE_BASE_6,
      'gh-pr-reviewer',
      'gh-pr-author',
      'gh-issue-triage',
      'gh-actions-cicd',
      'gh-release-changelog',
      'gh-branch-protection-codeowners',
      'gh-dependency-update-triage',
      'gh-security-advisory-cve',
      'git-conflict-resolver',
      'git-bisect-forensics',
    ],
  },
  'git-maintainer': {
    description: 'Open-source repo stewardship, monorepo workflows, README landing pages, security advisories & Git hygiene.',
    skills: [
      ...CORE_BASE_6,
      'gh-repo-health-maintainer',
      'gh-monorepo-workflows',
      'gh-oss-readme-landing',
      'gh-release-changelog',
      'gh-security-advisory-cve',
      'gh-branch-protection-codeowners',
      'gh-dependency-update-triage',
      'git-history-hygiene',
    ],
  },
  'web-design': {
    description: 'Design tokens, responsive layouts, WCAG accessibility, typography, dark/light themes, forms & UI critiques.',
    skills: [
      ...CORE_BASE_6,
      'ui-design-system-tokens',
      'ui-responsive-grid-layout',
      'ui-accessibility-wcag',
      'ui-motion-microinteractions',
      'ui-landing-page-conversion',
      'ui-dashboard-info-arch',
      'ui-typography-hierarchy',
      'ui-dark-light-theming',
      'ui-forms-validation-ux',
      'ui-async-states-skeletons',
      'ui-css-tailwind-architecture',
      'ui-visual-design-critique',
    ],
  },
  frontend: {
    description: 'React, Next.js, Vue/Svelte, strict TypeScript, state, server caching, CWV performance, PWA & Vite tuning.',
    skills: [
      ...CORE_BASE_6,
      'fe-react-architecture',
      'fe-nextjs-app-router',
      'fe-typescript-strict-types',
      'fe-state-management',
      'fe-server-state-caching',
      'fe-web-performance-cwv',
      'fe-pwa-offline-storage',
      'fe-realtime-ws-sse',
      'fe-auth-session-ux',
      'fe-bundler-vite-tuning',
    ],
  },
  backend: {
    description: 'REST/OpenAPI, GraphQL, gRPC/tRPC, RBAC, webhooks, queues, rate limits, billing, multi-tenancy & Redis.',
    skills: [
      ...CORE_BASE_6,
      'be-rest-openapi-contracts',
      'be-graphql-schema-resolvers',
      'be-auth-rbac-abac',
      'be-webhooks-idempotency',
      'be-background-jobs-queues',
      'be-rate-limiting-abuse',
      'be-payments-billing-ledger',
      'be-multi-tenancy-isolation',
      'be-caching-redis-patterns',
      'be-node-express-fastify',
      'be-python-fastapi-django',
    ],
  },
  fullstack: {
    description: 'Balanced 18-skill web engineering stack across UI/UX, React/Next.js/TS, APIs/RBAC & PostgreSQL.',
    skills: [
      ...CORE_BASE_6,
      'ui-accessibility-wcag',
      'ui-forms-validation-ux',
      'ui-async-states-skeletons',
      'fe-react-architecture',
      'fe-nextjs-app-router',
      'fe-typescript-strict-types',
      'fe-server-state-caching',
      'be-rest-openapi-contracts',
      'be-auth-rbac-abac',
      'be-webhooks-idempotency',
      'db-postgres-schema-indexing',
      'db-orm-hygiene-n-plus-one',
    ],
  },
  databases: {
    description: 'PostgreSQL indexing, EXPLAIN plans, zero-downtime migrations, NoSQL, vectors, event sourcing, locking & DR.',
    skills: [
      ...CORE_BASE_6,
      'db-postgres-schema-indexing',
      'db-query-plan-optimization',
      'db-zero-downtime-migrations',
      'db-nosql-document-modeling',
      'db-vector-hybrid-search',
      'db-timeseries-event-sourcing',
      'db-orm-hygiene-n-plus-one',
      'db-transactions-locking',
      'db-backup-restore-dr',
      'db-fulltext-search-tuning',
    ],
  },
  'qa-testing': {
    description: 'Unit doubles, contract tests, Playwright/Cypress E2E, load/stress, property/mutation, chaos & flaky forensics.',
    skills: [
      ...CORE_BASE_6,
      'qa-unit-testing-doubles',
      'qa-integration-contract-tests',
      'qa-e2e-playwright-cypress',
      'qa-load-stress-benchmarking',
      'qa-property-mutation-testing',
      'qa-flaky-test-forensics',
      'qa-visual-regression-testing',
      'qa-chaos-fault-injection',
      'qa-a11y-automated-audits',
      'qa-test-data-fixtures',
    ],
  },
  ml: {
    description: 'Anti-leakage ML training, PyTorch/HF/LoRA VRAM budgets, feature engineering, CV, MLOps drift & LLM evals.',
    skills: [
      ...CORE_BASE_6,
      'ml-anti-leakage-training',
      'ml-pytorch-hf-lora-vram',
      'ml-computer-vision-pipelines',
      'ml-feature-engineering',
      'ml-mlops-registry-drift',
      'ai-prompt-eval-harnesses',
      'ai-local-quantization-inference',
      'ai-synthetic-dataset-curation',
      'ai-rag-chunking-retrieval',
      'ai-guardrails-injection-defense',
    ],
  },
  'ai-agents': {
    description: 'Production LLM apps: RAG retrieval, structured outputs, eval harnesses, agent orchestration, routing & guardrails.',
    skills: [
      ...CORE_BASE_6,
      'ai-rag-chunking-retrieval',
      'ai-structured-outputs-tools',
      'ai-prompt-eval-harnesses',
      'ai-agentic-orchestration',
      'ai-llm-cost-latency-routing',
      'ai-audio-multimodal-workflows',
      'ai-local-quantization-inference',
      'ai-guardrails-injection-defense',
      'ai-synthetic-dataset-curation',
    ],
  },
  data: {
    description: 'Idempotent SQL ETL, dbt tests, Airflow/Dagster, Spark/Polars, data contracts, Kafka streaming & A/B stats.',
    skills: [
      ...CORE_BASE_6,
      'data-idempotent-sql-etl',
      'data-dbt-modeling-tests',
      'data-airflow-dagster-pipelines',
      'data-spark-polars-scale',
      'data-quality-contracts',
      'data-streaming-kafka-events',
      'data-bi-metrics-layer',
      'data-ab-testing-statistics',
      'data-web-scraping-resilience',
      'data-spreadsheet-csv-automation',
    ],
  },
  devops: {
    description: 'Hardened multi-stage Docker, K8s probes, Terraform IaC, IAM, OTel, runbooks, zero-downtime deploys & FinOps.',
    skills: [
      ...CORE_BASE_6,
      'ops-docker-multistage-hardening',
      'ops-kubernetes-probes-manifests',
      'ops-terraform-opentofu-iac',
      'ops-cloud-iam-least-privilege',
      'ops-observability-otel-logs',
      'ops-incident-response-runbooks',
      'ops-zero-downtime-deployments',
      'ops-linux-shell-safety',
      'ops-networking-dns-tls-debug',
      'ops-serverless-edge-workers',
      'ops-finops-cost-optimization',
      'ops-secrets-rotation-vault',
    ],
  },
  security: {
    description: 'OWASP Top 10, STRIDE threat modeling, SBOM audits, OAuth2/JWT, XSS/SSRF, API fuzzing, crypto & GDPR privacy.',
    skills: [
      ...CORE_BASE_6,
      'sec-owasp-top10-audit',
      'sec-stride-threat-modeling',
      'sec-supply-chain-sbom-audit',
      'sec-oauth2-jwt-hardening',
      'sec-injection-xss-ssrf-defense',
      'sec-api-fuzzing-abuse-cases',
      'sec-secret-leak-remediation',
      'sec-container-cloud-posture',
      'sec-applied-cryptography',
      'sec-privacy-pii-gdpr',
    ],
  },
  mobile: {
    description: 'React Native, Flutter, SwiftUI, Jetpack Compose, Electron IPC, Tauri Rust, offline sync, battery & store release.',
    skills: [
      ...CORE_BASE_6,
      'mob-react-native-expo',
      'mob-flutter-dart-arch',
      'mob-swiftui-ios-native',
      'mob-kotlin-jetpack-compose',
      'desk-electron-ipc-security',
      'desk-tauri-rust-web',
      'mob-offline-first-sync',
      'mob-perf-battery-memory',
      'mob-store-release-readiness',
      'mob-push-deeplinks',
    ],
  },
  gamedev: {
    description: 'Fixed-timestep physics, FSM/BT, object pooling, Unity, Godot, Unreal, Roblox Luau, Three.js, netcode & saves.',
    skills: [
      ...CORE_BASE_6,
      'game-fixed-timestep-physics',
      'game-fsm-behavior-trees',
      'game-object-pooling-gc',
      'game-unity-csharp',
      'game-godot-gdscript',
      'game-unreal-cpp-blueprints',
      'game-roblox-luau-security',
      'game-threejs-webgl-shaders',
      'game-multiplayer-netcode',
      'game-economy-save-integrity',
    ],
  },
  'systems-iot': {
    description: 'Rust ownership, modern C++, Go concurrency, zero-dep CLIs, embedded MCU/RTOS, binary parsing & flamegraphs.',
    skills: [
      ...CORE_BASE_6,
      'sys-rust-ownership-safety',
      'sys-cpp-memory-modernization',
      'sys-go-concurrency-profiling',
      'sys-cli-ux-zero-dep',
      'sys-embedded-mcu-rtos',
      'sys-binary-protocol-parsing',
      'sys-perf-flamegraphs',
      'sys-cross-platform-portability',
    ],
  },
  web3: {
    description: 'Solidity CEI safety, Foundry invariant fuzzing, gas optimization, contract audits, RPC resilience & subgraphs.',
    skills: [
      ...CORE_BASE_6,
      'web3-solidity-cei-safety',
      'web3-foundry-invariant-fuzzing',
      'web3-gas-optimization',
      'web3-contract-security-audit',
      'web3-wallet-rpc-resilience',
      'web3-indexing-subgraphs',
    ],
  },
  'docs-arch': {
    description: 'RFCs/ADRs, OpenAPI SDK docs, Mermaid systems, codebase onboarding, migration guides, tutorials & capstones.',
    skills: [
      ...CORE_BASE_6,
      'doc-rfc-adr-decisions',
      'doc-openapi-sdk-reference',
      'doc-mermaid-system-diagrams',
      'doc-codebase-onboarding',
      'doc-migration-changelog-guides',
      'doc-technical-tutorials',
      'doc-academic-capstone-reports',
      'doc-pitch-slide-narratives',
    ],
  },
  product: {
    description: 'PRDs, MVP scope slicing, sprint risk registers, competitive teardowns, KPI trees, pricing & postmortems.',
    skills: [
      ...CORE_BASE_6,
      'pm-prd-user-stories',
      'pm-mvp-scope-slicing',
      'pm-sprint-risk-register',
      'pm-competitive-teardown',
      'pm-user-feedback-synthesis',
      'pm-kpi-north-star-tree',
      'pm-pricing-packaging',
      'pm-blameless-postmortem',
    ],
  },
  'growth-seo': {
    description: 'Technical SEO, conversion landing copy, DevRel launches, lifecycle email, repurposing, funnels, CRO & voice.',
    skills: [
      ...CORE_BASE_6,
      'growth-technical-seo-metadata',
      'growth-landing-copywriting',
      'growth-devrel-launch-playbook',
      'growth-email-lifecycle',
      'growth-social-content-repurpose',
      'growth-funnel-analytics',
      'growth-cro-audit',
      'growth-brand-voice-guide',
    ],
  },
  algorithms: {
    description: 'Complexity budgets, DP/graph modeling, brute-force stress oracles, SciPy stability, ReDoS & SQL windows.',
    skills: [
      ...CORE_BASE_6,
      'dsa-complexity-algorithm-choice',
      'dsa-dp-graph-modeling',
      'dsa-stress-test-oracle',
      'math-numerical-stability-scipy',
      'algo-regex-redos-safety',
      'sql-window-analytics-mastery',
    ],
  },
  productivity: {
    description: 'Legacy refactoring, codebase archaeology, resumes/portfolios, tech interviews, automation, meetings & recall.',
    skills: [
      ...CORE_BASE_6,
      'prod-legacy-code-refactoring',
      'prod-codebase-archaeology',
      'career-resume-github-portfolio',
      'career-tech-interview-prep',
      'prod-workflow-api-automation',
      'prod-meeting-to-spec-actions',
      'prod-decision-tradeoff-matrix',
      'prod-study-active-recall',
    ],
  },
  'indie-saas': {
    description: 'Solo founder / SaaS launcher stack: Next.js, RBAC, Stripe billing, Postgres, Docker, OWASP, SEO & MVP slicing.',
    skills: [
      ...CORE_BASE_6,
      'ui-landing-page-conversion',
      'fe-nextjs-app-router',
      'be-auth-rbac-abac',
      'be-payments-billing-ledger',
      'db-postgres-schema-indexing',
      'ops-docker-multistage-hardening',
      'sec-owasp-top10-audit',
      'growth-technical-seo-metadata',
      'pm-mvp-scope-slicing',
      'qa-e2e-playwright-cypress',
      'gh-actions-cicd',
      'doc-rfc-adr-decisions',
    ],
  },
  'student-capstone': {
    description: 'Student project, hackathon & career stack: routing, Git PRs, capstone reports, Mermaid, resumes & algorithms.',
    skills: [
      ...CORE_BASE_6,
      'core-07-task-router',
      'gh-pr-author',
      'gh-oss-readme-landing',
      'doc-academic-capstone-reports',
      'doc-mermaid-system-diagrams',
      'doc-pitch-slide-narratives',
      'qa-unit-testing-doubles',
      'career-resume-github-portfolio',
      'prod-study-active-recall',
      'dsa-complexity-algorithm-choice',
    ],
  },
};

/**
 * Discovers skills under either:
 *   - 2-level library layout: skills/<category>/<skill-id>/SKILL.md
 *   - Flat installed layout:  .agents/skills/<skill-id>/SKILL.md
 */
export function discoverSkillEntries(baseDir, { onlyIds = null } = {}) {
  const absBase = path.resolve(baseDir);
  if (!fs.existsSync(absBase) || !fs.statSync(absBase).isDirectory()) {
    return [];
  }

  const filterSet = onlyIds ? new Set(onlyIds) : null;
  const entries = [];

  for (const first of fs.readdirSync(absBase, { withFileTypes: true })) {
    if (!first.isDirectory() || first.name.startsWith('.')) continue;
    const firstPath = path.join(absBase, first.name);
    const directSkillMd = path.join(firstPath, 'SKILL.md');

    if (fs.existsSync(directSkillMd)) {
      if (!filterSet || filterSet.has(first.name)) {
        entries.push({
          id: first.name,
          category: null,
          dir: firstPath,
          skillMdPath: directSkillMd,
          isCategorized: false,
        });
      }
      continue;
    }

    // Check 2-level category -> skill layout
    for (const second of fs.readdirSync(firstPath, { withFileTypes: true })) {
      if (!second.isDirectory() || second.name.startsWith('.')) continue;
      const skillDir = path.join(firstPath, second.name);
      const nestedSkillMd = path.join(skillDir, 'SKILL.md');
      if (fs.existsSync(nestedSkillMd) || fs.existsSync(path.join(skillDir, 'references')) || fs.existsSync(path.join(skillDir, 'examples'))) {
        if (!filterSet || filterSet.has(second.name)) {
          entries.push({
            id: second.name,
            category: first.name,
            dir: skillDir,
            skillMdPath: nestedSkillMd,
            isCategorized: true,
          });
        }
      }
    }
  }

  entries.sort((a, b) => {
    const catCmp = (a.category || '').localeCompare(b.category || '');
    return catCmp !== 0 ? catCmp : a.id.localeCompare(b.id);
  });
  return entries;
}
