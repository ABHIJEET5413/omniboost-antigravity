# CSPM, Kubernetes Pod Security Standards & Kernel Confinement Reference

Use this playbook to verify container CVE gates, Kubernetes `restricted` admission requirements, cloud IaC posture policies, and Linux seccomp/AppArmor confinement profiles.

## 1. Kubernetes Pod Security Standards (`restricted`) Compliance Checklist

| Field Path | `restricted` Requirement | Rejection Cause if Misconfigured |
| --- | --- | --- |
| `spec.hostNetwork` / `hostPID` / `hostIPC` | `false` or omitted | Host namespace breakout / sniff sibling pod traffic |
| `spec.securityContext.runAsNonRoot` | `true` | Root execution inside container namespace |
| `spec.securityContext.runAsUser` | Non-zero integer (recommend `65532`) | Explicit UID `0` overrides image `USER` |
| `spec.securityContext.seccompProfile.type` | `RuntimeDefault` or `Localhost` | Unconfined kernel syscall attack surface |
| `containers[*].securityContext.allowPrivilegeEscalation` | `false` | Setuid binaries or ambient caps can elevate privileges |
| `containers[*].securityContext.capabilities.drop` | `["ALL"]` (may only re-add `NET_BIND_SERVICE` if strictly required) | Retains `NET_RAW`, `CHOWN`, `DAC_OVERRIDE`, etc. |
| `containers[*].securityContext.readOnlyRootFilesystem` | `true` (defense-in-depth beyond PSS) | Allows in-container binary tampering or malware drop |
| `spec.automountServiceAccountToken` | `false` (unless Pod queries K8s API) | Exposes bearer JWT at `/var/run/secrets/kubernetes.io/serviceaccount/token` |
| `spec.volumes[*]` | Only `configMap`, `csi`, `downwardAPI`, `emptyDir`, `ephemeral`, `persistentVolumeClaim`, `projected`, `secret` | `hostPath` volumes enable node filesystem takeover |

## 2. Container & IaC Scanner Gate Commands

| Tool | Target Surface | Production CI Command | Exit Gate |
| --- | --- | --- | --- |
| **Trivy (Image)** | Built OCI image / tarball | `trivy image --severity HIGH,CRITICAL --ignore-unfixed --scanners vuln,secret,misconfig --exit-code 1 <image>@sha256:<digest>` | Exit `0` only if `0` fixable HIGH/CRITICAL CVEs and `0` embedded secrets |
| **Grype** | OCI image / SBOM | `grype <image>@sha256:<digest> --fail-on high --only-fixed -o sarif --file grype.sarif` | Exit `0` on `0` fixable HIGH/CRITICAL findings |
| **Checkov (Terraform)** | AWS/GCP/Azure IaC | `checkov -d infra/ --framework terraform --compact --quiet --check HIGH,CRITICAL` (or full policy run) | Exit `0` with `0` failed checks |
| **Checkov (K8s)** | K8s YAML / Helm render | `checkov -d k8s/ --framework kubernetes --compact --quiet` | Exit `0` across CKV_K8S_* security context and network policy checks |
| **kube-linter / Kyverno CLI** | Rendered manifests | `kyverno apply policies/ --resource k8s/rendered.yaml` | `0` policy violations before merge |

## 3. High-Impact Cloud CSPM Controls (AWS / GCP / Azure)

| Cloud Risk | Checkov ID (AWS) | Mandatory Hardened Configuration |
| --- | --- | --- |
| Public S3 bucket exposure | `CKV_AWS_53..56` | `aws_s3_bucket_public_access_block`: all four attributes (`block_public_acls`, `block_public_policy`, `ignore_public_acls`, `restrict_public_buckets`) set to `true` |
| Unencrypted S3 / HTTP transport | `CKV_AWS_19`, `CKV2_AWS_6` | `aws_s3_bucket_server_side_encryption_configuration` (`aws:kms`) + bucket policy denying `aws:SecureTransport = false` |
| Open management/DB security group | `CKV_AWS_24`, `CKV_AWS_25`, `CKV_AWS_260` | Zero `0.0.0.0/0` or `::/0` ingress on ports `22`, `3389`, `3306`, `5432`, `6379`; replace SSH with SSM Session Manager |
| EC2 IMDSv1 credential theft | `CKV_AWS_79` | `metadata_options { http_endpoint = "enabled"; http_tokens = "required"; http_put_response_hop_limit = 1 }` |
| Unencrypted EBS / RDS volumes | `CKV_AWS_3`, `CKV_AWS_16` | `encrypted = true`, `storage_encrypted = true`, KMS customer-managed key with `enable_key_rotation = true` |
| Missing VPC Flow Logs / CloudTrail | `CKV2_AWS_11`, `CKV_AWS_67` | Multi-region CloudTrail with log file validation (`enable_log_file_validation = true`) and VPC Flow Logs enabled |

## 4. Linux Kernel Syscall & AppArmor Confinement Rules

### High-Risk Syscalls Blocked by Default in Least-Privilege Seccomp Profiles

| Syscall Group | Blocked Syscalls | Container Escape / Abuse Prevented |
| --- | --- | --- |
| **Kernel & Module Control** | `init_module`, `finit_module`, `delete_module`, `kexec_load`, `kexec_file_load`, `reboot`, `bpf` | Loading rootkits, eBPF host snooping, host reboot |
| **Namespace & Mount Abuse** | `mount`, `umount2`, `pivot_root`, `unshare`, `setns`, `chroot`, `open_by_handle_at` | Escaping container rootfs or creating user namespaces to exploit kernel CVEs |
| **Process Inspection / Debug** | `ptrace`, `process_vm_readv`, `process_vm_writev`, `perf_event_open`, `userfaultfd` | Inspecting sibling process memory or exploiting race conditions in kernel memory |
| **System Clock & Hardware** | `clock_settime`, `settimeofday`, `adjtimex`, `ioperm`, `iopl`, `swapon`, `swapoff` | Host clock tampering, direct hardware I/O port access |

### AppArmor Profile Directives (Kubernetes v1.30+ Native `securityContext.appArmorProfile`)
- Configure `appArmorProfile: { type: Localhost, localhostProfile: "k8s-payments-api" }` rather than deprecated pod annotations.
- Explicitly `deny @{PROC}/sys/kernel/** w,`, `deny /sys/** w,`, `deny network raw,`, and `deny mount,` inside the profile.
