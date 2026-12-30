# Authoring & Contributing OmniBoost v2.0 Skills (5-Minute Blueprint)

OmniBoost v2.0 organizes **202+ specialist skills across 20 categories** under `skills/<category>/<skill-id>/` while keeping active agent sessions lean (`8–18` skills per curated bundle). Follow this blueprint so your new skill passes all 6 automated quality, trigger-separation, and anti-slop uniqueness gates on the first PR.

---

## Step 1: Place Your Skill in the 2-Level Category Library

Create your folder under `skills/<category>/<skill-id>/` (pick the matching category from `scripts/catalog-config.mjs`) with all three mandatory artifacts:

```text
skills/<category>/<skill-id>/
├── SKILL.md                  # Required entrypoint — STRICTLY <= 160 lines
├── references/
│   └── <deep-playbook>.md    # >= 30 substantive lines (decision tables, flags, failure catalogs)
└── examples/
    └── <worked-example>.md   # >= 35 substantive lines (realistic Input -> Frontier-Grade Output)
```

**Naming Rule**: Lowercase hyphenated folder name (`<prefix>-<slug>`) matching the YAML `name:` field verbatim. Keep `.agents/skills/` reserved strictly for the lean 8-skill `01-cognitive-core` bundle.

---

## Step 2: Author Crisp, Collision-Free v2.0 Frontmatter

Every `SKILL.md` MUST declare all five YAML fields:

```yaml
---
name: ops-terraform-opentofu-iac
category: 10-devops-cloud
tags: [terraform, opentofu, iac, state-locking, cloud-infra]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Enforces safe Infrastructure-as-Code workflows in Terraform and OpenTofu with remote encrypted state locking, pinned provider versions, plan-before-apply drift checks, and blast-radius module isolation. Use when authoring HCL modules, remote state backends, or VPC/cloud provisioning stacks. Do not use when building container Dockerfiles (use ops-docker-multistage-hardening), authoring Kubernetes workload manifests (use ops-kubernetes-probes-manifests), or tuning least-privilege IAM policies standalone (use ops-cloud-iam-least-privilege).
---
```

**Trigger Hygiene**: Include BOTH explicit `Use when...` triggers AND explicit `Do not use when...` exclusions naming sibling skills inside your category and curated bundles so `scripts/check-trigger-overlap.mjs` verifies zero routing ambiguity.

---

## Step 3: Write the Five Required Sections in `SKILL.md` (`<= 160` Lines)

Target **40–85 lines** (hard cap **160 lines**) and push deep lookup tables into `references/`:

1. `## Pre-Flight Inspection Gate` — Exact files, manifests, configs, or runtime states to inspect before acting.
2. `## Deterministic Execution Protocol` — Numbered, concrete steps ending in a verifiable artifact or command.
3. `## Quantitative & Structural Guardrails` — Falsifiable numeric/structural thresholds (e.g., *"zero wildcard IAM `*:*`"*, *"<= 35 words per slide"*, *"p95 < 100 ms"*). Never write hollow clichés like *"write clean code"* or *"follow best practices"*.
4. `## Anti-Pattern Firewall ("Strictly Forbidden")` — The top 4–5 silent mistakes everyday models actually make in this exact task.
5. `## Progressive References & Worked Example` — Valid relative Markdown links to `references/*.md` and `examples/*.md`.

---

## Step 4: Write Genuine, Zero-Slop `references/` & `examples/`

- **`references/` (`>= 30` substantive lines, excluding blank lines/headings/fences)**: Deep senior-practitioner decision matrices, failure-mode tables, engine gotchas, and verification checklists.
- **`examples/` (`>= 35` substantive lines)**: Realistic `Input Request` -> `Frontier-Grade Output` walkthrough with runnable, complete code/SQL/specs (zero stubs, zero empty `catch {}`, zero realistic API keys/PEM blocks).
- **Anti-Slop Gate**: `scripts/check-uniqueness.mjs` compares 5-gram shingles across ALL 202 skills and fails if any pair exceeds `45%` body overlap or contains hollow filler phrases.

---

## Step 5: Register Bundle Membership, Rebuild Catalog & Verify Exit `0`

1. If adding the skill to an existing or new curated bundle (`8–18` active skills max), register it in [`scripts/catalog-config.mjs`](../scripts/catalog-config.mjs) and increment the category's `expected` count.
2. Regenerate `registry.json` and `CATALOG.md`, then run all six verification gates + portable verifier:

```bash
node scripts/build-registry.mjs
node scripts/validate-skills.mjs
node scripts/check-trigger-overlap.mjs
node scripts/check-uniqueness.mjs
node scripts/validate-diagrams.mjs
node scripts/check-stubs.mjs
node cli/verify.mjs
node scripts/build-registry.mjs --check
```

Every single command MUST exit with status `0` before opening a pull request.
