# Contributing to OmniBoost v2.0

Thank you for helping elevate everyday, fast, budget, and open-weight AI models across every coding and product discipline! OmniBoost welcomes pull requests for **new specialist skills**, **deeper reference playbooks**, **worked examples**, **cross-model benchmark scorecards**, and **cross-agent CLI enhancements**.

---

## 1. Contribution Types

1. **New Specialist Skills** (`skills/<category>/<skill-id>/`):
   - Follow the 5-minute blueprint in [docs/CREATING-DOMAIN-PACKS.md](docs/CREATING-DOMAIN-PACKS.md).
   - Keep `SKILL.md` strictly **`<= 160` lines** with valid v2 frontmatter (`name`, `category`, `tags`, `compatible_agents`, `Use when...` + `Do not use when...`).
   - Include substantive `references/` (`>= 30` substantive lines) and `examples/` (`>= 35` substantive lines) with zero boilerplate or copy-paste overlap.
2. **Curated Bundle & Catalog Updates**:
   - Keep every curated role bundle in `scripts/catalog-config.mjs` strictly between **8 and 18 active skills** (anti-bloat rule).
   - Keep `.agents/skills/` strictly scoped to the lean 8-skill `01-cognitive-core` workspace bundle.
   - Regenerate `registry.json` and `CATALOG.md` via `node scripts/build-registry.mjs`.
3. **Cross-Model Benchmark Scorecards (`B01–B06`)**:
   - Submit reproducible Baseline vs. OmniBoost v2.0 runs across Gemini Flash, GPT-4o-mini/o4-mini, Claude Haiku/Sonnet, DeepSeek, Qwen, or Llama following [benchmarks/README.md](benchmarks/README.md).
4. **CLI & Verification Tooling**:
   - Maintain **zero external npm dependencies** (pure Node.js 20+ ESM built-in modules only) across `cli/` and `scripts/`.

---

## 2. Mandatory Local Verification Suite (All Must Exit `0`)

Run every verification gate locally before opening a pull request:

```bash
# 1. Regenerate registry.json & CATALOG.md and verify sync
node scripts/build-registry.mjs
node scripts/build-registry.mjs --check

# 2. Validate all 202+ skills in library AND lean .agents/skills core bundle
node scripts/validate-skills.mjs
node scripts/validate-skills.mjs --path .agents/skills

# 3. Verify zero ambiguous trigger collisions across all categories & bundles
node scripts/check-trigger-overlap.mjs

# 4. Run anti-slop uniqueness gate (shingle overlap <= 45%, zero hollow filler)
node scripts/check-uniqueness.mjs

# 5. Validate all Mermaid diagrams & scan for stubs/empty catches/leaked secrets
node scripts/validate-diagrams.mjs
node scripts/check-stubs.mjs
node cli/verify.mjs

# 6. Verify zero-dependency CLI catalog, search, install, doctor, export & uninstall
node cli/install.mjs list --bundles
node cli/install.mjs search postgres
```

---

## 3. Pull Request Checklist

Before requesting review, confirm every item below:

- [ ] Every new or modified `SKILL.md` is strictly **`<= 160` lines** with exact folder-to-`name` match, `category`, `tags`, `compatible_agents`, and both `Use when...` / `Do not use when...` clauses.
- [ ] Every skill folder contains substantive `references/` (`>= 30` lines) and `examples/` (`>= 35` lines) linked cleanly from `SKILL.md`.
- [ ] All 6 scripts (`validate-skills`, `check-trigger-overlap`, `check-uniqueness`, `validate-diagrams`, `check-stubs`, `build-registry --check`) plus `cli/verify.mjs` exit `0`.
- [ ] Zero external npm dependencies added to `cli/` or `scripts/`.
- [ ] Zero deprecated single-vendor model branding introduced (keep OmniBoost 100% model-agnostic).
- [ ] No temporary test folders or `.env` files left untracked in the repository.

---

## 4. License

All contributions are licensed under the repository's [MIT License](LICENSE).
