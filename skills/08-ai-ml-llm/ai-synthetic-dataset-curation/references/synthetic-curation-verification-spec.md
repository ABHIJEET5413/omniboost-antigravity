# Synthetic Dataset Curation, Verification & Decontamination Reference

## 1. Diversity Stratification & Mode-Collapse Prevention

Unconstrained synthetic generation rapidly collapses onto a handful of high-probability clichés (Model Autophagy Disorder / MAD). Enforce explicit distributional balance:

$$H_{\text{norm}} = \frac{-\sum_{s=1}^{S} p_s \log_2(p_s)}{\log_2(S)} \ge 0.85$$

| Diversity Control | Quantitative Target | Failure Mode Prevented |
| --- | --- | --- |
| Stratum Quota Matrix | `Domain × Difficulty × Format` cell caps; `H_norm >= 0.85` | Over-representing easy happy-path prompts |
| Per-Seed Cap | `<= 2.0%` of corpus per seed ID | Memorizing single seed phrasing |
| Prompt Length Spread | Match real production IQR (`p25–p90`) | Length bias where model equates verbose == correct |
| Negative / Edge-Case Quota | `>= 15%` abstention, empty-result, or invalid-input cases | Sycophantic hallucination on unanswerable queries |
| Fresh Real-Anchor Ratio | Mix `>= 20%` verified human/real-world anchors in SFT blends | Recursive synthetic distribution drift |

## 2. Programmatic Execution Verifier Matrix

Deterministic execution filtering raises synthetic signal quality more than scaling raw sample count by 5×:

| Task Domain | Primary Programmatic Verifier | Sandbox Isolation Constraint | Rejection Rule |
| --- | --- | --- | --- |
| **Code Generation** | `ast.parse` + hidden unit tests (`pytest`) + static types (`mypy`) | Network disabled, temp FS, `<= 5 s` CPU timeout, `<= 512 MB` RAM | Reject any syntax error, timeout, or `< 100%` test pass |
| **Text-to-SQL** | Execute query against seeded SQLite/DuckDB fixture; compare canonical result set vs reference query | Read-only DB connection, `PRAGMA query_only = ON`, `<= 2 s` timeout | Reject SQL errors, wrong columns, or mismatched row multiset |
| **Math / Symbolic** | `sympy.simplify(pred - gold) == 0` or `math.isclose(..., rel_tol=1e-6)` + step format check | Pure Python CPU timeout `<= 3 s` | Reject unparseable final answer or non-equivalent expression |
| **Structured Extraction** | `jsonschema.Draft202012Validator` + substring grounding check against source context | Pure deterministic validation | Reject schema violations or extracted spans absent from source |
| **RAG Grounded QA** | Exact span alignment + citation index validity + NLI entailment threshold `>= 0.85` | Cross-family NLI model (`DeBERTa-v3`) | Reject unsupported claims or fabricated citation IDs |

## 3. MinHash LSH Near-Deduplication Math

Exact SHA-256 deduplication misses minor punctuation/variable renames. Configure MinHash LSH over normalized 5-word shingles using exact S-curve probability $P(\text{candidate} \mid J) = 1 - (1 - J^r)^b$:

| Permutations ($K = b \times r$) | Bands ($b$) | Rows/Band ($r$) | Inflection Threshold $(1/b)^{1/r}$ | $P(\text{hit} \mid J=0.80)$ | $P(\text{hit} \mid J=0.40)$ |
| --- | --- | --- | --- | --- | --- |
| `128` | `16` | `8` | `0.707` | `94.5%` | `1.0%` |
| `128` | `8` | `16` | `0.878` | `20.3%` | `0.0003%` |
| `256` | `32` | `8` | `0.648` | `99.7%` | `2.1%` |

- **Recommended Default**: `K = 128`, `b = 16`, `r = 8`, followed by exact Jaccard verification (`>= 0.80`) on LSH candidate pairs to guarantee `0%` false-positive drops.
- **Cluster Tie-Breaker**: Inside each near-duplicate connected component, retain the sample with highest programmatic verifier score (or shortest verified token count on ties).

## 4. Benchmark Decontamination Protocol

| Check Tier | Granularity | Match Threshold | Scope Checked |
| --- | --- | --- | --- |
| **Tier 1 Exact N-Gram** | Normalized word `13-gram` (lowercase, alphanumeric tokens) | `>= 1` shared `13-gram` | Candidate prompt OR completion vs eval prompt + gold answer |
| **Tier 2 Fuzzy Shingle** | Normalized word `8-gram` Jaccard similarity | `>= 0.50` | Catches paraphrased math/SQL/MCQ benchmark items |
| **Tier 3 Short-Prompt Guard** | Normalized character substring for eval prompts `< 13` words | Exact normalized equality or ratio `>= 0.85` | Prevents short HumanEval/GSM8K prompts slipping past 13-gram window |

## 5. Required Row Provenance Schema (`JSONL` / `Parquet`)

Every accepted record must emit these immutable fields:
- `sample_id` (UUIDv7 or deterministic content hash), `seed_id`, `stratum`
- `generator_model`, `prompt_template_sha256`, `sampling_params` (`temperature`, `top_p`, `seed`)
- `verifier_name`, `verifier_passed` (`true`), `verifier_latency_ms`
- `decontam_index_sha256`, `decontam_clean` (`true`), `license_tier`, `created_at_utc`
