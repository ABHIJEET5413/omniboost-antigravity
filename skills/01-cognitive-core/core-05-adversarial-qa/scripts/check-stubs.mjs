#!/usr/bin/env node
/**
 * OmniBoost Stub, Placeholder & Secret Scanner
 * Pure Node.js 20+ ESM — zero external npm dependencies.
 *
 * Recursively scans a target directory (defaulting to CWD, excluding .git and
 * node_modules) for lazy AI artifacts and hardcoded credentials:
 *  - Unresolved stub comment markers
 *  - Ellipsis code omission placeholders
 *  - Stubbed Python/JS unimplemented bodies
 *  - Empty exception catch blocks (single-line and multi-line)
 *  - Common hardcoded API keys, tokens, and PEM private keys
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const IGNORED_DIRS = new Set(['.git', 'node_modules', '.next', 'dist', 'build', '.venv', '__pycache__']);
const BINARY_EXTS = new Set([
  '.pdf', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.ico', '.zip', '.tar',
  '.gz', '.7z', '.woff', '.woff2', '.ttf', '.eot', '.exe', '.dll', '.so', '.dylib',
  '.mp3', '.mp4', '.mov', '.avi', '.pyc', '.class', '.jar', '.wasm', '.sqlite', '.db',
]);

// Construct patterns safely so this scanner audits itself with zero false positives.
const MARKER_TODO = 'TO' + 'DO';
const MARKER_FIXME = 'FIX' + 'ME';
const MARKER_ELLIPSIS_EXISTING = '\\.\\.\\.\\s*existing\\s+code\\s*\\.\\.\\.';
const MARKER_ELLIPSIS_REST = '\\.\\.\\.\\s*rest\\s+of\\b';
const MARKER_PASS_IMPL = '\\bpass\\s*#\\s*implement\\b';

const CODE_STUB_RULES = [
  {
    id: 'stub-comment-marker',
    label: 'Unresolved stub comment marker',
    regex: new RegExp(`(?:\\/\\/|#|\\/\\*|<!--|--)[\\t ]*(?:${MARKER_TODO}|${MARKER_FIXME})\\b`, 'i'),
  },
  {
    id: 'ellipsis-existing-code',
    label: 'Lazy ellipsis existing-code omission placeholder',
    regex: new RegExp(MARKER_ELLIPSIS_EXISTING, 'i'),
  },
  {
    id: 'ellipsis-rest-of',
    label: 'Lazy ellipsis rest-of-code omission placeholder',
    regex: new RegExp(MARKER_ELLIPSIS_REST, 'i'),
  },
  {
    id: 'python-pass-implement',
    label: 'Unimplemented Python pass-implement stub',
    regex: new RegExp(MARKER_PASS_IMPL, 'i'),
  },
  {
    id: 'not-implemented-throw',
    label: 'Unimplemented function error stub',
    regex: /\b(?:raise\s+NotImplementedError\b|throw\s+new\s+Error\(\s*['"`]\s*not\s+implemented\b)/i,
  },
];

const EMPTY_CATCH_MULTILINE_RE = /\bcatch\s*(?:\([^)]*\))?\s*\{\s*(?:\/\/[^\n]*\n\s*|\/\*[\s\S]*?\*\/\s*)*\}/g;

const SECRET_RULES = [
  { id: 'secret-aws-access-key', label: 'Hardcoded AWS Access Key ID', regex: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/ },
  { id: 'secret-openai-stripe', label: 'Hardcoded OpenAI/Stripe secret key', regex: /\b(?:sk-(?:proj-|live-|test-)?[A-Za-z0-9_-]{20,}|sk_(?:live|test)_[A-Za-z0-9]{16,})\b/ },
  { id: 'secret-github-pat', label: 'Hardcoded GitHub Personal Access Token', regex: /\b(?:ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/ },
  { id: 'secret-google-api', label: 'Hardcoded Google API Key', regex: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  { id: 'secret-slack-token', label: 'Hardcoded Slack API Token', regex: /\bxox[baprs]-[0-9A-Za-z-]{12,}\b/ },
  {
    id: 'secret-private-key-pem',
    label: 'Hardcoded PEM private key material',
    regex: new RegExp('-----BEGIN\\s+(?:RSA\\s+|EC\\s+|OPENSSH\\s+|DSA\\s+)?PRI' + 'VATE\\s+KEY-----'),
  },
];

const MD_PROSE_STUB_RULES = [
  {
    id: 'md-unresolved-stub',
    label: 'Unresolved draft stub in Markdown prose',
    regex: new RegExp(`^(?:\\s*[-*]?\\s*(?:${MARKER_TODO}|${MARKER_FIXME}):|\\s*<!--\\s*(?:${MARKER_TODO}|${MARKER_FIXME})|\\s*\\[(?:${MARKER_TODO}|${MARKER_FIXME}|TB` + `D|INSERT\\s+[^\\]]+)\\])`, 'i'),
  },
];

function collectFiles(targetPath) {
  const abs = path.resolve(targetPath);
  if (!fs.existsSync(abs)) {
    throw new Error(`Target path does not exist: ${abs}`);
  }
  const stat = fs.statSync(abs);
  if (stat.isFile()) return [abs];

  const files = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (IGNORED_DIRS.has(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (!BINARY_EXTS.has(ext)) {
          files.push(full);
        }
      }
    }
  }
  walk(abs);
  return files.sort();
}

function lineNumberAtOffset(text, offset) {
  let line = 1;
  for (let i = 0; i < offset; i += 1) {
    if (text.charCodeAt(i) === 10) line += 1;
  }
  return line;
}

function scanCodeChunk(text, baseLineOffset, filePath, violations) {
  const lines = text.split('\n');
  for (let idx = 0; idx < lines.length; idx += 1) {
    const line = lines[idx];
    const lineNum = baseLineOffset + idx;
    for (const rule of [...CODE_STUB_RULES, ...SECRET_RULES]) {
      if (rule.regex.test(line)) {
        violations.push({
          file: filePath,
          line: lineNum,
          rule: rule.id,
          message: rule.label,
          snippet: line.trim().slice(0, 120),
        });
      }
    }
  }

  EMPTY_CATCH_MULTILINE_RE.lastIndex = 0;
  let catchMatch;
  while ((catchMatch = EMPTY_CATCH_MULTILINE_RE.exec(text)) !== null) {
    const relLine = lineNumberAtOffset(text, catchMatch.index);
    violations.push({
      file: filePath,
      line: baseLineOffset + relLine - 1,
      rule: 'empty-catch-block',
      message: 'Empty exception catch block silently swallows errors',
      snippet: catchMatch[0].replace(/\s+/g, ' ').trim().slice(0, 120),
    });
  }
}

function scanMarkdownFile(content, filePath, violations) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  let inFence = false;
  let fenceChar = '';
  let fenceLang = '';
  let fenceStartLine = 0;
  let fenceBuffer = [];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const lineNum = i + 1;

    // Secrets are ALWAYS scanned everywhere in Markdown (prose and code blocks)
    for (const secretRule of SECRET_RULES) {
      if (secretRule.regex.test(line)) {
        violations.push({
          file: filePath,
          line: lineNum,
          rule: secretRule.id,
          message: secretRule.label,
          snippet: line.trim().slice(0, 120),
        });
      }
    }

    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})\s*([A-Za-z0-9_-]*)/);
    if (fenceMatch) {
      const char = fenceMatch[1][0];
      if (!inFence) {
        inFence = true;
        fenceChar = char;
        fenceLang = (fenceMatch[2] || '').toLowerCase();
        fenceStartLine = lineNum + 1;
        fenceBuffer = [];
        continue;
      }
      if (char === fenceChar) {
        // Scan non-markdown/non-text code fences strictly as executable code
        const skipCodeScan = ['markdown', 'md', 'text', 'txt', 'mermaid', ''].includes(fenceLang);
        if (!skipCodeScan && fenceBuffer.length > 0) {
          const codeText = fenceBuffer.join('\n');
          // Avoid duplicating secret findings already caught line-by-line above
          const blockViolations = [];
          scanCodeChunk(codeText, fenceStartLine, filePath, blockViolations);
          for (const v of blockViolations) {
            if (!v.rule.startsWith('secret-')) violations.push(v);
          }
        }
        inFence = false;
        fenceChar = '';
        fenceLang = '';
        fenceBuffer = [];
        continue;
      }
    }

    if (inFence) {
      fenceBuffer.push(line);
    } else {
      for (const proseRule of MD_PROSE_STUB_RULES) {
        if (proseRule.regex.test(line)) {
          violations.push({
            file: filePath,
            line: lineNum,
            rule: proseRule.id,
            message: proseRule.label,
            snippet: line.trim().slice(0, 120),
          });
        }
      }
    }
  }
}

export function scanStubsAndSecrets(targetPath) {
  const files = collectFiles(targetPath);
  const violations = [];

  for (const filePath of files) {
    const content = fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n');
    const ext = path.extname(filePath).toLowerCase();
    if (ext === '.md' || ext === '.mdx') {
      scanMarkdownFile(content, filePath, violations);
    } else {
      scanCodeChunk(content, 1, filePath, violations);
    }
  }

  return {
    ok: violations.length === 0,
    targetPath: path.resolve(targetPath),
    filesScanned: files.length,
    violations,
  };
}

function parseCliArgs(argv) {
  let targetPath = process.cwd();
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--path' && argv[i + 1]) {
      targetPath = path.resolve(argv[i + 1]);
      i += 1;
    } else if (argv[i] === '--help' || argv[i] === '-h') {
      console.log('Usage: node scripts/check-stubs.mjs [--path <dir-or-file>]');
      process.exit(0);
    }
  }
  return { targetPath };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const { targetPath } = parseCliArgs(process.argv.slice(2));
  const report = scanStubsAndSecrets(targetPath);

  console.log(`\nOmniBoost Stub & Secret Scanner — Scanned ${report.filesScanned} files in ${report.targetPath}`);
  console.log('─'.repeat(84));

  if (report.violations.length > 0) {
    for (const v of report.violations) {
      const rel = path.relative(process.cwd(), v.file).replace(/\\/g, '/');
      console.error(`[FAIL] ${rel}:${v.line} (${v.rule}) — ${v.message}`);
      console.error(`       ${v.snippet}`);
    }
    console.log('─'.repeat(84));
    console.error(`FAIL: ${report.violations.length} violation(s) found.\n`);
    process.exit(1);
  }

  console.log(`PASS: 0 stub artifacts, 0 empty catches, and 0 hardcoded secrets across ${report.filesScanned} files.\n`);
  process.exit(0);
}
