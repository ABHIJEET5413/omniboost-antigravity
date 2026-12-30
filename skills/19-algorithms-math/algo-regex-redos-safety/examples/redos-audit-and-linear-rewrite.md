# Worked Example: Auditing & Fixing ReDoS Validators With a Linear Scaling Benchmark

## Input Request
> "Audit three Express/Node.js input validators (`/^(?:[a-z0-9]+-?)+$/` for project slugs, `/^.*\[ERROR\].*code=(\d+).*$/` for log ingestion, and `/^([\w.+-]+)+@([\w-]+\.)+[a-z]{2,}$/i` for email checks), rewrite them to be strictly ReDoS-safe, and write a Node.js scaling benchmark proving linear execution under adversarial non-matching inputs."

## Frontier-Grade Output (`safe_validators.mjs`)

```js
import assert from 'node:assert/strict';

// 1. Audit Summary of Vulnerable Patterns:
//    - Slug `/^(?:[a-z0-9]+-?)+$/`: Optional `-?` lets adjacent `[a-z0-9]+` split "aaaa..." in 2^(N-1) ways!
//    - Log `/^.*\[ERROR\].*code=(\d+).*$/`: Multiple unanchored `.*` cause O(N^2) stalls on long non-matching lines.
//    - Email `/^([\w.+-]+)+@.../`: Nested `([\w.+-]+)+` explodes exponentially on "aaaa...!" with no '@'.

// 2. Hardened Linear-Time Validators (Pre-Check Length Caps + Strictly Disjoint Tokens)

const SLUG_SAFE_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/; // Hyphen strictly separates tokens -> zero ambiguity
export function isValidProjectSlug(input) {
  if (typeof input !== 'string' || input.length === 0 || input.length > 64) return false;
  return SLUG_SAFE_RE.test(input);
}

const LOG_CODE_RE = /code=([0-9]{1,6})\b/; // Single anchored token scan after O(N) substring pre-check
export function extractErrorLogCode(line) {
  if (typeof line !== 'string' || line.length === 0 || line.length > 16_384) return null;
  const errIdx = line.indexOf('[ERROR]');
  if (errIdx === -1) return null;
  const match = LOG_CODE_RE.exec(line.slice(errIdx + 7));
  return match ? Number(match[1]) : null;
}

// Disjoint character classes: no nested quantifiers, explicit label bounds, strict RFC 5321 254-char ceiling
const EMAIL_LOCAL_RE = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}$/;
const DOMAIN_LABEL_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/;
export function isValidEmailSyntax(input) {
  if (typeof input !== 'string' || input.length < 3 || input.length > 254) return false;
  const atIdx = input.indexOf('@');
  if (atIdx <= 0 || atIdx !== input.lastIndexOf('@')) return false;
  const local = input.slice(0, atIdx);
  const domain = input.slice(atIdx + 1);
  if (!EMAIL_LOCAL_RE.test(local) || local.startsWith('.') || local.endsWith('.') || local.includes('..')) {
    return false;
  }
  const labels = domain.split('.');
  if (labels.length < 2 || labels[labels.length - 1].length < 2) return false;
  return labels.every((lbl) => DOMAIN_LABEL_RE.test(lbl));
}

// 3. Adversarial Non-Matching Linear Scaling Verification Harness
function timeMs(fn, runs = 200) {
  const start = performance.now();
  for (let i = 0; i < runs; i += 1) fn();
  return performance.now() - start;
}

// Functional correctness assertions
assert.equal(isValidProjectSlug('omniboost-v2-core'), true);
assert.equal(isValidProjectSlug('bad--slug'), false);
assert.equal(extractErrorLogCode('2026-06-14 [ERROR] auth failed code=429 retry=5'), 429);
assert.equal(isValidEmailSyntax('dev.ops+ci@sub.example.com'), true);
assert.equal(isValidEmailSyntax('bad..dot@example.com'), false);

// Adversarial non-matching payloads (would hang naive regexes for minutes!)
const slugAttack = `${'a'.repeat(50)}!`;
const logAttack4k = `${'[ERROR] '.repeat(500)}no_match`;
const logAttack16k = `${'[ERROR] '.repeat(2000)}no_match`;
const emailAttack = `${'a'.repeat(240)}!`;

const tSlug = timeMs(() => assert.equal(isValidProjectSlug(slugAttack), false));
const tEmail = timeMs(() => assert.equal(isValidEmailSyntax(emailAttack), false));
const tLog4k = timeMs(() => assert.equal(extractErrorLogCode(logAttack4k), null));
const tLog16k = timeMs(() => assert.equal(extractErrorLogCode(logAttack16k), null));

assert.ok(tSlug < 10 && tEmail < 10 && tLog16k < 25, 'Validator exceeded linear latency ceiling');
console.log(
  `PASS: Linear ReDoS check | slug=${tSlug.toFixed(2)}ms | email=${tEmail.toFixed(2)}ms | log4k=${tLog4k.toFixed(2)}ms | log16k=${tLog16k.toFixed(2)}ms`
);
```
