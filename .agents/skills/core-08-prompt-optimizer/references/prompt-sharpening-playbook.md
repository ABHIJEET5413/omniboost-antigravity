# Prompt Sharpening & Anti-Bloat Playbook

## 1. Why Everyday Models Fail on Vague Prompts

Fast, budget, and open-weight models do not struggle because they lack syntax knowledge—they fail when a prompt leaves **five critical dimensions underspecified**:
1. **Unbounded Scope**: Without explicit Non-Goals, the model refactors untouched files or installs unrequested packages.
2. **Unverified Environment**: Without a Pre-Flight instruction to inspect manifests/lockfiles, the model guesses outdated framework APIs.
3. **Subjective Quality Targets**: Phrases like *"make it fast and secure"* give the model zero decision boundary; concrete targets (*"batch SQL queries to <= 2 per request; enforce tenant_id check returning 403"*) lock behavior reliably.
4. **Lost-in-the-Middle Dilution**: Burying critical rules in paragraph 7 of a 2,000-word prompt causes high dropout rates. Short numbered lists at the top and bottom maintain high adherence.
5. **No Mechanical Stop Condition**: Without a required verification command (`npm test`, `pytest`, `node cli/verify.mjs`), the model declares victory on visual inspection alone.

## 2. Adjective-to-Constraint Translation Table

| Weak Draft Phrase (Replace This) | Falsifiable Replacement Constraint |
| --- | --- |
| "Make the API fast" | "p95 latency <= 120 ms; collection endpoint issues <= 2 SQL queries (zero N+1)" |
| "Make authentication secure" | "Verify JWT signature + exp (401) and DB membership role OWNER/ADMIN for `:teamId` (403)" |
| "Keep the UI responsive and nice" | "Render loading skeleton (`aria-busy`), empty CTA, actionable error retry, and 375px/1280px grids" |
| "Add good test coverage" | "Add unit + integration tests covering happy path, 400 validation, 401/403 auth, and concurrency replay" |
| "Summarize concisely" | "Output <= 120 lines in Markdown table + 5 bullet points; cite exact file:line for every claim" |
| "Avoid bugs in ML training" | "Split train/val/test BEFORE fitting any scaler/encoder; pass 1-batch overfit check; report PR-AUC & F1" |

## 3. The 6-Part C-I-O-C-F-V Prompt Blueprint

Structure every high-reliability prompt in this exact order (front-load goal and output shape, back-load firewall and verification gate):
1. **Context (`C`)**: Workspace files/manifests to read first (`Read package.json and src/routes.ts before editing`).
2. **Intent & Non-Goals (`I`)**: Exact outcome + 2–3 things explicitly forbidden from changing.
3. **Output Contract (`O`)**: Exact file paths, schema, or character/line cap.
4. **Checkable Constraints (`C`)**: 3–6 numeric/structural invariants.
5. **Failure Firewall (`F`)**: Top 3–4 anti-patterns banned for this task.
6. **Verification Gate (`V`)**: Exact command(s) to run and report verbatim exit codes.

## 4. Platform-Specific Sizing Budgets

| Target Platform | Recommended Budget | Special Rule |
| --- | --- | --- |
| Coding Agent Task Prompt (Antigravity / Claude Code / Codex / Cursor) | `120–350` words | Point to disk files rather than pasting whole files into chat |
| ChatGPT Custom GPT / Project Instructions | Strictly `<= 7,500` chars | Put deep checklists into uploaded Knowledge Pack files |
| API Structured System Prompt | `150–600` tokens | Pair with JSON Schema / tool schema + few-shot boundary case |
