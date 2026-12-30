# Misuse-Resistant Applied Cryptography Reference

Use this reference to select standards-compliant cryptographic primitives, size nonces and rotation limits accurately, and eliminate banned legacy algorithms.

## 1. Approved Primitive Selection Matrix

| Use Case | Primary Choice | Approved Alternative | Standard / RFC | Key / Output Sizes |
| --- | --- | --- | --- | --- |
| **Password Hashing** | `Argon2id` | `scrypt` (when Argon2 unavailable) | RFC 9106 / RFC 7914 | Salt `16 B`, output `32 B` |
| **Symmetric Encryption (High Volume / Random Nonce)** | `XChaCha20-Poly1305` | `AES-256-GCM-SIV` (nonce-misuse resistant) | Draft-irtf-cfrg-xchacha / RFC 8452 | Key `32 B`, nonce `24 B` (XChaCha) / `12 B` (GCM-SIV), tag `16 B` |
| **Symmetric Encryption (Hardware AES-NI / KMS)** | `AES-256-GCM` | `ChaCha20-Poly1305` (RFC 8439) | NIST SP 800-38D | Key `32 B`, nonce `12 B`, tag `16 B` |
| **Key Derivation (High-Entropy Input Key)** | `HKDF-SHA256` | `HKDF-SHA512` / `BLAKE3 derive_key` | RFC 5869 | Derived subkey `32 B`, explicit non-empty `info` |
| **Message Authentication (Symmetric)** | `HMAC-SHA256` | `HMAC-SHA512` / `KMAC256` | RFC 2104 / FIPS 198-1 | Key `>= 32 B`, tag `32 B` (full, never `< 16 B`) |
| **Digital Signatures (Asymmetric)** | `Ed25519` | `ECDSA P-256` (RFC 6979) / `RSA-PSS-3072` | RFC 8032 / FIPS 186-5 | Seed `32 B`, pubkey `32 B`, sig `64 B` |
| **Key Agreement (Asymmetric)** | `X25519` | `ECDH P-256` + `HKDF-SHA256` | RFC 7748 | Shared secret `32 B` (always pass through HKDF) |
| **Collision-Resistant Hashing (Non-Password)** | `SHA-256` | `SHA-3-256` / `BLAKE3` | FIPS 180-4 / FIPS 202 | Digest `32 B` |

## 2. Password Hashing Parameter Floors (OWASP Cheat Sheet)

| Algorithm | Minimum Floor | Recommended Server Profile | Strict Caveats |
| --- | --- | --- | --- |
| **Argon2id** | `m = 19,456 KiB` (`19 MiB`), `t = 2`, `p = 1` | `m = 47,104 KiB` (`46 MiB`), `t = 1`, `p = 1` or `64 MiB, t = 3, p = 1` | Enforce max input length (`<= 1024 bytes`) to avoid CPU DoS; never use Argon2d/Argon2i for web auth |
| **scrypt** | `N = 2^17` (`131,072`), `r = 8`, `p = 1` (~128 MiB RAM) | `N = 2^17`, `r = 8`, `p = 1`, `keylen = 32` | Set `maxmem >= 256 * 1024 * 1024` in Node.js (`crypto.scrypt`) so `N = 2^17` does not abort |
| **PBKDF2-HMAC-SHA256** | Legacy FIPS fallback ONLY: `>= 600,000` iterations | Migrate to Argon2id/scrypt whenever non-FIPS | Vulnerable to GPU/ASIC cracking relative to memory-hard KDFs |

## 3. AEAD Nonce Collision Limits & Context Binding

| Cipher | Nonce Size | Random Nonce Safe Ceiling (per key, `P < 2^-32`) | Mitigations for High Throughput |
| --- | --- | --- | --- |
| **`AES-256-GCM`** | `96 bits` (`12 B`) | `<= 2^32` invocations (~4.29B; NIST SP 800-38D recommends `<= 2^32`, conservative engineering cap `<= 10^7` per DEK) | Use per-record/per-tenant DEK derived via HKDF or KMS envelope encryption, or switch to `XChaCha20-Poly1305` |
| **`ChaCha20-Poly1305`** | `96 bits` (`12 B`) | Same `<= 2^32` birthday bound for random nonces | Use deterministic monotonic counter per session key OR use `XChaCha20-Poly1305` |
| **`XChaCha20-Poly1305`** | `192 bits` (`24 B`) | `<= 2^72` random nonces (practically inexhaustible) | Preferred default when stateless horizontal workers generate random nonces under a shared key |

### Mandatory AAD Canonical Framing
Always bind immutable metadata into AEAD Additional Authenticated Data using length-prefixed or unambiguous canonical tuples:
```text
AAD = "v1|" + tenant_id + "|" + table_name + "|" + record_uuid + "|" + column_name + "|" + key_id
```
If an attacker copies an encrypted SSN or balance ciphertext from `record_A` to `record_B`, decryption aborts with an authentication tag error.

## 4. Banned Algorithms & Side-Channel Pitfalls

| Banned Pattern | Cryptographic Failure Mode | Required Replacement |
| --- | --- | --- |
| `AES-*-ECB` | Preserves identical plaintext blocks (penguin pattern leak); zero integrity | `AES-256-GCM` or `XChaCha20-Poly1305` |
| `AES-*-CBC` / `CTR` without Encrypt-then-MAC | Padding oracle decryption (CBC) or bit-flipping malleability (CTR) | Authenticated AEAD (`AES-256-GCM` / `XChaCha20-Poly1305`) |
| `MD5` / `SHA-1` for signatures, tokens, or passwords | Practical chosen-prefix collisions (`SHA-1` SHAttered) and instant GPU cracking | `SHA-256` / `HMAC-SHA256` (integrity) or `Argon2id` (passwords) |
| `bcrypt` with untruncated > 72-byte passphrases | Silently truncates passwords after 72 bytes; low memory hardness | `Argon2id` or `scrypt` |
| `a === b` on HMAC / token bytes | Early-exit byte comparison leaks secret length & prefix via timing | `crypto.timingSafeEqual(hmac(k, a), hmac(k, b))` |
| Raw `RSA-PKCS1v1.5` encryption | Bleichenbacher adaptive chosen-ciphertext padding oracle | `X25519` + `HKDF` + `AEAD` (or `RSA-OAEP-SHA256 >= 3072`) |
