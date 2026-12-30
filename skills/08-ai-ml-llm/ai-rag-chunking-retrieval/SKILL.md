---
name: ai-rag-chunking-retrieval
category: 08-ai-ml-llm
tags: [rag, chunking, hybrid-search, reranking, citations]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Architects grounded Retrieval-Augmented Generation pipelines combining
  structure-aware chunking, hybrid dense-BM25 retrieval, cross-encoder
  reranking, and score-gated abstention. Use when splitting Markdown/HTML/PDF
  corpora into hierarchical chunks with metadata headers, fusing vector
  embeddings with BM25 via Reciprocal Rank Fusion, adding cross-encoder
  rerankers, enforcing inline chunk citations with abstention thresholds, or
  measuring Recall@k, MRR, and faithfulness. Do not use when enforcing JSON
  Schema constrained decoding or tool invocation contracts (use
  ai-structured-outputs-tools), building general CI prompt benchmark harnesses
  (use ai-prompt-eval-harnesses), orchestrating multi-step stateful agent graphs
  (use ai-agentic-orchestration), defending against indirect prompt injection
  payloads (use ai-guardrails-injection-defense), or routing traffic across
  model cost tiers (use ai-llm-cost-latency-routing).
---

# Production RAG Chunking, Hybrid Retrieval & Grounding

Prevent retrieval blind spots, fractured tables, hallucinated facts, and broken attribution in Retrieval-Augmented Generation pipelines across dense, lexical, and reranked search stages.

## Pre-Flight Inspection Gate

Inspect the document corpus and query distribution before provisioning vector indexes or writing ingestion parsers:

1. **Profile Source Document Formats & Structure**: Inventory file types (Markdown, HTML, PDFs with multi-column tables, code files), average section length, heading hierarchy depth, and update cadence; verify whether OCR or table-preserving parsers (Docling/PyMuPDF/Unstructured) are required.
2. **Audit Query Taxonomy & Access Controls**: Classify expected queries (exact part numbers/error codes needing BM25, conceptual questions needing dense vectors, temporal policy queries needing `effective_date` filters) and identify mandatory tenant/RBAC metadata predicates (`tenant_id`, `acl_groups`).
3. **Establish Retrieval Eval Seed**: Gather at least `50` real query-to-chunk relevance pairs (`qrels`) with `10%–15%` unanswerable negative queries so chunk size, `k`, and abstention thresholds are chosen empirically rather than by guesswork.

## Deterministic Execution Protocol

Follow this seven-stage retrieval architecture (consult [references/hybrid-retrieval-and-reranking-playbook.md](references/hybrid-retrieval-and-reranking-playbook.md)):

1. **Parse & Preserve Structural Boundaries**:
   - Split documents strictly along structural boundaries (headings `H1–H3`, paragraphs, fenced code blocks, Markdown tables) rather than naive fixed character slices. Keep intact tables with their column headers repeated per split table chunk.
2. **Inject Contextual Metadata Breadcrumbs**:
   - Prepend a deterministic context header to every chunk text before embedding (e.g., `[Doc: Billing Policy v4 | Section: Refunds > Proration | Updated: 2026-01-15]`) and store structured filter fields (`doc_id`, `chunk_id`, `tenant_id`, `acl_groups`, `source_uri`, `updated_at`, `content_sha256`).
   - Size body chunks to `256–512` tokens with `10%–15%` boundary overlap (or parent-child small-to-big retrieval: embed `200`-token children, hydrate `800`-token parent window at synthesis time).
3. **Enforce Pre-Filter Tenant & ACL Isolation**:
   - Push `tenant_id` and `acl_groups` predicates directly into both the vector ANN query and BM25 index filter (pre-filtering, never post-filtering top-k after retrieval).
4. **Run Hybrid Dense + BM25 Search with Reciprocal Rank Fusion**:
   - Retrieve top `N = 40` candidates from dense cosine/dot-product search AND top `N = 40` candidates from BM25 lexical search on the exact same pre-filtered corpus.
   - Fuse both ranked lists with Reciprocal Rank Fusion: $\text{RRF}(d) = \sum_{r \in \{\text{dense}, \text{bm25}\}} \frac{w_r}{k_{\text{rrf}} + \text{rank}_r(d)}$ with $k_{\text{rrf}} = 60$.
5. **Apply Cross-Encoder Reranking & Score-Gated Abstention**:
   - Score the top `20–30` RRF candidates with a cross-encoder reranker (e.g., `bge-reranker-v2-m3` or managed rerank API) and retain top `k = 5..8` chunks passing a calibrated threshold (`rerank_score >= tau`).
   - If zero chunks pass `tau`, **short-circuit generation and return an explicit abstention response** instead of letting the LLM fabricate an answer from weak context.
6. **Enforce Inline Chunk Citations & Grounded Synthesis**:
   - Wrap each retrieved chunk with a stable bracket ID (`[C1]`, `[C2]`) and instruct the generator to cite the exact `[Cn]` tag after every factual claim and abstain on unsupported sub-questions.
   - Run a post-generation verifier asserting every cited `[Cn]` exists in the retrieved set and flag uncited numerical/policy assertions.
7. **Track Separate Retrieval vs. Generation Telemetry**:
   - Measure **Retrieval**: `Recall@5`, `Recall@20`, `MRR@10`, `nDCG@10`, and negative-query abstention rate independently from **Generation**: claim faithfulness, citation precision, and answer relevance.

## Quantitative & Structural Guardrails

- **Chunk Size Bounds**: `256 <= body_tokens <= 512` (or `160–240` child / `700–1000` parent for hierarchical retrieval); zero chunks exceeding `80%` of the embedding model's max token window (silently truncating tails).
- **Retrieval Quality Floor**: `Recall@10 >= 0.85` and `MRR@10 >= 0.70` on the golden query set before optimizing generation prompts.
- **Abstention Calibration**: `>= 90%` abstention precision on out-of-corpus negative queries with `< 5%` false abstention rate on answerable queries.
- **Citation Integrity**: `100%` of emitted `[Cn]` markers must resolve to chunks delivered in the current turn (`0` phantom citations); `>= 95%` supported-claim faithfulness score.
- **End-to-End Retrieval Latency**: Dense + BM25 + RRF + cross-encoder reranking p95 `<= 450 ms` (excluding LLM generation tokens).

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Fixed-character chunking (`text[i:i+1000]`) that severs mid-word, splits Markdown tables from headers, or strips document titles from child chunks.
- **Strictly Forbidden**: Dense-only retrieval for corpora containing SKUs, API error codes, version numbers, acronyms, or exact legal clauses without a BM25 lexical leg.
- **Strictly Forbidden**: Filtering `tenant_id` or document ACLs *after* retrieving top-k vectors, causing empty results or cross-tenant data leakage.
- **Strictly Forbidden**: Stuffing `> 20` raw unreranked chunks into the LLM prompt without a reranker or minimum relevance score gate, degrading accuracy via "lost-in-the-middle" noise.
- **Strictly Forbidden**: Re-embedding an entire corpus on incremental updates instead of deduplicating/upserting by deterministic `(doc_id, content_sha256)` hashes and deleting orphaned chunks.

## Progressive References & Worked Example

- Chunking taxonomy, RRF math, reranker calibration, and RAG eval metrics: [references/hybrid-retrieval-and-reranking-playbook.md](references/hybrid-retrieval-and-reranking-playbook.md)
- Complete runnable structure-aware chunker, hybrid RRF + rerank + abstention pipeline: [examples/grounded-hybrid-rag-pipeline.md](examples/grounded-hybrid-rag-pipeline.md)
