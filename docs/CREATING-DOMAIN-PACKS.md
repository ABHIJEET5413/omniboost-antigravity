# Creating a New Specialist Domain Pack (5-Minute Blueprint)

OmniBoost's 2-Tier architecture makes it effortless for students and engineers to contribute new specialist Tier 2 packs—such as **Embedded/IoT (`domain-embedded-iot`)**, **Competitive Programming (`domain-competitive-dsa`)**, **Web3 / Smart Contracts (`domain-web3-contracts`)**, or **Cloud / Terraform IaC (`domain-cloud-terraform`)**—without bloating baseline context for unrelated projects.

Follow this 5-step blueprint so your pack passes every automated OmniBoost verification gate on the first PR.

---

## Step 1: Scaffold the Mandatory Directory Layout (1 Minute)

Create your skill directory under `.agents/skills/domain-<slug>/` with all three required components:

```text
.agents/skills/domain-<slug>/
├── SKILL.md                  # Required entrypoint — STRICTLY <= 160 lines
├── references/
│   └── <deep-playbook>.md    # On-demand checklists, edge cases, framework idioms
└── examples/
    └── <worked-example>.md   # Concrete Input -> Frontier-Grade Output walkthrough
```

**Naming Rule**: Lowercase hyphenated folder name (`domain-<slug>`), matching the YAML frontmatter `name:` field verbatim.

---

## Step 2: Author Crisp, Collision-Free Frontmatter (1 Minute)

Copy this exact YAML header into `SKILL.md` and write sharply scoped triggers:

```yaml
---
name: domain-cloud-terraform
description: >
  Enforces infrastructure-as-code discipline for Terraform, OpenTofu, and
  Pulumi: remote state locking, pinned provider/module versions, least-privilege
  IAM policies, plan-before-apply drift checks, and blast-radius isolation.
  Use when authoring Terraform HCL modules, OpenTofu/Pulumi stacks, remote state
  backends, or cloud VPC/IAM provisioning code. Do not use when building web
  app routes (use domain-fullstack), training ML models (use domain-ml-training),
  writing game physics loops (use domain-gamedev), building container runtime
  code or app probes (use domain-systems-devops), developing mobile/desktop
  apps (use domain-mobile-desktop), or authoring SQL warehouse ETL
  (use domain-data-security).
---
```

**Trigger Hygiene Tip**: Always include BOTH `Use when...` AND `Do not use when...` naming neighboring packs explicitly so `scripts/check-trigger-overlap.mjs` confirms zero routing ambiguity.

---

## Step 3: Write the Four Required Sections in `SKILL.md` (<= 160 Lines)

Keep `SKILL.md` crisp and checkable (target **65–130 lines**, hard cap **160 lines**), pushing deep framework detail into `references/`:

1. `## Pre-Flight Inspection Gate` — Exact manifests, lockfiles, hardware limits, or state files the agent must read before writing code.
2. `## Deterministic Execution Protocol` — Numbered steps linking to your `references/*.md` playbooks and ending with an executable verification command (`terraform validate`, `forge test`, `cargo test`, etc.).
3. `## Quantitative & Structural Guardrails` — Concrete numeric/falsifiable rules (e.g., *"zero wildcard IAM `*:*`"*, *"RAM usage <= 32 KB on MCU"*, *"100% invariant fuzz coverage"*), never vague prose.
4. `## Anti-Pattern Firewall ("Strictly Forbidden")` — Explicit bans against the top 5 silent fast-model mistakes in your domain.
5. `## Progressive References & Worked Example` — Relative Markdown links to every file inside `references/` and `examples/`.

---

## Step 4: Add Deep `references/` & a Realistic `examples/` Walkthrough

- **`references/`**: Put the senior-engineer checklists, failure catalogs, memory/gas/latency tables, and tool idioms that only load after your pack activates.
- **`examples/`**: Provide at least one realistic end-to-end **Input Request -> Frontier-Grade Output** walkthrough with complete, zero-stub code (and valid Mermaid diagrams if architectural) demonstrating the exact quality bar.
- **No Stubs or Real Secrets**: Every code snippet inside `references/` and `examples/` is scanned by `scripts/check-stubs.mjs`—write complete production-grade snippets with synthetic env references instead of fake API keys.

---

## Step 5: Wire Bundle Membership & Run All Verification Gates

1. (Optional for official repo bundles) Register your new pack in `cli/install.mjs` (`DOMAIN_SKILLS` + `BUNDLES`), `AGENTS.md` (Section 3 routing table), and `README.md` (Bundle Matrix).
2. Run all four mechanical verification gates from the repository root and confirm every command exits `0`:

```bash
node scripts/validate-skills.mjs
node scripts/check-trigger-overlap.mjs
node scripts/validate-diagrams.mjs
node scripts/check-stubs.mjs
node cli/install.mjs list
```

### High-Value Community Domain Pack Ideas

| Proposed Pack ID | Target Scope | Example Hard Guardrails |
| --- | --- | --- |
| `domain-embedded-iot` | C/C++/Rust firmware, ESP32/STM32, RTOS, MQTT | Zero dynamic `malloc` in ISRs, watchdog timers, fixed-width ints, brownout safety |
| `domain-cloud-terraform` | Terraform, OpenTofu, Pulumi, AWS/GCP/Azure IaC | Remote state lock, pinned providers, `plan` diff review, least-privilege IAM |
| `domain-web3-contracts` | Solidity, Foundry, Anchor/Rust smart contracts | Checks-Effects-Interactions, reentrancy guards, integer bounds, invariant fuzzing |
| `domain-competitive-dsa` | Algorithms, C++/Rust/Python CP & interviews | Tight Big-O time/space proof before coding, stress-test brute-force oracle |
