---
name: ops-secrets-rotation-vault
category: 10-devops-cloud
tags: [secrets-management, hashicorp-vault, kms, key-rotation, sops]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Architects zero-downtime secrets lifecycles using dual-active rotation windows,
  short-TTL HashiCorp Vault dynamic credentials, KMS envelope encryption, SOPS
  GitOps manifests, and memory-only runtime injection.
  Use when designing zero-downtime key or credential rotation, configuring
  HashiCorp Vault dynamic database leases, AWS Secrets Manager staging labels,
  KMS envelope encryption, SOPS GitOps secret encryption, or eliminating
  plaintext .env files.
  Do not use when authoring cloud IAM trust roles or SCP boundaries (use
  ops-cloud-iam-least-privilege), running post-leak git-history scrubbing and
  credential revocation (use sec-secret-leak-remediation), choosing cryptographic
  ciphers or password hashing algorithms in application code (use
  sec-applied-cryptography), hardening Dockerfiles (use
  ops-docker-multistage-hardening), or orchestrating application blue/green
  rollouts (use ops-zero-downtime-deployments).
---

# Secrets Lifecycle, Vault Dynamic Leases & Zero-Downtime Rotation

Eliminate long-lived static credentials and plaintext `.env` sprawl by enforcing dual-active key overlap windows, automated short-TTL dynamic database leases, KMS envelope encryption, and encrypted-at-rest GitOps workflows.

## Pre-Flight Inspection Gate

Before rotating credentials, migrating secrets stores, or provisioning Vault/KMS policies:

1. **Inventory Every Secret Class & Blast Radius**: Classify each secret as **Dynamic DB/Cloud Credential** (Vault DB engine / OIDC STS), **Symmetric/Asymmetric Signing Key** (JWT/HMAC/webhook key ring), **Third-Party API Token** (dual-slot rotation), or **Data-At-Rest Master Key** (KMS CMK + DEK).
2. **Measure Consumer Cache & Token TTLs**: Determine the maximum client cache lifetime (`refreshInterval`, in-memory JWKS cache, DB connection pool max-lifetime) and longest in-flight token expiry so overlap windows strictly exceed `2 * max(token_ttl, cache_ttl)`.
3. **Audit Current Secret Transport & Disk Footprint**: Check whether secrets are currently baked into container images, committed in `.env` files, passed in process argv, or synced via External Secrets Operator / Vault Agent tmpfs mounts.

## Deterministic Execution Protocol

Execute these zero-downtime secret lifecycle controls (consult [references/zero-downtime-rotation-envelope-crypto.md](references/zero-downtime-rotation-envelope-crypto.md)):

1. **Enforce Dual-Active Rotation Overlap (Never Single-Slot Cutover)**:
   - For signing keys (HMAC/JWT/webhooks), publish an ordered key ring keyed by `kid` (`vN` active signer, `[vN, vN-1]` accepted verifiers). Promote `vN` for verification first, switch signing to `vN` after all replicas observe it, wait `>= 2 * max_token_ttl`, and only then retire `vN-1`.
   - For database/service accounts in AWS Secrets Manager, implement the 4-stage idempotent rotation protocol (`createSecret` -> `setSecret` -> `testSecret` -> `finishSecret`) using alternating user slots or `AWSPENDING` / `AWSCURRENT` / `AWSPREVIOUS` staging labels.
2. **Replace Static DB Passwords with Short-TTL Vault Dynamic Leases**:
   - Configure the Vault `database` secrets engine with per-service roles (`default_ttl="1h"`, `max_ttl="24h"`) so every pod/worker instance receives a unique ephemeral SQL user auto-dropped by Vault when its lease expires.
   - Authenticate workloads via platform identity (Kubernetes ServiceAccount JWT, AWS IAM auth, GCP GCE/OIDC) rather than static Vault tokens; renew leases automatically via Vault Agent or External Secrets Operator and explicitly revoke on graceful shutdown.
3. **Apply KMS Envelope Encryption for Sensitive Application Records**:
   - Keep master Key Encryption Keys (KEKs) non-exportable inside AWS KMS / GCP KMS / Vault Transit with automatic annual CMK rotation enabled.
   - Request a unique 256-bit Data Encryption Key (DEK) per record/tenant batch (`GenerateDataKey`), encrypt locally with AES-256-GCM + unique 96-bit nonce + authenticated additional data (`AAD` binding `tenant_id` and `record_id`), store `{key_version, encrypted_dek, nonce, ciphertext, tag}`, and zeroize the plaintext DEK buffer immediately.
4. **Encrypt GitOps Secrets with SOPS & Inject via Memory-Only Volumes**:
   - Encrypt repository manifests with Mozilla SOPS backed by KMS or `age` keys using `.sops.yaml` `encrypted_regex: '^(data|stringData|password|token|secret)$'` so structural keys remain diffable while values stay encrypted.
   - Mount runtime secrets on `tmpfs` (`/run/secrets/`, mode `0400`, owned by non-root UID) or inject via runtime SDK—never write decrypted `.env` files to persistent disks, Docker layers, or CI build artifacts.

## Quantitative & Structural Guardrails

- **Zero Plaintext `.env` in Git or Images**: `0` unencrypted `.env`, `.pem`, or key files tracked in Git or copied into container layers; enforce `.gitignore` + pre-commit secret scanner + SOPS policy gate.
- **Overlap Window Mathematical Floor**: Every dual-key rotation enforces `overlap_duration >= 2 * max(token_ttl, secret_cache_ttl)` so zero legitimate requests fail with `401`/`403` during key rollout.
- **Dynamic Credential TTL Ceilings**: Dynamic DB leases set `default_ttl <= 4h` and `max_ttl <= 24h`; temporary cloud STS tokens via OIDC cap session duration at `<= 1h`; static third-party tokens rotate on a `<= 90-day` schedule.
- **Mandatory Key Version Metadata (`kid`)**: 100% of signed tokens and envelope-encrypted ciphertexts embed an explicit `kid` / `key_version` header so decryption and verification resolve deterministically in `O(1)` without brute-force trial loops.
- **Strict Audit & Redaction Hygiene**: Audit logs record `accessor_id`, `role`, `secret_path`, `lease_id`, and `event_type` with `0` plaintext secret values ever written to stdout, traces, or error messages.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Rotating a shared database password or HMAC signing key in-place without an active `current + previous` overlap window (causes immediate cluster-wide auth outages).
- **Strictly Forbidden**: Storing static Vault root tokens, long-lived cloud IAM user access keys, or unencrypted `.env` files inside Git repositories, CI variables with unmasked logs, or Docker image layers.
- **Strictly Forbidden**: Sharing one static database superuser credential across multiple microservices instead of issuing per-service least-privilege dynamic Vault roles.
- **Strictly Forbidden**: Reusing an AES-GCM nonce with the same DEK, omitting `AAD` context binding in envelope encryption, or caching plaintext DEKs indefinitely on disk.
- **Strictly Forbidden**: Skipping the `testSecret` verification step before promoting `AWSPENDING` to `AWSCURRENT` in automated rotation Lambdas.

## Progressive References & Worked Example

- Dual-active rotation state machine, Vault DB engine, KMS envelope crypto & SOPS rules: [references/zero-downtime-rotation-envelope-crypto.md](references/zero-downtime-rotation-envelope-crypto.md)
- Complete worked example (Vault dynamic Postgres role + dual-key HMAC verifier + SOPS config): [examples/vault-dynamic-db-dual-key-rotation.md](examples/vault-dynamic-db-dual-key-rotation.md)
