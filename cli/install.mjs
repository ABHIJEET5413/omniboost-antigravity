#!/usr/bin/env node
/**
 * OmniBoost Zero-Dependency CLI Installer, Bundler, Doctor & Uninstaller
 * Pure Node.js 20+ ESM — zero external npm dependencies.
 *
 * Commands:
 *   node cli/install.mjs list
 *   node cli/install.mjs install --workspace|--global [--compat-antigravity] [--target <path>] --bundle <name> [--with-agents] [--dry-run] [--force]
 *   node cli/install.mjs doctor [--workspace|--global|--compat-antigravity|--target <path>]
 *   node cli/install.mjs uninstall [--workspace|--global|--compat-antigravity|--target <path>] [--dry-run] [--force]
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { countLines, validateSkillsDirectory } from '../scripts/validate-skills.mjs';
import { analyzeTriggerOverlaps } from '../scripts/check-trigger-overlap.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const SOURCE_SKILLS_DIR = path.join(REPO_ROOT, '.agents', 'skills');
const SOURCE_AGENTS_MD = path.join(REPO_ROOT, 'AGENTS.md');
const MANIFEST_FILENAME = '.omniboost-manifest.json';
const CLI_VERSION = '1.0.0';

const CORE_SKILLS = [
  'core-01-deep-architect',
  'core-02-schematics-logical',
  'core-03-spec-builder',
  'core-04-root-debugger',
  'core-05-adversarial-qa',
  'core-06-state-keeper',
];

const DOMAIN_SKILLS = {
  fullstack: 'domain-fullstack',
  ml: 'domain-ml-training',
  gamedev: 'domain-gamedev',
  devops: 'domain-systems-devops',
  mobile: 'domain-mobile-desktop',
  data: 'domain-data-security',
};

const BUNDLES = {
  core: [...CORE_SKILLS],
  fullstack: [...CORE_SKILLS, DOMAIN_SKILLS.fullstack],
  ml: [...CORE_SKILLS, DOMAIN_SKILLS.ml],
  gamedev: [...CORE_SKILLS, DOMAIN_SKILLS.gamedev],
  devops: [...CORE_SKILLS, DOMAIN_SKILLS.devops],
  mobile: [...CORE_SKILLS, DOMAIN_SKILLS.mobile],
  data: [...CORE_SKILLS, DOMAIN_SKILLS.data],
  all: [...CORE_SKILLS, ...Object.values(DOMAIN_SKILLS)],
};

function printHelp() {
  console.log(`
OmniBoost CLI v${CLI_VERSION} — Google Antigravity Skill Suite Installer

Usage:
  node cli/install.mjs list
  node cli/install.mjs install [scope] --bundle <name> [--with-agents] [--dry-run] [--force]
  node cli/install.mjs doctor [scope]
  node cli/install.mjs uninstall [scope] [--dry-run] [--force]

Scopes:
  --workspace              Install to ./.agents/skills/ (workspace scope)
  --global                 Install to ~/.gemini/config/skills/ (global scope)
  --compat-antigravity     Install to ~/.gemini/antigravity/skills/ (legacy global scope)
  --target <path>          Explicit target skills directory (overrides scope flags)

Bundles (domain bundles automatically include all 6 Tier 1 core-* skills):
  core | fullstack | ml | gamedev | devops | mobile | data | all

Options & Safety Flags:
  --with-agents            Safely copy AGENTS.md into the target workspace if not already present
  --dry-run                Preview all file operations without modifying disk
  --force                  Allow overwriting or removing user-modified skill files
  -h, --help               Show this help message
`);
}

function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function listRelativeFiles(rootDir) {
  const results = [];
  function walk(current) {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.isFile()) {
        results.push(path.relative(rootDir, full).replace(/\\/g, '/'));
      }
    }
  }
  walk(rootDir);
  return results.sort();
}

function parseFlags(args) {
  const flags = {
    workspace: false,
    global: false,
    compatAntigravity: false,
    target: null,
    bundle: null,
    withAgents: false,
    dryRun: false,
    force: false,
    help: false,
  };

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '--workspace') flags.workspace = true;
    else if (arg === '--global') flags.global = true;
    else if (arg === '--compat-antigravity') flags.compatAntigravity = true;
    else if (arg === '--with-agents') flags.withAgents = true;
    else if (arg === '--dry-run') flags.dryRun = true;
    else if (arg === '--force') flags.force = true;
    else if (arg === '--help' || arg === '-h') flags.help = true;
    else if (arg === '--target') {
      if (!args[i + 1]) throw new Error('Missing value for --target <path>.');
      flags.target = args[i + 1];
      i += 1;
    } else if (arg === '--bundle') {
      if (!args[i + 1]) throw new Error('Missing value for --bundle <name>.');
      flags.bundle = args[i + 1].toLowerCase();
      i += 1;
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }
  return flags;
}

function resolveTargetDir(flags, requireExplicitForInstall = false) {
  if (flags.target) {
    return path.resolve(flags.target);
  }
  if (flags.workspace && (flags.global || flags.compatAntigravity)) {
    throw new Error('Specify either --workspace OR --global/--compat-antigravity (not both).');
  }
  if (flags.workspace) {
    return path.resolve(process.cwd(), '.agents', 'skills');
  }
  if (flags.compatAntigravity) {
    return path.join(os.homedir(), '.gemini', 'antigravity', 'skills');
  }
  if (flags.global) {
    return path.join(os.homedir(), '.gemini', 'config', 'skills');
  }
  if (requireExplicitForInstall) {
    throw new Error('Specify installation target: --workspace, --global, --compat-antigravity, or --target <path>.');
  }
  // Default lookup for doctor/uninstall: prefer workspace if manifest exists, else global
  const wsDir = path.resolve(process.cwd(), '.agents', 'skills');
  if (fs.existsSync(path.join(wsDir, MANIFEST_FILENAME))) return wsDir;
  return path.join(os.homedir(), '.gemini', 'config', 'skills');
}

function loadManifest(targetDir) {
  const manifestPath = path.join(targetDir, MANIFEST_FILENAME);
  if (!fs.existsSync(manifestPath)) return null;
  return JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
}

function commandList() {
  const allSkills = BUNDLES.all;
  console.log(`\nOmniBoost Skill Catalog (v${CLI_VERSION}) — Source: ${SOURCE_SKILLS_DIR}`);
  console.log('─'.repeat(94));
  console.log(
    `${'Tier'.padEnd(10)} ${'Skill ID'.padEnd(28)} ${'SKILL.md Lines'.padEnd(16)} ${'Refs/Ex'.padEnd(10)} Bundles`,
  );
  console.log('─'.repeat(94));

  for (const skillId of allSkills) {
    const tier = skillId.startsWith('core-') ? 'Tier 1' : 'Tier 2';
    const skillDir = path.join(SOURCE_SKILLS_DIR, skillId);
    const skillMd = path.join(skillDir, 'SKILL.md');
    const lines = fs.existsSync(skillMd) ? countLines(fs.readFileSync(skillMd, 'utf8')) : 0;
    const refs = fs.existsSync(path.join(skillDir, 'references'))
      ? fs.readdirSync(path.join(skillDir, 'references')).length
      : 0;
    const exs = fs.existsSync(path.join(skillDir, 'examples'))
      ? fs.readdirSync(path.join(skillDir, 'examples')).length
      : 0;

    const memberBundles = Object.entries(BUNDLES)
      .filter(([, list]) => list.includes(skillId))
      .map(([name]) => name)
      .join(', ');

    console.log(
      `${tier.padEnd(10)} ${skillId.padEnd(28)} ${`${lines}/160`.padEnd(16)} ${`${refs}/${exs}`.padEnd(10)} ${memberBundles}`,
    );
  }
  console.log('─'.repeat(94));
  console.log(`Available bundles: ${Object.keys(BUNDLES).join(', ')} (all domain bundles auto-include all 6 core-* skills).\n`);
}

function commandInstall(flags) {
  const bundleName = flags.bundle || 'all';
  if (!BUNDLES[bundleName]) {
    throw new Error(`Unknown bundle "${bundleName}". Valid bundles: ${Object.keys(BUNDLES).join(', ')}`);
  }

  const targetDir = resolveTargetDir(flags, true);
  const selectedSkills = BUNDLES[bundleName];
  const existingManifest = loadManifest(targetDir) || {
    version: CLI_VERSION,
    managedBy: 'omniboost-antigravity',
    skills: {},
  };

  console.log(
    `\nOmniBoost Install ${flags.dryRun ? '(DRY RUN) ' : ''}— Bundle: ${bundleName} (${selectedSkills.length} skills)`,
  );
  console.log(`Target directory: ${targetDir}`);
  console.log('─'.repeat(84));

  const conflicts = [];
  const plannedOps = [];

  for (const skillId of selectedSkills) {
    const srcSkillDir = path.join(SOURCE_SKILLS_DIR, skillId);
    if (!fs.existsSync(srcSkillDir)) {
      throw new Error(`Missing source skill directory: ${srcSkillDir}`);
    }
    const relFiles = listRelativeFiles(srcSkillDir);
    const prevRecord = existingManifest.skills?.[skillId]?.files || {};

    for (const rel of relFiles) {
      const srcFile = path.join(srcSkillDir, rel);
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
    version: CLI_VERSION,
    managedBy: 'omniboost-antigravity',
    bundle: bundleName,
    installedAt: new Date().toISOString(),
    skills: { ...(existingManifest.skills || {}) },
  };

  for (const skillId of selectedSkills) {
    nextManifest.skills[skillId] = {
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
      if (op.action !== 'unchanged') {
        console.log(`  [dry-run:${op.action}] ${op.skillId}/${op.rel}`);
      }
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
    `${flags.dryRun ? 'Preview' : 'Installed'} ${selectedSkills.length} skills — created: ${created}, updated: ${updated}, unchanged: ${unchanged}.`,
  );

  if (flags.withAgents) {
    installAgentsOrchestrator(flags, targetDir);
  }

  if (!flags.dryRun) {
    console.log(`Manifest written: ${path.join(targetDir, MANIFEST_FILENAME)}\n`);
  } else {
    console.log('Dry run complete; no files were written.\n');
  }
}

function resolveAgentsDestination(flags, targetDir) {
  if (flags.target) {
    const base = path.basename(targetDir);
    const parent = path.basename(path.dirname(targetDir));
    if (base === 'skills' && parent === '.agents') {
      return path.resolve(targetDir, '..', '..', 'AGENTS.md');
    }
    return path.resolve(targetDir, 'AGENTS.md');
  }
  return path.resolve(process.cwd(), 'AGENTS.md');
}

function installAgentsOrchestrator(flags, targetDir) {
  if (!fs.existsSync(SOURCE_AGENTS_MD)) {
    throw new Error(`Missing source AGENTS.md at ${SOURCE_AGENTS_MD}`);
  }
  const destPath = resolveAgentsDestination(flags, targetDir);
  const srcHash = sha256File(SOURCE_AGENTS_MD);

  if (fs.existsSync(destPath)) {
    const dstHash = sha256File(destPath);
    if (dstHash === srcHash) {
      console.log(`[unchanged] AGENTS.md already up to date at ${destPath}`);
      return;
    }
    if (!flags.force) {
      console.log(`[skip] AGENTS.md already exists at ${destPath} (pass --force to overwrite)`);
      return;
    }
    if (flags.dryRun) {
      console.log(`  [dry-run:update] ${destPath}`);
      return;
    }
    fs.copyFileSync(SOURCE_AGENTS_MD, destPath);
    console.log(`[updated] AGENTS.md overwritten at ${destPath} (--force)`);
    return;
  }

  if (flags.dryRun) {
    console.log(`  [dry-run:create] ${destPath}`);
    return;
  }
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  fs.copyFileSync(SOURCE_AGENTS_MD, destPath);
  console.log(`[created] AGENTS.md copied to ${destPath}`);
}

function commandDoctor(flags) {
  const targetDir = resolveTargetDir(flags, false);
  console.log(`\nOmniBoost Doctor — Auditing ${targetDir}`);
  console.log('─'.repeat(84));

  if (!fs.existsSync(targetDir)) {
    console.error(`ERROR: Target directory does not exist: ${targetDir}`);
    process.exit(1);
  }

  const antigravityCliSkillsDir = path.join(os.homedir(), '.gemini', 'antigravity-cli', 'skills');
  if (fs.existsSync(antigravityCliSkillsDir) && path.resolve(antigravityCliSkillsDir) !== path.resolve(targetDir)) {
    const cliEntries = fs.readdirSync(antigravityCliSkillsDir).filter((n) => !n.startsWith('.'));
    console.log(
      `[INFO] Detected alternate Antigravity CLI skills dir: ${antigravityCliSkillsDir} (${cliEntries.length} item(s)); primary global scope is ~/.gemini/config/skills/.`,
    );
  }

  let hasErrors = false;
  const manifest = loadManifest(targetDir);

  if (!manifest) {
    console.log('[WARN] No .omniboost-manifest.json found (auditing directory structure & skills directly).');
  } else {
    const managedNames = Object.keys(manifest.skills || {}).sort();
    console.log(`[OK]   Manifest found (v${manifest.version}, bundle: ${manifest.bundle || 'custom'}, ${managedNames.length} managed skills)`);

    let modifiedCount = 0;
    let missingCount = 0;
    let staleCount = 0;

    for (const skillId of managedNames) {
      const filesMap = manifest.skills[skillId]?.files || {};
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
        const sourcePath = path.join(SOURCE_SKILLS_DIR, skillId, rel);
        if (fs.existsSync(sourcePath) && sha256File(sourcePath) !== recordedHash) {
          console.log(`[STALE] Upstream update available: ${skillId}/${rel}`);
          staleCount += 1;
        }
      }
    }
    console.log(`[INFO] Integrity check — missing: ${missingCount}, modified: ${modifiedCount}, stale: ${staleCount}`);
  }

  // 2. Run skill structural & frontmatter validation
  const skillReport = validateSkillsDirectory(targetDir);
  if (!skillReport.ok) {
    hasErrors = true;
    for (const err of skillReport.errors) console.error(`[FAIL] ${err}`);
    for (const r of skillReport.results.filter((x) => !x.ok)) {
      console.error(`[FAIL] Skill ${r.folder}:`);
      for (const e of r.errors) console.error(`       -> ${e}`);
    }
  } else {
    console.log(`[OK]   Skill validation passed (${skillReport.results.length}/${skillReport.results.length} valid, all <= 160 lines).`);
  }

  // 3. Run trigger-overlap diagnostics
  const overlapReport = analyzeTriggerOverlaps(targetDir);
  if (!overlapReport.ok) {
    hasErrors = true;
    console.error(`[FAIL] Trigger overlap detected (${overlapReport.conflicts.length} conflict(s)):`);
    for (const c of overlapReport.conflicts) {
      console.error(`       -> ${c.skillA} <-> ${c.skillB}: ${c.reason}`);
    }
  } else {
    const peak = overlapReport.pairs.length > 0 ? overlapReport.pairs[0].score.toFixed(4) : '0.0000';
    console.log(`[OK]   Trigger overlap clean (${overlapReport.pairCount} pairs checked, max score: ${peak}).`);
  }

  console.log('─'.repeat(84));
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
  console.log('─'.repeat(84));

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
    console.log(`\nDry run complete; ${removedCount} OmniBoost skill(s) would be removed (custom skills untouched).\n`);
    return;
  }

  fs.rmSync(manifestPath, { force: true });
  const remainingCustom = fs.existsSync(targetDir)
    ? fs.readdirSync(targetDir).filter((name) => !name.startsWith('.'))
    : [];

  console.log('─'.repeat(84));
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

    if (subcommand === 'list') {
      commandList();
    } else if (subcommand === 'install') {
      commandInstall(flags);
    } else if (subcommand === 'doctor') {
      commandDoctor(flags);
    } else if (subcommand === 'uninstall') {
      commandUninstall(flags);
    } else {
      throw new Error(`Unknown command "${subcommand}". Expected: list, install, doctor, or uninstall.`);
    }
  } catch (err) {
    console.error(`ERROR: ${err.message}`);
    process.exit(1);
  }
}

main();
