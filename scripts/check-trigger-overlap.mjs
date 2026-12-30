#!/usr/bin/env node
/**
 * OmniBoost v2.0 Skill Trigger Overlap Analyzer
 * Pure Node.js 20+ ESM — zero external npm dependencies.
 *
 * Computes unigram/bigram similarity across activation triggers ("Use when...")
 * within EVERY category AND within EVERY installable curated bundle (or across
 * an installed target set via --path / --only). Exits non-zero on ambiguous
 * trigger collisions lacking explicit mutual exclusions.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CURATED_BUNDLES, discoverSkillEntries } from './catalog-config.mjs';
import { parseFrontmatter } from './validate-skills.mjs';

const STOPWORDS = new Set([
  'a', 'an', 'and', 'any', 'are', 'as', 'at', 'be', 'before', 'by', 'do', 'during',
  'for', 'from', 'in', 'into', 'is', 'it', 'its', 'not', 'of', 'on', 'or', 'that',
  'the', 'their', 'this', 'to', 'use', 'using', 'via', 'when', 'with', 'without',
  'across', 'all', 'building', 'writing', 'creating', 'authoring', 'running', 'new',
  'designing', 'configuring', 'implementing', 'managing', 'setting', 'handling',
  'explicit', 'strict', 'senior', 'engineering', 'discipline', 'guardrails',
  'standards', 'patterns', 'after', 'only', 'also', 'other', 'more', 'system',
  'systems', 'production', 'code', 'apps', 'application', 'applications', 'workflows',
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
  let inter = 0;
  for (const item of setA) {
    if (setB.has(item)) inter += 1;
  }
  const union = setA.size + setB.size - inter;
  return union === 0 ? 0 : inter / union;
}

function hasExclusionOf(sourceSkill, targetSkill) {
  const exclLower = sourceSkill.exclusionText.toLowerCase();
  if (!exclLower) return false;
  if (exclLower.includes(targetSkill.name.toLowerCase())) return true;
  const targetTokens = targetSkill.name
    .split('-')
    .filter((p) => p.length >= 3 && !['core', 'domain', '01', '02', '03', '04', '05', '06', '07', '08'].includes(p));
  let matched = 0;
  for (const tok of targetTokens) {
    if (exclLower.includes(tok)) matched += 1;
  }
  return targetTokens.length > 0 && matched >= Math.min(2, targetTokens.length);
}

function compareSkillPair(a, b, scopeLabel, ambiguityThreshold, hardCollisionCeiling) {
  const uniSim = jaccard(a.unigrams, b.unigrams);
  const biSim = jaccard(a.bigrams, b.bigrams);
  const score = Number((0.65 * uniSim + 0.35 * biSim).toFixed(4));
  const sharedTerms = [...a.unigrams].filter((t) => b.unigrams.has(t)).sort();
  const aExclB = hasExclusionOf(a, b);
  const bExclA = hasExclusionOf(b, a);
  const mutual = aExclB && bExclA;
  const exclusionLabel = mutual ? 'mutual' : aExclB || bExclA ? 'one-way' : 'none';

  let status = 'OK';
  let reason = '';
  if (score >= hardCollisionCeiling) {
    status = 'CONFLICT';
    reason = `Score ${score} >= hard ceiling ${hardCollisionCeiling} in ${scopeLabel}`;
  } else if (score >= ambiguityThreshold && !mutual) {
    status = 'CONFLICT';
    reason = `Score ${score} >= threshold ${ambiguityThreshold} without mutual exclusions (${exclusionLabel}) in ${scopeLabel}`;
  } else if (score >= ambiguityThreshold && mutual) {
    status = 'DISAMBIGUATED';
    reason = `Disambiguated via mutual exclusions in ${scopeLabel}`;
  }

  return { scope: scopeLabel, skillA: a.name, skillB: b.name, score, sharedTerms, exclusionLabel, status, reason };
}

export function analyzeTriggerOverlaps(
  skillsDir,
  { ambiguityThreshold = 0.32, hardCollisionCeiling = 0.55, onlyIds = null } = {},
) {
  const absDir = path.resolve(skillsDir);
  if (!fs.existsSync(absDir)) {
    return { ok: false, error: `Skills directory not found: ${absDir}`, pairs: [], conflicts: [], scopeCount: 0 };
  }

  const entries = discoverSkillEntries(absDir, { onlyIds });
  const skillMap = new Map();

  for (const entry of entries) {
    if (!fs.existsSync(entry.skillMdPath)) continue;
    const parsed = parseFrontmatter(fs.readFileSync(entry.skillMdPath, 'utf8'));
    if (!parsed.ok || !parsed.data.name || !parsed.data.description) continue;
    const { activationText, exclusionText } = splitDescriptionClauses(parsed.data.description);
    const tokens = tokenize(activationText);
    skillMap.set(parsed.data.name, {
      name: parsed.data.name,
      category: entry.category || parsed.data.category || 'flat',
      activationText,
      exclusionText,
      unigrams: new Set(tokens),
      bigrams: makeBigrams(tokens),
    });
  }

  // Build scopes:
  // If categorized library (skills/<cat>/<id>), evaluate every category AND every curated bundle.
  // If flat installed dir (.agents/skills or doctor target), evaluate all installed skills as one active scope.
  const scopes = [];
  const isCategorizedLibrary = entries.some((e) => e.isCategorized);

  if (isCategorizedLibrary) {
    const byCat = new Map();
    for (const skill of skillMap.values()) {
      const list = byCat.get(skill.category) || [];
      list.push(skill);
      byCat.set(skill.category, list);
    }
    for (const [cat, list] of [...byCat.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
      if (list.length >= 2) scopes.push({ label: `category:${cat}`, skills: list });
    }
    for (const [bundleName, def] of Object.entries(CURATED_BUNDLES)) {
      const present = def.skills.map((id) => skillMap.get(id)).filter(Boolean);
      if (present.length >= 2) scopes.push({ label: `bundle:${bundleName}`, skills: present });
    }
  } else {
    scopes.push({ label: 'installed-active-set', skills: [...skillMap.values()] });
  }

  const seenPairKey = new Set();
  const pairs = [];
  const conflicts = [];

  for (const scope of scopes) {
    const list = scope.skills;
    for (let i = 0; i < list.length; i += 1) {
      for (let j = i + 1; j < list.length; j += 1) {
        const pairRes = compareSkillPair(list[i], list[j], scope.label, ambiguityThreshold, hardCollisionCeiling);
        const dedupKey = [list[i].name, list[j].name].sort().join('||');
        if (pairRes.status === 'CONFLICT') {
          conflicts.push(pairRes);
        }
        if (!seenPairKey.has(dedupKey)) {
          seenPairKey.add(dedupKey);
          pairs.push(pairRes);
        }
      }
    }
  }

  pairs.sort((x, y) => y.score - x.score);

  return {
    ok: conflicts.length === 0,
    skillsDir: absDir,
    skillCount: skillMap.size,
    scopeCount: scopes.length,
    pairCount: pairs.length,
    ambiguityThreshold,
    hardCollisionCeiling,
    pairs,
    conflicts,
  };
}

function parseCliArgs(argv) {
  let targetPath = path.resolve(process.cwd(), 'skills');
  let threshold = 0.32;
  let onlyIds = null;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--path' && argv[i + 1]) {
      targetPath = path.resolve(argv[i + 1]);
      i += 1;
    } else if (argv[i] === '--threshold' && argv[i + 1]) {
      threshold = Number(argv[i + 1]);
      i += 1;
    } else if (argv[i] === '--only' && argv[i + 1]) {
      onlyIds = argv[i + 1].split(',').map((s) => s.trim()).filter(Boolean);
      i += 1;
    } else if (argv[i] === '--help' || argv[i] === '-h') {
      console.log('Usage: node scripts/check-trigger-overlap.mjs [--path <skills-dir>] [--threshold 0.32] [--only id1,id2]');
      process.exit(0);
    }
  }
  return { targetPath, threshold, onlyIds };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const { targetPath, threshold, onlyIds } = parseCliArgs(process.argv.slice(2));
  const report = analyzeTriggerOverlaps(targetPath, { ambiguityThreshold: threshold, onlyIds });

  if (report.error) {
    console.error(`ERROR: ${report.error}`);
    process.exit(1);
  }

  console.log(
    `\nOmniBoost v2.0 Trigger Overlap Analyzer — ${report.skillCount} skills across ${report.scopeCount} scopes (${report.pairCount} unique pairs)`,
  );
  console.log(
    `Thresholds: ambiguity >= ${report.ambiguityThreshold} (requires mutual exclusion) | hard collision >= ${report.hardCollisionCeiling}`,
  );
  console.log('─'.repeat(100));
  console.log('Status         Score   Excl      Skill Pair                                             Shared Terms');
  console.log('─'.repeat(100));

  for (const p of report.pairs.slice(0, 15)) {
    const pairStr = `${p.skillA} <-> ${p.skillB}`.padEnd(54);
    const termsStr = p.sharedTerms.slice(0, 5).join(', ') || '-';
    console.log(`${p.status.padEnd(14)} ${p.score.toFixed(3).padStart(5)}   ${p.exclusionLabel.padEnd(8)}  ${pairStr} ${termsStr}`);
  }

  console.log('─'.repeat(100));
  if (report.conflicts.length > 0) {
    console.error(`\nFOUND ${report.conflicts.length} AMBIGUOUS TRIGGER COLLISION(S):`);
    for (const c of report.conflicts.slice(0, 25)) {
      console.error(`  - [${c.scope}] ${c.skillA} <-> ${c.skillB}: ${c.reason} (shared: ${c.sharedTerms.join(', ')})`);
    }
    process.exit(1);
  }

  const maxScore = report.pairs.length > 0 ? report.pairs[0].score : 0;
  console.log(`PASS: Zero ambiguous trigger collisions detected across all categories & bundles (peak: ${maxScore.toFixed(4)}).\n`);
  process.exit(0);
}
