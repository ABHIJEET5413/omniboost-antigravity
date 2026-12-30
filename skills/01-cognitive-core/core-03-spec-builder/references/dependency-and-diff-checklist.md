# Dependency Verification & Minimal Diff Checklist

## 1. Preventing Hallucinated APIs (Manifest-First Rule)

Fast models frequently mix syntax across major versions (e.g., Pydantic v1 `.dict()` vs. v2 `.model_dump()`, Express 4 async errors vs. Express 5, React Router v5 vs. v6, PyTorch `torch.cuda.amp.autocast` vs. `torch.amp.autocast`, Zod v3 vs. v4).

Before importing any external API:
1. **Check the exact version** in `package.json` / `package-lock.json` / `pyproject.toml` / `Cargo.toml` / `go.mod`.
2. **Verify actual exports locally** when unsure:
   - Node.js: inspect `node_modules/<pkg>/package.json` or `index.d.ts`.
   - Python: inspect installed package metadata or run a one-line `python -c "import pkg; print(pkg.__version__)"`.
   - Existing codebase: grep existing call sites to follow established project idioms and wrapper utilities.
3. **Never add an unlisted dependency silently**: If a capability requires a new package, stop and confirm it against `docs/SPEC.md` (and check whether standard library primitives already solve it with zero dependencies).

## 2. Minimal Diff Discipline

When modifying existing production files:
- **Preserve Unrelated Code**: Do not re-sort imports, reformat untouched functions, or rename unrelated variables in the same commit as a feature change.
- **Avoid Copy-Paste Duplication**: Inspect neighboring helpers in the same package before writing duplicate date, auth, SQL, or retry utilities.
- **Keep Diffs Inspectable**: After each 1–3 file cycle, inspect `git diff --stat` (when in a git repo) to confirm every modified line serves the active milestone.

## 3. Clean Error-Handling Patterns

| Anti-Pattern | Production Replacement |
| --- | --- |
| Swallowing an exception inside an empty `catch` block | Log structured context with correlation ID and either rethrow a typed domain error or return an explicit fallback result |
| Catching broad `Exception` / `unknown` and returning HTTP 200 | Map known validation/auth/conflict errors to 400/401/403/409 and unknown faults to 500 without leaking stack traces |
| Returning `null` ambiguously for both "not found" and "DB down" | Propagate storage errors; reserve `null` / `NotFoundError` strictly for absent records |
| Unbounded retries in a tight `while (true)` loop | Cap retry attempts (e.g., 3–5), apply exponential backoff + jitter, and retry only idempotent/transient faults |
