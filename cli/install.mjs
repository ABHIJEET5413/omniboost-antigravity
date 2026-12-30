#!/usr/bin/env node
/**
 * OmniBoost v2.0 Zero-Dependency Cross-Agent CLI Installer, Search, Exporter & Doctor
 * Pure Node.js 20+ ESM — zero external npm dependencies.
 *
 * Commands:
 *   node cli/install.mjs list [--bundles] [--category <id>]
 *   node cli/install.mjs search <query>
 *   node cli/install.mjs add <skill-id...> [--agent <target>] [--workspace|--global|--target <path>] [--dry-run] [--force]
 *   node cli/install.mjs install [--agent <target>] [--workspace|--global|--compat-antigravity|--target <path>] --bundle <name> [--with-agents] [--dry-run] [--force]
 *   node cli/install.mjs export --agent chatgpt|claude-projects --bundle <name> [--out <dir>]
 *   node cli/install.mjs doctor [--agent <target>] [--workspace|--global|--compat-antigravity|--target <path>]
 *   node cli/install.mjs uninstall [--agent <target>] [--workspace|--global|--compat-antigravity|--target <path>] [--dry-run] [--force]
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CATEGORIES,
  CURATED_BUNDLES,
  OMNIBOOST_VERSION,
  discoverSkillEntries,
} from '../scripts/catalog-config.mjs';
import { countLines, parseFrontmatter, validateSkillsDirectory } from '../scripts/validate-skills.mjs';
import { analyzeTriggerOverlaps } from '../scripts/check-trigger-overlap.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const SOURCE_SKILLS_LIBRARY = path.join(REPO_ROOT, 'skills');
const SOURCE_AGENTS_MD = path.join(REPO_ROOT, 'AGENTS.md');
const SOURCE_CLAUDE_MD = path.join(REPO_ROOT, 'CLAUDE.md');
const MANIFEST_FILENAME = '.omniboost-manifest.json';
const CHATGPT_MAX_INSTRUCTION_CHARS = 7500;

export const AGENT_TARGETS = {
  antigravity: {
    label: 'Google Antigravity',
    workspaceSkillsRel: path.join('.agents', 'skills'),
    globalSkillsDir: () => path.join(os.homedir(), '.gemini', 'config', 'skills'),
    compatGlobalSkillsDir: () => path.join(os.homedir(), '.gemini', 'antigravity', 'skills'),
    companionRel: 'AGENTS.md',
    autoCompanion: false,
  },
  claude: {
    label: 'Claude Code',
    workspaceSkillsRel: path.join('.claude', 'skills'),
    globalSkillsDir: () => path.join(os.homedir(), '.claude', 'skills'),
    companionRel: 'CLAUDE.md',
    autoCompanion: true,
  },
  codex: {
    label: 'OpenAI Codex CLI',
    workspaceSkillsRel: path.join('.codex', 'skills'),
    globalSkillsDir: () => path.join(os.homedir(), '.codex', 'skills'),
    companionRel: 'AGENTS.md',
    autoCompanion: true,
  },
  cursor: {
    label: 'Cursor',
    workspaceSkillsRel: path.join('.cursor', 'skills'),
    globalSkillsDir: () => path.join(os.homedir(), '.cursor', 'skills'),
    companionRel: path.join('.cursor', 'rules', 'omniboost.mdc'),
    autoCompanion: true,
  },
  copilot: {
    label: 'GitHub Copilot',
    workspaceSkillsRel: path.join('.github', 'skills'),
    globalSkillsDir: () => path.join(os.homedir(), '.copilot', 'skills'),
    companionRel: path.join('.github', 'copilot-instructions.md'),
    autoCompanion: true,
  },
  windsurf: {
    label: 'Windsurf',
    workspaceSkillsRel: path.join('.windsurf', 'skills'),
    globalSkillsDir: () => path.join(os.homedir(), '.codeium', 'windsurf', 'skills'),
    companionRel: '.windsurfrules',
    autoCompanion: true,
  },
  chatgpt: {
    label: 'ChatGPT Custom GPT / Projects (Export)',
    exportOnly: true,
  },
  universal: {
    label: 'Universal Agent Skills Open Standard',
    workspaceSkillsRel: path.join('.agents', 'skills'),
    globalSkillsDir: () => path.join(os.homedir(), '.agents', 'skills'),
    companionRel: 'AGENTS.md',
    autoCompanion: true,
  },
};

function printHelp() {
  console.log(`
OmniBoost v${OMNIBOOST_VERSION} — Universal Cross-Agent Skill OS CLI

Usage:
  node cli/install.mjs list [--bundles] [--category <category-id>]
  node cli/install.mjs search <query>
  node cli/install.mjs add <skill-id...> [--agent <target>] [scope] [--dry-run] [--force]
  node cli/install.mjs install [--agent <target>] [scope] --bundle <name> [--with-agents] [--dry-run] [--force]
  node cli/install.mjs export --agent chatgpt|claude-projects --bundle <name> [--out <dir>]
  node cli/install.mjs doctor [--agent <target>] [scope]
  node cli/install.mjs uninstall [--agent <target>] [scope] [--dry-run] [--force]

Agent Targets (--agent):
  antigravity (default) | claude | codex | cursor | copilot | windsurf | chatgpt | universal

Scopes:
  --workspace              Install into agent workspace skills folder (e.g., .agents/skills/)
  --global                 Install into agent global skills folder (e.g., ~/.gemini/config/skills/)
  --compat-antigravity     Legacy Antigravity global path (~/.gemini/antigravity/skills/)
  --target <path>          Explicit target skills directory (overrides scope paths)

Safety & Companion Flags:
  --with-agents            Copy/generate companion instructions (AGENTS.md / CLAUDE.md / .mdc) safely
  --dry-run                Preview all file operations without modifying disk
  --force                  Allow overwriting or removing user-modified files
  -h, --help               Show this help message
`);
}

function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function sha256Text(text) {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

function listRelativeFiles(rootDir) {
  const results = [];
  function walk(current) {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) results.push(path.relative(rootDir, full).replace(/\\/g, '/'));
    }
  }
  walk(rootDir);
  return results.sort();
}

function loadSkillIndex() {
  const entries = discoverSkillEntries(SOURCE_SKILLS_LIBRARY);
  const map = new Map();
  for (const e of entries) {
    if (!fs.existsSync(e.skillMdPath)) continue;
    const raw = fs.readFileSync(e.skillMdPath, 'utf8');
    const parsed = parseFrontmatter(raw);
    map.set(e.id, {
      ...e,
      lines: countLines(raw),
      raw,
      body: parsed.ok ? parsed.body : raw,
      frontmatter: parsed.ok ? parsed.data : { name: e.id, category: e.category, tags: [], description: '' },
    });
  }
  return map;
}

function parseFlags(args) {
  const flags = {
    agent: 'antigravity',
    workspace: false,
    global: false,
    compatAntigravity: false,
    target: null,
    bundle: null,
    category: null,
    bundlesOnly: false,
    out: null,
    withAgents: false,
    dryRun: false,
    force: false,
    help: false,
    positionals: [],
  };

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '--workspace') flags.workspace = true;
    else if (arg === '--global') flags.global = true;
    else if (arg === '--compat-antigravity') flags.compatAntigravity = true;
    else if (arg === '--bundles') flags.bundlesOnly = true;
    else if (arg === '--with-agents') flags.withAgents = true;
    else if (arg === '--dry-run') flags.dryRun = true;
    else if (arg === '--force') flags.force = true;
    else if (arg === '--help' || arg === '-h') flags.help = true;
    else if (arg === '--agent') {
      if (!args[i + 1]) throw new Error('Missing value for --agent <target>.');
      flags.agent = args[i + 1].toLowerCase();
      i += 1;
    } else if (arg === '--target') {
      if (!args[i + 1]) throw new Error('Missing value for --target <path>.');
      flags.target = args[i + 1];
      i += 1;
    } else if (arg === '--bundle') {
      if (!args[i + 1]) throw new Error('Missing value for --bundle <name>.');
      flags.bundle = args[i + 1].toLowerCase();
      i += 1;
    } else if (arg === '--category') {
      if (!args[i + 1]) throw new Error('Missing value for --category <id>.');
      flags.category = args[i + 1].toLowerCase();
      i += 1;
    } else if (arg === '--out') {
      if (!args[i + 1]) throw new Error('Missing value for --out <dir>.');
      flags.out = args[i + 1];
      i += 1;
    } else if (arg.startsWith('--')) {
      throw new Error(`Unknown option: ${arg}`);
    } else {
      flags.positionals.push(arg);
    }
  }
  return flags;
}

function getAgentSpec(agentName) {
  const spec = AGENT_TARGETS[agentName];
  if (!spec) {
    throw new Error(`Unknown --agent "${agentName}". Valid targets: ${Object.keys(AGENT_TARGETS).join(', ')}`);
  }
  return spec;
}

function resolveTargetDir(flags, requireExplicitForInstall = false) {
  const spec = getAgentSpec(flags.agent);
  if (flags.target) return path.resolve(flags.target);
  if (flags.workspace && (flags.global || flags.compatAntigravity)) {
    throw new Error('Specify either --workspace OR --global/--compat-antigravity (not both).');
  }
  if (flags.workspace) return path.resolve(process.cwd(), spec.workspaceSkillsRel);
  if (flags.compatAntigravity) {
    if (spec.compatGlobalSkillsDir) return spec.compatGlobalSkillsDir();
    return spec.globalSkillsDir();
  }
  if (flags.global) return spec.globalSkillsDir();
  if (requireExplicitForInstall) {
    throw new Error('Specify installation target: --workspace, --global, --compat-antigravity, or --target <path>.');
  }
  const wsDir = path.resolve(process.cwd(), spec.workspaceSkillsRel);
  if (fs.existsSync(path.join(wsDir, MANIFEST_FILENAME))) return wsDir;
  return spec.globalSkillsDir();
}

function resolveWorkspaceRootForCompanion(flags, targetDir) {
  if (flags.target) {
    const base = path.basename(targetDir);
    const parent = path.basename(path.dirname(targetDir));
    if (base === 'skills' && ['.agents', '.claude', '.codex', '.cursor', '.github', '.windsurf'].includes(parent)) {
      return path.resolve(targetDir, '..', '..');
    }
    return targetDir;
  }
  return process.cwd();
}

function loadManifest(targetDir) {
  const manifestPath = path.join(targetDir, MANIFEST_FILENAME);
  if (!fs.existsSync(manifestPath)) return null;
  return JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
}

function buildCompanionContent(agentName, bundleName, selectedSkillIds, skillIndex) {
  if (agentName === 'antigravity' || agentName === 'codex' || agentName === 'universal') {
    return fs.readFileSync(SOURCE_AGENTS_MD, 'utf8');
  }
  if (agentName === 'claude') {
    return fs.readFileSync(SOURCE_CLAUDE_MD, 'utf8');
  }

  const skillRows = selectedSkillIds
    .map((id) => {
      const s = skillIndex.get(id);
      const desc = (s?.frontmatter?.description || '').replace(/\s+/g, ' ').slice(0, 140);
      return `- \`${id}\`: ${desc}`;
    })
    .join('\n');

  const body = `# OmniBoost v${OMNIBOOST_VERSION} — Active Engineering Guardrails (${bundleName})

Apply deterministic cognitive scaffolding for every non-trivial task:
1. **Plan First (\`core-01-deep-architect\`)**: Inspect manifests, state assumptions/non-goals/tradeoffs, write \`docs/SPEC.md\`.
2. **Model Before Schema/Code (\`core-02-schematics-logical\`)**: Generate validated SRH/HLD/3NF ERD/failure sequences in \`docs/SCHEMATICS.md\`.
3. **Atomic Implementation (\`core-03-spec-builder\`)**: Edit <= 3 files per build/test cycle; zero stubs; verified package APIs only.
4. **Scientific Debugging (\`core-04-root-debugger\`)**: Reproduce before editing source; isolate root cause; add regression test.
5. **Adversarial Audit (\`core-05-adversarial-qa\`)**: Run \`node cli/verify.mjs\`, linters, and tests; write \`docs/AUDIT_REPORT.md\`.
6. **Session Continuity (\`core-06-state-keeper\`)**: Keep \`PROJECT_STATE.md\` strictly < 120 lines after every phase.

## Active Installed Skills (${selectedSkillIds.length})
${skillRows}
`;

  if (agentName === 'cursor') {
    return `---\ndescription: OmniBoost v${OMNIBOOST_VERSION} Cognitive Scaffolding & Verification Rules (${bundleName})\nalwaysApply: true\n---\n\n${body}`;
  }
  return body;
}

function writeCompanionFile(flags, targetDir, bundleName, selectedSkillIds, skillIndex) {
  const spec = getAgentSpec(flags.agent);
  if (!spec.companionRel) return null;
  const shouldWrite = flags.withAgents || (spec.autoCompanion && !flags.global);
  if (!shouldWrite) return null;

  const wsRoot = resolveWorkspaceRootForCompanion(flags, targetDir);
  const destPath = path.join(wsRoot, spec.companionRel);
  const content = buildCompanionContent(flags.agent, bundleName, selectedSkillIds, skillIndex);
  const srcHash = sha256Text(content);

  if (fs.existsSync(destPath)) {
    const dstHash = sha256File(destPath);
    if (dstHash === srcHash) {
      console.log(`[unchanged] Companion rules already up to date: ${destPath}`);
      return { path: destPath, hash: srcHash };
    }
    if (!flags.force) {
      console.log(`[skip] Companion file already exists at ${destPath} (pass --force to overwrite)`);
      return null;
    }
    if (flags.dryRun) {
      console.log(`  [dry-run:update] ${destPath}`);
      return null;
    }
    fs.writeFileSync(destPath, content, 'utf8');
    console.log(`[updated] Companion file overwritten at ${destPath} (--force)`);
    return { path: destPath, hash: srcHash };
  }

  if (flags.dryRun) {
    console.log(`  [dry-run:create] ${destPath}`);
    return null;
  }
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  fs.writeFileSync(destPath, content, 'utf8');
  console.log(`[created] Companion rules written to ${destPath}`);
  return { path: destPath, hash: srcHash };
}

function commandList(flags) {
  const skillIndex = loadSkillIndex();

  if (flags.category) {
    const matched = [...skillIndex.values()].filter((s) => s.category === flags.category || s.category?.includes(flags.category));
    if (matched.length === 0) {
      throw new Error(`No skills found for category "${flags.category}".`);
    }
    console.log(`\nOmniBoost v${OMNIBOOST_VERSION} — Category "${flags.category}" (${matched.length} skills)`);
    console.log('─'.repeat(96));
    console.log(`${'Skill ID'.padEnd(34)} ${'Lines'.padEnd(9)} ${'Tags'.padEnd(32)} Category`);
    console.log('─'.repeat(96));
    for (const s of matched) {
      const tags = (s.frontmatter.tags || []).slice(0, 4).join(', ');
      console.log(`${s.id.padEnd(34)} ${`${s.lines}/160`.padEnd(9)} ${tags.padEnd(32)} ${s.category}`);
    }
    console.log('─'.repeat(96));
    return;
  }

  console.log(`\nOmniBoost v${OMNIBOOST_VERSION} — Universal Cross-Agent Skill OS (${skillIndex.size} skills across ${CATEGORIES.length} categories)`);
  console.log('─'.repeat(98));
  console.log(`${'Category'.padEnd(26)} ${'Skills'.padEnd(9)} Summary`);
  console.log('─'.repeat(98));
  for (const cat of CATEGORIES) {
    const actual = [...skillIndex.values()].filter((s) => s.category === cat.id).length;
    console.log(`${cat.id.padEnd(26)} ${`${actual}/${cat.expected}`.padEnd(9)} ${cat.summary.slice(0, 61)}`);
  }
  console.log('─'.repeat(98));
  console.log(`\nCurated Role Bundles (${Object.keys(CURATED_BUNDLES).length} bundles — strictly 8–18 active skills each to prevent context bloat):`);
  console.log('─'.repeat(98));
  console.log(`${'Bundle'.padEnd(20)} ${'Active'.padEnd(9)} Focus`);
  console.log('─'.repeat(98));
  for (const [name, def] of Object.entries(CURATED_BUNDLES)) {
    const present = def.skills.filter((id) => skillIndex.has(id)).length;
    console.log(`${name.padEnd(20)} ${String(present).padEnd(9)} ${def.description}`);
  }
  console.log('─'.repeat(98));
  console.log('Tip: Run `node cli/install.mjs search <keyword>` or `node cli/install.mjs list --category 02-github-git-ops`.\n');
}

function commandSearch(flags) {
  const query = flags.positionals.join(' ').trim().toLowerCase();
  if (!query) {
    throw new Error('Usage: node cli/install.mjs search <query>');
  }
  const terms = query.split(/\s+/).filter(Boolean);
  const skillIndex = loadSkillIndex();
  const scored = [];

  for (const s of skillIndex.values()) {
    const hayId = s.id.toLowerCase();
    const hayCat = (s.category || '').toLowerCase();
    const hayTags = (s.frontmatter.tags || []).join(' ').toLowerCase();
    const hayDesc = (s.frontmatter.description || '').toLowerCase();
    let score = 0;
    for (const t of terms) {
      if (hayId.includes(t)) score += 6;
      if (hayTags.includes(t)) score += 4;
      if (hayCat.includes(t)) score += 3;
      if (hayDesc.includes(t)) score += 2;
    }
    if (score > 0) scored.push({ skill: s, score });
  }

  scored.sort((a, b) => b.score - a.score || a.skill.id.localeCompare(b.skill.id));

  console.log(`\nOmniBoost Search — Query: "${query}" (${scored.length} match${scored.length === 1 ? '' : 'es'})`);
  console.log('─'.repeat(100));
  if (scored.length === 0) {
    console.log('No matching skills found. Try broader terms like: postgres, react, docker, seo, rust, pr, oauth.\n');
    return;
  }
  console.log(`${'Skill ID'.padEnd(34)} ${'Category'.padEnd(24)} Tags`);
  console.log('─'.repeat(100));
  for (const { skill } of scored.slice(0, 25)) {
    const tags = (skill.frontmatter.tags || []).join(', ');
    console.log(`${skill.id.padEnd(34)} ${(skill.category || '').padEnd(24)} ${tags}`);
  }
  console.log('─'.repeat(100));
  console.log(`Install any match: node cli/install.mjs add ${scored[0].skill.id} --agent antigravity --workspace\n`);
}

function installSkillSet(flags, selectedSkillIds, bundleLabel) {
  const skillIndex = loadSkillIndex();
  const missingFromLib = selectedSkillIds.filter((id) => !skillIndex.has(id));
  if (missingFromLib.length > 0) {
    throw new Error(`Requested skill(s) not found in skills/ library: ${missingFromLib.join(', ')}`);
  }

  const targetDir = resolveTargetDir(flags, true);
  const existingManifest = loadManifest(targetDir) || {
    version: OMNIBOOST_VERSION,
    managedBy: 'omniboost-antigravity',
    agent: flags.agent,
    skills: {},
  };

  console.log(
    `\nOmniBoost ${flags.dryRun ? '(DRY RUN) ' : ''}— Agent: ${flags.agent} | Selection: ${bundleLabel} (${selectedSkillIds.length} skills)`,
  );
  console.log(`Target skills directory: ${targetDir}`);
  console.log('─'.repeat(88));

  const conflicts = [];
  const plannedOps = [];

  for (const skillId of selectedSkillIds) {
    const srcSkill = skillIndex.get(skillId);
    const relFiles = listRelativeFiles(srcSkill.dir);
    const prevRecord = existingManifest.skills?.[skillId]?.files || {};

    for (const rel of relFiles) {
      const srcFile = path.join(srcSkill.dir, rel);
      const dstFile = path.join(targetDir, skillId, rel);
      const srcHash = sha256File(srcFile);

      if (fs.existsSync(dstFile)) {
        const dstHash = sha256File(dstFile);
        if (dstHash === srcHash) {
          plannedOps.push({ action: 'unchanged', skillId, rel, srcFile, dstFile, hash: srcHash });
          continue;
        }
        const recordedHash = prevRecord[rel];
        const isUserModified = !recordedHash || recordedHash !== dstHash;
        if (isUserModified && !flags.force) {
          conflicts.push(`${skillId}/${rel}`);
          continue;
        }
        plannedOps.push({ action: 'update', skillId, rel, srcFile, dstFile, hash: srcHash });
      } else {
        plannedOps.push({ action: 'create', skillId, rel, srcFile, dstFile, hash: srcHash });
      }
    }
  }

  if (conflicts.length > 0) {
    console.error('SAFE OVERWRITE ABORT: Detected locally modified or unmanaged files:');
    for (const c of conflicts) console.error(`  - ${c}`);
    console.error('\nRe-run with --force to overwrite local modifications, or back up your edits first.\n');
    process.exit(1);
  }

  let created = 0;
  let updated = 0;
  let unchanged = 0;

  const nextManifest = {
    version: OMNIBOOST_VERSION,
    managedBy: 'omniboost-antigravity',
    agent: flags.agent,
    bundle: bundleLabel,
    installedAt: new Date().toISOString(),
    skills: { ...(existingManifest.skills || {}) },
  };

  for (const skillId of selectedSkillIds) {
    const srcSkill = skillIndex.get(skillId);
    nextManifest.skills[skillId] = {
      category: srcSkill.category,
      installedAt: new Date().toISOString(),
      files: {},
    };
  }

  for (const op of plannedOps) {
    nextManifest.skills[op.skillId].files[op.rel] = op.hash;
    if (op.action === 'create') created += 1;
    else if (op.action === 'update') updated += 1;
    else unchanged += 1;

    if (flags.dryRun) {
      if (op.action !== 'unchanged') console.log(`  [dry-run:${op.action}] ${op.skillId}/${op.rel}`);
      continue;
    }
    if (op.action === 'create' || op.action === 'update') {
      fs.mkdirSync(path.dirname(op.dstFile), { recursive: true });
      fs.copyFileSync(op.srcFile, op.dstFile);
    }
  }

  if (!flags.dryRun) {
    fs.mkdirSync(targetDir, { recursive: true });
    fs.writeFileSync(path.join(targetDir, MANIFEST_FILENAME), `${JSON.stringify(nextManifest, null, 2)}\n`, 'utf8');
  }

  console.log(
    `${flags.dryRun ? 'Preview' : 'Installed'} ${selectedSkillIds.length} skills — created: ${created}, updated: ${updated}, unchanged: ${unchanged}.`,
  );

  writeCompanionFile(flags, targetDir, bundleLabel, selectedSkillIds, skillIndex);

  if (!flags.dryRun) {
    console.log(`Manifest written: ${path.join(targetDir, MANIFEST_FILENAME)}\n`);
  } else {
    console.log('Dry run complete; no files were written.\n');
  }
}

function commandInstall(flags) {
  if (flags.agent === 'chatgpt') {
    return commandExport({ ...flags, agent: 'chatgpt' });
  }
  const bundleName = flags.bundle || 'core';
  if (bundleName === 'all') {
    console.log(
      '[INFO] Anti-Bloat Notice: Installing all 200+ skills into a single context degrades model attention. Using curated "fullstack" (18 skills) or pick any of the 25 role bundles (`node cli/install.mjs list`). Pass a specific bundle or use `add <skill-id>` for surgical control.',
    );
    const skillIndex = loadSkillIndex();
    const availableFullstack = CURATED_BUNDLES.fullstack.skills.filter((id) => skillIndex.has(id));
    const fallbackIds = availableFullstack.length >= 6 ? availableFullstack : [...skillIndex.keys()].slice(0, 18);
    return installSkillSet(flags, fallbackIds, 'fullstack (anti-bloat default)');
  }

  const def = CURATED_BUNDLES[bundleName];
  if (!def) {
    throw new Error(`Unknown bundle "${bundleName}". Run \`node cli/install.mjs list\` to see all ${Object.keys(CURATED_BUNDLES).length} curated bundles.`);
  }
  return installSkillSet(flags, def.skills, bundleName);
}

function commandAdd(flags) {
  const requestedIds = flags.positionals.map((s) => s.trim()).filter(Boolean);
  if (requestedIds.length === 0) {
    throw new Error('Usage: node cli/install.mjs add <skill-id...> [--agent <target>] [--workspace|--global|--target <path>]');
  }
  return installSkillSet(flags, requestedIds, `custom-add(${requestedIds.length})`);
}

function buildChatGptInstructions(bundleName, skills) {
  const header = [
    `# OmniBoost v${OMNIBOOST_VERSION} — Custom GPT / Project Instructions (${bundleName})`,
    '',
    'You operate as a disciplined multi-role engineering system using deterministic stage separation and falsifiable verification. Never jump straight to unverified code on multi-file tasks.',
    '',
    '## Operating Modes (Execute Sequentially)',
    '1. **Architect (`core-01-deep-architect`)**: Inspect constraints first. Output explicit assumptions, non-goals, >=2 alternatives with tradeoffs, failure modes & atomic milestones (`docs/SPEC.md`).',
    '2. **Schematic Modeler (`core-02-schematics-logical`)**: Output SRH/SRS, HLD trust-boundary flowchart, 3NF Logical ERD (types + PK/FK/UK + indexes) & happy+failure sequence diagrams (`docs/SCHEMATICS.md`).',
    '3. **Spec Builder (`core-03-spec-builder`)**: Edit <=3 files per verification slice. Zero stubs, zero ellipsis omissions, zero hallucinated library APIs.',
    '4. **Root Debugger (`core-04-root-debugger`)**: Reproduce failure first -> 2-3 falsifiable hypotheses -> isolate root cause -> minimal patch -> permanent regression test.',
    '5. **Adversarial QA (`core-05-adversarial-qa`)**: Assume defects exist. Audit boundaries, RBAC, concurrency, error paths, stubs & tests (`docs/AUDIT_REPORT.md`).',
    '6. **State Keeper (`core-06-state-keeper`)**: Summarize phase state in <120 lines (`PROJECT_STATE.md`) with exact next action.',
    '',
    '## Active Specialist Skills (Consult Uploaded Knowledge Pack Before Coding)',
  ];

  const footer = [
    '',
    '## Hard Anti-Pattern Firewall (Strictly Forbidden)',
    '- Never output placeholder comments, omitted code blocks, empty catch handlers, or unverified package APIs.',
    '- Never weaken tests or skip failure paths to appear complete.',
    '- Always cite exact checks/tests the user should execute and call out missing context explicitly.',
    '- Read the attached knowledge pack file for detailed domain checklists, playbooks, and worked examples.',
  ];

  const budget = CHATGPT_MAX_INSTRUCTION_CHARS - header.join('\n').length - footer.join('\n').length - 40;
  const skillLines = [];
  let used = 0;

  for (const s of skills) {
    const desc = (s.frontmatter.description || '').replace(/\s+/g, ' ').trim();
    const useMatch = desc.match(/Use when[^.]+\./i);
    const shortTrigger = (useMatch ? useMatch[0] : desc).slice(0, 145);
    const line = `- **${s.id}**: ${shortTrigger}`;
    if (used + line.length + 1 <= budget) {
      skillLines.push(line);
      used += line.length + 1;
    }
  }

  return `${[...header, ...skillLines, ...footer].join('\n')}\n`;
}

function buildKnowledgePack(bundleName, skills) {
  const chunks = [
    `# OmniBoost v${OMNIBOOST_VERSION} — Knowledge Pack (${bundleName})`,
    '',
    `Upload this file to your ChatGPT Custom GPT / ChatGPT Project / Claude Project knowledge base alongside the companion instructions file. Contains complete protocols and deep reference playbooks for **${skills.length} curated skills**.`,
    '',
  ];

  for (const s of skills) {
    chunks.push('---', '', `## Skill: ${s.id} (${s.category})`, '', s.body.trim(), '');
    const refDir = path.join(s.dir, 'references');
    if (fs.existsSync(refDir)) {
      for (const f of fs.readdirSync(refDir).filter((n) => n.endsWith('.md')).sort()) {
        const refText = fs.readFileSync(path.join(refDir, f), 'utf8').trim();
        chunks.push(`### Reference: ${s.id}/${f}`, '', refText, '');
      }
    }
  }

  return `${chunks.join('\n')}\n`;
}

function commandExport(flags) {
  const targetPlatform = flags.agent === 'claude-projects' ? 'claude-projects' : 'chatgpt';
  const bundleName = flags.bundle || 'core';
  const def = CURATED_BUNDLES[bundleName];
  if (!def) {
    throw new Error(`Unknown bundle "${bundleName}". Run \`node cli/install.mjs list\` to see valid bundles.`);
  }

  const skillIndex = loadSkillIndex();
  const skills = def.skills.map((id) => skillIndex.get(id)).filter(Boolean);
  if (skills.length === 0) {
    throw new Error(`No skills available on disk for bundle "${bundleName}".`);
  }

  const outDir = path.resolve(flags.out || path.join(REPO_ROOT, 'exports', targetPlatform));
  const instrFile = path.join(
    outDir,
    targetPlatform === 'chatgpt' ? `${bundleName}-instructions.md` : `${bundleName}-claude-instructions.md`,
  );
  const knowledgeFile = path.join(
    outDir,
    targetPlatform === 'chatgpt' ? `${bundleName}-knowledge-pack.md` : `${bundleName}-claude-knowledge.md`,
  );

  const instructions = buildChatGptInstructions(bundleName, skills);
  if (targetPlatform === 'chatgpt' && instructions.length > CHATGPT_MAX_INSTRUCTION_CHARS) {
    throw new Error(
      `ChatGPT instructions exceeded hard limit: ${instructions.length} > ${CHATGPT_MAX_INSTRUCTION_CHARS} chars.`,
    );
  }
  const knowledge = buildKnowledgePack(bundleName, skills);

  if (flags.dryRun) {
    console.log(`\n[dry-run] Would write ${instrFile} (${instructions.length} chars <= ${CHATGPT_MAX_INSTRUCTION_CHARS})`);
    console.log(`[dry-run] Would write ${knowledgeFile} (${knowledge.length} chars)\n`);
    return;
  }

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(instrFile, instructions, 'utf8');
  fs.writeFileSync(knowledgeFile, knowledge, 'utf8');

  console.log(`\nOmniBoost Export (${targetPlatform}) — Bundle: ${bundleName} (${skills.length} skills)`);
  console.log('─'.repeat(88));
  console.log(`[created] Instructions  : ${instrFile} (${instructions.length}/${CHATGPT_MAX_INSTRUCTION_CHARS} chars)`);
  console.log(`[created] Knowledge Pack: ${knowledgeFile} (${Math.round(knowledge.length / 1024)} KB)`);
  console.log('─'.repeat(88));
  console.log('Paste the instructions file into Custom GPT / Project Instructions and upload the knowledge pack.\n');
}

function commandDoctor(flags) {
  const targetDir = resolveTargetDir(flags, false);
  const skillIndex = loadSkillIndex();

  console.log(`\nOmniBoost v${OMNIBOOST_VERSION} Doctor — Auditing ${targetDir}`);
  console.log('─'.repeat(88));

  if (!fs.existsSync(targetDir)) {
    console.error(`ERROR: Target directory does not exist: ${targetDir}`);
    process.exit(1);
  }

  const antigravityCliSkillsDir = path.join(os.homedir(), '.gemini', 'antigravity-cli', 'skills');
  if (fs.existsSync(antigravityCliSkillsDir) && path.resolve(antigravityCliSkillsDir) !== path.resolve(targetDir)) {
    const cliEntries = fs.readdirSync(antigravityCliSkillsDir).filter((n) => !n.startsWith('.'));
    console.log(
      `[INFO] Detected alternate Antigravity CLI skills dir: ${antigravityCliSkillsDir} (${cliEntries.length} item(s)).`,
    );
  }

  let hasErrors = false;
  const manifest = loadManifest(targetDir);
  let managedIds = null;

  if (!manifest) {
    console.log('[WARN] No .omniboost-manifest.json found (auditing all skill directories directly).');
  } else {
    managedIds = Object.keys(manifest.skills || {}).sort();
    const allDirs = fs
      .readdirSync(targetDir, { withFileTypes: true })
      .filter((d) => d.isDirectory() && !d.name.startsWith('.'))
      .map((d) => d.name);
    const customUntouched = allDirs.filter((d) => !managedIds.includes(d));

    console.log(
      `[OK]   Manifest v${manifest.version} (agent: ${manifest.agent || flags.agent}, bundle: ${manifest.bundle || 'custom'}, ${managedIds.length} managed skills)`,
    );
    if (customUntouched.length > 0) {
      console.log(`[INFO] Ignored ${customUntouched.length} unrelated custom user skill(s): ${customUntouched.join(', ')}`);
    }

    let missingCount = 0;
    let modifiedCount = 0;
    let staleCount = 0;

    for (const skillId of managedIds) {
      const filesMap = manifest.skills[skillId]?.files || {};
      const srcSkill = skillIndex.get(skillId);
      for (const [rel, recordedHash] of Object.entries(filesMap)) {
        const installedPath = path.join(targetDir, skillId, rel);
        if (!fs.existsSync(installedPath)) {
          console.error(`[FAIL] Missing managed file: ${skillId}/${rel}`);
          missingCount += 1;
          hasErrors = true;
          continue;
        }
        const currentHash = sha256File(installedPath);
        if (currentHash !== recordedHash) {
          console.log(`[MOD]  User-modified file: ${skillId}/${rel}`);
          modifiedCount += 1;
        }
        if (srcSkill) {
          const sourcePath = path.join(srcSkill.dir, rel);
          if (fs.existsSync(sourcePath) && sha256File(sourcePath) !== recordedHash) {
            console.log(`[STALE] Upstream update available: ${skillId}/${rel}`);
            staleCount += 1;
          }
        }
      }
    }
    console.log(`[INFO] Integrity check — missing: ${missingCount}, modified: ${modifiedCount}, stale: ${staleCount}`);
  }

  // Strictly audit ONLY OmniBoost-managed skills when manifest exists (never fail on unrelated custom user skills)
  const skillReport = validateSkillsDirectory(targetDir, { onlyIds: managedIds });
  if (!skillReport.ok) {
    hasErrors = true;
    for (const err of skillReport.errors) console.error(`[FAIL] ${err}`);
    for (const r of skillReport.results.filter((x) => !x.ok)) {
      console.error(`[FAIL] Skill ${r.id}:`);
      for (const e of r.errors) console.error(`       -> ${e}`);
    }
  } else {
    console.log(`[OK]   Managed skill validation passed (${skillReport.results.length}/${skillReport.results.length} valid, all <= 160 lines).`);
  }

  const overlapReport = analyzeTriggerOverlaps(targetDir, { onlyIds: managedIds });
  if (!overlapReport.ok) {
    hasErrors = true;
    console.error(`[FAIL] Trigger overlap detected (${overlapReport.conflicts.length} conflict(s)):`);
    for (const c of overlapReport.conflicts) console.error(`       -> ${c.skillA} <-> ${c.skillB}: ${c.reason}`);
  } else {
    const peak = overlapReport.pairs.length > 0 ? overlapReport.pairs[0].score.toFixed(4) : '0.0000';
    console.log(`[OK]   Trigger overlap clean (${overlapReport.pairCount} pairs checked, max score: ${peak}).`);
  }

  console.log('─'.repeat(88));
  if (hasErrors) {
    console.error('DOCTOR FAILED: Resolve the issues reported above.\n');
    process.exit(1);
  }
  console.log('DOCTOR PASSED: Installed OmniBoost skills are healthy and verified.\n');
}

function commandUninstall(flags) {
  const targetDir = resolveTargetDir(flags, false);
  const manifestPath = path.join(targetDir, MANIFEST_FILENAME);
  const manifest = loadManifest(targetDir);

  console.log(`\nOmniBoost Uninstall ${flags.dryRun ? '(DRY RUN) ' : ''}— Target: ${targetDir}`);
  console.log('─'.repeat(88));

  if (!manifest) {
    console.error(`ERROR: No ${MANIFEST_FILENAME} found in ${targetDir}. Refusing to guess which skills are OmniBoost-managed.`);
    process.exit(1);
  }

  const managedSkills = Object.keys(manifest.skills || {}).sort();
  const modifiedFiles = [];

  for (const skillId of managedSkills) {
    const filesMap = manifest.skills[skillId]?.files || {};
    for (const [rel, recordedHash] of Object.entries(filesMap)) {
      const dstFile = path.join(targetDir, skillId, rel);
      if (fs.existsSync(dstFile) && sha256File(dstFile) !== recordedHash) {
        modifiedFiles.push(`${skillId}/${rel}`);
      }
    }
  }

  if (modifiedFiles.length > 0 && !flags.force) {
    console.error('SAFE UNINSTALL ABORT: Refusing to delete user-modified skill files without --force:');
    for (const m of modifiedFiles) console.error(`  - ${m}`);
    process.exit(1);
  }

  let removedCount = 0;
  for (const skillId of managedSkills) {
    const skillPath = path.join(targetDir, skillId);
    if (!fs.existsSync(skillPath)) continue;
    if (flags.dryRun) {
      console.log(`  [dry-run:remove] ${skillId}/`);
    } else {
      fs.rmSync(skillPath, { recursive: true, force: true });
      console.log(`  [removed] ${skillId}/`);
    }
    removedCount += 1;
  }

  if (flags.dryRun) {
    console.log(`  [dry-run:remove] ${MANIFEST_FILENAME}`);
    console.log(`\nDry run complete; ${removedCount} OmniBoost skill(s) would be removed.\n`);
    return;
  }

  fs.rmSync(manifestPath, { force: true });
  const remainingCustom = fs.existsSync(targetDir)
    ? fs.readdirSync(targetDir).filter((name) => !name.startsWith('.'))
    : [];

  console.log('─'.repeat(88));
  console.log(
    `PASS: Removed ${removedCount} OmniBoost-managed skill(s) and manifest. Preserved ${remainingCustom.length} custom user item(s).\n`,
  );
}

function main() {
  const [, , subcommand, ...rest] = process.argv;
  if (!subcommand || subcommand === '--help' || subcommand === '-h') {
    printHelp();
    process.exit(0);
  }

  try {
    const flags = parseFlags(rest);
    if (flags.help) {
      printHelp();
      process.exit(0);
    }

    if (subcommand === 'list') commandList(flags);
    else if (subcommand === 'search') commandSearch(flags);
    else if (subcommand === 'add') commandAdd(flags);
    else if (subcommand === 'install') commandInstall(flags);
    else if (subcommand === 'export') commandExport(flags);
    else if (subcommand === 'doctor') commandDoctor(flags);
    else if (subcommand === 'uninstall') commandUninstall(flags);
    else throw new Error(`Unknown command "${subcommand}". Expected: list, search, add, install, export, doctor, or uninstall.`);
  } catch (err) {
    console.error(`ERROR: ${err.message}`);
    process.exit(1);
  }
}

main();
