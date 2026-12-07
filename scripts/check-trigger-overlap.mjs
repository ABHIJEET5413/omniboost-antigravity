#!/usr/bin/env node
/**
 * OmniBoost Skill Trigger Overlap Detector
 * Pure Node.js 20+ ESM — zero external npm dependencies.
 *
 * Tokenizes and computes unigram/bigram similarity across all skill description
 * activation triggers ("Use when...") and checks explicit mutual exclusion
 * boundaries ("Do not use when..."). Exits non-zero if any pair exceeds the
 * ambiguity threshold without clear mutual exclusions.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFrontmatter } from './validate-skills.mjs';

const STOPWORDS = new Set([
  'a', 'an', 'and', 'any', 'are', 'as', 'at', 'be', 'before', 'by', 'do', 'during',
  'for', 'from', 'in', 'into', 'is', 'it', 'its', 'not', 'of', 'on', 'or', 'that',
  'the', 'their', 'this', 'to', 'use', 'using', 'via', 'when', 'with', 'without',
  'across', 'all', 'building', 'writing', 'creating', 'authoring', 'running', 'new',
  'explicit', 'strict', 'senior', 'engineering', 'discipline', 'guardrails',
  'standards', 'patterns', 'before', 'after', 'only', 'also', 'other', 'more',
]);

function splitDescriptionClauses(description) {
  const text = (description || '').replace(/\s+/g, ' ').trim();
  const useIdx = text.search(/\buse when\b/i);
  const doNotIdx = text.search(/\bdo not use when\b/i);

  let activationText = text;
  let exclusionText = '';

  if (useIdx !== -1 && doNotIdx !== -1 && doNotIdx > useIdx) {
    activationText = text.slice(useIdx, doNotIdx).trim();
    exclusionText = text.slice(doNotIdx).trim();
  } else if (useIdx !== -1) {
    activationText = text.slice(useIdx).trim();
  } else if (doNotIdx !== -1) {
    activationText = text.slice(0, doNotIdx).trim();
    exclusionText = text.slice(doNotIdx).trim();
  }

  return { activationText, exclusionText };
}

function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, ' ')
    .split(/\s+/)
    .filter((tok) => tok.length >= 2 && !STOPWORDS.has(tok) && !/^\d+$/.test(tok));
}

function makeBigrams(tokens) {
  const bigrams = new Set();
  for (let i = 0; i < tokens.length - 1; i += 1) {
    bigrams.add(`${tokens[i]}_${tokens[i + 1]}`);
  }
  return bigrams;
}

function jaccard(setA, setB) {
  if (setA.size === 0 && setB.size === 0) return 0;
  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

function hasExclusionOf(sourceSkill, targetSkill) {
  const exclLower = sourceSkill.exclusionText.toLowerCase();
  if (!exclLower) return false;
  if (exclLower.includes(targetSkill.name.toLowerCase())) {
    return true;
  }
  // Also recognize explicit target domain stem mentions inside Do not use when
  const targetIdentityTokens = targetSkill.name
    .split('-')
    .filter((part) => part.length >= 3 && !['core', 'domain', '01', '02', '03', '04', '05', '06'].includes(part));

  let matched = 0;
  for (const tok of targetIdentityTokens) {
    if (exclLower.includes(tok)) matched += 1;
  }
  return targetIdentityTokens.length > 0 && matched >= Math.min(2, targetIdentityTokens.length);
}

export function analyzeTriggerOverlaps(skillsDir, { ambiguityThreshold = 0.30, hardCollisionCeiling = 0.55 } = {}) {
  const absDir = path.resolve(skillsDir);
  if (!fs.existsSync(absDir)) {
    return { ok: false, error: `Skills directory not found: ${absDir}`, skills: [], pairs: [], conflicts: [] };
  }

  const folders = fs
    .readdirSync(absDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('.'))
    .map((d) => d.name)
    .sort();

  const skills = [];
  for (const folder of folders) {
    const skillMd = path.join(absDir, folder, 'SKILL.md');
    if (!fs.existsSync(skillMd)) continue;
    const parsed = parseFrontmatter(fs.readFileSync(skillMd, 'utf8'));
    if (!parsed.ok || !parsed.data.name || !parsed.data.description) continue;

    const { activationText, exclusionText } = splitDescriptionClauses(parsed.data.description);
    const tokens = tokenize(activationText);
    skills.push({
      name: parsed.data.name,
      activationText,
      exclusionText,
      unigrams: new Set(tokens),
      bigrams: makeBigrams(tokens),
    });
  }

  const pairs = [];
  const conflicts = [];

  for (let i = 0; i < skills.length; i += 1) {
    for (let j = i + 1; j < skills.length; j += 1) {
      const a = skills[i];
      const b = skills[j];

      const uniSim = jaccard(a.unigrams, b.unigrams);
      const biSim = jaccard(a.bigrams, b.bigrams);
      const score = Number((0.65 * uniSim + 0.35 * biSim).toFixed(4));

      const sharedTerms = [...a.unigrams].filter((t) => b.unigrams.has(t)).sort();
      const aExcludesB = hasExclusionOf(a, b);
      const bExcludesA = hasExclusionOf(b, a);
      const mutualExclusion = aExcludesB && bExcludesA;
      const exclusionLabel = mutualExclusion ? 'mutual' : aExcludesB || bExcludesA ? 'one-way' : 'none';

      let status = 'OK';
      let reason = '';
      if (score >= hardCollisionCeiling) {
        status = 'CONFLICT';
        reason = `Score ${score} >= hard ceiling ${hardCollisionCeiling}`;
      } else if (score >= ambiguityThreshold && !mutualExclusion) {
        status = 'CONFLICT';
        reason = `Score ${score} >= threshold ${ambiguityThreshold} without mutual exclusions (${exclusionLabel})`;
      } else if (score >= ambiguityThreshold && mutualExclusion) {
        status = 'DISAMBIGUATED';
        reason = 'Overlapping keywords explicitly separated by mutual exclusions';
      }

      const pairInfo = {
        skillA: a.name,
        skillB: b.name,
        score,
        uniSim: Number(uniSim.toFixed(4)),
        biSim: Number(biSim.toFixed(4)),
        sharedTerms,
        exclusionLabel,
        status,
        reason,
      };
      pairs.push(pairInfo);
      if (status === 'CONFLICT') conflicts.push(pairInfo);
    }
  }

  pairs.sort((x, y) => y.score - x.score);

  return {
    ok: conflicts.length === 0,
    skillsDir: absDir,
    skillCount: skills.length,
    pairCount: pairs.length,
    ambiguityThreshold,
    hardCollisionCeiling,
    pairs,
    conflicts,
  };
}

function parseCliArgs(argv) {
  let targetPath = path.resolve(process.cwd(), '.agents', 'skills');
  let threshold = 0.30;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--path' && argv[i + 1]) {
      targetPath = path.resolve(argv[i + 1]);
      i += 1;
    } else if (argv[i] === '--threshold' && argv[i + 1]) {
      threshold = Number(argv[i + 1]);
      i += 1;
    } else if (argv[i] === '--help' || argv[i] === '-h') {
      console.log('Usage: node scripts/check-trigger-overlap.mjs [--path <skills-dir>] [--threshold 0.30]');
      process.exit(0);
    }
  }
  return { targetPath, threshold };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const { targetPath, threshold } = parseCliArgs(process.argv.slice(2));
  const report = analyzeTriggerOverlaps(targetPath, { ambiguityThreshold: threshold });

  if (report.error) {
    console.error(`ERROR: ${report.error}`);
    process.exit(1);
  }

  console.log(`\nOmniBoost Trigger Overlap Analyzer — ${report.skillCount} skills (${report.pairCount} pairs)`);
  console.log(`Thresholds: ambiguity >= ${report.ambiguityThreshold} (requires mutual exclusion) | hard collision >= ${report.hardCollisionCeiling}`);
  console.log('─'.repeat(92));

  const topPairs = report.pairs.slice(0, 12);
  console.log('Status         Score   Exclusions  Skill Pair                                          Shared Terms');
  console.log('─'.repeat(92));
  for (const p of topPairs) {
    const pairStr = `${p.skillA} <-> ${p.skillB}`.padEnd(51);
    const termsStr = p.sharedTerms.slice(0, 5).join(', ') || '-';
    console.log(
      `${p.status.padEnd(14)} ${p.score.toFixed(3).padStart(5)}   ${p.exclusionLabel.padEnd(10)}  ${pairStr} ${termsStr}`,
    );
  }

  console.log('─'.repeat(92));
  if (report.conflicts.length > 0) {
    console.error(`\nFOUND ${report.conflicts.length} AMBIGUOUS TRIGGER COLLISION(S):`);
    for (const c of report.conflicts) {
      console.error(`  - ${c.skillA} <-> ${c.skillB}: ${c.reason}`);
    }
    process.exit(1);
  }

  const maxScore = report.pairs.length > 0 ? report.pairs[0].score : 0;
  console.log(`PASS: Zero ambiguous trigger collisions detected (highest similarity: ${maxScore.toFixed(4)}).\n`);
  process.exit(0);
}
