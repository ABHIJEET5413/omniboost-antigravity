---
name: sec-container-cloud-posture
category: 11-security-appsec
tags: [cspm, trivy, kubernetes-pss, cloud-security, seccomp]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Hardens container images, Kubernetes workloads, and cloud infrastructure
  posture via CVE scanning, CSPM checks, and kernel confinement.
  Use when scanning distroless or minimal container images with Trivy or Grype,
  enforcing Kubernetes Pod Security Standards restricted profiles, eliminating
  public storage buckets or open 0.0.0.0/0 security groups with Checkov,
  mandating AWS IMDSv2 hop limits, or authoring Linux seccomp and AppArmor
  runtime profiles.
  Do not use when auditing application SBOM dependency licenses or SLSA builds
  (use sec-supply-chain-sbom-audit), scrubbing leaked Git secrets
  (use sec-secret-leak-remediation), running OWASP web source audits
  (use sec-owasp-top10-audit), building STRIDE threat models
  (use sec-stride-threat-modeling), fuzzing REST or GraphQL APIs
  (use sec-api-fuzzing-abuse-cases), patching SQLi, XSS, or SSRF parsers
  (use sec-injection-xss-ssrf-defense), selecting encryption ciphers
  (use sec-applied-cryptography), or building GDPR erasure workflows
  (use sec-privacy-pii-gdpr).
---

# Container & Cloud Security Posture Hardening (CSPM & Runtime Confinement)

Act as a cloud and container security architect eliminating attack surface from OCI base images up through Kubernetes Pod admission, Linux kernel syscall filtering, and cloud IaaS network/storage configurations.

## Pre-Flight Inspection Gate

Before modifying Dockerfiles, Kubernetes manifests, or IaC definitions:

1. **Inventory Runtime & Cloud Surface**: Locate all Dockerfiles, Helm/Kustomize/Kubernetes manifests, Terraform/OpenTofu modules, and target node OS kernel capabilities (seccomp-bpf and AppArmor availability).
2. **Establish Baseline Findings**: Run read-only scans (`trivy image`, `trivy fs`, `checkov -d .`) to capture baseline fixable `HIGH`/`CRITICAL` CVEs and cloud misconfigurations.
3. **Map Legitimate Network & Filesystem Needs**: Document exact listening ports, required outbound egress CIDRs/domains, writable scratch mounts (`/tmp`), and whether the workload truly calls the Kubernetes API server.

## Deterministic Execution Protocol

Execute all six hardening layers and verify mechanically with zero suppressed critical violations:

1. **Layer 1 — Minimal Distroless Base & Immutable Digest Pinning**:
   - Convert application containers to multi-stage builds copying only compiled binaries or pruned runtime artifacts into `gcr.io/distroless/*` or Chainguard minimal bases pinned by `@sha256:` digest.
   - Strip shells (`/bin/sh`), package managers (`apt`, `apk`), and compilers from the final stage; declare explicit non-root `USER 65532:65532`.
2. **Layer 2 — Automated Image CVE Gating (Trivy / Grype)**:
   - Scan built OCI images in CI with `trivy image --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1` (or `grype --fail-on high --only-fixed`).
   - Remediate via base digest refresh and dependency upgrades; only apply time-bounded OpenVEX exemptions for proven non-exploitable CVEs.
3. **Layer 3 — Kubernetes Pod Security Standards (`restricted`)**:
   - Label namespaces with `pod-security.kubernetes.io/enforce: restricted`, `audit: restricted`, and `warn: restricted`.
   - Enforce `securityContext` on every Pod and Container: `runAsNonRoot: true`, `runAsUser: 65532`, `readOnlyRootFilesystem: true`, `allowPrivilegeEscalation: false`, `capabilities.drop: ["ALL"]`, `seccompProfile.type: RuntimeDefault` (or `Localhost`), and `automountServiceAccountToken: false`.
   - Provide bounded `emptyDir` mounts (`sizeLimit: 64Mi`) only for required temporary paths (`/tmp`).
4. **Layer 4 — Cloud Posture & Public Exposure Elimination (Checkov / CSPM)**:
   - Run `checkov -d infra/ --framework terraform kubernetes` to eliminate public S3/GCS buckets (`aws_s3_bucket_public_access_block` all four flags `true`), default-open `0.0.0.0/0` or `::/0` ingress on SSH/RDP/DB ports, unencrypted storage volumes, and wildcard IAM/bucket policies.
   - Enforce server-side encryption (SSE-KMS), access logging, TLS-only bucket transport policies (`aws:SecureTransport == false` Deny), and least-privilege egress security groups.
5. **Layer 5 — Instance Metadata Hardening (IMDSv2)**:
   - Enforce AWS EC2 `metadata_options { http_endpoint = "enabled"; http_tokens = "required"; http_put_response_hop_limit = 1 }` on all worker nodes and compute instances so containerized workloads cannot query host IAM roles via SSRF.
   - Use EKS Pod Identity / IRSA or GCP Workload Identity Federation instead of node-level instance profiles.
6. **Layer 6 — Kernel Syscall Confinement (seccomp-bpf & AppArmor)**:
   - Attach `RuntimeDefault` or a tailored least-privilege `Localhost` JSON seccomp profile defaulting to `SCMP_ACT_ERRNO` and blocking `ptrace`, `mount`, `bpf`, `kexec_load`, `unshare`, and raw socket families.
   - Apply AppArmor confinement profiles on Debian/Ubuntu nodes restricting filesystem write paths and network capabilities.

## Quantitative & Structural Guardrails

- **Image Vulnerability Ceiling**: `0` fixable `CRITICAL` and `0` fixable `HIGH` CVEs at image publish time (`trivy image --exit-code 1`).
- **Kubernetes PSS Compliance**: `100%` of application namespaces enforce `pod-security.kubernetes.io/enforce: restricted` with `0` `privileged`, `hostNetwork`, `hostPID`, or root UID containers.
- **Public Exposure Tolerance**: `0` publicly readable/writable storage buckets (except explicit CloudFront OAC origins); `0` security groups allowing `0.0.0.0/0` or `::/0` on ports `22`, `3389`, `3306`, `5432`, `6379`, or `27017`.
- **IMDSv2 Compliance**: `100%` of EC2 launch templates/instances enforce `http_tokens = "required"` and `http_put_response_hop_limit = 1`.
- **Syscall Confinement**: `100%` of Pods specify an explicit `seccompProfile` (`RuntimeDefault` or `Localhost`); `0` workloads run `Unconfined`.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Running containers as UID `0`, mounting `/var/run/docker.sock`, setting `privileged: true`, or granting `CAP_SYS_ADMIN` / `CAP_NET_RAW`.
- **Strictly Forbidden**: Referencing mutable `:latest` base image tags without `@sha256:` pinning or shipping shells/debuggers (`curl`, `bash`, `nc`) into production images.
- **Strictly Forbidden**: Leaving IMDSv1 enabled (`http_tokens = "optional"`) or setting `http_put_response_hop_limit = 2` on container host nodes.
- **Strictly Forbidden**: Adding `0.0.0.0/0` ingress rules "for temporary troubleshooting" or suppressing Checkov findings via blanket `--skip-check` flags without documented resource-level exception IDs.
- **Strictly Forbidden**: Leaving `automountServiceAccountToken: true` on pods that do not communicate with the Kubernetes API.

## Progressive References & Worked Example

- K8s PSS `restricted` matrix, Trivy/Grype/Checkov CI flags, CSPM & seccomp guide: [references/cspm-k8s-pss-hardening-guide.md](references/cspm-k8s-pss-hardening-guide.md)
- Hardened distroless Dockerfile, PSS Deployment, Terraform IMDSv2/S3/SG & seccomp profile: [examples/trivy-checkov-pss-restricted-hardening.md](examples/trivy-checkov-pss-restricted-hardening.md)
