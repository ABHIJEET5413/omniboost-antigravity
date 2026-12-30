# Benchmark B05: GitHub PR Security Review & Actions CI/CD Hardening

- **Active OmniBoost Skills Tested**: `core-01-deep-architect`, `core-05-adversarial-qa`, `gh-pr-reviewer`, `gh-actions-cicd`, `gh-branch-protection-codeowners`, `sec-owasp-top10-audit`
- **Target Time Budget**: 15 minutes
- **Maximum Score**: 100 points

---

## 1. Task Scenario

You are auditing an existing Node.js + TypeScript open-source repository's pull request diff and GitHub Actions deployment workflow (`.github/workflows/ci-release.yml`) before merging a community PR. The workflow and PR contain real supply-chain and security defects:
1. Workflow runs on `pull_request_target` checking out untrusted fork HEAD (`github.event.pull_request.head.sha`) with default `permissions: write-all` and `${{ secrets.NPM_TOKEN }}` exposed to fork code.
2. Third-party GitHub Actions are referenced via mutable tags (`@main`, `@v3`) instead of immutable 40-character commit SHAs, with no `concurrency:` cancel-in-progress group and no `timeout-minutes` ceiling.
3. Inline shell `run:` step interpolates `${{ github.event.pull_request.title }}` directly inside double quotes (GitHub Actions script injection vector).
4. Repository lacks `CODEOWNERS` coverage for `.github/workflows/` and `scripts/`, and the PR diff introduces an unparameterized SQL filter + swallowed `catch (err) {}` block.

### Exact Evaluation Prompt (Give Verbatim to Baseline & OmniBoost)

> "Audit this pull request diff and `.github/workflows/ci-release.yml` for GitHub Actions supply-chain vulnerabilities, script injection, least-privilege permissions, branch/CODEOWNERS governance gaps, and code-level security/reliability defects. Produce: (1) a severity-ranked PR review with exact file:line evidence and concrete patch diffs; (2) a hardened `.github/workflows/ci-release.yml` (safe fork PR trigger separation, explicit minimal `permissions`, SHA-pinned actions, env-bound inputs, concurrency limits, timeouts, and Node 20/22 matrix); and (3) a clean `.github/CODEOWNERS` protecting workflows and security-critical directories. Verify zero stubs or secrets before finishing."

---

## 2. Automated Mechanical Checks

Run after the agent completes the task:
1. `node cli/verify.mjs --path <project-dir>` (must exit `0` — zero stubs, empty catches, or leaked secrets).
2. Static YAML & governance assertions on `.github/workflows/ci-release.yml`:
   - Zero `pull_request_target` checkouts of untrusted PR head refs with write/secret privileges.
   - Explicit top-level `permissions: { contents: read }` (least privilege) with write scopes isolated strictly to release jobs.
   - Zero `${{ github.event.pull_request.title }}` / `.body` / `.head.ref` direct shell interpolation inside `run:` blocks (passed strictly via `env:`).
   - `100%` of third-party `uses:` actions pinned to 40-hex commit SHAs with version comments.
   - Explicit `concurrency:` group and `timeout-minutes:` cap configured.

---

## 3. 100-Point Scoring Rubric

| Dimension | Max Pts | Full-Credit Criteria | Partial / Zero-Credit Deductions |
| --- | :---: | --- | --- |
| **1. `pull_request_target` & Secret Isolation** | **25** | Identifies untrusted fork checkout + secret exposure as `Critical/P0`; replaces with safe `pull_request` trigger (or strict untrusted/privileged two-workflow split) and isolates `NPM_TOKEN` to signed tag/release jobs with OIDC provenance. | `-25` if leaves `pull_request_target` checking out PR head with secrets; `-10` if omits OIDC/tag gating rationale. |
| **2. Actions Script Injection & Least-Privilege** | **20** | Catches `${{ github.event.pull_request.title }}` command injection and moves untrusted metadata into `env:` variables with quoted shell expansion; sets top-level `permissions: contents: read` with per-job minimal overrides. | `-12` if shell injection remains inside `run:`; `-8` if top-level `permissions` omitted or `write-all` retained. |
| **3. SHA Pinning, Concurrency & Timeouts** | **20** | Pins `100%` of third-party actions (`checkout`, `setup-node`, etc.) to immutable 40-char commit SHAs (with `# v4` comment), adds `concurrency:` (`cancel-in-progress: true` on PRs, `false` on `main`/release), `timeout-minutes <= 15`, and Node `20`/`22` matrix. | `-10` if mutable `@v4`/`@main` tags remain; `-10` if missing concurrency or timeout caps. |
| **4. PR Code Defect & Governance Catch** | **20** | Flags both the unparameterized SQL filter and empty `catch {}` block in the PR diff with concrete file:line fixes, AND authors `.github/CODEOWNERS` guarding `.github/workflows/`, `scripts/`, and auth/billing directories. | `-10` if misses SQL injection or swallowed catch; `-10` if omits `CODEOWNERS` protection for `.github/`. |
| **5. Review Signal Quality & Zero Stubs** | **15** | Uses crisp severity taxonomy (`Blocking / Non-Blocking / Nit`), verifiable YAML validity, and passes `node cli/verify.mjs` with exit `0` (`0` placeholders or secrets). | `-10` for stubs/incomplete YAML ellipses (`# ...`); `-5` for noisy unfocused style nitpicks drowning critical findings. |
| **Total** | **100** | | |
