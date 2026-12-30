# Regex Engine Safety Matrix & ReDoS Elimination Patterns

## 1. Host Engine Backtracking Risk Matrix
| Runtime / Library | Algorithm Class | ReDoS Vulnerable? | Safe Mitigation / Built-in Defense |
| --- | --- | --- | --- |
| **JavaScript / Node `RegExp`** | Backtracking NFA | **YES (blocks single event loop!)** | Length caps + mutually exclusive groups OR `re2` native addon |
| **Python `re`** | Backtracking NFA | **YES** | Atomic groups `(?>...)` (Python 3.11+), possessive `++`, or `google-re2` |
| **Java `java.util.regex`** | Backtracking NFA | **YES** | Possessive quantifiers (`*+`, `++`), atomic groups, or `re2j` |
| **.NET `Regex`** | Backtracking (default) | **YES unless configured** | `RegexOptions.NonBacktracking` (.NET 7+) + mandatory `matchTimeout` |
| **Go `regexp` (stdlib)** | Thompson NFA (RE2) | **NO (guaranteed `O(N * M)`)** | Still enforce input size cap to bound memory/CPU linearly |
| **Rust `regex` crate** | Hybrid DFA / NFA | **NO (guaranteed linear)** | Configure `size_limit` for untrusted compiled patterns |

## 2. Vulnerable -> Linear-Time Rewrite Cookbook
| Use Case | Vulnerable Pattern (Avoid!) | Attack Payload | Safe Linear Rewrite |
| --- | --- | --- | --- |
| **Slug / Identifier** | `/^([a-z0-9]+-?)+$/` | `"a".repeat(35) + "!"` | `/^[a-z0-9]+(?:-[a-z0-9]+)*$/` (separator required between repeats!) |
| **Trim Whitespace** | `/^\s+|\s+$/g` (on older engines) or `/^(\s+\S+)+$/` | `" ".repeat(50_000) + "!"` | Native `str.trim()` (zero regex needed!) |
| **Simple Email Shape** | `/^([a-zA-Z0-9._%+-]+)+@([a-zA-Z0-9.-]+)+\.[a-zA-Z]{2,}$/` | `"a".repeat(40) + "!"` | Check `len <= 254` + `/^[^\s@]+@[^\s@.]+\.[^\s@]{2,}$/` + real verification email |
| **Comma-Separated Tags** | `/^([a-z]+,\s*)*[a-z]+$/` | `"a".repeat(40) + "!"` | `input.split(',')` + validate each trimmed token `/^[a-z]{1,32}$/` |
| **Log Line Extract** | `/^.*ERROR.*user=(\w+).*$/` | `"ERROR ".repeat(20_000)` | `line.includes('ERROR')` + anchored non-overlapping `/user=([A-Za-z0-9_]{1,64})/` |
| **Quoted String** | `/"([^"\\]|\\.)*"/` | `'"' + 'a'.repeat(50_000)` | Unrolled loop: `/"[^"\\]*(?:\\.[^"\\]*)*"/` (strictly disjoint branches!) |

## 3. Friedl's "Unrolling-the-Loop" Disjointness Rule
Any repeated alternation `(A|B)*` is linear-time in backtracking engines ONLY IF:
1. The first character sets of `A` and `B` are **strictly disjoint** (`First(A) ∩ First(B) == ∅`).
2. Neither `A` nor `B` can match the empty string (`""`).
3. Every inner repetition matches as much as possible without overlapping the next token (`normal* (special normal*)*`).

## 4. Safe Handling of User-Supplied Search Strings
If users type a literal search term converted to regex:
- Escape ALL regex metacharacters cleanly: `const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');`
- Cap user query length (`<= 128` chars) and prefer plain case-insensitive `String.includes()` whenever regex semantics aren't explicitly needed.

## 5. Automated ReDoS Stress Test Gate
- [ ] Every regex in `src/` tested against **non-matching** adversarial strings of lengths `N = 1,000`, `4,000`, and `16,000`.
- [ ] Scaling ratio `T(16000) / T(4000)` verified `<= 6.0` (confirms linear, rejecting quadratic `~16x` and exponential `> 1000x` blowups).
- [ ] Input length cap enforced before regex execution on all HTTP/CLI handlers.
- [ ] Zero raw `new RegExp(userInput)` calls without metacharacter escaping or linear-time `RE2` isolation.
