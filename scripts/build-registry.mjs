#!/usr/bin/env node
/**
 * OmniBoost v2.0 Registry & Catalog Generator (`scripts/build-registry.mjs`)
 * Pure Node.js 20+ ESM — zero external npm dependencies.
 *
 * Scans skills/<category>/<skill-id>/ and auto-generates:
 *   - registry.json  (machine-readable index of all categories, skills, tags & curated bundles)
 *   - CATALOG.md     (searchable GitHub-friendly catalog with counts, tags & surgical add commands)
 *
 * Supports --check to verify on-disk registry.json and CATALOG.md are up to date (CI gate).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATEGORIES, CURATED_BUNDLES, OMNIBOOST_VERSION, discoverSkillEntries } from './catalog-config.mjs';
import { countLines, parseFrontmatter } from './validate-skills.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

function extractOneLineSummary(description) {
  const clean = (description || '').replace(/\s+/g, ' ').trim();
  const useIdx = clean.search(/\buse when\b/i);
  const lead = useIdx > 10 ? clean.slice(0, useIdx).trim() : clean;
  return lead.replace(/\|/g, '/').slice(0, 140);
}

export function generateRegistryData(skillsDir) {
  const entries = discoverSkillEntries(skillsDir);
  const skills = [];

  for (const entry of entries) {
    if (!fs.existsSync(entry.skillMdPath)) continue;
    const raw = fs.readFileSync(entry.skillMdPath, 'utf8');
    const parsed = parseFrontmatter(raw);
    if (!parsed.ok) {
      throw new Error(`Invalid frontmatter in ${entry.skillMdPath}: ${parsed.error}`);
    }
    const fm = parsed.data;
    const relPath = path.relative(REPO_ROOT, entry.dir).replace(/\\/g, '/');
    const refDir = path.join(entry.dir, 'references');
    const exDir = path.join(entry.dir, 'examples');
    const references = fs.existsSync(refDir) ? fs.readdirSync(refDir).filter((f) => !f.startsWith('.')).sort() : [];
    const examples = fs.existsSync(exDir) ? fs.readdirSync(exDir).filter((f) => !f.startsWith('.')).sort() : [];
    const memberBundles = Object.entries(CURATED_BUNDLES)
      .filter(([, b]) => b.skills.includes(fm.name))
      .map(([name]) => name);

    skills.push({
      id: fm.name,
      category: fm.category || entry.category,
      path: relPath,
      lines: countLines(raw),
      tags: Array.isArray(fm.tags) ? fm.tags : [],
      compatibleAgents: Array.isArray(fm.compatible_agents) ? fm.compatible_agents : [],
      summary: extractOneLineSummary(fm.description),
      description: fm.description || '',
      references,
      examples,
      bundles: memberBundles,
    });
  }

  const categoryIndex = CATEGORIES.map((cat) => {
    const count = skills.filter((s) => s.category === cat.id).length;
    return {
      id: cat.id,
      title: cat.title,
      expectedCount: cat.expected,
      actualCount: count,
      summary: cat.summary,
    };
  });

  const skillIdSet = new Set(skills.map((s) => s.id));
  const bundles = {};
  for (const [name, def] of Object.entries(CURATED_BUNDLES)) {
    const availableSkills = def.skills.filter((id) => skillIdSet.has(id));
    bundles[name] = {
      description: def.description,
      skillCount: availableSkills.length,
      skills: availableSkills,
    };
  }

  return {
    name: 'omniboost-antigravity',
    version: OMNIBOOST_VERSION,
    totalCategories: categoryIndex.length,
    totalSkills: skills.length,
    totalBundles: Object.keys(bundles).length,
    categories: categoryIndex,
    bundles,
    skills,
  };
}

export function renderCatalogMarkdown(registry) {
  const lines = [];
  lines.push('# OmniBoost v2.0 — Complete Skill Catalog');
  lines.push('');
  lines.push(
    `> **${registry.totalSkills} skills** across **${registry.totalCategories} engineering & productivity categories** and **${registry.totalBundles} curated role bundles** — zero external dependencies, 100% model-agnostic, compatible with Google Antigravity, Claude Code, Codex CLI, Cursor, GitHub Copilot, Windsurf, and ChatGPT Projects.`,
  );
  lines.push('');
  lines.push('**Anti-Bloat Rule:** Never load all 200+ skills into one active agent context. Install a curated role bundle (8–18 active skills) or add individual skills surgically:');
  lines.push('');
  lines.push('```bash');
  lines.push('# Search the catalog from your terminal');
  lines.push('node cli/install.mjs search postgres');
  lines.push('');
  lines.push('# Install a curated role bundle (8-18 active skills)');
  lines.push('node cli/install.mjs install --agent antigravity --workspace --bundle fullstack');
  lines.push('');
  lines.push('# Add single surgical skills on demand');
  lines.push('node cli/install.mjs add db-postgres-schema-indexing sec-owasp-top10-audit --agent claude --workspace');
  lines.push('```');
  lines.push('');
  lines.push('---');
  lines.push('');
  lines.push('## Curated Role & Domain Bundles (8–18 Active Skills Each)');
  lines.push('');
  lines.push('| Bundle | Skills | Quick Install Command | Focus |');
  lines.push('| --- | ---: | --- | --- |');
  for (const [name, b] of Object.entries(registry.bundles)) {
    lines.push(`| \`${name}\` | ${b.skillCount} | \`node cli/install.mjs install --workspace --bundle ${name}\` | ${b.description} |`);
  }
  lines.push('');
  lines.push('---');
  lines.push('');
  lines.push('## Category Index');
  lines.push('');
  lines.push('| # | Category | Skills | Overview |');
  lines.push('| --- | --- | ---: | --- |');
  for (const cat of registry.categories) {
    const anchor = `${cat.id}-${cat.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
    lines.push(`| \`${cat.id.slice(0, 2)}\` | [${cat.title}](#${anchor}) | ${cat.actualCount} | ${cat.summary} |`);
  }
  lines.push('');

  for (const cat of registry.categories) {
    const catSkills = registry.skills.filter((s) => s.category === cat.id);
    lines.push('---');
    lines.push('');
    lines.push(`## ${cat.id} — ${cat.title} (${catSkills.length} Skills)`);
    lines.push('');
    lines.push(cat.summary);
    lines.push('');
    if (catSkills.length === 0) {
      lines.push('*No skills authored in this category yet.*');
      lines.push('');
      continue;
    }
    lines.push('| Skill ID | Lines | Tags | Summary | Quick Add |');
    lines.push('| --- | ---: | --- | --- | --- |');
    for (const s of catSkills) {
      const tagsStr = s.tags.map((t) => `\`${t}\``).join(' ');
      lines.push(
        `| [${s.id}](${s.path}/SKILL.md) | ${s.lines} | ${tagsStr} | ${s.summary} | \`node cli/install.mjs add ${s.id}\` |`,
      );
    }
    lines.push('');
  }

  return `${lines.join('\n')}\n`;
}

function normalizeEol(str) {
  return str.replace(/\r\n/g, '\n');
}

function parseCliArgs(argv) {
  let checkOnly = false;
  let skillsDir = path.join(REPO_ROOT, 'skills');
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--check') checkOnly = true;
    else if (argv[i] === '--path' && argv[i + 1]) {
      skillsDir = path.resolve(argv[i + 1]);
      i += 1;
    } else if (argv[i] === '--help' || argv[i] === '-h') {
      console.log('Usage: node scripts/build-registry.mjs [--check] [--path <skills-dir>]');
      process.exit(0);
    }
  }
  return { checkOnly, skillsDir };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const { checkOnly, skillsDir } = parseCliArgs(process.argv.slice(2));
  const registry = generateRegistryData(skillsDir);
  const registryJson = `${JSON.stringify(registry, null, 2)}\n`;
  const catalogMd = renderCatalogMarkdown(registry);

  const registryPath = path.join(REPO_ROOT, 'registry.json');
  const catalogPath = path.join(REPO_ROOT, 'CATALOG.md');

  if (checkOnly) {
    const errors = [];
    if (!fs.existsSync(registryPath)) errors.push('Missing registry.json — run `node scripts/build-registry.mjs`.');
    else if (normalizeEol(fs.readFileSync(registryPath, 'utf8')) !== normalizeEol(registryJson)) {
      errors.push('registry.json is out of date — run `node scripts/build-registry.mjs`.');
    }
    if (!fs.existsSync(catalogPath)) errors.push('Missing CATALOG.md — run `node scripts/build-registry.mjs`.');
    else if (normalizeEol(fs.readFileSync(catalogPath, 'utf8')) !== normalizeEol(catalogMd)) {
      errors.push('CATALOG.md is out of date — run `node scripts/build-registry.mjs`.');
    }
    if (errors.length > 0) {
      for (const e of errors) console.error(`[FAIL] ${e}`);
      process.exit(1);
    }
    console.log(
      `\nPASS: registry.json & CATALOG.md are in sync (${registry.totalSkills} skills across ${registry.totalCategories} categories, ${registry.totalBundles} curated bundles).\n`,
    );
    process.exit(0);
  }

  fs.writeFileSync(registryPath, registryJson, 'utf8');
  fs.writeFileSync(catalogPath, catalogMd, 'utf8');
  console.log(
    `\nGenerated registry.json and CATALOG.md — ${registry.totalSkills} skills across ${registry.totalCategories} categories (${registry.totalBundles} curated bundles).\n`,
  );
}
