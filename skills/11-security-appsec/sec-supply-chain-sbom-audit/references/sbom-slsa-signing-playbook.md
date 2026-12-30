# SBOM, Lockfile Hardening, SLSA Provenance & Cosign Playbook

Use this playbook to select SBOM standards, enforce deterministic hash-pinned package installs, verify SLSA v1.0 build levels, and execute reproducible Sigstore Cosign signing and verification gates.

## 1. CycloneDX 1.5 vs. SPDX 2.3 Selection Matrix

| Dimension | CycloneDX 1.5 (JSON) | SPDX 2.3 (JSON / Tag-Value) |
| --- | --- | --- |
| **Primary Strength** | AppSec vulnerability triage, native VEX (`vulnerabilities[]`), dependency graphs, SaaS/ML-BOM | ISO/IEC 5962 legal & license compliance, enterprise procurement exchange |
| **Component Identifier** | Package URL (`purl`) + CPE + cryptographic hashes (`SHA-256`/`SHA-512`) | `SPDXID` + `externalRefs` (`PACKAGE-MANAGER` PURL) + checksums |
| **Attestation Predicate Type** | `https://cyclonedx.org/bom` (`cosign attest --type cyclonedx`) | `https://spdx.dev/Document` (`cosign attest --type spdxjson`) |
| **Recommended Default** | Primary CI/CD security & Grype/OSV scanning format | Export alongside CycloneDX when enterprise customers mandate ISO SPDX |

## 2. Ecosystem Lockfile & Install-Script Hardening Matrix

| Ecosystem | Deterministic Hash-Verified Command | Lifecycle Script & Confusion Guard |
| --- | --- | --- |
| **npm (Node.js)** | `npm ci --ignore-scripts --audit=false` | Commit `package-lock.json` (`lockfileVersion: 3`, SHA-512 `integrity`); set `ignore-scripts=true` in `.npmrc`; inspect with `npx can-i-ignore-scripts` |
| **pnpm** | `pnpm install --frozen-lockfile --ignore-scripts` | Configure `pnpm.onlyBuiltDependencies` allowlist; verify `pnpm-lock.yaml` integrity hashes |
| **Python (`uv` / `pip`)** | `uv sync --frozen --no-build-isolation` or `pip install --require-hashes --only-binary=:all: -r requirements.lock` | Ban `setup.py` sdist arbitrary code execution via `--only-binary=:all:` unless audited; pin wheel SHA-256 digests |
| **Go** | `go mod download && go mod verify` | Commit `go.sum`; enforce `GOSUMDB=sum.golang.org` and `GOPRIVATE=github.com/org/*` |
| **Rust (Cargo)** | `cargo build --locked --release` | Commit `Cargo.lock`; inspect `build.rs` and proc-macro crates with `cargo-vet` / `cargo-deny` |
| **Docker / OCI** | `FROM gcr.io/distroless/nodejs22-debian12@sha256:<digest>` | Pin every `FROM` stage by `@sha256:` digest; verify downloaded binaries via `sha256sum -c` |

## 3. SLSA v1.0 Build Track Requirements

| SLSA Build Level | Required Guarantees | Reference CI Mechanism |
| --- | --- | --- |
| **Level 1** | Automated build script produces structured provenance documenting inputs & build command | CI workflow emits in-toto provenance JSON |
| **Level 2** | Hosted build platform generates signed provenance (cannot be forged after build) | GitHub Actions / Cloud Build OIDC-signed attestation |
| **Level 3** | Hardened, isolated, ephemeral build platform prevents tenant/job tampering with provenance signing process | Reusable trusted workflow (`actions/attest-build-provenance@<sha>` or `slsa-github-generator` isolated runner) |

## 4. Cosign Keyless OIDC Signing, Attestation & Admission Commands

```bash
# 1. Resolve immutable container digest (never sign mutable :tag)
DIGEST="ghcr.io/acme/payments-api@sha256:4b825dc642cb6eb9a060e54bf8d69288fbee4904a1b2c3d4e5f60718293a4b5c"

# 2. Generate CycloneDX 1.5 SBOM directly from the immutable image digest
syft "$DIGEST" -o cyclonedx-json=sbom.cdx.json

# 3. Scan SBOM with Grype and filter non-reachable findings via OpenVEX
grype sbom:sbom.cdx.json --vex security/openvex.json --fail-on high

# 4. Keyless OIDC sign + attach CycloneDX SBOM attestation (recorded in Rekor)
cosign sign --yes "$DIGEST"
cosign attest --yes --predicate sbom.cdx.json --type cyclonedx "$DIGEST"

# 5. Admission verification gate (exact OIDC issuer + workflow ref identity)
cosign verify "$DIGEST" \
  --certificate-oidc-issuer "https://token.actions.githubusercontent.com" \
  --certificate-identity-regexp "^https://github\.com/acme/payments-api/\.github/workflows/release-attest\.yml@refs/tags/v[0-9]+\.[0-9]+\.[0-9]+$"

cosign verify-attestation "$DIGEST" \
  --type cyclonedx \
  --certificate-oidc-issuer "https://token.actions.githubusercontent.com" \
  --certificate-identity-regexp "^https://github\.com/acme/payments-api/\.github/workflows/release-attest\.yml@refs/tags/v[0-9]+\.[0-9]+\.[0-9]+$" \
  | jq -r '.payload | @base64d | fromjson | .predicate.components | length'
```

## 5. OpenVEX Reachability Justifications (Valid Enum Values)

Only accept these five standardized OpenVEX `not_affected` justification values when suppressing a transitive CVE:
1. `component_not_present` — Library exists in build stage only and is absent from runtime distroless image.
2. `vulnerable_code_not_present` — Vulnerable module/file is stripped or compiled out.
3. `vulnerable_code_not_in_execute_path` — Call-graph analysis proves application never imports or invokes the vulnerable symbol.
4. `vulnerable_code_cannot_be_controlled_by_adversary` — Input to the symbol is strictly static compile-time constants.
5. `inline_mitigations_already_exist` — Enforced guard prevents the vulnerable branch (must cite exact `file:line` and test ID).
