# Contributing to OmniBoost

Thank you for helping elevate fast, high-quota coding models across every engineering discipline! OmniBoost welcomes pull requests for **new Tier 2 specialist domain packs**, **deeper reference playbooks**, **worked examples**, **benchmark scorecards**, and **verification improvements**.

---

## 1. Contribution Types

1. **New Tier 2 Specialist Domain Packs** (`.agents/skills/domain-<slug>/`):
   - Follow the 5-minute blueprint in [docs/CREATING-DOMAIN-PACKS.md](docs/CREATING-DOMAIN-PACKS.md).
   - Keep `SKILL.md` strictly **<= 160 lines** with crisp `Use when...` and `Do not use when...` trigger boundaries.
2. **Enhanced Playbooks & Worked Examples**:
   - Expand `references/` checklists or add realistic `Input -> Frontier-Grade Output` walkthroughs inside `examples/` for existing Tier 1 or Tier 2 skills.
   - Ensure all code blocks are complete (zero placeholders or empty catches) and all Mermaid diagrams pass `scripts/validate-diagrams.mjs`.
3. **New Benchmark Tasks & Community Scorecards**:
   - Add new 100-point benchmark tasks in `benchmarks/tasks/` following the format in [benchmarks/README.md](benchmarks/README.md), or submit reproducible Baseline vs. OmniBoost evaluation scorecards.
4. **CLI & Verification Engine Improvements**:
   - Maintain **zero external npm dependencies** (pure Node.js 20+ ESM built-in modules only) across `cli/` and `scripts/`.

---

## 2. Local Development & Verification Workflow

Clone the repository and run the full automated verification suite locally before opening a PR:

```bash
# 1. Verify frontmatter, <= 160 line caps, required sections, references/examples & links
node scripts/validate-skills.mjs

# 2. Verify zero ambiguous skill trigger collisions across all installed skills
node scripts/check-trigger-overlap.mjs

# 3. Verify every Mermaid diagram across all Markdown files compiles cleanly
node scripts/validate-diagrams.mjs

# 4. Verify zero stub comments, placeholders, empty catches, or leaked secrets
node scripts/check-stubs.mjs

# 5. Verify zero-dependency CLI catalog, install, doctor & uninstall lifecycle
node cli/install.mjs list
node cli/install.mjs install --workspace --bundle all --target /tmp/omniboost-pr-check
node cli/install.mjs doctor --target /tmp/omniboost-pr-check
node cli/install.mjs uninstall --target /tmp/omniboost-pr-check
```

Remove `/tmp/omniboost-pr-check` after confirming exit code `0` on every command.

---

## 3. Pull Request Checklist

Before requesting review, confirm every item below:

- [ ] Every new or modified `SKILL.md` is strictly **<= 160 lines** with exact folder-to-`name` match.
- [ ] Frontmatter `description` includes explicit `Use when...` activation triggers AND explicit `Do not use when...` exclusions.
- [ ] Every skill folder has non-empty `references/` and `examples/` directories linked cleanly from `SKILL.md`.
- [ ] All five verification commands (`validate-skills`, `check-trigger-overlap`, `validate-diagrams`, `check-stubs`, and `cli/install.mjs` smoke cycle) exit with status `0`.
- [ ] Zero external npm dependencies added to `cli/` or `scripts/`.
- [ ] If adding a new official bundle, updated `cli/install.mjs`, `AGENTS.md`, and `README.md` so documentation matches repository structure verbatim.

---

## 4. Code of Conduct & License

All contributions are licensed under the repository's [MIT License](LICENSE). Be constructive, cite verifiable evidence in technical discussions, and prioritize measurable reliability over vague prose.
