# Zero-Downtime Rotation, Vault Dynamic Leases & Envelope Crypto Reference

## 1. Dual-Active Key Rotation State Machine

Never swap a signing or API key in one atomic step across distributed replicas. Follow this 4-phase overlap window where `T_overlap >= 2 * max(token_ttl, cache_refresh_interval)`:

| Phase | Signer Key | Accepted Verifier Keys | Exit Condition to Advance |
| --- | --- | --- | --- |
| **Phase 0 (Steady)** | `v1` | `[v1]` | Rotation schedule or incident trigger fires |
| **Phase 1 (Publish Verify)** | `v1` | `[v1, v2]` | `100%` of running replicas have pulled `v2` (`> 2 * cache_refresh_interval`) |
| **Phase 2 (Promote Signer)** | `v2` | `[v2, v1]` | All new tokens/signatures carry `kid="v2"`; wait `>= 2 * max_token_ttl` |
| **Phase 3 (Retire Old)** | `v2` | `[v2]` | Zero `v1` verification hits observed in metrics over trailing window; revoke `v1` |

### AWS Secrets Manager 4-Step Idempotent Rotation Contract
1. `createSecret`: Generate new candidate secret keyed by `ClientRequestToken` and attach staging label `AWSPENDING` (skip if `AWSPENDING` already exists for this token).
2. `setSecret`: Apply the `AWSPENDING` credential to the target database/service (using an alternating dual-user slot `svc_app_a` / `svc_app_b` so `AWSCURRENT` stays valid for live connections).
3. `testSecret`: Open a fresh connection to the target service using **only** `AWSPENDING` and run a real least-privilege read/write check.
4. `finishSecret`: Atomically move `AWSCURRENT` to the new version (AWS automatically moves prior `AWSCURRENT` to `AWSPREVIOUS`).

## 2. HashiCorp Vault Auth & Dynamic Database Engine Matrix

| Workload Runtime | Vault Auth Method | Secret Engine | Lease Renewal Mechanism |
| --- | --- | --- | --- |
| Kubernetes Pod | `auth/kubernetes` (projected short-lived SA JWT) | `database/creds/<role>` | Vault Agent Sidecar Injector (`tmpfs` `/vault/secrets`) or VSO (`VaultDynamicSecret`) |
| AWS EC2 / ECS / Lambda | `auth/aws` (IAM STS `GetCallerIdentity` signed request) | `database/creds/<role>` + `transit/` | Runtime SDK lease renewer at `75%` of `lease_duration` |
| GitHub Actions / CI | `auth/jwt` (OIDC `sub` claim locked to repo + env) | `aws/sts/<role>` (short-lived) | Single-job TTL `<= 15m`, zero static repo secrets |
| Bare-metal systemd host | `auth/approle` (wrapped `secret_id` delivered at boot, single-use) | `pki_int/issue/<role>` + `database/` | Vault Agent daemon templating to `0400` tmpfs + `SIGHUP` reload |

### Dynamic Database Connection Pool Synchronization Rule
When Vault issues a dynamic Postgres/MySQL user with `default_ttl = 1h`:
- Set application connection pool `maxConnLifetime <= 45m` (`75%` of lease TTL) so stale pooled connections close naturally before lease expiration.
- Configure Vault Agent / SDK to fetch fresh credentials upon reaching `2/3` of `max_ttl` (`16h` on a `24h` max) and trigger graceful pool recycle (new connections open with new dynamic user while old transactions drain).

## 3. KMS Envelope Encryption Wire Format & Rules

| Field | Size / Format | Security Requirement |
| --- | --- | --- |
| `kms_key_id` / `key_version` | ARN / integer version | Identifies exact KEK for deterministic `Decrypt(encrypted_dek)` |
| `encrypted_dek` | KMS ciphertext blob (Base64) | Generated via `kms:GenerateDataKey(KeySpec="AES_256")`; never store plaintext DEK |
| `nonce` | `12 bytes` (`96 bits`) CSPRNG | Strictly unique per `(DEK, message)` pair; rotate DEK well before `2^32` encryptions |
| `aad` (Context Binding) | Canonical JSON/UTF-8 (`tenant_id:record_id:field`) | Passed to both KMS `EncryptionContext` and AES-256-GCM AAD to prevent ciphertext transplant attacks |
| `ciphertext` + `auth_tag` | Variable + `16 bytes` (`128 bits`) | Verify auth tag before exposing any decrypted bytes; zeroize plaintext DEK buffer in `finally` |

## 4. SOPS GitOps Configuration Rules (`.sops.yaml`)

1. **Scope `encrypted_regex` Precisely**: Encrypt only sensitive leaf keys (`^(data|stringData|password|secret|token|dsn|webhook_secret)$`) so `git diff` still shows Kubernetes metadata, labels, and key additions cleanly.
2. **Enforce Separate KMS Keys per Environment**: Never share one KMS key or `age` identity between `dev` and `prod` paths (`path_regex: ^clusters/prod/.*\.enc\.yaml$`).
3. **Never Commit Decrypted Output**: Decrypt strictly in-memory inside ArgoCD/Flux KSOPS/Helm-Secrets controller or onto `tmpfs` (`chmod 0400`) during deploy; add `*.dec.yaml`, `.env`, and `.env.*` (except `.env.example`) to `.gitignore`.

## 5. Verification & Audit Checklist

```bash
# Confirm Vault audit device is enabled (never run production Vault without audit log)
vault audit list

# Verify SOPS file contains zero plaintext values under data/stringData
sops -d clusters/prod/db-secret.enc.yaml >/dev/null && grep -E "ENC\[AES256_GCM" clusters/prod/db-secret.enc.yaml

# Verify runtime secret mount is tmpfs with strict 0400 mode
findmnt -n -o FSTYPE,OPTIONS /run/secrets && stat -c '%a %U:%G %n' /run/secrets/*
```
