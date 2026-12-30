---
name: doc-mermaid-system-diagrams
category: 16-docs-architecture
tags: [mermaid, c4-model, diagrams, system-architecture, visualization]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Authors clean, parser-validated Mermaid architecture diagrams (C4 context/container views, trust boundaries, sequence flows, state machines, and ERDs) with strict visual density budgets. Use when visualizing complex system topologies, request lifecycles, data ownership boundaries, or state transitions in documentation or PRs. Do not use when executing the mandatory OmniBoost Phase 2 SRH/HLD/3NF blueprint gate (use core-02-schematics-logical), writing formal decision records (use doc-rfc-adr-decisions), drafting codebase onboarding tours (use doc-codebase-onboarding), or structuring pitch decks (use doc-pitch-slide-narratives).
---

# Mermaid System Diagram Craftsperson

## Pre-Flight Inspection Gate
1. Identify the exact target reader (on-call SRE, frontend developer, security auditor, executive) and choose ONE viewpoint per diagram (Context, Container, Sequence, State, or ERD).
2. Inspect live configuration files (`docker-compose.yml`, Terraform, Kubernetes manifests, router files) so every node name, port, protocol, and datastore reflects reality rather than guesswork.
3. Locate the diagram validator (`node cli/verify.mjs` or `node scripts/validate-diagrams.mjs`) so every edited diagram is mechanically checked before handoff.

## Deterministic Execution Protocol
1. **Pick the Canonical Mermaid Dialect**: Use `flowchart TB` / `flowchart LR` for topology and trust boundaries, `sequenceDiagram` for cross-service runtime protocols and failure paths, `stateDiagram-v2` for entity lifecycles, and `erDiagram` for relational cardinality.
2. **Enforce Visual Density & Subgraph Hierarchy**: Partition components into `2–5` clear trust or deployment subgraphs (e.g., Public Edge, Application Tier, Persistence Tier, External Vendors) with concise directional flow (`TB` or `LR`).
3. **Label Every Edge With Protocol & Semantics**: Annotate arrows with transport, auth, and sync/async semantics (`HTTPS + JWT`, `gRPC mTLS`, `Async Event / SQS`) rather than bare unlabeled arrows.
4. **Represent Failure & Fallback Paths Explicitly**: Include error branches (`alt` blocks in sequences, dashed fallback edges in flowcharts) showing timeouts, circuit breakers, or dead-letter queues.
5. **Run Mechanical Syntax Verification**: Validate balanced `subgraph`/`end` and `alt`/`end` blocks, quoted labels containing special characters, and zero Mermaid parser syntax errors via `node cli/verify.mjs`.

## Quantitative & Structural Guardrails
- Keep every single diagram strictly `<= 18` nodes and `<= 25` edges; split sprawling systems into a Level-1 Context diagram plus focused Level-2 Container diagrams.
- Always double-quote node labels containing parentheses, brackets, colons, slashes, or `<br/>` (e.g., `api["Order API (Go)"]`), preventing Mermaid lexer collisions.
- Every sequence diagram MUST model at least `1` failure/timeout branch (`alt` / `else` / `end`) alongside the primary success flow.
- Every diagram MUST be accompanied by a `3–6` bullet caption or legend explaining trust boundaries, synchronous vs. asynchronous links, and single points of failure.
- Avoid custom hard-coded dark/light CSS hex colors that break contrast in GitHub light vs. dark theme unless defining neutral accessible `classDef` palettes.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Spaghetti Everything-Diagrams**: Cramming 40 microservices, 12 tables, and CI pipelines into one unreadable hairball that nobody can scan.
- **Unquoted Special Characters**: Writing `A[Auth Service (OAuth2)]` without quotes, causing Mermaid renderers to crash with parse errors.
- **Mystery Arrows**: Drawing `A --> B` without specifying whether the call is synchronous HTTP, async queue message, or read-only replica query.
- **Stale Hand-Drawn PNGs**: Committing binary architecture screenshots with no version-controlled text source, guaranteeing diagram rot on the next sprint.
- **Unclosed Control Blocks**: Missing `end` keywords for nested `subgraph`, `alt`, `opt`, or `loop` blocks.

## Progressive References & Worked Example
- Diagram type selection, syntax safety rules, and readability budgets: [references/mermaid-syntax-and-c4-rules.md](references/mermaid-syntax-and-c4-rules.md)
- Complete worked example: [examples/webhook-delivery-diagrams.md](examples/webhook-delivery-diagrams.md)
