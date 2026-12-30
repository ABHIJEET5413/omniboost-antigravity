#!/usr/bin/env node
/**
 * OmniBoost v2.0 Skill Integrity Validator
 * Pure Node.js 20+ ESM — zero external npm dependencies.
 *
 * Validates all skills under skills/<category>/<skill-id>/ (or any flat target via --path).
 * Enforces:
 *  - Valid YAML frontmatter: name (exact folder match), category, tags (3-6), compatible_agents,
 *    and description containing both "Use when" and "Do not use when"
 *  - Strict <= 160 line cap on every SKILL.md
 *  - All 4 mandatory engineering sections
 *  - Non-empty references/ (>= 30 substantive lines) and examples/ (>= 35 substantive lines)
 *  - Zero broken relative Markdown links across SKILL.md, references/, and examples/
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATEGORIES, REQUIRED_COMPATIBLE_AGENTS, discoverSkillEntries } from './catalog-config.mjs';

export const MAX_SKILL_LINES = 160;
export const MIN_REFERENCE_SUBSTANTIVE_LINES = 30;
export const MIN_EXAMPLE_SUBSTANTIVE_LINES = 35;

const SKILL_NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const VALID_CATEGORY_IDS = new Set(CATEGORIES.map((c) => c.id));

const REQUIRED_SECTIONS = [
  { label: 'Pre-Flight Inspection Gate', pattern: /^##\s+Pre-Flight\s+Inspection\s+Gate\b/im },
  { label: 'Deterministic Execution Protocol', pattern: /^##\s+Deterministic\s+Execution\s+Protocol\b/im },
  { label: 'Quantitative & Structural Guardrails', pattern: /^##\s+Quantitative\s+&\s+Structural\s+Guardrails\b/im },
  { label: 'Anti-Pattern Firewall ("Strictly Forbidden")', pattern: /^##\s+Anti-Pattern\s+Firewall\b/im },
];

export function countLines(text) {
  const normalized = text.replace(/\r\n/g, '\n');
  if (normalized.length === 0) return 0;
  const trimmed = normalized.endsWith('\n') ? normalized.slice(0, -1) : normalized;
  return trimmed.split('\n').length;
}

export function countSubstantiveLines(text) {
  return text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .filter((line) => line.trim().length > 0 && line.trim() !== '---')
    .length;
}

function parseInlineArray(raw) {
  const inner = raw.slice(1, -1).trim();
  if (!inner) return [];
  return inner
    .split(',')
    .map((item) => item.trim().replace(/^['"]|['"]$/g, ''))
    .filter(Boolean);
}

/**
 * Parses YAML frontmatter supporting scalars, inline arrays [a, b], list blocks (- a),
 * and folded/literal multiline strings (> / |).
 */
export function parseFrontmatter(markdown) {
  const normalized = markdown.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) {
    return { ok: false, error: 'Missing opening YAML frontmatter delimiter (---) on line 1.' };
  }

  const endIdx = normalized.indexOf('\n---\n', 4);
  const altEndIdx = endIdx === -1 && normalized.endsWith('\n---') ? normalized.length - 4 : endIdx;
  if (altEndIdx === -1) {
    return { ok: false, error: 'Missing closing YAML frontmatter delimiter (---).' };
  }

  const rawYaml = normalized.slice(4, altEndIdx);
  const body = normalized.slice(altEndIdx + 5);
  const lines = rawYaml.split('\n');
  const data = {};

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim() === '' || line.trim().startsWith('#')) {
      i += 1;
      continue;
    }

    const match = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (!match) {
      return { ok: false, error: `Invalid YAML line in frontmatter: "${line}"` };
    }

    const key = match[1];
    const rest = match[2].trim();

    if (rest === '>' || rest === '|-' || rest === '|' || rest === '>-') {
      const folded = rest.startsWith('>');
      const blockLines = [];
      i += 1;
      while (i < lines.length && (lines[i].startsWith(' ') || lines[i].startsWith('\t') || lines[i].trim() === '')) {
        blockLines.push(lines[i].trim());
        i += 1;
      }
      data[key] = folded
        ? blockLines.filter((l) => l.length > 0).join(' ').replace(/\s+/g, ' ').trim()
        : blockLines.join('\n').trim();
    } else if (rest === '') {
      // Check for YAML list items (- item)
      const listItems = [];
      let j = i + 1;
      while (j < lines.length && /^\s*-\s+/.test(lines[j])) {
        listItems.push(lines[j].replace(/^\s*-\s+/, '').trim().replace(/^['"]|['"]$/g, ''));
        j += 1;
      }
      if (listItems.length > 0) {
        data[key] = listItems;
        i = j;
      } else {
        data[key] = '';
        i += 1;
      }
    } else if (rest.startsWith('[') && rest.endsWith(']')) {
      data[key] = parseInlineArray(rest);
      i += 1;
    } else {
      let value = rest;
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      data[key] = value;
      i += 1;
    }
  }

  return { ok: true, data, body };
}

function stripCodeForLinkScan(markdown) {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  let inFence = false;
  let fenceMarker = '';
  const kept = [];
  for (const line of lines) {
    const fm = line.match(/^\s*(`{3,}|~{3,})/);
    if (fm) {
      const marker = fm[1][0];
      if (!inFence) {
        inFence = true;
        fenceMarker = marker;
      } else if (marker === fenceMarker) {
        inFence = false;
        fenceMarker = '';
      }
      kept.push('');
      continue;
    }
    kept.push(inFence ? '' : line.replace(/`[^`]*`/g, ''));
  }
  return kept.join('\n');
}

function findBrokenRelativeLinks(filePath) {
  const cleaned = stripCodeForLinkScan(fs.readFileSync(filePath, 'utf8'));
  const broken = [];
  const linkRe = /!?\[[^\]]*\]\(([^)]+)\)/g;
  const dir = path.dirname(filePath);
  let match;
  while ((match = linkRe.exec(cleaned)) !== null) {
    let target = match[1].trim();
    if (
      !target ||
      target.startsWith('http://') ||
      target.startsWith('https://') ||
      target.startsWith('mailto:') ||
      target.startsWith('#') ||
      target.startsWith('file://')
    ) {
      continue;
    }
    target = target.split(/\s+/)[0].split('#')[0];
    if (!target) continue;
    if (!fs.existsSync(path.resolve(dir, decodeURIComponent(target)))) {
      broken.push(target);
    }
  }
  return broken;
}

function listNonEmptyFiles(dirPath) {
  if (!fs.existsSync(dirPath) || !fs.statSync(dirPath).isDirectory()) return [];
  const out = [];
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) out.push(...listNonEmptyFiles(full));
    else if (entry.isFile() && fs.statSync(full).size > 0) out.push(full);
  }
  return out;
}

export function validateSkillsDirectory(skillsDir, { onlyIds = null } = {}) {
  const absDir = path.resolve(skillsDir);
  if (!fs.existsSync(absDir) || !fs.statSync(absDir).isDirectory()) {
    return { ok: false, skillsDir: absDir, results: [], errors: [`Skills directory not found: ${absDir}`], totalErrors: 1 };
  }

  const entries = discoverSkillEntries(absDir, { onlyIds });
  if (entries.length === 0) {
    return { ok: false, skillsDir: absDir, results: [], errors: [`No skill folders found inside ${absDir}`], totalErrors: 1 };
  }

  const results = [];
  const seenIds = new Set();
  let totalErrors = 0;

  for (const entry of entries) {
    const errors = [];
    let lineCount = 0;
    let frontmatter = null;

    if (seenIds.has(entry.id)) {
      errors.push(`Duplicate skill ID "${entry.id}" found across categories.`);
    }
    seenIds.add(entry.id);

    if (!SKILL_NAME_RE.test(entry.id)) {
      errors.push(`Skill folder name "${entry.id}" must be lowercase hyphenated.`);
    }

    if (!fs.existsSync(entry.skillMdPath)) {
      errors.push('Missing required SKILL.md entrypoint.');
    } else {
      const content = fs.readFileSync(entry.skillMdPath, 'utf8');
      lineCount = countLines(content);
      if (lineCount > MAX_SKILL_LINES) {
        errors.push(`SKILL.md has ${lineCount} lines (strict cap <= ${MAX_SKILL_LINES}).`);
      }

      const parsed = parseFrontmatter(content);
      if (!parsed.ok) {
        errors.push(parsed.error);
      } else {
        frontmatter = parsed.data;
        if (!frontmatter.name) {
          errors.push('YAML frontmatter missing required "name" field.');
        } else if (frontmatter.name !== entry.id) {
          errors.push(`Frontmatter name "${frontmatter.name}" does not match folder "${entry.id}".`);
        }

        if (!frontmatter.category) {
          errors.push('YAML frontmatter missing required "category" field.');
        } else if (entry.isCategorized && frontmatter.category !== entry.category) {
          errors.push(`Frontmatter category "${frontmatter.category}" does not match parent directory "${entry.category}".`);
        } else if (!VALID_CATEGORY_IDS.has(frontmatter.category)) {
          errors.push(`Unknown category "${frontmatter.category}" (expected one of the 20 canonical categories).`);
        }

        if (!Array.isArray(frontmatter.tags) || frontmatter.tags.length < 3 || frontmatter.tags.length > 6) {
          errors.push('YAML frontmatter "tags" must be an array of 3 to 6 keywords.');
        }

        if (!Array.isArray(frontmatter.compatible_agents) || frontmatter.compatible_agents.length === 0) {
          errors.push('YAML frontmatter missing required "compatible_agents" array.');
        } else {
          const missingAgents = REQUIRED_COMPATIBLE_AGENTS.filter((a) => !frontmatter.compatible_agents.includes(a));
          if (missingAgents.length > 0) {
            errors.push(`compatible_agents missing required platform(s): ${missingAgents.join(', ')}`);
          }
        }

        if (!frontmatter.description || frontmatter.description.length < 35) {
          errors.push('YAML frontmatter missing meaningful "description" field.');
        } else {
          if (!/\buse when\b/i.test(frontmatter.description)) {
            errors.push('Frontmatter description must contain explicit "Use when..." trigger criteria.');
          }
          if (!/\bdo not use when\b/i.test(frontmatter.description)) {
            errors.push('Frontmatter description must contain explicit "Do not use when..." exclusion boundaries.');
          }
        }

        for (const section of REQUIRED_SECTIONS) {
          if (!section.pattern.test(parsed.body)) {
            errors.push(`SKILL.md missing required section: "${section.label}".`);
          }
        }
      }

      for (const link of findBrokenRelativeLinks(entry.skillMdPath)) {
        errors.push(`Broken relative Markdown link in SKILL.md: "${link}"`);
      }
    }

    const refFiles = listNonEmptyFiles(path.join(entry.dir, 'references'));
    const exampleFiles = listNonEmptyFiles(path.join(entry.dir, 'examples'));

    if (refFiles.length === 0) {
      errors.push('references/ directory is missing or empty.');
    } else {
      const refMdFiles = refFiles.filter((f) => f.endsWith('.md'));
      const maxRefLines = refMdFiles.reduce((max, f) => Math.max(max, countSubstantiveLines(fs.readFileSync(f, 'utf8'))), 0);
      if (maxRefLines < MIN_REFERENCE_SUBSTANTIVE_LINES) {
        errors.push(`references/ must contain at least one playbook with >= ${MIN_REFERENCE_SUBSTANTIVE_LINES} substantive lines (found ${maxRefLines}).`);
      }
    }

    if (exampleFiles.length === 0) {
      errors.push('examples/ directory is missing or empty.');
    } else {
      const exMdFiles = exampleFiles.filter((f) => f.endsWith('.md'));
      const maxExLines = exMdFiles.reduce((max, f) => Math.max(max, countSubstantiveLines(fs.readFileSync(f, 'utf8'))), 0);
      if (maxExLines < MIN_EXAMPLE_SUBSTANTIVE_LINES) {
        errors.push(`examples/ must contain at least one walkthrough with >= ${MIN_EXAMPLE_SUBSTANTIVE_LINES} substantive lines (found ${maxExLines}).`);
      }
    }

    for (const docFile of [...refFiles, ...exampleFiles]) {
      if (docFile.endsWith('.md')) {
        for (const link of findBrokenRelativeLinks(docFile)) {
          const relDoc = path.relative(entry.dir, docFile).replace(/\\/g, '/');
          errors.push(`Broken relative Markdown link in ${relDoc}: "${link}"`);
        }
      }
    }

    totalErrors += errors.length;
    results.push({
      id: entry.id,
      category: entry.category || frontmatter?.category || 'uncategorized',
      lineCount,
      refCount: refFiles.length,
      exampleCount: exampleFiles.length,
      frontmatter,
      ok: errors.length === 0,
      errors,
    });
  }

  return { ok: totalErrors === 0, skillsDir: absDir, results, errors: [], totalErrors };
}

function parseCliArgs(argv) {
  let targetPath = path.resolve(process.cwd(), 'skills');
  let onlyIds = null;
  let verbose = false;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--path' && argv[i + 1]) {
      targetPath = path.resolve(argv[i + 1]);
      i += 1;
    } else if (argv[i] === '--only' && argv[i + 1]) {
      onlyIds = argv[i + 1].split(',').map((s) => s.trim()).filter(Boolean);
      i += 1;
    } else if (argv[i] === '--verbose') {
      verbose = true;
    } else if (argv[i] === '--help' || argv[i] === '-h') {
      console.log('Usage: node scripts/validate-skills.mjs [--path <skills-dir>] [--only id1,id2] [--verbose]');
      process.exit(0);
    }
  }
  return { targetPath, onlyIds, verbose };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const { targetPath, onlyIds, verbose } = parseCliArgs(process.argv.slice(2));
  const report = validateSkillsDirectory(targetPath, { onlyIds });

  console.log(`\nOmniBoost v2.0 Skill Validator — Scanning ${report.skillsDir}`);
  console.log('─'.repeat(84));

  if (report.errors.length > 0) {
    for (const err of report.errors) console.error(`ERROR: ${err}`);
    process.exit(1);
  }

  const byCat = new Map();
  for (const r of report.results) {
    const bucket = byCat.get(r.category) || { total: 0, passed: 0, maxLines: 0 };
    bucket.total += 1;
    if (r.ok) bucket.passed += 1;
    bucket.maxLines = Math.max(bucket.maxLines, r.lineCount);
    byCat.set(r.category, bucket);

    if (!r.ok || verbose || report.results.length <= 20) {
      const status = r.ok ? 'PASS' : 'FAIL';
      console.log(
        `[${status}] ${r.id.padEnd(32)} (${r.category.padEnd(23)}) lines: ${String(r.lineCount).padStart(3)}/${MAX_SKILL_LINES} | refs:${r.refCount} ex:${r.exampleCount}`,
      );
      for (const err of r.errors) console.error(`       -> ${err}`);
    }
  }

  if (report.results.length > 20) {
    console.log('Category                  Valid/Total   Max SKILL.md Lines');
    console.log('─'.repeat(62));
    for (const [cat, stats] of [...byCat.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
      console.log(`${cat.padEnd(26)} ${`${stats.passed}/${stats.total}`.padEnd(13)} ${stats.maxLines}/${MAX_SKILL_LINES}`);
    }
  }

  console.log('─'.repeat(84));
  const passed = report.results.filter((r) => r.ok).length;
  console.log(`Summary: ${passed}/${report.results.length} skills valid across ${byCat.size} categories, ${report.totalErrors} errors.\n`);
  process.exit(report.ok ? 0 : 1);
}
