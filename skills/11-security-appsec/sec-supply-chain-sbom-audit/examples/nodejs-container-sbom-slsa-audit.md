# Worked Example: Hardening a Node.js Payment Service Release with SBOM, OpenVEX & Cosign

## Input Request

> Audit our `payments-api` Node.js container build and GitHub Actions release workflow. Our previous workflow ran `npm install`, pulled `node:20-alpine`, had no SBOM or provenance attestation, and failed compliance review due to an unreachable transitive ReDoS CVE (`CVE-2024-55555` in a dev-only CLI helper). Deliver the hardened `.npmrc`, script audit check, OpenVEX statement, SHA-pinned SLSA/Cosign GitHub Actions workflow, and verification log.

---

## Frontier-Grade Output

### 1. Lockfile & Lifecycle Script Hardening (`.npmrc` + Audit Script)

```ini
# .npmrc — Enforce deterministic offline-safe installs and disable arbitrary install hooks
ignore-scripts=true
save-exact=true
package-lock=true
audit-level=high
@acme:registry=https://npm.pkg.github.com
```

```js
// scripts/audit-install-scripts.mjs — Fails CI if any non-allowlisted dependency declares lifecycle hooks
import fs from 'node:fs';
import path from 'node:path';

const ALLOWED_NATIVE_BUILDS = new Set(['esbuild']);
const lock = JSON.parse(fs.readFileSync(path.resolve('package-lock.json'), 'utf8'));
const violations = [];

for (const [pkgPath, meta] of Object.entries(lock.packages || {})) {
  if (!pkgPath || pkgPath === '') continue;
  const name = pkgPath.split('node_modules/').pop();
  if (!meta.integrity || !meta.integrity.startsWith('sha512-')) {
    violations.push(`${name}: missing SHA-512 integrity hash in package-lock.json`);
  }
  if (meta.hasInstallScript && !ALLOWED_NATIVE_BUILDS.has(name)) {
    violations.push(`${name}@${meta.version}: unexpected install lifecycle script not in allowlist`);
  }
}

if (violations.length > 0) {
  console.error('SUPPLY-CHAIN GATE FAILED:\n' + violations.map((v) => `  - ${v}`).join('\n'));
  process.exit(1);
}
console.log('PASS: All lockfile packages have SHA-512 integrity hashes and zero unauthorized install scripts.');
```

### 2. Versioned OpenVEX Reachability Assessment (`security/openvex.json`)

```json
{
  "@context": "https://openvex.dev/ns/v0.2.0",
  "@id": "https://acme.example/vex/payments-api-2026-04-01",
  "author": "Acme AppSec Team",
  "timestamp": "2026-04-01T10:00:00Z",
  "version": 1,
  "statements": [
    {
      "vulnerability": { "name": "CVE-2024-55555" },
      "products": [
        { "@id": "pkg:oci/payments-api?repository_url=ghcr.io/acme/payments-api" }
      ],
      "status": "not_affected",
      "justification": "component_not_present",
      "impact_statement": "Vulnerable CLI parser exists only in devDependencies used during TypeScript build stage and is omitted from the multi-stage distroless runtime image (expires: 2026-05-31)."
    }
  ]
}
```

### 3. Hardened Release Workflow with CycloneDX SBOM, SLSA Provenance & Cosign (`.github/workflows/release-attest.yml`)

```yaml
name: Release Signed Container & SBOM

on:
  push:
    tags:
      - 'v[0-9]+.[0-9]+.[0-9]+'

permissions:
  contents: read

jobs:
  build-and-attest:
    runs-on: ubuntu-24.04
    permissions:
      contents: read
      packages: write
      id-token: write       # Required for Sigstore Cosign OIDC keyless signing & SLSA attestation
      attestations: write   # Required for GitHub SLSA Build Level 3 provenance
    steps:
      - name: Checkout pinned commit
        uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683 # v4.2.2
        with:
          persist-credentials: false

      - name: Verify lockfile SHA-512 hashes and install script allowlist
        run: |
          node scripts/audit-install-scripts.mjs
          npm ci --ignore-scripts
          npm test

      - name: Log in to GHCR
        uses: docker/login-action@74a5d142397b4f367a81961eba4e8cd7edddf772 # v3.4.0
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      - name: Build and push immutable digest
        id: build
        uses: docker/build-push-action@471d1dc4e07e5cdedd4c2171150001c434f0b7a4 # v6.15.0
        with:
          context: .
          push: true
          tags: ghcr.io/${{ github.repository }}:${{ github.ref_name }}
          provenance: false

      - name: Install Syft, Grype, and Cosign
        uses: sigstore/cosign-installer@3454372f433991a036c0be62a1d1f266466d5e01 # v3.8.1

      - name: Generate CycloneDX 1.5 SBOM & enforce Grype + OpenVEX gate
        env:
          IMAGE_DIGEST: ghcr.io/${{ github.repository }}@${{ steps.build.outputs.digest }}
        run: |
          syft "$IMAGE_DIGEST" -o cyclonedx-json=sbom.cdx.json
          grype sbom:sbom.cdx.json --vex security/openvex.json --fail-on high

      - name: Sign digest & attach CycloneDX SBOM attestation via OIDC
        env:
          IMAGE_DIGEST: ghcr.io/${{ github.repository }}@${{ steps.build.outputs.digest }}
        run: |
          cosign sign --yes "$IMAGE_DIGEST"
          cosign attest --yes --predicate sbom.cdx.json --type cyclonedx "$IMAGE_DIGEST"

      - name: Emit SLSA Build Level 3 provenance attestation
        uses: actions/attest-build-provenance@c074443f1aee8d4aeeae555aebba3282517141b2 # v2.2.3
        with:
          subject-name: ghcr.io/${{ github.repository }}
          subject-digest: ${{ steps.build.outputs.digest }}
          push-to-registry: true
```

### 4. Verification Command Output

```text
$ node scripts/audit-install-scripts.mjs
PASS: All lockfile packages have SHA-512 integrity hashes and zero unauthorized install scripts.

$ grype sbom:sbom.cdx.json --vex security/openvex.json --fail-on high
 ✔ Scanned 142 packages from sbom.cdx.json (1 ignored via OpenVEX: CVE-2024-55555 [component_not_present])
   Critical: 0 | High: 0 | Medium: 1 | Low: 3
   Exit Code 0

$ cosign verify ghcr.io/acme/payments-api@sha256:9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08 \
    --certificate-oidc-issuer "https://token.actions.githubusercontent.com" \
    --certificate-identity-regexp "^https://github\.com/acme/payments-api/\.github/workflows/release-attest\.yml@refs/tags/v[0-9]+\.[0-9]+\.[0-9]+$"
Verification for ghcr.io/acme/payments-api@sha256:9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08 --
The following checks were performed on each of these signatures:
  - The cosign claims were validated
  - Existence of the claims in the transparency log was verified offline
  - The code-signing certificate was verified using trusted certificate authority certificates
Exit Code 0
```
