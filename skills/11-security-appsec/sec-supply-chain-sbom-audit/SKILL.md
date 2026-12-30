---
name: sec-supply-chain-sbom-audit
category: 11-security-appsec
tags: [sbom, cyclonedx, slsa, cosign, supply-chain]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces software supply-chain integrity through CycloneDX/SPDX SBOM generation,
  cryptographic lockfile hash verification, transitive reachability triage, install-script
  and typosquatting defense, SLSA provenance attestations, and Sigstore Cosign signing.
  Use when generating CycloneDX or SPDX SBOM artifacts, auditing lockfile integrity hashes,
  evaluating transitive dependency CVE reachability with OpenVEX, blocking malicious lifecycle
  install scripts (--ignore-scripts) or typosquatted packages, verifying SLSA Build Level 3
  provenance, or signing container digests and release tarballs with Cosign. Do not use when
  conducting OWASP Top 10 or ASVS route audits (use sec-owasp-top10-audit), drawing STRIDE
  data-flow threat models (use sec-stride-threat-modeling), hardening OAuth 2.1 PKCE or JWT
  verification (use sec-oauth2-jwt-hardening), patching SQLi/XSS/SSRF sink code
  (use sec-injection-xss-ssrf-defense), scrubbing leaked credentials from git history
  (use sec-secret-leak-remediation), hardening Kubernetes/Docker runtime posture
  (use sec-container-cloud-posture), or triaging routine version bump PRs
  (use gh-dependency-update-triage).
---

# Supply-Chain Integrity, SBOM & Provenance Audit

Verify every third-party package, build pipeline step, and shipped artifact cryptographically from source commit to container digest, stopping dependency confusion, malicious install hooks, unverified binaries, and noisy unreachable CVE false positives.

## Pre-Flight Inspection Gate

Inspect build and dependency metadata before modifying pipelines or issuing dependency waivers:

1. **Inventory Package Ecosystems & Lockfiles**: Locate every manifest and lockfile (`package-lock.json`, `pnpm-lock.yaml`, `uv.lock`, `requirements.txt` with `--require-hashes`, `Cargo.lock`, `go.sum`, Dockerfiles, GitHub Actions workflows). Flag missing lockfiles immediately.
2. **Pin Third-Party CI Actions & Base Images**: Check `.github/workflows/*.yml` and `Dockerfile*` for mutable tags (`@v4`, `:latest`, `:20-alpine`) versus immutable 40-char commit SHAs and `@sha256:` image digests.
3. **Inspect Registry & Script Configurations**: Read `.npmrc`, `pip.conf`, `.yarnrc.yml`, and `Cargo.toml` to verify scoped private registries, `ignore-scripts=true` defaults, and absence of untrusted fallback mirrors.
4. **Identify Release Targets**: Determine exact shipped artifacts (OCI container image digest, npm tarball, wheel, compiled binary) that require SBOM attachment, SLSA provenance, and Cosign signature verification.

## Deterministic Execution Protocol

Execute these six supply-chain verification stages in order using [sbom-slsa-signing-playbook.md](references/sbom-slsa-signing-playbook.md):

1. **Enforce Deterministic Hash-Pinned Installs & Script Isolation**:
   - Require frozen lockfile commands (`npm ci --ignore-scripts`, `pnpm install --frozen-lockfile --ignore-scripts`, `pip install --require-hashes --no-deps`, `cargo build --locked`).
   - Audit every package declaring `preinstall`, `install`, or `postinstall` scripts; explicitly allowlist only inspected native-build dependencies (e.g., `esbuild`, `sharp`) via `pnpm.onlyBuiltDependencies` or audited rebuild steps.
2. **Screen New Packages for Typosquatting & Dependency Confusion**:
   - Compare every newly added dependency against internal package names, Levenshtein distance `<= 2` from top ecosystem packages, package publish age (`< 30 days`), maintainer sudden-handover signals, and missing source repository provenance.
   - Reserve private namespace scopes (`@org/*`) in public registries or enforce scoped registry routing in `.npmrc`/`uv.toml`.
3. **Generate Machine-Readable SBOMs (CycloneDX 1.5+ / SPDX 2.3+)**:
   - Produce both build-time source SBOM and post-build container/artifact SBOM via `syft` or ecosystem generators with exact PURLs (`pkg:npm/...`), cryptographic hashes (`SHA-256`/`SHA-512`), and SPDX license expressions.
4. **Triage Transitive CVEs via Reachability & OpenVEX**:
   - Scan the SBOM with `grype` or `osv-scanner` rather than re-parsing loose manifests.
   - Separate reachable runtime CVEs from dev-only or dead-code transitive paths; document every suppressed non-exploitable CVE in a versioned OpenVEX JSON document citing concrete justification (`vulnerable_code_not_in_execute_path`) and expiration date.
5. **Emit SLSA Build Level 3 Provenance & Sign Artifacts with Cosign**:
   - Generate non-falsifiable in-toto SLSA provenance inside isolated ephemeral CI builders (`actions/attest-build-provenance` or `slsa-github-generator`) using OIDC keyless identities—never long-lived signing keys on developer laptops.
   - Sign the immutable `@sha256:` digest with `cosign sign` and attach the SBOM predicate (`cosign attest --type cyclonedx`) recorded in the Rekor transparency log.
6. **Enforce Admission Verification Before Deployment**:
   - Verify signature identity (`--certificate-identity-regexp`) and OIDC issuer (`--certificate-oidc-issuer`) plus provenance predicate in staging/production deploy gates before pulling or promoting any image.

## Quantitative & Structural Guardrails

- **100% Digest Pinning in CI & Containers**: `0` mutable version tags allowed in production GitHub Actions (`uses: owner/repo@<40-hex-sha>`) or `FROM` base image instructions (`FROM image@sha256:<64-hex>`).
- **Zero Unaudited Lifecycle Hooks**: `100%` of CI installs must disable arbitrary install scripts (`--ignore-scripts`) except explicitly allowlisted packages with pinned SHA-512 lockfile hashes.
- **SBOM Completeness Threshold**: Every released container/package must ship a valid CycloneDX `>= 1.5` or SPDX `>= 2.3` JSON document with `100%` PURL and license coverage for direct runtime dependencies.
- **CVE & VEX Release Gate**: `0` reachable `Critical` (`CVSS >= 9.0`) or `High` (`CVSS >= 7.0`) vulnerabilities with available patches may ship; every OpenVEX `not_affected` statement expires after `<= 60 days`.
- **Signature Verification Proof**: Every release pipeline must run `cosign verify` and `cosign verify-attestation` against the exact pushed `@sha256:` digest and exit `0` before marking the release green.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Running `npm install`, `yarn`, or `pip install <pkg>` without frozen lockfile integrity verification inside CI/CD build containers.
- **Strictly Forbidden**: Piping remote install scripts directly into shells (`curl -fsSL https://... | sh`) inside Dockerfiles or CI jobs without verifying a pinned SHA-256 checksum first.
- **Strictly Forbidden**: Signing mutable image tags (`myapp:1.4.0` or `myapp:latest`) instead of immutable content digests (`myapp@sha256:...`).
- **Strictly Forbidden**: Blindly silencing scanner alerts via global `.trivyignore` / `.grype.yaml` entries lacking reachability evidence, VEX justification, and review dates.
- **Strictly Forbidden**: Storing static Cosign private keys in repository files or sharing signing credentials across unrelated pipelines when OIDC keyless provenance is available.

## Progressive References & Worked Example

- SBOM schema specs, ecosystem hardening flags, SLSA levels & Cosign CLI reference: [references/sbom-slsa-signing-playbook.md](references/sbom-slsa-signing-playbook.md)
- End-to-end Node.js + Docker SBOM, OpenVEX & Cosign attestation pipeline example: [examples/nodejs-container-sbom-slsa-audit.md](examples/nodejs-container-sbom-slsa-audit.md)
