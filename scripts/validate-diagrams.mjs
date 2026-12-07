#!/usr/bin/env node
/**
 * OmniBoost Mermaid Diagram Syntax Validator
 * Pure Node.js 20+ ESM — zero external npm dependencies.
 *
 * Extracts every fenced ```mermaid block across Markdown files and validates:
 *  - Supported diagram declarations (flowchart, graph, erDiagram, sequenceDiagram,
 *    stateDiagram-v2, stateDiagram, classDiagram)
 *  - Balanced subgraph/end (flowchart/graph) and alt/opt/loop/par/critical/break/rect/end (sequence)
 *  - Balanced braces {}, quotes "", and brackets [] / ()
 *  - Valid ERD cardinality relationship tokens and typed entity attributes
 *  - Bans unquoted syntax-breaking parentheses/brackets inside flowchart labels and raw HTML tags
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const IGNORED_DIRS = new Set(['.git', 'node_modules', '.next', 'dist', 'build']);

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

function collectMarkdownFiles(targetPath) {
  const abs = path.resolve(targetPath);
  if (!fs.existsSync(abs)) {
    throw new Error(`Target path does not exist: ${abs}`);
  }
  const stat = fs.statSync(abs);
  if (stat.isFile()) return abs.endsWith('.md') ? [abs] : [];

  const files = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (IGNORED_DIRS.has(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) files.push(full);
    }
  }
  walk(abs);
  return files.sort();
}

function extractMermaidBlocks(content) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let inMermaid = false;
  let outerFenceLen = 0;
  let inOtherFence = false;
  let otherFenceLen = 0;
  let startLine = 0;
  let buf = [];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const fenceMatch = line.match(/^\s*(`{3,})\s*([A-Za-z0-9_-]*)/);

    if (inMermaid) {
      if (fenceMatch && fenceMatch[1].length >= outerFenceLen && fenceMatch[2] === '') {
        blocks.push({ startLine, code: buf.join('\n') });
        inMermaid = false;
        buf = [];
      } else {
        buf.push(line);
      }
      continue;
    }

    if (inOtherFence) {
      if (fenceMatch && fenceMatch[1].length >= otherFenceLen && fenceMatch[2] === '') {
        inOtherFence = false;
      }
      continue;
    }

    if (fenceMatch) {
      const lang = fenceMatch[2].toLowerCase();
      if (lang === 'mermaid') {
        inMermaid = true;
        outerFenceLen = fenceMatch[1].length;
        startLine = i + 2;
        buf = [];
      } else {
        inOtherFence = true;
        otherFenceLen = fenceMatch[1].length;
      }
    }
  }

  if (inMermaid) {
    blocks.push({ startLine, code: buf.join('\n'), unclosedFence: true });
  }
  return blocks;
}

function checkBalancedQuotesAndBrackets(line, diagramType) {
  const issues = [];
  let inQuote = false;
  let escaped = false;
  const stack = [];
  const pairs = { '[': ']', '(': ')', '{': '}' };
  const closers = new Set([']', ')', '}']);

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === '\\' && inQuote) {
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inQuote = !inQuote;
      continue;
    }
    if (inQuote) continue;

    // Skip Mermaid edge/state tokens containing brackets in ERD or arrows
    if (diagramType === 'erDiagram') continue;
    if (diagramType === 'stateDiagram-v2' && line.includes('[*]')) continue;
    if (diagramType === 'sequenceDiagram') continue;

    if (pairs[ch]) {
      stack.push(ch);
    } else if (closers.has(ch)) {
      const top = stack[stack.length - 1];
      if (!top || pairs[top] !== ch) {
        issues.push(`Unbalanced closing delimiter "${ch}".`);
        break;
      }
      stack.pop();
    }
  }

  if (inQuote) issues.push('Unclosed double quote (").');
  if (stack.length > 0 && diagramType !== 'erDiagram' && diagramType !== 'sequenceDiagram' && diagramType !== 'stateDiagram-v2') {
    issues.push(`Unclosed delimiter(s): ${stack.join(' ')}`);
  }
  return issues;
}

function checkFlowchartLabelSafety(line) {
  // Detect unquoted node label containing special parens/brackets, e.g. id[Foo (Bar)]
  const unquotedBracketRe = /\b[A-Za-z0-9_-]+\[([^"\]]*)\]/g;
  const issues = [];
  let m;
  while ((m = unquotedBracketRe.exec(line)) !== null) {
    const inner = m[1];
    // Allow stadium/cylinder/subroutine shapes that start with ( or [ cleanly when quoted
    if (inner.startsWith('"') && inner.endsWith('"')) continue;
    if (inner.startsWith('(') || inner.startsWith('[')) continue;
    if (/[()[\]{};`]/.test(inner)) {
      issues.push(`Unquoted flowchart label "${m[0]}" contains syntax-breaking characters; wrap label in double quotes.`);
    }
  }
  return issues;
}

function validateMermaidBlock(block) {
  const errors = [];
  if (block.unclosedFence) {
    errors.push({ offset: 0, message: 'Unclosed ```mermaid code fence.' });
    return errors;
  }

  const lines = block.code.split('\n');
  let headerIdx = -1;
  let diagramType = null;

  for (let i = 0; i < lines.length; i += 1) {
    const trimmed = lines[i].trim();
    if (!trimmed || trimmed.startsWith('%%')) continue;
    headerIdx = i;
    for (const h of SUPPORTED_HEADERS) {
      if (h.regex.test(trimmed)) {
        diagramType = h.type;
        break;
      }
    }
    if (!diagramType) {
      errors.push({
        offset: i,
        message: `Unsupported or malformed Mermaid diagram declaration: "${trimmed}". Expected flowchart, graph, erDiagram, sequenceDiagram, stateDiagram-v2, or classDiagram.`,
      });
      return errors;
    }
    break;
  }

  if (headerIdx === -1) {
    errors.push({ offset: 0, message: 'Empty Mermaid diagram block.' });
    return errors;
  }

  const blockStack = [];
  let inBraceBlock = false;

  for (let i = headerIdx + 1; i < lines.length; i += 1) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('%%')) continue;

    if (FORBIDDEN_HTML_RE.test(trimmed)) {
      errors.push({ offset: i, message: `Forbidden raw HTML tag in Mermaid diagram: "${trimmed}"` });
    }
    if (trimmed.includes('`')) {
      errors.push({ offset: i, message: 'Unescaped backtick (`) inside Mermaid diagram.' });
    }

    for (const issue of checkBalancedQuotesAndBrackets(trimmed, diagramType)) {
      errors.push({ offset: i, message: issue });
    }

    if (diagramType === 'flowchart' || diagramType === 'graph') {
      if (/^subgraph\b/.test(trimmed)) {
        blockStack.push({ kind: 'subgraph', offset: i });
      } else if (trimmed === 'end') {
        if (blockStack.length === 0) {
          errors.push({ offset: i, message: 'Unexpected "end" with no matching "subgraph".' });
        } else {
          blockStack.pop();
        }
      } else {
        for (const issue of checkFlowchartLabelSafety(trimmed)) {
          errors.push({ offset: i, message: issue });
        }
      }
    } else if (diagramType === 'sequenceDiagram') {
      if (/^(?:alt|opt|loop|par|critical|break|rect)\b/.test(trimmed)) {
        blockStack.push({ kind: trimmed.split(/\s+/)[0], offset: i });
      } else if (/^(?:else|and|option)\b/.test(trimmed)) {
        if (blockStack.length === 0) {
          errors.push({ offset: i, message: `Unexpected "${trimmed.split(/\s+/)[0]}" outside an open alt/par/critical block.` });
        }
      } else if (trimmed === 'end') {
        if (blockStack.length === 0) {
          errors.push({ offset: i, message: 'Unexpected "end" with no matching sequence block.' });
        } else {
          blockStack.pop();
        }
      } else if (
        !/^(?:participant|actor|autonumber|note\s+(?:left|right|over)|activate|deactivate|create|destroy|box|link|links|properties)\b/i.test(
          trimmed,
        )
      ) {
        // Must be a valid sequence message arrow with ": label"
        if (!/^[^:]+(?:-->>|->>|-->|->|--x|-x|--\)|-\))[^:]+:\s*.+$/.test(trimmed)) {
          errors.push({ offset: i, message: `Malformed sequenceDiagram statement: "${trimmed}"` });
        }
      }
    } else if (diagramType === 'erDiagram') {
      if (!inBraceBlock) {
        if (/^[A-Za-z_][A-Za-z0-9_-]*\s*\{\s*$/.test(trimmed)) {
          inBraceBlock = true;
        } else if (/^[A-Za-z_][A-Za-z0-9_-]*\s*\{\s*\}\s*$/.test(trimmed)) {
          // Empty entity block (valid syntax)
        } else if (ERD_REL_RE.test(trimmed)) {
          // Valid ERD relationship line
        } else {
          errors.push({ offset: i, message: `Invalid erDiagram entity header or relationship token: "${trimmed}"` });
        }
      } else if (trimmed === '}') {
        inBraceBlock = false;
      } else if (!ERD_ATTR_RE.test(trimmed)) {
        errors.push({ offset: i, message: `Invalid erDiagram attribute syntax: "${trimmed}" (expected "type name [PK|FK|UK]")` });
      }
    } else if (diagramType === 'stateDiagram-v2' || diagramType === 'classDiagram') {
      if (trimmed.endsWith('{')) {
        blockStack.push({ kind: '{', offset: i });
      } else if (trimmed === '}') {
        if (blockStack.length === 0) {
          errors.push({ offset: i, message: 'Unexpected "}" with no matching opening "{".' });
        } else {
          blockStack.pop();
        }
      }
    }
  }

  if (inBraceBlock) {
    errors.push({ offset: lines.length - 1, message: 'Unclosed entity block "{" in erDiagram.' });
  }
  for (const unclosed of blockStack) {
    errors.push({ offset: unclosed.offset, message: `Unclosed "${unclosed.kind}" block (missing matching "end" or "}").` });
  }

  return errors;
}

export function validateDiagrams(targetPath) {
  const files = collectMarkdownFiles(targetPath);
  const failures = [];
  let totalDiagrams = 0;

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    const blocks = extractMermaidBlocks(content);
    blocks.forEach((block, index) => {
      totalDiagrams += 1;
      const errs = validateMermaidBlock(block);
      for (const err of errs) {
        failures.push({
          file,
          diagramIndex: index + 1,
          line: block.startLine + err.offset,
          message: err.message,
        });
      }
    });
  }

  return {
    ok: failures.length === 0,
    targetPath: path.resolve(targetPath),
    filesScanned: files.length,
    totalDiagrams,
    failures,
  };
}

function parseCliArgs(argv) {
  let targetPath = process.cwd();
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--path' && argv[i + 1]) {
      targetPath = path.resolve(argv[i + 1]);
      i += 1;
    } else if (argv[i] === '--help' || argv[i] === '-h') {
      console.log('Usage: node scripts/validate-diagrams.mjs [--path <dir-or-file>]');
      process.exit(0);
    }
  }
  return { targetPath };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const { targetPath } = parseCliArgs(process.argv.slice(2));
  const report = validateDiagrams(targetPath);

  console.log(`\nOmniBoost Mermaid Diagram Validator — Scanned ${report.filesScanned} Markdown files (${report.totalDiagrams} diagrams)`);
  console.log('─'.repeat(88));

  if (!report.ok) {
    for (const f of report.failures) {
      const rel = path.relative(process.cwd(), f.file).replace(/\\/g, '/');
      console.error(`[FAIL] ${rel}:${f.line} (diagram #${f.diagramIndex}) — ${f.message}`);
    }
    console.log('─'.repeat(88));
    console.error(`FAIL: ${report.failures.length} Mermaid syntax error(s) found.\n`);
    process.exit(1);
  }

  console.log(`PASS: All ${report.totalDiagrams}/${report.totalDiagrams} Mermaid diagrams passed syntax validation.\n`);
  process.exit(0);
}
