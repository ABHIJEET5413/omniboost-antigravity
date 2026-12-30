---
name: ai-synthetic-dataset-curation
category: 08-ai-ml-llm
tags: [synthetic-data, minhash-dedup, execution-verifier, decontamination, data-provenance]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Builds high-signal synthetic training and evaluation datasets via stratified
  seed sampling, SHA-256 and MinHash LSH near-deduplication, programmatic
  execution verifier filtering, benchmark n-gram decontamination, and immutable
  sample provenance. Use when generating stratified synthetic corpora, filtering
  outputs through programmatic execution verifiers, deduplicating text via
  SHA-256 and MinHash LSH, running n-gram benchmark decontamination, or stamping
  sample provenance. Do not use when running live prompt evaluation harnesses on
  fixed test sets (use ai-prompt-eval-harnesses), engineering tabular lag
  features (use ml-feature-engineering), executing supervised splitters and
  training loops (use ml-anti-leakage-training), fine-tuning LoRA GPU adapters
  (use ml-pytorch-hf-lora-vram), or defending live apps against prompt injection
  (use ai-guardrails-injection-defense).
---

# High-Signal Synthetic Dataset Curation & Verification

Prevent model collapse (autophagy), near-duplicate memorization, hallucinated reasoning labels, and silent eval benchmark contamination when generating synthetic SFT, DPO, or evaluation datasets.

## Pre-Flight Inspection Gate

Before calling teacher generators or saving synthetic JSONL/Parquet shards:

1. **Define Target Taxonomy & Diversity Quotas**: Enumerate exact `(domain, subdomain, difficulty, output_format)` strata and cap maximum share per seed template (`<= 2%`) so generation cannot collapse into repetitive phrasing.
2. **Collect Held-Out Eval Benchmarks for Decontamination**: Load every internal golden evaluation set plus relevant public test splits (HumanEval, MBPP, GSM8K, MMLU, domain QA) into a read-only decontamination index before generating a single row.
3. **Select Ground-Truth Programmatic Verifiers**: Identify deterministic oracles (AST + sandboxed pytest for code, DuckDB/SQLite execution for SQL, SymPy for math, JSON Schema + regex for structured extraction) that can validate samples independently of the generator model.

## Deterministic Execution Protocol

Run every synthetic batch through this 5-stage rejection funnel (consult [references/synthetic-curation-verification-spec.md](references/synthetic-curation-verification-spec.md)):

1. **Stratified Seed & Multi-Persona Generation**:
   - Sample seeds across the taxonomy matrix with controlled diversity (vary temperature `0.6–0.9`, persona constraints, edge-case complexity, and multi-model teacher pools when license-permissible) rather than prompting one template repeatedly.
   - Generate `K >= 3` candidate solutions per hard prompt (Best-of-N rejection sampling) to increase verified yield on complex reasoning tasks.
2. **Programmatic Verification & Execution Filtering**:
   - Execute deterministic verifiers inside an isolated, network-disabled, time-capped (`<= 5 s`) sandbox before accepting any sample.
   - Discard 100% of samples failing compilation, unit assertions, schema validation, symbolic equivalence, or exact citation-span grounding. Use cross-family LLM judges ONLY as a secondary rubric filter for non-verifiable prose—never as sole ground truth for code/math/SQL.
3. **Two-Tier Exact & MinHash LSH Near-Deduplication**:
   - **Stage A (Exact)**: Unicode NFC normalize, lowercase, collapse whitespace, hash with `SHA-256`, drop duplicates.
   - **Stage B (Near-Duplicate)**: Compute 5-word shingle MinHash signatures (`128` permutations, `b=16` bands × `r=8` rows, Jaccard threshold `>= 0.80`) and drop colliding clusters, retaining the highest-verifier-score representative.
4. **Eval Benchmark Decontamination Firewall**:
   - Scan every surviving prompt AND completion against all held-out evaluation sets using normalized `13-gram` exact overlap AND `8-gram` Jaccard `>= 0.50` / fuzzy substring ratio.
   - Quarantine 100% of contaminated matches into a separate audit file (`quarantined_contaminated.jsonl`) excluded from release artifacts.
5. **Immutable Provenance Tagging & Funnel Audit**:
   - Stamp every released JSONL/Parquet row with `sample_id`, `seed_id`, `stratum`, `generator_model`, `prompt_template_sha256`, `verifier_name`, `verifier_passed`, `decontam_index_sha256`, and `license_tier`.
   - Emit a `curation_manifest.json` recording exact yield counts per stage, stratum Shannon entropy ratio, and SHA-256 shard hashes.

## Quantitative & Structural Guardrails

- **Seed Diversity Floor**: No single seed ID exceeds `2.0%` of the final dataset; normalized stratum Shannon entropy `H / log2(S) >= 0.85`.
- **Verifier Grounding Rate**: `100%` of retained code, SQL, math, and JSON-extraction samples must pass deterministic programmatic execution verification (`verifier_passed == true`).
- **Near-Duplicate Ceiling**: `0` exact SHA-256 duplicates and `0` pairs with 5-word shingle Jaccard `>= 0.80` surviving into the published corpus.
- **Zero Benchmark Contamination**: `0` samples sharing any normalized `13-gram` or `8-gram` Jaccard `>= 0.50` with locked test/eval benchmarks.
- **Complete Provenance Lineage**: `100%` of published records include non-null provenance metadata and match a valid `curation_manifest.json` digest.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Accepting LLM-generated code, math, or SQL training answers without executing an independent programmatic verifier in a sandbox.
- **Strictly Forbidden**: Using the exact same model family as both sole generator and sole quality judge without deterministic checks, amplifying shared hallucinations.
- **Strictly Forbidden**: Skipping MinHash near-deduplication after exact-match dedup, leaving 40%+ paraphrased template clones that trigger memorization overfitting.
- **Strictly Forbidden**: Publishing synthetic datasets without running n-gram decontamination against held-out eval benchmarks, invalidating downstream leaderboard scores.
- **Strictly Forbidden**: Training iteratively on unverified generations of prior synthetic models (recursive self-consumption), inducing tail-distribution model collapse.

## Progressive References & Worked Example

- Stratification math, MinHash LSH banding parameters, verifier taxonomy & decontamination thresholds: [references/synthetic-curation-verification-spec.md](references/synthetic-curation-verification-spec.md)
- Complete synthetic Text-to-SQL curation pipeline with DuckDB/SQLite verifier, MinHash LSH dedup & 13-gram decontamination: [examples/verified-synthetic-corpus-pipeline.md](examples/verified-synthetic-corpus-pipeline.md)
