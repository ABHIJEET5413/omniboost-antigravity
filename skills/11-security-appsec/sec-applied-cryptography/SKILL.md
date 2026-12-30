---
name: sec-applied-cryptography
category: 11-security-appsec
tags: [cryptography, aead, argon2id, ed25519, hkdf]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces misuse-resistant applied cryptography for password hashing,
  authenticated encryption, key derivation, and digital signatures.
  Use when implementing Argon2id or scrypt password hashing, AES-256-GCM or
  ChaCha20-Poly1305 AEAD with unique nonces and AAD binding, HKDF-SHA256
  domain-separated subkey derivation, Ed25519 digital signatures, constant-time
  timingSafeEqual verification, or migrating legacy ECB, MD5, or SHA-1 code.
  Do not use when designing OAuth2, OIDC, or JWT session protocols
  (use sec-oauth2-jwt-hardening), remediating leaked Git credentials
  (use sec-secret-leak-remediation), building GDPR erasure or PII retention
  pipelines (use sec-privacy-pii-gdpr), running OWASP web code audits
  (use sec-owasp-top10-audit), drawing STRIDE threat models
  (use sec-stride-threat-modeling), fuzzing REST or GraphQL APIs
  (use sec-api-fuzzing-abuse-cases), hardening container or cloud posture
  (use sec-container-cloud-posture), or fixing SQLi, XSS, or SSRF parsers
  (use sec-injection-xss-ssrf-defense).
---

# Misuse-Resistant Applied Cryptography

Act as a cryptography systems engineer eliminating implementation footguns—nonce reuse, padding oracles, weak password hashes, unauthenticated ciphertexts, and timing side channels—by mandating vetted, misuse-resistant primitives from audited standard libraries.

## Pre-Flight Inspection Gate

Before authoring or refactoring cryptographic code:

1. **Identify Exact Security Property**: Separate confidentiality + integrity (AEAD), human password verification (memory-hard KDF), subkey derivation (HKDF), symmetric authenticity (HMAC-SHA256), and asymmetric signing (Ed25519). Never overload one primitive across roles.
2. **Select Audited Library Surface**: Confirm use of platform-native or audited crypto bindings (`node:crypto`, Python `cryptography`/`argon2-cffi`, Go `crypto/*`/`golang.org/x/crypto`, Rust `ring`/`RustCrypto`, libsodium/Tink).
3. **Define Key Lifecycle & Versioning**: Specify KMS/HSM root-of-trust, key identifier (`kid`) envelope framing, and zero-downtime key rotation procedures before persisting any ciphertext.

## Deterministic Execution Protocol

Apply these six cryptographic construction rules strictly in sequence:

1. **Password Storage (Argon2id / scrypt)**:
   - Hash user passwords exclusively with `Argon2id` (RFC 9106) encoded in PHC format (`$argon2id$v=19$...`) using `>= 16-byte` CSPRNG salt and OWASP baseline parameters (`m >= 19 MiB`, `t >= 2`, `p = 1`; prefer `m = 64 MiB, t = 3, p = 1` where latency allows).
   - Where Argon2id native bindings are unavailable, use `scrypt` (`N >= 2^17`, `r = 8`, `p = 1`, `maxmem >= 256 MiB`). Rehash transparently on successful login whenever stored parameters trail current policy.
2. **Authenticated Encryption (AEAD + AAD Context Binding)**:
   - Encrypt sensitive data using `AES-256-GCM` (256-bit key, fresh 96-bit CSPRNG nonce per message, full 128-bit auth tag) or `XChaCha20-Poly1305` (192-bit random nonce eliminating birthday-bound collision risk on high-volume streams).
   - Pass immutable domain metadata (`tenant_id|table|record_id|key_version`) as Additional Authenticated Data (AAD) so ciphertexts cannot be transplanted between rows or columns without failing authentication.
   - Adopt envelope encryption for stored datasets: generate a unique Data Encryption Key (DEK) wrapped under a KMS-managed Key Encryption Key (KEK).
3. **Domain-Separated Key Derivation (HKDF-SHA256)**:
   - Never feed one master secret directly into multiple algorithms. Derive independent 256-bit subkeys via HKDF-SHA256 (RFC 5869) with explicit versioned `info` strings (e.g., `"svc:v1:field-aead"`, `"svc:v1:webhook-hmac"`).
4. **Asymmetric Signatures & Key Agreement**:
   - Default to `Ed25519` (RFC 8032) for signing tokens, webhooks, and software artifacts, and `X25519` for Diffie-Hellman key exchange.
   - If compliance mandates RSA, require `>= 3072-bit` modulus with `RSA-PSS` (SHA-256) for signing and `RSA-OAEP` (SHA-256) for encryption; reject PKCS#1 v1.5.
5. **Constant-Time Verification & CSPRNG Hygiene**:
   - Verify HMACs, API key digests, and challenge responses strictly with `crypto.timingSafeEqual` / `hmac.compare_digest`. Normalize variable-length secrets by hashing both expected and provided bytes with a fixed-length keyed HMAC before constant-time comparison.
   - Source every salt, nonce, IV, and token strictly from OS CSPRNG (`crypto.randomBytes`, `secrets.token_bytes`, `crypto/rand`).
6. **Versioned Ciphertext Framing & Tamper Testing**:
   - Serialize payloads with explicit `version`, `kid`, `nonce`, `tag`, and `ciphertext` fields; write unit tests proving single-bit flips in ciphertext, tag, nonce, or AAD throw deterministic authentication failures.

## Quantitative & Structural Guardrails

- **Password KDF Floor**: Argon2id `m >= 19,456 KiB`, `t >= 2`, `p = 1`, `salt == 16 bytes`, `hash == 32 bytes` (or `scrypt` `N >= 131072, r = 8, p = 1`); hashing time calibrated to `100ms–400ms` on target hardware.
- **AEAD Nonce & Rotation Bounds**: `AES-256-GCM` uses `12-byte` CSPRNG nonces with mandatory DEK rotation before `2^32` encryptions (or `2^20` for random nonces under conservative NIST SP 800-38D bounds); `XChaCha20-Poly1305` uses `24-byte` nonces; auth tags are strictly `16 bytes` (never truncated).
- **Key & Signature Strength**: Symmetric keys `== 256 bits`; HMAC keys `>= 256 bits`; Ed25519/X25519 or `RSA >= 3072 bits`.
- **Constant-Time Equality**: `100%` of MAC/token/digest comparisons use constant-time byte comparison; `0` `===`/`==` comparisons on secret values.
- **Legacy Cipher Elimination**: `0` uses of `ECB`, unauthenticated `CBC`/`CTR`, `DES`/`3DES`/`RC4`, `MD5`, `SHA-1` (for security integrity), or `Math.random()`.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Using `AES-ECB`, unauthenticated `AES-CBC` (padding oracle risk), `RC4`, `3DES`, `MD5`, or `SHA-1` for encryption, signatures, or password digests.
- **Strictly Forbidden**: Reusing any `(key, nonce)` tuple in `AES-GCM` or `ChaCha20-Poly1305` (catastrophically exposes plaintext XOR and authentication subkey).
- **Strictly Forbidden**: Inventing custom ciphers, rolling custom XOR/base64 "obfuscation", or omitting AAD binding on database-stored ciphertexts.
- **Strictly Forbidden**: Comparing HMAC signatures, password digests, or bearer tokens with standard string/buffer equality (`===`, `==`, `bytes.Equal` where secret timing leaks).
- **Strictly Forbidden**: Generating keys, nonces, salts, or reset tokens from `Math.random()`, `random.random()`, system timestamps, or static hardcoded IVs.

## Progressive References & Worked Example

- Approved primitives table, Argon2id/scrypt tiers, nonce limits & RFC standards: [references/misuse-resistant-crypto-primitives.md](references/misuse-resistant-crypto-primitives.md)
- Complete Node.js/TypeScript AEAD envelope, HKDF, scrypt/Argon2id & Ed25519 module + tamper tests: [examples/aead-envelope-argon2id-ed25519.md](examples/aead-envelope-argon2id-ed25519.md)
