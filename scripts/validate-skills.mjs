#!/usr/bin/env node
/**
 * OmniBoost Skill Integrity Validator
 * Pure Node.js 20+ ESM — zero external npm dependencies.
 *
 * Enforces:
 *  - Valid YAML frontmatter with exact folder-to-name match
 *  - Explicit "Use when" and "Do not use when" clauses in description
 *  - Strict <= 160 line cap on every SKILL.md
 *  - Required engineering sections (Pre-Flight, Execution Protocol, Guardrails, Anti-Pattern Firewall)
 *  - Non-empty references/ and examples/ directories
 *  - Zero broken relative Markdown links across SKILL.md, references/, and examples/
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const MAX_SKILL_LINES = 160;
const SKILL_NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const REQUIRED_SECTIONS = [
  { label: 'Pre-Flight Inspection Gate', pattern: /^##\s+Pre-Flight\s+Inspection\s+Gate\b/im },
  { label: 'Deterministic Execution Protocol', pattern: /^##\s+Deterministic\s+Execution\s+Protocol\b/im },
  { label: 'Quantitative & Structural Guardrails', pattern: /^##\s+Quantitative\s+&\s+Structural\s+Guardrails\b/im },
  { label: 'Anti-Pattern Firewall ("Strictly Forbidden")', pattern: /^##\s+Anti-Pattern\s+Firewall\b/im },
];

export function countLines(text) {
  const normalized = text.replace(/\r\n/g, '\n');
  if (normalized.length === 0) return 0;
  const trimmedTrailing = normalized.endsWith('\n') ? normalized.slice(0, -1) : normalized;
  return trimmedTrailing.split('\n').length;
}

/**
 * Parses YAML frontmatter supporting single-line values and > / | folded/literal blocks.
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

/**
 * Strips fenced code blocks and inline code spans before scanning for Markdown links.
 */
function stripCodeForLinkScan(markdown) {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  let inFence = false;
  let fenceMarker = '';
  const kept = [];

  for (const line of lines) {
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1][0];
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
    if (inFence) {
      kept.push('');
    } else {
      kept.push(line.replace(/`[^`]*`/g, ''));
    }
  }
  return kept.join('\n');
}

function findBrokenRelativeLinks(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const cleaned = stripCodeForLinkScan(raw);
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
    // Strip optional link title or anchor fragment
    target = target.split(/\s+/)[0].split('#')[0];
    if (!target) continue;

    const resolved = path.resolve(dir, decodeURIComponent(target));
    if (!fs.existsSync(resolved)) {
      broken.push(target);
    }
  }
  return broken;
}

function listNonEmptyFiles(dirPath) {
  if (!fs.existsSync(dirPath) || !fs.statSync(dirPath).isDirectory()) {
    return [];
  }
  const results = [];
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...listNonEmptyFiles(full));
    } else if (entry.isFile() && fs.statSync(full).size > 0) {
      results.push(full);
    }
  }
  return results;
}

export function validateSkillsDirectory(skillsDir) {
  const absDir = path.resolve(skillsDir);
  if (!fs.existsSync(absDir) || !fs.statSync(absDir).isDirectory()) {
    return {
      ok: false,
      skillsDir: absDir,
      results: [],
      errors: [`Skills directory not found: ${absDir}`],
    };
  }

  const folders = fs
    .readdirSync(absDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('.'))
    .map((d) => d.name)
    .sort();

  if (folders.length === 0) {
    return {
      ok: false,
      skillsDir: absDir,
      results: [],
      errors: [`No skill folders found inside ${absDir}`],
    };
  }

  const results = [];
  let totalErrors = 0;

  for (const folder of folders) {
    const skillRoot = path.join(absDir, folder);
    const skillMdPath = path.join(skillRoot, 'SKILL.md');
    const errors = [];
    let lineCount = 0;
    let frontmatter = null;

    if (!SKILL_NAME_RE.test(folder)) {
      errors.push(`Folder name "${folder}" must be lowercase hyphenated.`);
    }

    if (!fs.existsSync(skillMdPath)) {
      errors.push('Missing required SKILL.md entrypoint.');
    } else {
      const content = fs.readFileSync(skillMdPath, 'utf8');
      lineCount = countLines(content);

      if (lineCount > MAX_SKILL_LINES) {
        errors.push(`SKILL.md has ${lineCount} lines (strict cap is <= ${MAX_SKILL_LINES}).`);
      }

      const parsed = parseFrontmatter(content);
      if (!parsed.ok) {
        errors.push(parsed.error);
      } else {
        frontmatter = parsed.data;
        if (!frontmatter.name) {
          errors.push('YAML frontmatter missing required "name" field.');
        } else if (frontmatter.name !== folder) {
          errors.push(`Frontmatter name "${frontmatter.name}" does not match folder "${folder}".`);
        }

        if (!frontmatter.description || frontmatter.description.length < 30) {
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

      const brokenMain = findBrokenRelativeLinks(skillMdPath);
      for (const link of brokenMain) {
        errors.push(`Broken relative Markdown link in SKILL.md: "${link}"`);
      }
    }

    const refsDir = path.join(skillRoot, 'references');
    const examplesDir = path.join(skillRoot, 'examples');
    const refFiles = listNonEmptyFiles(refsDir);
    const exampleFiles = listNonEmptyFiles(examplesDir);

    if (refFiles.length === 0) {
      errors.push('references/ directory is missing or contains no non-empty files.');
    }
    if (exampleFiles.length === 0) {
      errors.push('examples/ directory is missing or contains no non-empty files.');
    }

    for (const docFile of [...refFiles, ...exampleFiles]) {
      if (docFile.endsWith('.md')) {
        const broken = findBrokenRelativeLinks(docFile);
        for (const link of broken) {
          const relDoc = path.relative(skillRoot, docFile).replace(/\\/g, '/');
          errors.push(`Broken relative Markdown link in ${relDoc}: "${link}"`);
        }
      }
    }

    totalErrors += errors.length;
    results.push({
      folder,
      lineCount,
      refCount: refFiles.length,
      exampleCount: exampleFiles.length,
      frontmatter,
      ok: errors.length === 0,
      errors,
    });
  }

  return {
    ok: totalErrors === 0,
    skillsDir: absDir,
    results,
    errors: [],
    totalErrors,
  };
}

function parseCliArgs(argv) {
  let targetPath = path.resolve(process.cwd(), '.agents', 'skills');
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--path' && argv[i + 1]) {
      targetPath = path.resolve(argv[i + 1]);
      i += 1;
    } else if (argv[i] === '--help' || argv[i] === '-h') {
      console.log('Usage: node scripts/validate-skills.mjs [--path <skills-dir>]');
      process.exit(0);
    }
  }
  return { targetPath };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const { targetPath } = parseCliArgs(process.argv.slice(2));
  const report = validateSkillsDirectory(targetPath);

  console.log(`\nOmniBoost Skill Validator — Scanning ${report.skillsDir}`);
  console.log('─'.repeat(78));

  if (report.errors.length > 0) {
    for (const err of report.errors) console.error(`ERROR: ${err}`);
    process.exit(1);
  }

  for (const skill of report.results) {
    const status = skill.ok ? 'PASS' : 'FAIL';
    const padName = skill.folder.padEnd(28);
    console.log(
      `[${status}] ${padName} lines: ${String(skill.lineCount).padStart(3)}/${MAX_SKILL_LINES} | refs: ${skill.refCount} | examples: ${skill.exampleCount}`,
    );
    for (const err of skill.errors) {
      console.error(`       -> ${err}`);
    }
  }

  console.log('─'.repeat(78));
  const passed = report.results.filter((r) => r.ok).length;
  console.log(`Summary: ${passed}/${report.results.length} skills valid, ${report.totalErrors} errors.\n`);
  process.exit(report.ok ? 0 : 1);
}
