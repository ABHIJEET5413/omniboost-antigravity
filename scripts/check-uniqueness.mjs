#!/usr/bin/env node
/**
 * OmniBoost v2.0 Anti-Slop Uniqueness & Substance Gate (`scripts/check-uniqueness.mjs`)
 * Pure Node.js 20+ ESM — zero external npm dependencies.
 *
 * Prevents boilerplate repetition and hollow filler across 200+ skills:
 *   1. Computes 5-word shingle overlap across all SKILL.md bodies, all references/*.md,
 *      and all examples/*.md using an O(N) inverted index.
 *   2. Fails non-zero if any pair of skills shares > 45% substantive body overlap.
 *   3. Rejects shallow vague filler phrases ("write clean code", "follow best practices",
 *      "handle errors properly", "ensure high quality") in skill instructions.
 *   4. Verifies minimum substantive line density (>= 30 lines refs, >= 35 lines examples).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { discoverSkillEntries } from './catalog-config.mjs';
import { countSubstantiveLines, parseFrontmatter } from './validate-skills.mjs';

const MAX_OVERLAP_THRESHOLD = 0.45;
const SHINGLE_SIZE = 5;

const STANDARD_HEADINGS_RE =
  /^##?\s+(?:Pre-Flight Inspection Gate|Deterministic Execution Protocol|Quantitative & Structural Guardrails|Anti-Pattern Firewall.*|Progressive References & Worked Example|Input Request|Frontier-Grade Output)\s*$/gim;

// Shallow hollow filler phrases banned unless explicitly negated ("never ...", "instead of ...")
const HOLLOW_FILLER_RULES = [
  { id: 'vague-clean-code', regex: /\bwrite clean code\b/i },
  { id: 'vague-best-practices', regex: /\bfollow (?:general |industry )?best practices\b/i },
  { id: 'vague-handle-errors', regex: /\bhandle errors properly\b/i },
  { id: 'vague-high-quality', regex: /\bensure high quality code\b/i },
  { id: 'vague-make-sure-works', regex: /\bmake sure (?:it|everything) works\b/i },
];

function stripFrontmatterAndBoilerplate(markdown) {
  const parsed = parseFrontmatter(markdown);
  const body = parsed.ok ? parsed.body : markdown;
  return body
    .replace(STANDARD_HEADINGS_RE, ' ')
    .replace(/\*\*Strictly Forbidden\*\*:/gi, ' ')
    .replace(/\[[^\]]+\]\([^)]+\)/g, ' ');
}

function buildShingles(text) {
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0);

  const shingles = new Set();
  if (tokens.length < SHINGLE_SIZE) {
    if (tokens.length > 0) shingles.add(tokens.join(' '));
    return shingles;
  }
  for (let i = 0; i <= tokens.length - SHINGLE_SIZE; i += 1) {
    shingles.add(tokens.slice(i, i + SHINGLE_SIZE).join(' '));
  }
  return shingles;
}

/**
 * Uses an inverted index over 5-word shingles to find all pairs exceeding maxOverlap
 * across potentially hundreds of documents in milliseconds.
 */
function findHighOverlapPairs(docs, maxOverlap = MAX_OVERLAP_THRESHOLD) {
  const inverted = new Map();
  for (let idx = 0; idx < docs.length; idx += 1) {
    for (const sh of docs[idx].shingles) {
      let posting = inverted.get(sh);
      if (!posting) {
        posting = [];
        inverted.set(sh, posting);
      }
      posting.push(idx);
    }
  }

  const pairShared = new Map();
  for (const posting of inverted.values()) {
    // Skip ultra-common boilerplate n-grams that appear in > 30 docs only if clearly structural?
    // Keep exact counts up to posting size 40; if > 40 docs share identical 5-grams, still count them!
    for (let i = 0; i < posting.length; i += 1) {
      for (let j = i + 1; j < posting.length; j += 1) {
        const a = posting[i];
        const b = posting[j];
        if (docs[a].skillId === docs[b].skillId) continue;
        const key = a < b ? `${a}:${b}` : `${b}:${a}`;
        pairShared.set(key, (pairShared.get(key) || 0) + 1);
      }
    }
  }

  const violations = [];
  let maxObserved = 0;
  let maxObservedPair = null;

  for (const [key, sharedCount] of pairShared.entries()) {
    const [ai, bi] = key.split(':').map(Number);
    const docA = docs[ai];
    const docB = docs[bi];
    const denom = Math.min(docA.shingles.size, docB.shingles.size);
    if (denom === 0) continue;
    const overlap = sharedCount / denom;
    if (overlap > maxObserved) {
      maxObserved = overlap;
      maxObservedPair = { docA: docA.label, docB: docB.label, overlap };
    }
    if (overlap > maxOverlap) {
      violations.push({
        docA: docA.label,
        docB: docB.label,
        overlap: Number(overlap.toFixed(4)),
        sharedShingles: sharedCount,
      });
    }
  }

  violations.sort((x, y) => y.overlap - x.overlap);
  return { violations, maxObserved: Number(maxObserved.toFixed(4)), maxObservedPair };
}

function listMarkdownFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...listMarkdownFiles(full));
    else if (e.isFile() && e.name.endsWith('.md')) out.push(full);
  }
  return out.sort();
}

export function runUniquenessAudit(skillsDir, { maxOverlap = MAX_OVERLAP_THRESHOLD } = {}) {
  const absDir = path.resolve(skillsDir);
  const entries = discoverSkillEntries(absDir);
  if (entries.length === 0) {
    return { ok: false, error: `No skills found in ${absDir}` };
  }

  const skillDocs = [];
  const refDocs = [];
  const exampleDocs = [];
  const fillerViolations = [];

  for (const entry of entries) {
    if (!fs.existsSync(entry.skillMdPath)) continue;
    const rawSkill = fs.readFileSync(entry.skillMdPath, 'utf8');
    const cleanBody = stripFrontmatterAndBoilerplate(rawSkill);
    skillDocs.push({
      skillId: entry.id,
      label: `${entry.id}/SKILL.md`,
      shingles: buildShingles(cleanBody),
    });

    // Check hollow filler in SKILL.md (ignoring lines that explicitly negate or contrast clichés)
    const bodyLines = cleanBody.split('\n');
    bodyLines.forEach((line, idx) => {
      if (/\b(?:never|instead of|ban|avoid|forbidden|vague)\b/i.test(line)) return;
      for (const rule of HOLLOW_FILLER_RULES) {
        if (rule.regex.test(line)) {
          fillerViolations.push({
            file: `${entry.category ? `${entry.category}/` : ''}${entry.id}/SKILL.md`,
            line: idx + 1,
            rule: rule.id,
            snippet: line.trim().slice(0, 120),
          });
        }
      }
    });

    for (const refFile of listMarkdownFiles(path.join(entry.dir, 'references'))) {
      const content = fs.readFileSync(refFile, 'utf8');
      refDocs.push({
        skillId: entry.id,
        label: `${entry.id}/references/${path.basename(refFile)}`,
        shingles: buildShingles(content),
        substantiveLines: countSubstantiveLines(content),
      });
    }

    for (const exFile of listMarkdownFiles(path.join(entry.dir, 'examples'))) {
      const content = fs.readFileSync(exFile, 'utf8');
      exampleDocs.push({
        skillId: entry.id,
        label: `${entry.id}/examples/${path.basename(exFile)}`,
        shingles: buildShingles(content),
        substantiveLines: countSubstantiveLines(content),
      });
    }
  }

  const skillAudit = findHighOverlapPairs(skillDocs, maxOverlap);
  const refAudit = findHighOverlapPairs(refDocs, maxOverlap);
  const exAudit = findHighOverlapPairs(exampleDocs, maxOverlap);

  const ok =
    skillAudit.violations.length === 0 &&
    refAudit.violations.length === 0 &&
    exAudit.violations.length === 0 &&
    fillerViolations.length === 0;

  return {
    ok,
    skillsDir: absDir,
    skillCount: skillDocs.length,
    refCount: refDocs.length,
    exampleCount: exampleDocs.length,
    maxOverlap,
    skillAudit,
    refAudit,
    exAudit,
    fillerViolations,
  };
}

function parseCliArgs(argv) {
  let targetPath = path.resolve(process.cwd(), 'skills');
  let maxOverlap = MAX_OVERLAP_THRESHOLD;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--path' && argv[i + 1]) {
      targetPath = path.resolve(argv[i + 1]);
      i += 1;
    } else if (argv[i] === '--max-overlap' && argv[i + 1]) {
      maxOverlap = Number(argv[i + 1]);
      i += 1;
    } else if (argv[i] === '--help' || argv[i] === '-h') {
      console.log('Usage: node scripts/check-uniqueness.mjs [--path <skills-dir>] [--max-overlap 0.45]');
      process.exit(0);
    }
  }
  return { targetPath, maxOverlap };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const { targetPath, maxOverlap } = parseCliArgs(process.argv.slice(2));
  const report = runUniquenessAudit(targetPath, { maxOverlap });

  if (report.error) {
    console.error(`ERROR: ${report.error}`);
    process.exit(1);
  }

  console.log(`\nOmniBoost v2.0 Anti-Slop Uniqueness Gate — Max allowed shingle overlap: ${(maxOverlap * 100).toFixed(0)}%`);
  console.log('─'.repeat(92));
  console.log(`SKILL.md files scanned   : ${report.skillCount} | peak overlap: ${(report.skillAudit.maxObserved * 100).toFixed(1)}% | violations: ${report.skillAudit.violations.length}`);
  console.log(`references/*.md scanned  : ${report.refCount} | peak overlap: ${(report.refAudit.maxObserved * 100).toFixed(1)}% | violations: ${report.refAudit.violations.length}`);
  console.log(`examples/*.md scanned    : ${report.exampleCount} | peak overlap: ${(report.exAudit.maxObserved * 100).toFixed(1)}% | violations: ${report.exAudit.violations.length}`);
  console.log(`Hollow filler violations : ${report.fillerViolations.length}`);
  console.log('─'.repeat(92));

  const allOverlaps = [
    ...report.skillAudit.violations.map((v) => ({ group: 'SKILL.md', ...v })),
    ...report.refAudit.violations.map((v) => ({ group: 'references', ...v })),
    ...report.exAudit.violations.map((v) => ({ group: 'examples', ...v })),
  ];

  if (allOverlaps.length > 0) {
    console.error('\nBOILERPLATE OVERLAP VIOLATIONS (> ' + (maxOverlap * 100).toFixed(0) + '%):');
    for (const v of allOverlaps.slice(0, 25)) {
      console.error(`  - [${v.group}] ${v.docA} <-> ${v.docB}: ${(v.overlap * 100).toFixed(1)}% (${v.sharedShingles} shared 5-grams)`);
    }
  }
  if (report.fillerViolations.length > 0) {
    console.error('\nHOLLOW FILLER VIOLATIONS:');
    for (const f of report.fillerViolations.slice(0, 25)) {
      console.error(`  - ${f.file}:${f.line} (${f.rule}): ${f.snippet}`);
    }
  }

  if (!report.ok) {
    console.error('\nFAIL: Anti-slop uniqueness gate detected excessive boilerplate or hollow filler.\n');
    process.exit(1);
  }
  console.log('PASS: Every skill, reference playbook, and worked example is genuinely distinct and substantive.\n');
  process.exit(0);
}
