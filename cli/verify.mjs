#!/usr/bin/env node
/**
 * OmniBoost Portable Verification CLI (`cli/verify.mjs`)
 * Pure Node.js 20+ ESM — zero external npm dependencies, zero external file imports.
 *
 * Designed to run inside ANY external repository (via workspace install, global install,
 * or direct invocation) to mechanically verify:
 *   1. Every fenced ```mermaid block across Markdown files (syntax, balance, ERD tokens)
 *   2. Stub comments, ellipsis omissions, empty catch blocks, and hardcoded secret leaks
 *
 * Usage:
 *   node cli/verify.mjs [--path <dir-or-file>] [--diagrams-only] [--stubs-only]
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

// Safe pattern construction so this verifier scans itself with zero false positives.
const MARKER_TODO = 'TO' + 'DO';
const MARKER_FIXME = 'FIX' + 'ME';

const CODE_STUB_RULES = [
  {
    id: 'stub-comment-marker',
    label: 'Unresolved stub comment marker',
    regex: new RegExp(`(?:\\/\\/|#|\\/\\*|<!--|--)[\\t ]*(?:${MARKER_TODO}|${MARKER_FIXME})\\b`, 'i'),
  },
  {
    id: 'ellipsis-existing-code',
    label: 'Lazy ellipsis existing-code omission placeholder',
    regex: new RegExp('\\.\\.\\.\\s*existing\\s+code\\s*\\.\\.\\.', 'i'),
  },
  {
    id: 'ellipsis-rest-of',
    label: 'Lazy ellipsis rest-of-code omission placeholder',
    regex: new RegExp('\\.\\.\\.\\s*rest\\s+of\\b', 'i'),
  },
  {
    id: 'python-pass-implement',
    label: 'Unimplemented Python pass-implement stub',
    regex: new RegExp('\\bpass\\s*#\\s*implement\\b', 'i'),
  },
  {
    id: 'not-implemented-throw',
    label: 'Unimplemented function error stub',
    regex: /\b(?:raise\s+NotImplementedError\b|throw\s+new\s+Error\(\s*['"`]\s*not\s+implemented\b)/i,
  },
];

const EMPTY_CATCH_RE = /\bcatch\s*(?:\([^)]*\))?\s*\{\s*(?:\/\/[^\n]*\n\s*|\/\*[\s\S]*?\*\/\s*)*\}/g;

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

const SUPPORTED_HEADERS = [
  { type: 'flowchart', regex: /^flowchart\s+(?:TB|TD|BT|RL|LR)\s*$/ },
  { type: 'graph', regex: /^graph\s+(?:TB|TD|BT|RL|LR)\s*$/ },
  { type: 'erDiagram', regex: /^erDiagram\s*$/ },
  { type: 'sequenceDiagram', regex: /^sequenceDiagram\s*$/ },
  { type: 'stateDiagram-v2', regex: /^stateDiagram(?:-v2)?\s*$/ },
  { type: 'classDiagram', regex: /^classDiagram\s*$/ },
];

const ERD_LEFT_CARD = '(?:\\|\\||\\|o|o\\||\\}\\||\\}o|\\|\\{|o\\{)';
const ERD_RIGHT_CARD = '(?:\\|\\||o\\||\\|o|\\|\\{|o\\{|\\}\\||\\}o)';
const ERD_REL_RE = new RegExp(
  `^[A-Za-z_][A-Za-z0-9_-]*\\s+${ERD_LEFT_CARD}(?:--|\\.{2})${ERD_RIGHT_CARD}\\s+[A-Za-z_][A-Za-z0-9_-]*\\s*:\\s*.+$`,
);
const ERD_ATTR_RE = /^[A-Za-z_][A-Za-z0-9_<>()[\],-]*\s+[A-Za-z_][A-Za-z0-9_-]*(?:\s+(?:PK|FK|UK)(?:\s*,\s*(?:PK|FK|UK))*)?(?:\s+"[^"]*")?\s*$/;
const FORBIDDEN_HTML_RE = /<(?:script|iframe|div|span|style|img|table|tr|td)\b/i;

function collectFiles(targetPath, onlyMarkdown = false) {
  const abs = path.resolve(targetPath);
  if (!fs.existsSync(abs)) throw new Error(`Target path does not exist: ${abs}`);
  const stat = fs.statSync(abs);
  if (stat.isFile()) {
    if (onlyMarkdown) return abs.toLowerCase().endsWith('.md') ? [abs] : [];
    return [abs];
  }
  const files = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (IGNORED_DIRS.has(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (onlyMarkdown) {
          if (ext === '.md') files.push(full);
        } else if (!BINARY_EXTS.has(ext)) {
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

function scanCodeChunk(text, baseLine, filePath, violations) {
  const lines = text.split('\n');
  for (let idx = 0; idx < lines.length; idx += 1) {
    const line = lines[idx];
    for (const rule of [...CODE_STUB_RULES, ...SECRET_RULES]) {
      if (rule.regex.test(line)) {
        violations.push({ file: filePath, line: baseLine + idx, rule: rule.id, message: rule.label, snippet: line.trim().slice(0, 120) });
      }
    }
  }
  EMPTY_CATCH_RE.lastIndex = 0;
  let m;
  while ((m = EMPTY_CATCH_RE.exec(text)) !== null) {
    violations.push({
      file: filePath,
      line: baseLine + lineNumberAtOffset(text, m.index) - 1,
      rule: 'empty-catch-block',
      message: 'Empty exception catch block silently swallows errors',
      snippet: m[0].replace(/\s+/g, ' ').trim().slice(0, 120),
    });
  }
}

export function runPortableStubCheck(targetPath) {
  const files = collectFiles(targetPath, false);
  const violations = [];
  for (const filePath of files) {
    const content = fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n');
    const ext = path.extname(filePath).toLowerCase();
    if (ext === '.md' || ext === '.mdx') {
      const lines = content.split('\n');
      let inFence = false;
      let fenceChar = '';
      let fenceLang = '';
      let fenceStartLine = 0;
      let fenceBuf = [];
      for (let i = 0; i < lines.length; i += 1) {
        const line = lines[i];
        const lineNum = i + 1;
        for (const sRule of SECRET_RULES) {
          if (sRule.regex.test(line)) {
            violations.push({ file: filePath, line: lineNum, rule: sRule.id, message: sRule.label, snippet: line.trim().slice(0, 120) });
          }
        }
        const fm = line.match(/^\s*(`{3,}|~{3,})\s*([A-Za-z0-9_-]*)/);
        if (fm) {
          const ch = fm[1][0];
          if (!inFence) {
            inFence = true;
            fenceChar = ch;
            fenceLang = (fm[2] || '').toLowerCase();
            fenceStartLine = lineNum + 1;
            fenceBuf = [];
            continue;
          }
          if (ch === fenceChar) {
            if (!['markdown', 'md', 'text', 'txt', 'mermaid', ''].includes(fenceLang) && fenceBuf.length > 0) {
              const blockV = [];
              scanCodeChunk(fenceBuf.join('\n'), fenceStartLine, filePath, blockV);
              for (const v of blockV) {
                if (!v.rule.startsWith('secret-')) violations.push(v);
              }
            }
            inFence = false;
            fenceBuf = [];
            continue;
          }
        }
        if (inFence) {
          fenceBuf.push(line);
        } else {
          for (const pRule of MD_PROSE_STUB_RULES) {
            if (pRule.regex.test(line)) {
              violations.push({ file: filePath, line: lineNum, rule: pRule.id, message: pRule.label, snippet: line.trim().slice(0, 120) });
            }
          }
        }
      }
    } else {
      scanCodeChunk(content, 1, filePath, violations);
    }
  }
  return { ok: violations.length === 0, filesScanned: files.length, violations };
}

function extractMermaidBlocks(content) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let inMermaid = false;
  let outerLen = 0;
  let inOther = false;
  let otherLen = 0;
  let startLine = 0;
  let buf = [];
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const fm = line.match(/^\s*(`{3,})\s*([A-Za-z0-9_-]*)/);
    if (inMermaid) {
      if (fm && fm[1].length >= outerLen && fm[2] === '') {
        blocks.push({ startLine, code: buf.join('\n') });
        inMermaid = false;
        buf = [];
      } else {
        buf.push(line);
      }
      continue;
    }
    if (inOther) {
      if (fm && fm[1].length >= otherLen && fm[2] === '') inOther = false;
      continue;
    }
    if (fm) {
      if (fm[2].toLowerCase() === 'mermaid') {
        inMermaid = true;
        outerLen = fm[1].length;
        startLine = i + 2;
        buf = [];
      } else {
        inOther = true;
        otherLen = fm[1].length;
      }
    }
  }
  if (inMermaid) blocks.push({ startLine, code: buf.join('\n'), unclosedFence: true });
  return blocks;
}

function validateMermaidBlock(block) {
  const errors = [];
  if (block.unclosedFence) return [{ offset: 0, message: 'Unclosed ```mermaid code fence.' }];
  const lines = block.code.split('\n');
  let headerIdx = -1;
  let diagramType = null;
  for (let i = 0; i < lines.length; i += 1) {
    const t = lines[i].trim();
    if (!t || t.startsWith('%%')) continue;
    headerIdx = i;
    for (const h of SUPPORTED_HEADERS) {
      if (h.regex.test(t)) {
        diagramType = h.type;
        break;
      }
    }
    if (!diagramType) return [{ offset: i, message: `Unsupported Mermaid header: "${t}"` }];
    break;
  }
  if (headerIdx === -1) return [{ offset: 0, message: 'Empty Mermaid block.' }];

  const stack = [];
  let inBrace = false;
  for (let i = headerIdx + 1; i < lines.length; i += 1) {
    const t = lines[i].trim();
    if (!t || t.startsWith('%%')) continue;
    if (FORBIDDEN_HTML_RE.test(t)) errors.push({ offset: i, message: `Forbidden HTML tag: "${t}"` });
    if (t.includes('`')) errors.push({ offset: i, message: 'Unescaped backtick inside Mermaid block.' });

    let inQ = false;
    let esc = false;
    for (let c = 0; c < t.length; c += 1) {
      if (esc) { esc = false; continue; }
      if (t[c] === '\\' && inQ) { esc = true; continue; }
      if (t[c] === '"') inQ = !inQ;
    }
    if (inQ) errors.push({ offset: i, message: 'Unclosed double quote (").' });

    if (diagramType === 'flowchart' || diagramType === 'graph') {
      if (/^subgraph\b/.test(t)) stack.push({ kind: 'subgraph', offset: i });
      else if (t === 'end') {
        if (stack.length === 0) errors.push({ offset: i, message: 'Unexpected "end" with no matching "subgraph".' });
        else stack.pop();
      }
    } else if (diagramType === 'sequenceDiagram') {
      if (/^(?:alt|opt|loop|par|critical|break|rect)\b/.test(t)) stack.push({ kind: t.split(/\s+/)[0], offset: i });
      else if (t === 'end') {
        if (stack.length === 0) errors.push({ offset: i, message: 'Unexpected "end" in sequenceDiagram.' });
        else stack.pop();
      }
    } else if (diagramType === 'erDiagram') {
      if (!inBrace) {
        if (/^[A-Za-z_][A-Za-z0-9_-]*\s*\{\s*$/.test(t)) inBrace = true;
        else if (!/^[A-Za-z_][A-Za-z0-9_-]*\s*\{\s*\}\s*$/.test(t) && !ERD_REL_RE.test(t)) {
          errors.push({ offset: i, message: `Invalid erDiagram header/relationship: "${t}"` });
        }
      } else if (t === '}') inBrace = false;
      else if (!ERD_ATTR_RE.test(t)) {
        errors.push({ offset: i, message: `Invalid erDiagram attribute: "${t}"` });
      }
    } else if (diagramType === 'stateDiagram-v2' || diagramType === 'classDiagram') {
      if (t.endsWith('{')) stack.push({ kind: '{', offset: i });
      else if (t === '}') {
        if (stack.length === 0) errors.push({ offset: i, message: 'Unexpected "}" in diagram.' });
        else stack.pop();
      }
    }
  }
  if (inBrace) errors.push({ offset: lines.length - 1, message: 'Unclosed "{" entity block in erDiagram.' });
  for (const u of stack) errors.push({ offset: u.offset, message: `Unclosed "${u.kind}" block.` });
  return errors;
}

export function runPortableDiagramCheck(targetPath) {
  const files = collectFiles(targetPath, true);
  const failures = [];
  let totalDiagrams = 0;
  for (const file of files) {
    const blocks = extractMermaidBlocks(fs.readFileSync(file, 'utf8'));
    blocks.forEach((b, idx) => {
      totalDiagrams += 1;
      for (const err of validateMermaidBlock(b)) {
        failures.push({ file, diagramIndex: idx + 1, line: b.startLine + err.offset, message: err.message });
      }
    });
  }
  return { ok: failures.length === 0, filesScanned: files.length, totalDiagrams, failures };
}

function parseArgs(argv) {
  const opts = { targetPath: process.cwd(), diagramsOnly: false, stubsOnly: false };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--path' && argv[i + 1]) { opts.targetPath = path.resolve(argv[i + 1]); i += 1; }
    else if (argv[i] === '--diagrams-only') opts.diagramsOnly = true;
    else if (argv[i] === '--stubs-only') opts.stubsOnly = true;
    else if (argv[i] === '--help' || argv[i] === '-h') {
      console.log('Usage: node cli/verify.mjs [--path <dir-or-file>] [--diagrams-only] [--stubs-only]');
      process.exit(0);
    }
  }
  return opts;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const opts = parseArgs(process.argv.slice(2));
  let exitCode = 0;

  console.log(`\nOmniBoost Portable Verifier — Target: ${opts.targetPath}`);
  console.log('─'.repeat(84));

  if (!opts.stubsOnly) {
    const dRes = runPortableDiagramCheck(opts.targetPath);
    if (dRes.ok) {
      console.log(`[PASS] Diagrams: ${dRes.totalDiagrams}/${dRes.totalDiagrams} Mermaid blocks valid across ${dRes.filesScanned} Markdown files.`);
    } else {
      exitCode = 1;
      for (const f of dRes.failures) {
        const rel = path.relative(process.cwd(), f.file).replace(/\\/g, '/');
        console.error(`[FAIL] Diagram ${rel}:${f.line} (#${f.diagramIndex}) — ${f.message}`);
      }
    }
  }

  if (!opts.diagramsOnly) {
    const sRes = runPortableStubCheck(opts.targetPath);
    if (sRes.ok) {
      console.log(`[PASS] Stubs & Secrets: 0 violations across ${sRes.filesScanned} files.`);
    } else {
      exitCode = 1;
      for (const v of sRes.violations) {
        const rel = path.relative(process.cwd(), v.file).replace(/\\/g, '/');
        console.error(`[FAIL] ${rel}:${v.line} (${v.rule}) — ${v.message}`);
      }
    }
  }

  console.log('─'.repeat(84));
  console.log(exitCode === 0 ? 'VERIFICATION PASSED (exit 0).\n' : 'VERIFICATION FAILED (exit 1).\n');
  process.exit(exitCode);
}
