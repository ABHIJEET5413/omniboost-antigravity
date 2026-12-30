---
name: algo-regex-redos-safety
category: 19-algorithms-math
tags: [regex, redos, linear-time-matching, backtracking, input-validation]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Audits and refactors regular expressions to eliminate catastrophic exponential backtracking (ReDoS), enforcing linear-time engines (RE2/Rust regex), bounded input lengths, and non-overlapping quantifiers. Use when authoring or auditing regex validators, log parsers, URL/email matchers, or WAF/input filters exposed to untrusted strings. Do not use when building general XSS/SQLi web defenses (use sec-injection-xss-ssrf-defense), parsing binary byte protocols (use sys-binary-protocol-parsing), choosing general Big-O data structures (use dsa-complexity-algorithm-choice), or fuzzing whole API endpoints (use sec-api-fuzzing-abuse-cases).
---

# Regex Engineering & ReDoS Safety Specialist

## Pre-Flight Inspection Gate
1. Identify the host regex engine semantics BEFORE analyzing safety: **NFA Backtracking** (JavaScript `RegExp`, Python `re`, Java `java.util.regex`, PCRE, Ruby, .NET default — vulnerable to exponential ReDoS) vs. **Linear-Time Thompson NFA/DFA** (Go `regexp`, Rust `regex`, Google `RE2` — immune to backtracking blowups, no lookarounds/backreferences).
2. Locate every call site passing untrusted user input (HTTP headers, query strings, filenames, emails, markdown, JSON fields) into regex matching, splitting, or replacement.
3. Check whether an explicit **input byte/character length cap** runs BEFORE the regex executes (unbounded megabyte strings still stall CPU even on quadratic patterns!).

## Deterministic Execution Protocol
1. **Scan for the 4 Classic ReDoS Structural Signatures**:
   - **Nested quantifiers**: `(a+)+`, `([a-zA-Z0-9]+)*`, `(a|a?)+`
   - **Overlapping alternations inside repetition**: `(\w|\d)+`, `(a|ab)+`, `([a-z]+|a-z0-9)+`
   - **Adjacent overlapping unbounded wildcards**: `.*a.*a.*a.*b` or `\s+\S+\s+` causing `O(N^2)`–`O(N^k)` polynomial stalls on non-matching input
   - **Unanchored prefix scans on long strings**: Missing `^` / `$` anchors forcing the engine to retry from every character offset `0..N`
2. **Replace Regex Entirely Where Standard Parsers Exist**: Use native `new URL()`, `net.isIP()`, JSON/HTML/CSV parsers, or simple `String.includes()`/`startsWith()` instead of brittle 200-character regexes.
3. **Rewrite Vulnerable Patterns to Guarantee Mutual Exclusion**: Partition repeating groups into disjoint character classes (e.g., `^[a-z0-9]+(?:-[a-z0-9]+)*$` instead of `^([a-z0-9-]+)+$`), use explicit bounded quantifiers (`{1,64}`), or switch to atomic groups / possessive quantifiers (`++`, `(?>...)`) where supported, OR swap to a linear-time engine (`re2`).
4. **Enforce Pre-Match Input Length Caps & Execution Timeouts**: Reject inputs exceeding domain limits (`email <= 254` chars, `slug <= 128` chars, `URL <= 2,048` chars) BEFORE invoking `regex.test()`, and pass explicit engine timeouts (`.NET RegexTimeout`, Rust size limits).
5. **Run Adversarial Non-Matching Stress Tests**: Benchmark every audited regex against crafted attack strings (e.g., `'a'.repeat(50_000) + '!'`, repeated separators without closing delimiter) asserting worst-case runtime strictly `< 5 ms`.

## Quantitative & Structural Guardrails
- `0` nested unbounded quantifiers (`(X+)+`, `(X*)*`, `(X+)*`, `(X{1,n})+`) on overlapping token sets inside any backtracking regex engine.
- Every regex running on untrusted network input MUST enforce an explicit pre-check max string length (e.g., `if (input.length > 256) return false;`) BEFORE calling `.test()`/`.match()`.
- Every public-facing regex MUST pass a non-matching adversarial benchmark of length `10,000` (or `max_allowed_len`) completing in `< 5 ms` with linear scaling (`T(2N) / T(N) <= 2.5`).
- Forbid regex-based HTML/XML sanitization, balanced-bracket parsing, or RFC 5322 full email parsing; use proper tokenizers or battle-tested parsers.
- Document complex regexes (`> 40` chars) with clear comments or decomposed named constants so maintainers never accidentally re-introduce overlapping groups.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Happy-Path-Only Regex Testing**: Testing `emailRegex.test("alice@example.com")` (fast!) while never testing a 60-char **non-matching** attack string (`"a".repeat(50) + "@b!"`) that hangs Node's single-threaded event loop for 45 seconds.
- **Polynomial `.*` Chains**: Writing `/^.*foo.*bar.*baz$/` on 100 KB log lines — even without nested quantifiers, polynomial `O(N^3)` backtracking freezes servers on long non-matching lines.
- **Regex for Nested Grammars**: Trying to parse HTML tags, JSON, or nested parentheses via regex instead of a real stack-based parser.
- **Unbounded User-Supplied Regex Patterns**: Passing raw user search strings into `new RegExp(req.query.q)` without escaping metacharacters or running in a linear-time `RE2` sandbox.
- **Missing Length Guards**: Applying a safe-looking `O(N)` regex to an uncapped 50 MB request body, causing memory exhaustion before the match finishes.

## Progressive References & Worked Example
- Engine safety matrix, ReDoS rewrite patterns, and adversarial attack generator: [references/redos-patterns-and-engines.md](references/redos-patterns-and-engines.md)
- Complete worked example: [examples/redos-audit-and-linear-rewrite.md](examples/redos-audit-and-linear-rewrite.md)
